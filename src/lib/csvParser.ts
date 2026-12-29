
import Papa from "papaparse";

import type {
  Company,
  CSVCompany
} from "../types/company";

import { createSearchFields } from "./normalize";

const REQUIRED_COLUMNS = [
  "company_number",
  "name",
  "old_name",
  "state",
  "incorporated",
  "status",
  "paid_up_capital_inr"
];

export async function loadCompanies(): Promise<Company[]> {
  const response = await fetch("/data/companies.csv");

  if (!response.ok) {
    throw new Error("Unable to load companies.csv");
  }

  const csv = await response.text();

  const result = Papa.parse<CSVCompany>(csv, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim()
  });

  if (result.errors.length > 0) {
    console.warn("CSV parsing warnings:", result.errors);
  }

  const headers = result.meta.fields ?? [];

  const missingColumns = REQUIRED_COLUMNS.filter(
    column => !headers.includes(column)
  );

  if (missingColumns.length > 0) {
    throw new Error(
      `Missing CSV columns: ${missingColumns.join(", ")}`
    );
  }

  const companies: Company[] = [];

  for (const row of result.data) {
    const companyNumber = String(
      row.company_number ?? ""
    ).trim();

    const name = String(row.name ?? "").trim();

    const oldName = String(
      row.old_name ?? ""
    ).trim();

    const capital = Number(
      String(row.paid_up_capital_inr ?? "")
        .replace(/,/g, "")
        .trim()
    );

    if (!companyNumber || !name) continue;

    if (!Number.isFinite(capital)) {
      console.warn(
        `Invalid capital for ${companyNumber}`
      );
      continue;
    }

    const base = {
      company_number: companyNumber,
      name,
      old_name: oldName,
      state: String(row.state ?? "").trim(),
      incorporated: String(row.incorporated ?? "").trim(),
      status: String(row.status ?? "").trim(),
      paid_up_capital_inr: capital
    };

    companies.push({
      ...base,
      ...createSearchFields(base)
    });
  }

  return companies;
}