import request from "supertest";
import { createApp } from "@/http/app";
import { createDefinition } from "@/repos/definitionRepo";
import { asAdmin, asMember } from "../helpers/tokens";

vi.mock("@/repos/definitionRepo", () => ({
  createDefinition: vi.fn().mockResolvedValue(42),
  findById: vi.fn(),
  setActive: vi.fn(),
  setRemoved: vi.fn(),
}));
vi.mock("@/db/connection", () => ({
  pingDb: vi.fn(),
  db: {},
}));

const app = () => request(createApp().callback());

describe("POST /admin/notifications", () => {
  it("creates a filter definition and returns its id", async () => {
    const res = await app()
      .post("/admin/notifications")
      .set("authorization", asAdmin)
      .send({
        type: "filter",
        headline: "New books for you",
        filter: { countries: ["US"], creditsMin: 1 },
      });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 42 });
    expect(vi.mocked(createDefinition)).toHaveBeenCalledWith(
      expect.objectContaining({ type: "filter" }),
    );
  });

  it("creates an event definition", async () => {
    const res = await app()
      .post("/admin/notifications")
      .set("authorization", asAdmin)
      .send({
        type: "event",
        headline: "Welcome aboard",
        eventType: "enrolled",
        delayDays: 2,
      });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 42 });
  });

  it("returns 400 with details for missing fields and never writes", async () => {
    const res = await app()
      .post("/admin/notifications")
      .set("authorization", asAdmin)
      .send({ type: "filter" });

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: "headline" })]),
    );
    expect(vi.mocked(createDefinition)).not.toHaveBeenCalled();
  });

  it("rejects an unknown notification type", async () => {
    const res = await app()
      .post("/admin/notifications")
      .set("authorization", asAdmin)
      .send({ type: "broadcast", headline: "x" });

    expect(res.status).toBe(400);
  });
});

describe("admin auth", () => {
  it("rejects requests without a token", async () => {
    const res = await app().post("/admin/notifications").send({});
    expect(res.status).toBe(401);
  });

  it("rejects members", async () => {
    const res = await app()
      .post("/admin/notifications")
      .set("authorization", asMember(2))
      .send({});
    expect(res.status).toBe(403);
  });
});
