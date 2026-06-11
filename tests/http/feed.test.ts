import request from "supertest";
import { createApp } from "@/http/app";
import { feedForAccount, markClicked } from "@/repos/instanceRepo";
import { asMember } from "../helpers/tokens";

vi.mock("@/repos/instanceRepo", () => ({
  feedForAccount: vi.fn().mockResolvedValue([]),
  markClicked: vi.fn().mockResolvedValue(true),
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

    const res = await app()
      .get("/notifications")
      .set("authorization", asMember(2));

    expect(res.status).toBe(200);
    expect(res.body.notifications).toHaveLength(1);
    expect(res.body.notifications[0].headline).toBe("New books for you");
    expect(vi.mocked(feedForAccount)).toHaveBeenCalledWith(2, expect.any(Date));
  });

  it("returns 401 without a token", async () => {
    const res = await app().get("/notifications");

    expect(res.status).toBe(401);
    expect(vi.mocked(feedForAccount)).not.toHaveBeenCalled();
  });
});

describe("POST /notifications/:id/click", () => {
  it("marks the notification clicked", async () => {
    const res = await app()
      .post("/notifications/5/click")
      .set("authorization", asMember(2));

    expect(res.status).toBe(204);
    expect(vi.mocked(markClicked)).toHaveBeenCalledWith(5, 2);
  });

  it("404s when the notification is not theirs or does not exist", async () => {
    vi.mocked(markClicked).mockResolvedValueOnce(false);
    const res = await app()
      .post("/notifications/5/click")
      .set("authorization", asMember(4));

    expect(res.status).toBe(404);
  });

  it("401s without a token", async () => {
    const res = await app().post("/notifications/5/click");

    expect(res.status).toBe(401);
  });
});
