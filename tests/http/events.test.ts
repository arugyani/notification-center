import request from "supertest";
import { createApp } from "@/http/app";
import { ingestEvent } from "@/services/eventIngest";
import { asAdmin } from "../helpers/tokens";

vi.mock("@/services/eventIngest", () => ({
  ingestEvent: vi.fn().mockResolvedValue({ notificationsCreated: 1 }),
}));
vi.mock("@/db/connection", () => ({
  pingDb: vi.fn(),
  db: {},
}));

const app = () => request(createApp().callback());

describe("POST /events", () => {
  it("ingests an event and reports how many notifications were created", async () => {
    const res = await app()
      .post("/events")
      .set("authorization", asAdmin)
      .send({ eventType: "enrolled", accountId: 1 });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ notificationsCreated: 1 });
  });

  it("rejects an audiobook pre-enroll without a publication date", async () => {
    const res = await app()
      .post("/events")
      .set("authorization", asAdmin)
      .send({ eventType: "preenroll_audiobook", accountId: 1 });

    expect(res.status).toBe(400);
    expect(vi.mocked(ingestEvent)).not.toHaveBeenCalled();
  });

  it("rejects an unknown event type", async () => {
    const res = await app()
      .post("/events")
      .set("authorization", asAdmin)
      .send({ eventType: "returned", accountId: 1 });

    expect(res.status).toBe(400);
  });
});
