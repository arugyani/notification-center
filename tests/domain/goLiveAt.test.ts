import { goLiveAt } from "@/domain/goLiveAt";

const occurredAt = new Date("2026-08-01T00:00:00Z");

describe("goLiveAt", () => {
  it("appears immediately when no delay is set", () => {
    expect(goLiveAt({ eventType: "enrolled", occurredAt })).toEqual(occurredAt);
  });

  it("appears N days after the event when a delay is set", () => {
    expect(
      goLiveAt({ eventType: "enrolled", occurredAt, delayDays: 5 }),
    ).toEqual(new Date("2026-08-06T00:00:00Z"));
  });

  it("audiobook pre-enrolls go live at the publication date, ignoring the delay", () => {
    const publication = new Date("2026-12-25T00:00:00Z");
    expect(
      goLiveAt({
        eventType: "preenroll_audiobook",
        occurredAt,
        delayDays: 5,
        audiobookPublicationDate: publication,
      }),
    ).toEqual(publication);
  });

  it("rejects an audiobook pre-enroll without a publication date", () => {
    expect(() =>
      goLiveAt({ eventType: "preenroll_audiobook", occurredAt }),
    ).toThrow();
  });
});
