import { monthKey } from "@/domain/dedupKey";

describe("monthKey", () => {
  it("formats as YYYY-MM with a zero-padded month", () => {
    expect(monthKey(new Date("2026-06-15T12:00:00Z"))).toBe("2026-06");
  });

  it("uses UTC, not server-local time", () => {
    // 3am UTC on July 1 is still June 30 in US timezones
    expect(monthKey(new Date("2026-07-01T03:00:00Z"))).toBe("2026-07");
  });
});
