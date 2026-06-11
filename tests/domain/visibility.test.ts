import { visibilityWindowStart } from "@/domain/visibility";

describe("visibilityWindowStart", () => {
  it("returns the first day of the previous calendar month", () => {
    expect(visibilityWindowStart(new Date("2026-08-15T12:00:00Z"))).toEqual(
      new Date("2026-07-01T00:00:00Z"),
    );
  });

  it("rolls over the year in January", () => {
    expect(visibilityWindowStart(new Date("2026-01-03T00:00:00Z"))).toEqual(
      new Date("2025-12-01T00:00:00Z"),
    );
  });

  it("keeps a July 1 notification visible through Aug 31 and wipes it Sep 1", () => {
    const wentLive = new Date("2026-07-01T00:00:00Z");
    expect(
      visibilityWindowStart(new Date("2026-08-31T23:59:59Z")) <= wentLive,
    ).toBe(true);
    expect(
      visibilityWindowStart(new Date("2026-09-01T00:00:00Z")) <= wentLive,
    ).toBe(false);
  });
});
