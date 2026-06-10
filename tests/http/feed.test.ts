import request from "supertest";
import { createApp } from "@/http/app";
import { feedForAccount } from "@/repos/instanceRepo";

vi.mock("@/repos/instanceRepo", () => ({
  feedForAccount: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/repos/definitionRepo", () => ({
  createDefinition: vi.fn(),
}));
vi.mock("@/db/connection", () => ({
  pingDb: vi.fn(),
  db: {},
}));

const app = () => request(createApp().callback());

describe("GET /notifications", () => {
  it("returns the feed for the requesting account", async () => {
    const item = {
      instanceId: 1,
      headline: "New books for you",
      subheadline: null,
      iconUrl: null,
      link: null,
      wentLiveAt: new Date("2026-06-10T09:00:00Z"),
      clicked: false,
    };
    vi.mocked(feedForAccount).mockResolvedValueOnce([item]);

    const res = await app().get("/notifications").set("x-account-id", "2");

    expect(res.status).toBe(200);
    expect(res.body.notifications).toHaveLength(1);
    expect(res.body.notifications[0].headline).toBe("New books for you");
    expect(vi.mocked(feedForAccount)).toHaveBeenCalledWith(2, expect.any(Date));
  });

  it("returns 401 when no account is identified", async () => {
    const res = await app().get("/notifications");

    expect(res.status).toBe(401);
    expect(vi.mocked(feedForAccount)).not.toHaveBeenCalled();
  });
});
