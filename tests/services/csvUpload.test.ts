import { createCsvNotification } from "@/services/csvUpload";
import { createDefinition } from "@/repos/definitionRepo";
import { insertIgnoringDuplicates } from "@/repos/instanceRepo";

vi.mock("@/repos/definitionRepo", () => ({
  createDefinition: vi.fn().mockResolvedValue(11),
}));
vi.mock("@/repos/instanceRepo", () => ({
  insertIgnoringDuplicates: vi.fn().mockResolvedValue(2),
}));

const SEND_DATE = new Date("2026-06-20T12:00:00Z");

describe("createCsvNotification", () => {
  it("creates the definition and one instance per account id, dated to the send date", async () => {
    const result = await createCsvNotification({
      headline: "A gift is coming",
      sendDate: SEND_DATE,
      accountIds: [1, 2],
    });

    expect(vi.mocked(createDefinition)).toHaveBeenCalledWith(
      expect.objectContaining({ type: "csv", sendDate: SEND_DATE }),
    );
    expect(vi.mocked(insertIgnoringDuplicates)).toHaveBeenCalledWith([
      {
        definitionId: 11,
        accountId: 1,
        wentLiveAt: SEND_DATE,
        dedupKey: "once",
      },
      {
        definitionId: 11,
        accountId: 2,
        wentLiveAt: SEND_DATE,
        dedupKey: "once",
      },
    ]);
    expect(result).toEqual({ id: 11, recipients: 2 });
  });
});
