
import Fuse from "fuse.js";
import type { Company, SearchResult } from "../types/company";
import { normalizeCIN, normalizeName } from "./normalize";

const FUZZY_THRESHOLD = 0.55;

export function searchCompanies(
  companies: Company[],
  input: string
): SearchResult[] {
  const query = input.trim();

  if (!query) return [];

  const normalizedCIN = normalizeCIN(query);
  const normalizedName = normalizeName(query);

  const results = new Map<string, SearchResult>();

  function addResult(
    company: Company,
    score: number,
    matchType: string,
    matchedFormerName = false
  ) {
    const existing = results.get(company.company_number);

    if (!existing || score > existing.score) {
      results.set(company.company_number, {
        company,
        score,
        matchType,
        matchedFormerName
      });
    }
  }

  // 1. Exact and partial CIN matching
  for (const company of companies) {
    const cin = company.normalizedCIN;

    if (cin === normalizedCIN) {
      addResult(company, 1000, "Exact CIN");
    } else if (cin.includes(normalizedCIN)) {
      addResult(company, 950, "Partial CIN");
    }
  }

  // 2. Exact normalized name matching
  for (const company of companies) {
    if (company.normalizedName === normalizedName) {
      addResult(company, 900, "Exact company name");
    }

    if (
      company.normalizedOldName &&
      company.normalizedOldName === normalizedName
    ) {
      addResult(
        company,
        890,
        "Exact former name",
        true
      );
    }
  }

  // 3. Prefix matching
  for (const company of companies) {
    if (
      company.normalizedName.startsWith(normalizedName)
    ) {
      addResult(company, 850, "Name prefix");
    }

    if (
      company.normalizedOldName &&
      company.normalizedOldName.startsWith(normalizedName)
    ) {
      addResult(
        company,
        840,
        "Former name prefix",
        true
      );
    }
  }

  // 4. Fuzzy matching on CURRENT and FORMER names
  const fuse = new Fuse(companies, {
    keys: [
      {
        name: "normalizedName",
        weight: 0.5
      },
      {
        name: "normalizedOldName",
        weight: 0.5
      }
    ],
    includeScore: true,
    threshold: FUZZY_THRESHOLD,
    ignoreLocation: true,
    minMatchCharLength: 2
  });

  const fuzzyResults = fuse.search(normalizedName);

  for (const result of fuzzyResults) {
    const company = result.item;
    const fuseScore = result.score ?? 1;

    // Lower Fuse score means a better match.
    // Fuzzy matches receive 700 down to 500.
    const score = 700 - fuseScore * 200;

    const matchedFormerName =
      Boolean(company.normalizedOldName) &&
      company.normalizedOldName.includes(normalizedName) === false &&
      company.normalizedName !== normalizedName &&
      getFormerNameMatch(
        company,
        normalizedName
      );

    addResult(
      company,
      score,
      matchedFormerName
        ? "Fuzzy former name"
        : "Fuzzy company name",
      matchedFormerName
    );
  }

  return Array.from(results.values()).sort((a, b) => {
    return (
      b.score - a.score ||
      a.company.name.localeCompare(b.company.name)
    );
  });
}

function getFormerNameMatch(
  company: Company,
  query: string
): boolean {
  if (!company.normalizedOldName) return false;

  const formerFuse = new Fuse(
    [{ name: company.normalizedOldName }],
    {
      keys: ["name"],
      threshold: FUZZY_THRESHOLD,
      includeScore: true,
      ignoreLocation: true
    }
  );

  return formerFuse.search(query).length > 0;
}