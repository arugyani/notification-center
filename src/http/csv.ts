import { DomainRuleError } from "@/services/errors";

// The upload is one account id per line, with an optional header row.
// No csv library: there's nothing to quote or escape in a list of integers.
export function parseAccountIdsCsv(buf: Buffer): number[] {
  const lines = buf
    .toString("utf8")
    .replace(/^\uFEFF/, "") // Excel exports start with a BOM
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) throw new DomainRuleError("csv file is empty");

  const body = /^\d+$/.test(lines[0]) ? lines : lines.slice(1);
  return body.map((line, i) => {
    if (!/^\d+$/.test(line)) {
      throw new DomainRuleError(
        `csv line ${i + 1}: "${line}" is not an account id`,
      );
    }
    return Number(line);
  });
}
