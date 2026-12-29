
export function normalizeCIN(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,'"()\-_/\\]/g, " ")
    .replace(/\bpvt\b/g, "private")
    .replace(/\bltd\b/g, "limited")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeFormerName(value: string): string {
  if (!value || !value.trim()) {
    return "";
  }

  return normalizeName(value);
}

export function createSearchFields(company: {
  company_number: string;
  name: string;
  old_name: string;
}) {
  return {
    normalizedCIN: normalizeCIN(company.company_number),
    normalizedName: normalizeName(company.name),
    normalizedOldName: normalizeFormerName(company.old_name)
  };
}