import { accountMatchesFilter, type Account } from "@/domain/filterMatch";

const acct: Account = {
  id: 4,
  country: "US",
  policy: "Annual",
  relationshipStatus: "BFF",
  credits: 5,
};

describe("accountMatchesFilter", () => {
  it("matches everyone when no filters are set", () => {
    expect(accountMatchesFilter(acct, {})).toBe(true);
  });

  it("rejects an account outside the selected countries", () => {
    expect(accountMatchesFilter(acct, { countries: ["CA"] })).toBe(false);
  });

  it("matches when the account is in any selected value", () => {
    expect(accountMatchesFilter(acct, { countries: ["US", "CA"] })).toBe(true);
  });

  it("requires every set filter to match", () => {
    expect(
      accountMatchesFilter(acct, { countries: ["US"], policies: ["Monthly"] }),
    ).toBe(false);
  });

  it("checks credit bounds independently", () => {
    expect(accountMatchesFilter(acct, { creditsMin: 1 })).toBe(true);
    expect(accountMatchesFilter(acct, { creditsMax: 3 })).toBe(false);
    expect(accountMatchesFilter(acct, { creditsMin: 1, creditsMax: 5 })).toBe(
      true,
    );
  });

  it("treats a zero minimum as a real bound, not as unset", () => {
    expect(
      accountMatchesFilter({ ...acct, credits: 0 }, { creditsMin: 0 }),
    ).toBe(true);
  });
});
