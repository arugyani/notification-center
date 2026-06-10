import { runFilterEval } from "@/services/filterEval";
import { findMatching } from "@/repos/accountRepo";
import { listActiveFilterDefs } from "@/repos/definitionRepo";
import { insertIgnoringDuplicates } from "@/repos/instanceRepo";

vi.mock("@/repos/definitionRepo", () => ({
  listActiveFilterDefs: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/repos/accountRepo", () => ({
  findMatching: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/repos/instanceRepo", () => ({
  insertIgnoringDuplicates: vi.fn().mockResolvedValue(0),
}));

const NOW = new Date("2026-06-10T12:00:00Z");

describe("runFilterEval", () => {
  it("creates an instance per matching account, keyed to the current month", async () => {
    vi.mocked(listActiveFilterDefs).mockResolvedValueOnce([
      { id: 7, criteria: { countries: ["US"], creditsMin: 1 } },
    ]);
    vi.mocked(findMatching).mockResolvedValueOnce([
      {
        id: 2,
        country: "US",
        policy: "Annual",
        relationshipStatus: "Friend",
        credits: 1,
      },
      {
        id: 4,
        country: "US",
        policy: "Annual",
        relationshipStatus: "BFF",
        credits: 5,
      },
    ]);
    vi.mocked(insertIgnoringDuplicates).mockResolvedValueOnce(2);

    const result = await runFilterEval(NOW);

    expect(vi.mocked(findMatching)).toHaveBeenCalledWith({
      countries: ["US"],
      creditsMin: 1,
    });
    expect(vi.mocked(insertIgnoringDuplicates)).toHaveBeenCalledWith([
      { definitionId: 7, accountId: 2, wentLiveAt: NOW, dedupKey: "2026-06" },
      { definitionId: 7, accountId: 4, wentLiveAt: NOW, dedupKey: "2026-06" },
    ]);
    expect(result).toEqual({ definitionsEvaluated: 1, instancesCreated: 2 });
  });

  it("reports duplicates as not created", async () => {
    vi.mocked(listActiveFilterDefs).mockResolvedValueOnce([
      { id: 7, criteria: {} },
    ]);
    vi.mocked(findMatching).mockResolvedValueOnce([
      {
        id: 2,
        country: "US",
        policy: "Annual",
        relationshipStatus: "Friend",
        credits: 1,
      },
    ]);
    vi.mocked(insertIgnoringDuplicates).mockResolvedValueOnce(0); // already sent this month

    const result = await runFilterEval(NOW);

    expect(result).toEqual({ definitionsEvaluated: 1, instancesCreated: 0 });
  });

  it("does nothing when no filter definitions are active", async () => {
    const result = await runFilterEval(NOW);

    expect(result).toEqual({ definitionsEvaluated: 0, instancesCreated: 0 });
    expect(vi.mocked(findMatching)).not.toHaveBeenCalled();
  });
});
