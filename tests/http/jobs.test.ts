import request from "supertest";
import { createApp } from "@/http/app";
import { asAdmin } from "../helpers/tokens";

vi.mock("@/services/filterEval", () => ({
  runFilterEval: vi
    .fn()
    .mockResolvedValue({ definitionsEvaluated: 1, instancesCreated: 2 }),
}));
vi.mock("@/db/connection", () => ({
  pingDb: vi.fn(),
  db: {},
}));

describe("POST /admin/jobs/run-filter-eval", () => {
  it("runs the eval pass and reports the counts", async () => {
    const res = await request(createApp().callback())
      .post("/admin/jobs/run-filter-eval")
      .set("authorization", asAdmin)
      .set("authorization", asAdmin);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ definitionsEvaluated: 1, instancesCreated: 2 });
  });
});
