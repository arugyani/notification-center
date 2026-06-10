import { db } from "@/db/connection";
import type { Account, FilterCriteria } from "@/domain/filterMatch";

// Same rules as accountMatchesFilter, as SQL. Unset filters match everyone.
export async function findMatching(
  criteria: FilterCriteria,
): Promise<Account[]> {
  let query = db.selectFrom("accounts").selectAll();

  if (criteria.countries?.length)
    query = query.where("country", "in", criteria.countries);
  if (criteria.policies?.length)
    query = query.where("policy", "in", criteria.policies);
  if (criteria.statuses?.length)
    query = query.where("relationship_status", "in", criteria.statuses);
  if (criteria.creditsMin != null)
    query = query.where("credits", ">=", criteria.creditsMin);
  if (criteria.creditsMax != null)
    query = query.where("credits", "<=", criteria.creditsMax);

  const rows = await query.execute();
  return rows.map((r) => ({
    id: r.id,
    country: r.country,
    policy: r.policy,
    relationshipStatus: r.relationship_status,
    credits: r.credits,
  }));
}
