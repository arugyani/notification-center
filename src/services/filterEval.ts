import { monthKey } from "@/domain/dedupKey";
import { findMatching } from "@/repos/accountRepo";
import { listActiveFilterDefs } from "@/repos/definitionRepo";
import { insertIgnoringDuplicates } from "@/repos/instanceRepo";

// The filter-eligibility pass. For every active filter definition, find the
// accounts that match its criteria and create this month's instances.
//
// Safe to run as often as you like: every instance this month carries the same
// "YYYY-MM" dedup key, so a re-run inserts nothing new — and an account that
// becomes eligible mid-month gets picked up by the next run (spec: "if at any
// point while a notification is active, an account meets all filter criteria,
// we should send it to them").
export async function runFilterEval(now: Date) {
  const defs = await listActiveFilterDefs();
  const dedupKey = monthKey(now);

  let instancesCreated = 0;
  for (const def of defs) {
    const accounts = await findMatching(def.criteria);
    instancesCreated += await insertIgnoringDuplicates(
      accounts.map((account) => ({
        definitionId: def.id,
        accountId: account.id,
        wentLiveAt: now,
        dedupKey,
      })),
    );
  }

  return { definitionsEvaluated: defs.length, instancesCreated };
}
