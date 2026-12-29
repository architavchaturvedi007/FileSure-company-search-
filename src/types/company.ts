
export interface Company {
  company_number: string;
  name: string;
  old_name: string;
  state: string;
  incorporated: string;
  status: string;
  paid_up_capital_inr: number;

  // Search-only fields
  normalizedCIN: string;
  normalizedName: string;
  normalizedOldName: string;
}

export interface CSVCompany {
  company_number: string;
  name: string;
  old_name: string;
  state: string;
  incorporated: string;
  status: string;
  paid_up_capital_inr: string | number;
}

export interface SearchResult {
  company: Company;
  score: number;
  matchType: string;
  matchedFormerName: boolean;
}