import { ingestEvent } from "@/services/eventIngest";
import { listActiveEventDefs } from "@/repos/definitionRepo";
import { insertIgnoringDuplicates } from "@/repos/instanceRepo";

vi.mock("@/repos/definitionRepo", () => ({
  listActiveEventDefs: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/repos/instanceRepo", () => ({
  insertIgnoringDuplicates: vi.fn().mockResolvedValue(0),
}));

const OCCURRED = new Date("2026-08-01T00:00:00Z");

describe("ingestEvent", () => {
  it("creates one instance per definition listening on the event", async () => {
    vi.mocked(listActiveEventDefs).mockResolvedValueOnce([
      { id: 3, delayDays: null },
      { id: 9, delayDays: 5 },
    ]);
    vi.mocked(insertIgnoringDuplicates).mockResolvedValueOnce(2);

    const result = await ingestEvent({
      eventType: "enrolled",
      accountId: 1,
      occurredAt: OCCURRED,
    });

    expect(vi.mocked(insertIgnoringDuplicates)).toHaveBeenCalledWith([
      { definitionId: 3, accountId: 1, wentLiveAt: OCCURRED, dedupKey: null },
      {
        definitionId: 9,
        accountId: 1,
        wentLiveAt: new Date("2026-08-06T00:00:00Z"),
        dedupKey: null,
      },
    ]);
    expect(result).toEqual({ notificationsCreated: 2 });
  });

  it("does nothing when no definitions listen on the event", async () => {
    const result = await ingestEvent({
      eventType: "shipped",
      accountId: 1,
      occurredAt: OCCURRED,
    });

    expect(result).toEqual({ notificationsCreated: 0 });
  });

  it("audiobook pre-enrolls go live at the publication date", async () => {
    const publication = new Date("2026-12-25T00:00:00Z");
    vi.mocked(listActiveEventDefs).mockResolvedValueOnce([
      { id: 4, delayDays: 7 },
    ]);
    vi.mocked(insertIgnoringDuplicates).mockResolvedValueOnce(1);

    await ingestEvent({
      eventType: "preenroll_audiobook",
      accountId: 2,
      occurredAt: OCCURRED,
      audiobookPublicationDate: publication,
    });

    expect(vi.mocked(insertIgnoringDuplicates)).toHaveBeenCalledWith([
      {
        definitionId: 4,
        accountId: 2,
        wentLiveAt: publication,
        dedupKey: null,
      },
    ]);
  });
});
