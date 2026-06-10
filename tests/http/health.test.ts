import request from "supertest";
import { createApp } from "@/http/app";
import { pingDb } from "@/db/connection";

vi.mock("@/db/connection", () => ({
  pingDb: vi.fn().mockResolvedValue(undefined),
  db: {},
}));

describe("GET /health", () => {
  it("returns ok when the database is reachable", async () => {
    const res = await request(createApp().callback()).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it("returns 500 when the database is down", async () => {
    vi.mocked(pingDb).mockRejectedValueOnce(new Error("connection refused"));
    const res = await request(createApp().callback()).get("/health");
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Internal error" });
  });
});
