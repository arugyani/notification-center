import { parseAccountIdsCsv } from "@/http/csv";
import { DomainRuleError } from "@/services/errors";

describe("parseAccountIdsCsv", () => {
  it("parses one account id per line", () => {
    expect(parseAccountIdsCsv(Buffer.from("1\n2\n3\n"))).toEqual([1, 2, 3]);
  });

  it("tolerates a header row", () => {
    expect(parseAccountIdsCsv(Buffer.from("accountId\n7\n8\n"))).toEqual([
      7, 8,
    ]);
  });

  it("handles a file exported with a BOM", () => {
    expect(parseAccountIdsCsv(Buffer.from("\uFEFF1\n2\n"))).toEqual([1, 2]);
  });

  it("rejects a line that is not an account id", () => {
    expect(() => parseAccountIdsCsv(Buffer.from("1\nbanana\n3\n"))).toThrow(
      DomainRuleError,
    );
  });

  it("rejects an empty file", () => {
    expect(() => parseAccountIdsCsv(Buffer.from(""))).toThrow(DomainRuleError);
  });
});
