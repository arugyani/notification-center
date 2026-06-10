export interface Account {
  id: number;
  country: string;
  policy: string;
  relationshipStatus: string;
  credits: number;
}

export interface FilterCriteria {
  countries?: string[];
  policies?: string[];
  statuses?: string[];
  creditsMin?: number;
  creditsMax?: number;
}

export function accountMatchesFilter(a: Account, f: FilterCriteria): boolean {
  if (f.countries?.length && !f.countries.includes(a.country)) return false;
  if (f.policies?.length && !f.policies.includes(a.policy)) return false;
  if (f.statuses?.length && !f.statuses.includes(a.relationshipStatus))
    return false;
  if (f.creditsMin != null && a.credits < f.creditsMin) return false;
  if (f.creditsMax != null && a.credits > f.creditsMax) return false;
  return true;
}
