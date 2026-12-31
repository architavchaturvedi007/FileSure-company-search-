> Exported with **GPTAha Free**. [Remove watermark & unlock unlimited exports →](https://www.gptaha.com/pricing?utm_source=export_watermark)

# Design static company search


**User:**

> I'm building a client-side fuzzy company search web page over a 600-row CSV for FileSure (audience: CAs, lawyers, business owners).
>
> Columns and sample rows:
>
> Code snippet
> ```
> company_number,name,old_name,state,incorporated,status,paid_up_capital_inr
> U63241UP2023PTC100000,Chandika Textiles Private Limited,,Uttar Pradesh,2023-07-22,Strike Off,14200000
> U26441RJ1988PLC100137,Bluepeak Infra India Limited,,Rajasthan,1988-03-18,Active,1500000
> U63583TN2003PTC100274,Kaveriya Trading India Private Limited,,Tamil Nadu,2003-11-25,Strike Off,10200000
> U91543WB1991PTC100411,Quillon Agro India Private Limited,Everline Foods Pvt Ltd,West Bengal,1991-10-04,Active,47400000
> U77625KA1992PTC100548,Parvatiya Trading Private Limited,,Karnataka,1992-08-08,Active,46700000
> U16488TG1997PTC100685,Manthan Logistics Private Limited,Harbourly Electricals Private Limited,Telangana,1997-10-23,Active,42900000
>
> ```
>
> Please design the **simplest possible static web architecture** (no backend needed for 600 rows) — e.g., Vite + React + TypeScript + Tailwind + client-side search (Fuse.js or custom weighted scorer).
>
> Before writing code, give me:
>
> 1. Exact folder structure and how the CSV is loaded/parsed cleanly.
> 2. Normalization pipeline for `company_number`, `name`, and `old_name` (handling `Pvt`/`Ltd`/`Private`/`Limited`/`India` and empty `old_name`).
> 3. Ranking hierarchy (exact CIN > partial CIN > exact/normalized name or old_name > prefix > fuzzy typo match).
> 4. UI design plan: how each card differentiates near-twins (status badge, state, incorporation date, formatted INR paid-up capital, and a "Matched former name" indicator).
> 5. How you'll handle empty input, no-match (especially when State/Status filters hide a valid match), very long input, and mobile layout.

---

**Assistant:**

For FileSure, I'd recommend **Vite + React + TypeScript + Tailwind CSS + PapaParse + Fuse.js**.

The important thing is to keep this extremely simple. With only 600 company records, you don't need a backend, database, API, server-side search, or complicated infrastructure.

Everything can run directly in the user's browser.

# 1. Recommended architecture

<box border radius="lg" padding={3} gap={3}>
  <row align="center" gap={2}>
    <icon name="monitor" size="xl"/>
    **User's browser**
    <badge color="success">Client-side</badge>
  </row>
  <box background="surface-secondary" radius="md" padding={3} align="center">
    **React + TypeScript UI**

    Search bar · Filters · Results · Company cards
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" size="lg"/>
  </box>
  <box background="surface-secondary" radius="md" padding={3} align="center">
    **Search and ranking engine**

    Normalization · Exact matching · Fuse.js · Ranking
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" size="lg"/>
  </box>
  <box background="surface-secondary" radius="md" padding={3} align="center">
    **PapaParse**

    CSV parsing · Data validation · Type conversion
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" size="lg"/>
  </box>
  <box border radius="md" padding={3} align="center">
    <icon name="file-spreadsheet" size="xl"/>
    **companies.csv**

    600 company records
  </box>
  <caption textAlign="center">No database or backend server required.</caption>
</box>

### Technology stack

| Technology | Purpose |
|---|---|
| Vite | Project setup and development |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| PapaParse | Reading CSV |
| Fuse.js | Fuzzy name matching |
| Lucide React | Icons |

**Why Fuse.js?**

It handles spelling mistakes, approximate matches and variations in company names. However, I wouldn't let Fuse.js control the entire ranking system.

I'd implement a small custom ranking layer around it so exact company-number matches always appear above fuzzy matches.

### Exact folder structure

```text
filesure-company-search/
│
├── public/
│   └── data/
│       └── companies.csv
│
├── src/
│   ├── components/
│   │   ├── SearchBar.tsx
│   │   ├── FilterPanel.tsx
│   │   ├── CompanyCard.tsx
│   │   ├── ResultsList.tsx
│   │   ├── StatusBadge.tsx
│   │   └── EmptyState.tsx
│   │
│   ├── hooks/
│   │   ├── useCompanies.ts
│   │   └── useCompanySearch.ts
│   │
│   ├── lib/
│   │   ├── csvParser.ts
│   │   ├── normalize.ts
│   │   ├── search.ts
│   │   └── ranking.ts
│   │
│   ├── types/
│   │   └── company.ts
│   │
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
│
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

### How the CSV is loaded

I'd keep the CSV inside `public/data/`.

This makes it straightforward to replace the dataset without changing application code.

The loading process:

1. React starts.
2. `useCompanies.ts` fetches `/data/companies.csv`.
3. PapaParse converts CSV rows into JavaScript objects.
4. `csvParser.ts` validates the columns and converts values.
5. The resulting company array is stored in React state.
6. The search engine uses that array.

Example data structure:

```typescript
export interface Company {
  company_number: string;
  name: string;
  old_name: string;
  state: string;
  incorporated: string;
  status: string;
  paid_up_capital_inr: number;
}
```

Example CSV parsing:

```typescript
import Papa from "papaparse";

export async function loadCompanies() {
  const response = await fetch("/data/companies.csv");

  if (!response.ok) {
    throw new Error("Could not load company data");
  }

  const csv = await response.text();

  const result = Papa.parse(csv, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim()
  });

  return result.data;
}
```

In the actual implementation, I'd also validate required fields, reject malformed records and convert capital into numbers.

---

# 2. Normalization pipeline

This is one of the most important parts of the project.

Imagine someone searches:

- Quillon Agro India Limited
- Quillon Agro India Ltd
- Quillon Agro India Pvt Ltd
- Quillon Agro India

These should ideally find the same company.

We need to normalize company names before comparing them.

### A. Company number normalization

Example:

```text
U63241UP2023PTC100000
u63241up2023ptc100000
U63241 UP 2023 PTC 100000
```

All three should become:

```text
U63241UP2023PTC100000
```

Rules:

1. Convert to uppercase.
2. Remove spaces.
3. Remove hyphens and other formatting separators.
4. Retain only alphanumeric characters.
5. Never remove meaningful CIN characters.

**Important:** Don't apply company-name normalization rules to CINs. A CIN is an identifier, not ordinary text.

### B. Company name normalization

I'd use this pipeline:

<box border radius="lg" padding={3} gap={2}>
  <text color="secondary" size="xs" weight="medium">ORIGINAL INPUT</text>
  **Quillon Agro India Pvt. Ltd.**
  <box align="center">
    <icon name="arrow-down" color="secondary"/>
  </box>
  <text color="secondary" size="xs" weight="medium">STEP 1 · LOWERCASE</text>
  `quillon agro india pvt. ltd.`
  <box align="center">
    <icon name="arrow-down" color="secondary"/>
  </box>
  <text color="secondary" size="xs" weight="medium">STEP 2 · REMOVE PUNCTUATION</text>
  `quillon agro india pvt ltd`
  <box align="center">
    <icon name="arrow-down" color="secondary"/>
  </box>
  <text color="secondary" size="xs" weight="medium">STEP 3 · STANDARDIZE SUFFIXES</text>
  `quillon agro india private limited`
  <box align="center">
    <icon name="arrow-down" color="secondary"/>
  </box>
  <text color="secondary" size="xs" weight="medium">STEP 4 · COLLAPSE SPACES</text>
  <box background="surface" radius="md" padding={2}>
    **quillon agro india private limited**
  </box>
</box>

Recommended rules:

| Input variation | Normalized form |
|---|---|
| Pvt | Private |
| Pvt. | Private |
| Ltd | Limited |
| Ltd. | Limited |
| Private Ltd | Private Limited |
| Pvt Limited | Private Limited |
| Extra spaces | Single space |
| Uppercase/lowercase | Lowercase |

### What about "India"?

I'd preserve `India` in the main normalized name.

For example:

```text
Quillon Agro India Limited
Quillon Agro Limited
```

These shouldn't automatically be considered identical.

You can create an additional, less strict comparison key that ignores optional generic tokens such as `India`, but this should only produce a lower-confidence match.

Otherwise, two different legal entities could accidentally receive the same ranking.

### C. Handling old_name

This needs special attention.

For the following record:

```text
name: Quillon Agro India Private Limited
old_name: Everline Foods Pvt Ltd
```

Maintain two independent normalized fields:

```typescript
{
  normalizedName:
    "quillon agro india private limited",

  normalizedOldName:
    "everline foods private limited"
}
```

If `old_name` is empty:

```typescript
normalizedOldName: ""
```

Don't replace it with the current company name.

That distinction is important because the interface should only display a former-name match when an actual former name exists.

---

# 3. Search ranking hierarchy

I'd use a strict ranking hierarchy rather than relying entirely on a fuzzy matching score.

The search should prioritize identifiers first, legal names second and approximate matches last.

### Proposed ranking

<box border radius="lg" padding={3} gap={3}>
  <row align="center" justify="between">
    **1. Exact CIN**
    <badge color="success">Highest</badge>
  </row>
  <title size="xl" color="success">1000</title>
  Exact company number match.
  <divider color="subtle"/>
  **2. Partial CIN**

  <title size="xl">900</title>
  Search matches the beginning or a continuous section of the CIN.
  <divider color="subtle"/>
  **3. Exact normalized name**

  <title size="xl">850</title>
  Exact match against the current company name.
  <divider color="subtle"/>
  **4. Exact former name**

  <title size="xl">800</title>
  Exact match against `old_name`.
  <divider color="subtle"/>
  **5. Name prefix match**

  <title size="xl">700</title>
  Search begins with the company name or former name.
  <divider color="subtle"/>
  **6. Fuzzy name match**

  <title size="xl">400–699</title>
  Approximate matches, spelling errors and partial similarities.
</box>

These are suggested internal priority scores, not calibrated confidence percentages.

### Example

Suppose the user searches:

`Everline Foods`

The result should be:

<box border radius="lg" padding={3} gap={2}>
  <row align="center" justify="between">
    **Quillon Agro India Private Limited**
    <badge color="success">Active</badge>
  </row>
  <row align="center" gap={2}>
    <icon name="history" color="success" size="sm"/>
    <text color="success" weight="medium" size="sm">Matched former name: Everline Foods Pvt Ltd</text>
  </row>
  <text color="secondary" size="xs">West Bengal · Incorporated 18 Oct 1991</text>
  <text color="secondary" size="xs">CIN: U91543WB1991PTC100411</text>
</box>

The company is returned even though its current legal name is completely different.

### My recommendation for the search engine

Use a two-stage approach:

**Stage 1: Deterministic matching**

Check:

- Exact CIN
- Partial CIN
- Exact normalized current name
- Exact normalized former name
- Prefix matching

**Stage 2: Fuzzy matching**

Use Fuse.js for:

- Typographical mistakes
- Missing characters
- Slightly incorrect spelling
- Approximate company-name searches

I'd use separate Fuse.js indexes for current names and former names, or a combined index with explicit match-source tracking.

This allows you to identify whether the result matched the current name or former name.

Also, don't let a fuzzy match outrank an exact identifier match.

---

# 4. UI design plan

For FileSure, I'd use a clean, professional interface rather than something resembling a generic search engine.

The target audience includes CAs, lawyers and business owners, so clarity and identifying the correct legal entity are more important than decorative elements.

### Overall interface

<box border radius="xl" clip gap={0}>
  <box background="#14243A" theme="dark" padding={3} gap={2}>
    <row align="center" gap={2}>
      <box background="#FFFFFF" radius="md" size="32px" align="center" justify="center">
        <icon name="file-check" color="#14243A" size="lg"/>
      </box>
      <title color="#FFFFFF" size="xl">FileSure</title>
      <spacer/>
      <text color="#C5D2E0" size="xs">Company Search</text>
    </row>
    <title color="#FFFFFF" size="2xl">Find a company.</title>
    <text color="#C5D2E0" size="sm">Search by company name, former name or CIN.</text>
    <box background="#FFFFFF" radius="lg" padding={2} gap={2}>
      <row align="center" gap={2}>
        <icon name="search" color="#536477"/>
        <text color="#263548">Quillon Agro India</text>
      </row>
      <divider color="#DCE2E9"/>
      <text color="#536477" size="xs">Search companies...</text>
    </box>
  </box>
  <box background="surface" padding={3} gap={3}>
    <row align="center" justify="between">
      **Search results**
      <badge color="info">1 result</badge>
    </row>
    <row gap={2}>
      <box flex="1" border radius="md" padding={2}>
        <text size="xs" color="secondary">State</text>
        **All states**
      </box>
      <box flex="1" border radius="md" padding={2}>
        <text size="xs" color="secondary">Status</text>
        **All statuses**
      </box>
    </row>
    <box border radius="lg" padding={3} gap={2}>
      <row align="center" justify="between">
        **Quillon Agro India Private Limited**
        <badge color="success">Active</badge>
      </row>
      <row align="center" gap={1}>
        <icon name="history" color="success" size="xs"/>
        <text color="success" size="xs" weight="medium">Matched former name</text>
      </row>
      <text size="xs" color="secondary">Everline Foods Pvt Ltd</text>
      <divider color="subtle"/>
      <text size="xs" color="secondary">CIN</text>
      <text size="sm" weight="medium">U91543WB1991PTC100411</text>
      <grid columns={2} gap={2}>
        <grid-item>
          <text size="xs" color="secondary">State</text>
          **West Bengal**
        </grid-item>
        <grid-item>
          <text size="xs" color="secondary">Incorporated</text>
          **18 Oct 1991**
        </grid-item>
        <grid-item span={2}>
          <text size="xs" color="secondary">Paid-up capital</text>
          **₹4,74,00,000**
        </grid-item>
      </grid>
    </box>
  </box>
</box>
<caption>Illustrative interface concept, using the supplied sample company record.</caption>

### What every company card should display

| Field | Display |
|---|---|
| Company name | Most prominent text |
| Status | Green Active / Red Strike Off badge |
| CIN | Clearly visible, copyable |
| State | Full state name |
| Incorporated | Readable date |
| Paid-up capital | Indian currency format |
| Former name | Only when matched or available |

### Differentiating near-twins

Imagine two companies have similar names:

- Parvatiya Trading Private Limited
- Parvatiya Trading India Private Limited

Don't make the user rely on the company name alone.

Display the following information prominently:

1. Full legal company name.
2. CIN.
3. State.
4. Incorporation date.
5. Company status.
6. Paid-up capital.

This makes it easier to distinguish similar entities.

### Paid-up capital formatting

Use JavaScript's `Intl.NumberFormat`:

```typescript
const formatINR = (amount: number) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);
};
```

Example:

```text
14200000 → ₹1,42,00,000
1500000  → ₹15,00,000
47400000 → ₹4,74,00,000
```

### Former-name indicator

This is particularly important for FileSure.

When someone searches using an old company name, display a visible indicator:

<row align="center" gap={2}>
  <badge color="success">Former name match</badge>
  <text color="secondary" size="xs">Matched: Everline Foods Pvt Ltd</text>
</row>

When the current company name matches, don't show this indicator.

This prevents confusion between current and former legal names.

---

# 5. Edge cases and search behaviour

This is where I'd spend extra attention because professional users need predictable search behaviour.

### A. Empty input

When the search bar is empty:

- Don't run fuzzy matching against all 600 records.
- Show a simple prompt: "Enter a company name or CIN to begin."
- Optionally show the total dataset size: 600 companies.
- Keep the state and status filters available if you want browsing functionality.

Don't display 600 cards immediately. That would make the interface unnecessarily cluttered.

### B. No matching results

Display:

<box border radius="lg" padding={4} align="center" gap={2}>
  <icon name="search-x" size="2xl" color="secondary"/>
  **No matching companies found**
  <text color="secondary" textAlign="center" size="sm">Try another spelling or check the company number.</text>
  <button color="secondary" variant="outline" size="md" disabled>Clear search and filters</button>
  <caption>Illustrative empty state; the actual button should be functional.</caption>
</box>

But there's an additional issue worth solving.

### C. Filters hiding valid matches

Suppose someone searches:

`Quillon Agro`

The company exists, but the user has selected:

```text
State: Maharashtra
Status: Strike Off
```

The actual company is in West Bengal and has Active status.

Simply displaying "No companies found" would be misleading.

**My recommended solution:**

Run search and filtering as separate operations.

```text
CSV DATA
   ↓
SEARCH ALL COMPANIES
   ↓
RANK MATCHES
   ↓
APPLY STATE AND STATUS FILTERS
   ↓
DISPLAY RESULTS
```

If the search produces matches but filters remove all of them, display:

<box border radius="lg" padding={3} gap={2}>
  <row align="center" gap={2}>
    <icon name="filter-x" color="warning" size="lg"/>
    **Filters are hiding your results**
  </row>
  Your search found 1 matching company, but your selected filters excluded it.

  <text color="secondary" size="xs">Try clearing your State or Status filters.</text>
  <button block color="secondary" variant="outline" disabled>Clear filters</button>
  <caption>The actual implementation should make this button functional.</caption>
</box>

This is a much better experience for legal and business users.

### D. Very long input

Someone might accidentally paste a paragraph into the search field.

I'd recommend:

- Trim leading and trailing spaces.
- Set a reasonable input limit, such as 200 characters.
- Don't execute searches on empty or whitespace-only input.
- Debounce search by approximately 150–200 ms.
- Don't crash or freeze when unusual characters are entered.

For 600 rows, performance should be excellent without Web Workers.

### E. Mobile layout

Use a mobile-first responsive design.

**Desktop:**
- Search bar at the top.
- Filters in a horizontal row or left sidebar.
- Results in a vertical card layout.
- More information visible without opening cards.

**Mobile:**
- Full-width search bar.
- Filters inside a collapsible section.
- One company card per row.
- CIN should wrap or have a copy button.
- Capital and incorporation details should use a two-column grid where space permits.

Avoid horizontal scrolling.

---

# 6. Final implementation recommendations

Here's the simplest implementation order I'd follow.

| Step | Task | Priority |
|---|---|---|
| 1 | Create Vite React TypeScript project | Essential |
| 2 | Install Tailwind and dependencies | Essential |
| 3 | Load and parse CSV | Essential |
| 4 | Implement normalization | Essential |
| 5 | Implement deterministic ranking | Essential |
| 6 | Add Fuse.js fuzzy matching | Essential |
| 7 | Build company cards | Essential |
| 8 | Add State and Status filters | Essential |
| 9 | Implement empty and error states | Essential |
| 10 | Responsive styling | Essential |

### Project setup commands

When you're ready to build:

```bash
npm create vite@latest filesure-company-search -- --template react-ts

cd filesure-company-search

npm install

npm install papaparse fuse.js lucide-react

npm install -D @types/papaparse tailwindcss @tailwindcss/vite
```

### A few important decisions before implementation

I'd also establish these rules:

1. **No backend:** All 600 records stay in the browser.
2. **No external API calls:** Search doesn't depend on internet connectivity after the application and CSV have loaded.
3. **No automatic legal-name assumptions:** Similar names are not necessarily the same company.
4. **Preserve original CSV values:** Normalized fields are additional search fields, not replacements for the original data.
5. **Search current and former names:** Both should be searchable.
6. **Exact CIN always wins:** Never allow a fuzzy company-name match to outrank an exact CIN match.
7. **Clear filter feedback:** Distinguish genuinely missing companies from companies hidden by filters.

One final consideration: because the audience includes CAs and lawyers, label the capital field as **Paid-up Capital (as provided in dataset)** and avoid presenting the search results as independently verified or live MCA records. A static CSV only reflects the information contained in that particular dataset.

**My overall recommendation:** Build this as a single-page React application with a separate normalization and ranking engine. Keep the UI, CSV handling and search logic independent of each other. For 600 records, this is more than sufficient, easy to maintain and straightforward to deploy as a static website through Vercel, Netlify or GitHub Pages.

---

**User:**

Good plan overall, with two changes before we write code:

1. **Don't over-rank by ignoring Fuse.js typos on `old_name`**, and make sure a **partial CIN** match (like the last 6 digits `100411` or `WB1991`) works cleanly alongside exact CIN.
2. **Keep the UI dead simple for CAs/lawyers:** show **incorporated date**, **state**, **status badge**, **CIN (copyable)**, and **paid-up capital** in Indian format (`₹4.74 Cr` / `₹4,74,00,000`). Also, on the empty state, give 3 clickable **example search chips** (one typo, one former name like `Everline Foods`, one CIN snippet) so a first-time visitor can test the search in one click.

Now generate the **complete, runnable code** for the project files one by one: `package.json`, `src/types/company.ts`, `src/lib/normalize.ts`, `src/lib/ranking.ts`, `src/lib/csvParser.ts`, and `src/App.tsx` (with components).

---

**Assistant:**

We'll make those two changes. The revised implementation will use **Fuse.js for both current and former company names**, including typo matching on `old_name`. CIN searches will work independently of name searches, including snippets from the middle or end of a CIN.

I'm also simplifying the interface: no dashboard, no unnecessary navigation, no complicated company profiles. Just a search bar, two filters and clean company result cards.

## 1. Final project structure

```text
filesure-company-search/
│
├── public/
│   └── data/
│       └── companies.csv
│
├── src/
│   ├── types/
│   │   └── company.ts
│   │
│   ├── lib/
│   │   ├── normalize.ts
│   │   ├── ranking.ts
│   │   └── csvParser.ts
│   │
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
│
├── index.html
├── package.json
├── vite.config.ts
└── tsconfig.json
```

The additional `main.tsx`, `index.css`, `index.html` and `vite.config.ts` files are included because the six requested files alone aren't enough to run a fresh Vite application.

# 2. `package.json`

This defines the project dependencies and commands.

<CodeBlock language="json" editable>
{
  "name": "filesure-company-search",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@vitejs/plugin-react": "^5.0.0",
    "fuse.js": "^7.1.0",
    "lucide-react": "^0.468.0",
    "papaparse": "^5.5.3",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.0.0",
    "@types/papaparse": "^5.3.16",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "tailwindcss": "^4.0.0",
    "typescript": "~5.7.2",
    "vite": "^6.0.0"
  }
}
</CodeBlock>

# 3. `src/types/company.ts`

This defines the structure of each company record.

We also add normalized fields separately so that the original CSV information remains unchanged.

<CodeBlock language="typescript" editable>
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
</CodeBlock>

# 4. `src/lib/normalize.ts`

This file handles all normalization.

It takes care of:

- Uppercase/lowercase differences.
- Spaces and punctuation.
- Pvt / Private.
- Ltd / Limited.
- CIN formatting.
- Empty former names.
- Preserving the word India.

<CodeBlock language="typescript" editable>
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
</CodeBlock>

**One important detail:** `normalizeName()` doesn't remove `India`, because doing so could make two legally different companies appear identical.

# 5. `src/lib/ranking.ts`

This is the main search engine.

It uses:

1. Exact CIN.
2. Partial CIN.
3. Exact current company name.
4. Exact former company name.
5. Current/former name prefix.
6. Fuse.js fuzzy matching on both names.

Partial CIN matching uses substring matching, not just prefix matching. So `100411`, `WB1991` and `U91543WB` can all work.

Fuse.js also indexes former names independently, so a typo in `Everline Foods` can still find Quillon Agro.

<CodeBlock language="typescript" editable>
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
</CodeBlock>

**Ranking note:** The score is an ordering priority, not a probability. Exact and partial CIN results always outrank name results. Current and former names both receive fuzzy matching.

# 6. `src/lib/csvParser.ts`

This handles reading and validating the CSV.

It also converts paid-up capital into a number and attaches the normalized search fields.

<CodeBlock language="typescript" editable>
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
</CodeBlock>

# 7. `src/App.tsx`

This is the main application and contains the UI components.

It includes:

- CSV loading.
- Search input.
- State filter.
- Status filter.
- Ranked results.
- Copyable CIN.
- Indian currency formatting.
- Incorporated date formatting.
- Former-name match indicator.
- Three clickable example searches.
- Loading, error and empty states.
- Mobile-responsive layout.

<CodeBlock language="tsx" editable>
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Copy,
  Check,
  Building2,
  MapPin,
  CalendarDays,
  IndianRupee,
  Filter,
  X,
  History,
  AlertCircle,
  SearchX
} from "lucide-react";

import type { Company, SearchResult } from "./types/company";
import { loadCompanies } from "./lib/csvParser";
import { searchCompanies } from "./lib/ranking";

import "./index.css";

// --------------------------------------------------
// Currency formatting
// --------------------------------------------------

function formatCapital(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }

  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);
}

function formatFullCapital(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);
}

// --------------------------------------------------
// Date formatting
// --------------------------------------------------

function formatDate(date: string): string {
  if (!date) return "Not available";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

// --------------------------------------------------
// Status badge
// --------------------------------------------------

function StatusBadge({ status }: { status: string }) {
  const active = status.toLowerCase() === "active";

  return (
    <span
      className={`status-badge ${
        active ? "status-active" : "status-inactive"
      }`}
    >
      {status || "Unknown"}
    </span>
  );
}

// --------------------------------------------------
// Copyable CIN
// --------------------------------------------------

function CopyCIN({ cin }: { cin: string }) {
  const [copied, setCopied] = useState(false);

  async function copyCIN() {
    try {
      await navigator.clipboard.writeText(cin);
      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copyCIN}
      className="copy-button"
      title="Copy company number"
      aria-label="Copy company number"
    >
      {copied ? (
        <Check size={15} />
      ) : (
        <Copy size={15} />
      )}

      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

// --------------------------------------------------
// Company card
// --------------------------------------------------

function CompanyCard({
  result
}: {
  result: SearchResult;
}) {
  const company = result.company;

  return (
    <article className="company-card">

      <div className="company-heading">

        <div className="company-title">
          <h2>{company.name}</h2>

          {result.matchedFormerName && (
            <div className="former-name">
              <History size={14} />

              <span>
                Matched former name:
                {" "}{company.old_name}
              </span>
            </div>
          )}
        </div>

        <StatusBadge status={company.status} />

      </div>

      <div className="cin-section">
        <span className="field-label">
          Company Identification Number
        </span>

        <div className="cin-row">
          <span className="cin-value">
            {company.company_number}
          </span>

          <CopyCIN cin={company.company_number} />
        </div>
      </div>

      <div className="company-details">

        <div className="detail-item">
          <CalendarDays size={17} />

          <div>
            <span className="field-label">
              Incorporated
            </span>

            <strong>
              {formatDate(company.incorporated)}
            </strong>
          </div>
        </div>

        <div className="detail-item">
          <MapPin size={17} />

          <div>
            <span className="field-label">
              State
            </span>

            <strong>{company.state || "Not available"}</strong>
          </div>
        </div>

        <div className="detail-item capital-item">
          <IndianRupee size={17} />

          <div>
            <span className="field-label">
              Paid-up capital
            </span>

            <strong title={formatFullCapital(
              company.paid_up_capital_inr
            )}>
              {formatCapital(company.paid_up_capital_inr)}
            </strong>

            <span className="capital-full">
              {formatFullCapital(
                company.paid_up_capital_inr
              )}
            </span>
          </div>
        </div>

      </div>

    </article>
  );
}

// --------------------------------------------------
// Example search chips
// --------------------------------------------------

const examples = [
  {
    label: "Quilon Agro",
    value: "Quilon Agro",
    description: "Typo search"
  },
  {
    label: "Everline Foods",
    value: "Everline Foods",
    description: "Former name"
  },
  {
    label: "100411",
    value: "100411",
    description: "CIN snippet"
  }
];

// --------------------------------------------------
// Empty state
// --------------------------------------------------

function EmptyState({
  onExampleClick
}: {
  onExampleClick: (value: string) => void;
}) {
  return (
    <div className="empty-state">

      <div className="empty-icon">
        <Building2 size={30} />
      </div>

      <h2>Find a company</h2>

      <p>
        Search using a company name, former name
        or Company Identification Number.
      </p>

      <span className="example-heading">
        Try an example
      </span>

      <div className="example-chips">

        {examples.map(example => (
          <button
            key={example.value}
            type="button"
            onClick={() => onExampleClick(example.value)}
            className="example-chip"
          >
            <span>{example.label}</span>

            <small>{example.description}</small>
          </button>
        ))}

      </div>

    </div>
  );
}

// --------------------------------------------------
// No results state
// --------------------------------------------------

function NoResults({
  filtersActive,
  totalMatches,
  clearFilters
}: {
  filtersActive: boolean;
  totalMatches: number;
  clearFilters: () => void;
}) {
  if (filtersActive && totalMatches > 0) {
    return (
      <div className="no-results">

        <Filter size={28} />

        <h2>Filters are hiding your results</h2>

        <p>
          Your search found {totalMatches} matching
          {totalMatches === 1 ? " company" : " companies"},
          but your selected filters excluded them.
        </p>

        <button
          type="button"
          className="clear-button"
          onClick={clearFilters}
        >
          <X size={15} />
          Clear filters
        </button>

      </div>
    );
  }

  return (
    <div className="no-results">

      <SearchX size={30} />

      <h2>No matching companies found</h2>

      <p>
        Try another spelling, former company name
        or CIN snippet.
      </p>

    </div>
  );
}

// --------------------------------------------------
// Main application
// --------------------------------------------------

export default function App() {

  const [companies, setCompanies] = useState<Company[]>([]);
  const [query, setQuery] = useState("");

  const [selectedState, setSelectedState] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load CSV once when the application starts.

  useEffect(() => {
    loadCompanies()
      .then(setCompanies)
      .catch(error => {
        setError(
          error instanceof Error
            ? error.message
            : "Something went wrong."
        );
      })
      .finally(() => setLoading(false));
  }, []);

  // Get unique states and statuses.

  const states = useMemo(() => {
    return [
      "All",
      ...Array.from(
        new Set(companies.map(c => c.state).filter(Boolean))
      ).sort()
    ];
  }, [companies]);

  const statuses = useMemo(() => {
    return [
      "All",
      ...Array.from(
        new Set(companies.map(c => c.status).filter(Boolean))
      ).sort()
    ];
  }, [companies]);

  // Search all companies BEFORE applying filters.

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];

    return searchCompanies(companies, query);
  }, [companies, query]);

  // Apply filters separately.

  const filteredResults = useMemo(() => {
    return searchResults.filter(({ company }) => {

      const stateMatch =
        selectedState === "All" ||
        company.state === selectedState;

      const statusMatch =
        selectedStatus === "All" ||
        company.status === selectedStatus;

      return stateMatch && statusMatch;
    });
  }, [searchResults, selectedState, selectedStatus]);

  const filtersActive =
    selectedState !== "All" ||
    selectedStatus !== "All";

  function clearFilters() {
    setSelectedState("All");
    setSelectedStatus("All");
  }

  function handleExampleClick(value: string) {
    setQuery(value);
    clearFilters();
  }

  // ------------------------------------------------
  // Render
  // ------------------------------------------------

  return (
    <main className="app">

      <header className="topbar">
        <div className="brand">
          <Building2 size={25} />
          <span>FileSure</span>
        </div>

        <span className="header-label">
          Company Search
        </span>
      </header>

      <section className="hero">

        <div className="hero-content">

          <h1>Find a company.</h1>

          <p>
            Search companies by name, former name
            or CIN.
          </p>

          <div className="search-box">

            <Search size={21} />

            <input
              type="search"
              value={query}
              maxLength={200}
              placeholder="Enter company name or CIN..."
              onChange={event => setQuery(event.target.value)}
              aria-label="Search companies"
            />

            {query && (
              <button
                type="button"
                className="clear-search"
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                <X size={19} />
              </button>
            )}

          </div>

          <div className="dataset-info">
            {loading
              ? "Loading company records..."
              : error
                ? "Company data unavailable"
                : `${companies.length} companies available`}
          </div>

        </div>

      </section>

      <section className="results-section">

        {query.trim() && (
          <div className="filter-bar">

            <div className="filter-group">

              <label htmlFor="state-filter">
                State
              </label>

              <select
                id="state-filter"
                value={selectedState}
                onChange={event =>
                  setSelectedState(event.target.value)
                }
              >
                {states.map(state => (
                  <option key={state} value={state}>
                    {state === "All" ? "All states" : state}
                  </option>
                ))}
              </select>

            </div>

            <div className="filter-group">

              <label htmlFor="status-filter">
                Status
              </label>

              <select
                id="status-filter"
                value={selectedStatus}
                onChange={event =>
                  setSelectedStatus(event.target.value)
                }
              >
                {statuses.map(status => (
                  <option key={status} value={status}>
                    {status === "All" ? "All statuses" : status}
                  </option>
                ))}
              </select>

            </div>

            {filtersActive && (
              <button
                type="button"
                className="reset-filters"
                onClick={clearFilters}
              >
                Reset filters
              </button>
            )}

          </div>
        )}

        {loading && (
          <div className="message-state">
            Loading company records...
          </div>
        )}

        {!loading && error && (
          <div className="message-state error-state">
            <AlertCircle size={22} />
            {error}
          </div>
        )}

        {!loading && !error && !query.trim() && (
          <EmptyState
            onExampleClick={handleExampleClick}
          />
        )}

        {!loading &&
          !error &&
          query.trim() &&
          filteredResults.length > 0 && (

          <div className="results-list">

            <div className="results-heading">
              <h2>Search results</h2>

              <span>
                {filteredResults.length}
                {filteredResults.length === 1
                  ? " company"
                  : " companies"}
              </span>
            </div>

            {filteredResults.map(result => (
              <CompanyCard
                key={result.company.company_number}
                result={result}
              />
            ))}

          </div>
        )}

        {!loading &&
          !error &&
          query.trim() &&
          filteredResults.length === 0 && (

          <NoResults
            filtersActive={filtersActive}
            totalMatches={searchResults.length}
            clearFilters={clearFilters}
          />
        )}

      </section>

      <footer className="footer">
        <span>FileSure Company Search</span>
        <span>Data as provided in the CSV dataset</span>
      </footer>

    </main>
  );
}
</CodeBlock>

# 8. `src/index.css`

This provides the styling. The design is intentionally restrained: navy, white, subtle grey and green/red status indicators.

<CodeBlock language="css" editable>
@import "tailwindcss";

:root {
  font-family: Inter, -apple-system, BlinkMacSystemFont,
    "Segoe UI", sans-serif;
  color: #172536;
  background: #f7f8fa;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
}

button,
input,
select {
  font: inherit;
}

button {
  cursor: pointer;
}

.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* Header */

.topbar {
  height: 66px;
  padding: 0 8%;
  background: #14243a;
  color: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 21px;
  font-weight: 700;
}

.header-label {
  font-size: 13px;
  color: #c3cfdd;
}

/* Hero */

.hero {
  background: #14243a;
  color: white;
  padding: 65px 20px 75px;
}

.hero-content {
  max-width: 760px;
  margin: auto;
}

.hero h1 {
  font-size: clamp(32px, 5vw, 46px);
  margin: 0 0 10px;
  letter-spacing: -1.5px;
}

.hero p {
  color: #c3cfdd;
  margin-bottom: 30px;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px 18px;
  background: white;
  border-radius: 9px;
  color: #526174;
}

.search-box input {
  flex: 1;
  border: none;
  outline: none;
  color: #172536;
  min-width: 0;
  font-size: 15px;
}

.search-box input::placeholder {
  color: #8995a3;
}

.clear-search {
  border: none;
  background: transparent;
  color: #64748b;
  display: flex;
}

.dataset-info {
  margin-top: 13px;
  color: #aebdce;
  font-size: 12px;
}

/* Results */

.results-section {
  width: min(760px, 92%);
  margin: 35px auto;
  flex: 1;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  align-items: end;
  margin-bottom: 25px;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.filter-group label {
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
}

.filter-group select {
  min-width: 165px;
  padding: 10px;
  border: 1px solid #dce1e7;
  border-radius: 7px;
  background: white;
  color: #26374a;
}

.reset-filters {
  border: none;
  background: transparent;
  color: #315b87;
  font-size: 13px;
  padding: 10px;
}

.results-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.results-heading h2 {
  font-size: 19px;
  margin: 0;
}

.results-heading span {
  font-size: 13px;
  color: #64748b;
}

.results-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* Company card */

.company-card {
  background: white;
  border: 1px solid #e2e6eb;
  border-radius: 10px;
  padding: 21px;
  transition: border-color 0.15s;
}

.company-card:hover {
  border-color: #aabbd0;
}

.company-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 15px;
}

.company-title {
  min-width: 0;
}

.company-title h2 {
  font-size: 17px;
  line-height: 1.5;
  margin: 0;
  color: #172536;
  overflow-wrap: anywhere;
}

.status-badge {
  flex-shrink: 0;
  padding: 5px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 700;
}

.status-active {
  color: #187443;
  background: #e7f5ed;
}

.status-inactive {
  color: #b43d3d;
  background: #fcecec;
}

/* Former name */

.former-name {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 7px;
  color: #26764d;
  font-size: 12px;
  line-height: 1.5;
}

.former-name svg {
  flex-shrink: 0;
  margin-top: 1px;
}

/* CIN */

.cin-section {
  border-top: 1px solid #edf0f3;
  border-bottom: 1px solid #edf0f3;
  margin: 17px 0;
  padding: 13px 0;
}

.field-label {
  display: block;
  font-size: 11px;
  color: #778596;
  margin-bottom: 5px;
}

.cin-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.cin-value {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.2px;
  overflow-wrap: anywhere;
}

.copy-button {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 5px;
  border: 1px solid #dce2e8;
  border-radius: 6px;
  padding: 6px 9px;
  background: white;
  color: #405b78;
  font-size: 11px;
}

.copy-button:hover {
  background: #f1f5f9;
}

/* Company details */

.company-details {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 15px;
}

.detail-item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  min-width: 0;
}

.detail-item svg {
  color: #71839a;
  flex-shrink: 0;
  margin-top: 2px;
}

.detail-item strong {
  display: block;
  font-size: 13px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.capital-full {
  display: block;
  font-size: 11px;
  color: #7c8998;
  margin-top: 3px;
}

/* Empty states */

.empty-state,
.no-results {
  text-align: center;
  padding: 55px 20px;
  background: white;
  border: 1px solid #e2e6eb;
  border-radius: 10px;
}

.empty-icon {
  display: inline-flex;
  padding: 15px;
  border-radius: 50%;
  background: #edf2f7;
  color: #405b78;
}

.empty-state h2,
.no-results h2 {
  font-size: 19px;
  margin: 15px 0 8px;
}

.empty-state p,
.no-results p {
  color: #718096;
  font-size: 13px;
  line-height: 1.6;
  max-width: 420px;
  margin: 0 auto;
}

.example-heading {
  display: block;
  margin-top: 30px;
  font-size: 12px;
  font-weight: 600;
  color: #718096;
}

.example-chips {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;
}

.example-chip {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 10px 13px;
  border: 1px solid #dce3eb;
  border-radius: 7px;
  background: #fff;
  color: #29435e;
}

.example-chip:hover {
  border-color: #7895b4;
  background: #f6f9fc;
}

.example-chip span {
  font-size: 13px;
  font-weight: 600;
}

.example-chip small {
  font-size: 10px;
  color: #8491a0;
}

.no-results {
  color: #526174;
}

.clear-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 13px;
  margin-top: 20px;
  border: 1px solid #dce3eb;
  background: white;
  border-radius: 7px;
  color: #315b87;
}

.message-state {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  padding: 45px 15px;
  color: #64748b;
  font-size: 14px;
}

.error-state {
  color: #b43d3d;
}

/* Footer */

.footer {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  padding: 20px 8%;
  border-top: 1px solid #e2e6eb;
  color: #8793a1;
  font-size: 11px;
}

/* Mobile */

@media (max-width: 600px) {
  .topbar {
    padding: 0 5%;
    height: 58px;
  }

  .hero {
    padding: 45px 18px 50px;
  }

  .results-section {
    width: 92%;
    margin-top: 23px;
  }

  .filter-bar {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  .filter-group select {
    width: 100%;
    min-width: 0;
  }

  .reset-filters {
    grid-column: 1 / -1;
    justify-self: start;
  }

  .company-card {
    padding: 16px;
  }

  .company-heading {
    flex-wrap: wrap;
  }

  .company-details {
    grid-template-columns: 1fr 1fr;
    row-gap: 20px;
  }

  .capital-item {
    grid-column: 1 / -1;
  }

  .footer {
    padding: 18px 5%;
    flex-direction: column;
    text-align: center;
  }

  .example-chips {
    align-items: stretch;
  }

  .example-chip {
    flex: 1 1 40%;
  }
}
</CodeBlock>

# 9. Supporting Vite files

These are the remaining files required for a fresh project.

### `vite.config.ts`

<CodeBlock language="typescript" editable>
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss()
  ]
});
</CodeBlock>

### `src/main.tsx`

<CodeBlock language="tsx" editable>
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

ReactDOM.createRoot(
  document.getElementById("root")!
).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
</CodeBlock>

### `index.html`

<CodeBlock language="html" editable>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1.0"
    />
    <meta
      name="description"
      content="FileSure company search. Find companies using their legal name, former name or CIN."
    />
    <title>FileSure | Company Search</title>
  </head>

  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
</CodeBlock>

### `tsconfig.json`

<CodeBlock language="json" editable>
{
  "files": [],
  "references": [
    {
      "path": "./tsconfig.app.json"
    },
    {
      "path": "./tsconfig.node.json"
    }
  ]
}
</CodeBlock>

If you create the project using the Vite React TypeScript template, keep its generated `tsconfig.app.json` and `tsconfig.node.json`. The configuration above references those existing files.

---

# 10. Running the project

Once all files are in place, open the project folder in VS Code.

Open the terminal and execute:

**Step 1 — Install dependencies**

```bash
npm install
```

**Step 2 — Put your CSV in the correct location**

```text
public/data/companies.csv
```

Make sure the filename is exactly `companies.csv`.

**Step 3 — Start the development server**

```bash
npm run dev
```

Vite will display a local URL, normally:

```text
http://localhost:5173
```

Open that URL in your browser.

**Step 4 — Check the production build**

Once everything works:

```bash
npm run build
```

If successful, Vite generates a `dist` folder containing the static website.

---

# 11. Testing checklist

Before deploying, test these cases using your supplied sample CSV.

| Search input | Expected behaviour |
|---|---|
| `U91543WB1991PTC100411` | Exact CIN |
| `100411` | Partial CIN |
| `WB1991` | Partial CIN |
| `Quillon Agro India Private Limited` | Exact current name |
| `Everline Foods` | Exact former name |
| `Everline Food` | Fuzzy former-name match |
| `Quilon Agro` | Typo match |
| Empty input | Three example chips |
| Incorrect company name | No results |
| Existing company + incorrect filters | Filters hiding results |

One additional check: verify that copying the CIN works in your browser. Clipboard access normally requires localhost or HTTPS.

## Two implementation notes

1. The current implementation searches immediately rather than using a debounce. With 600 records, that's a reasonable starting point.
2. The fuzzy former-name indicator is determined by checking the former-name index independently, so it doesn't depend on the current company name matching.

**One thing I'd test particularly carefully:** Fuse.js's treatment of short queries and token ordering. For example, `Everline Food` should find `Everline Foods Pvt Ltd`, but a very short query such as `Ev` shouldn't generate an overwhelming list of weak matches. We can tune the threshold after testing your actual CSV.

The result is a completely client-side application. Once the static files have loaded, company searching requires no backend or external search API.

---

**User:**

![Screenshot 2026-12-29 at 9.43.36 PM.webp](gptaha-image://file_0000000078f492118cd5e40ff6be1d7e)

is this correct?

---

**Assistant:**

Yes! Your project is set up correctly so far. Your folder structure is looking good. There are just a few things left to add.

I compared your screenshot with the structure we planned.

## What you've got right

<badge color="success">Correct</badge>

- `public/data/companies.csv` — correct location!
- `src/App.tsx` — correct.
- `src/main.tsx` — correct.
- `src/index.css` — correct.
- `package.json` — present.
- `vite.config.ts` — present.
- `tsconfig.app.json` and `tsconfig.node.json` — present.

## What you still need to add

Your `src` folder is missing two folders:

<box border radius="lg" padding={3} gap={2}>
  **Create these inside `src`:**
  <row align="center" gap={2}>
    <icon name="folder" color="#D9A441" size="lg"/>
    **types**
  </row>
  <box padding={{left:4}} gap={1}>
    <row align="center" gap={2}>
      <icon name="file-code" color="#4799D4"/>
      `company.ts`
    </row>
  </box>
  <divider color="subtle"/>
  <row align="center" gap={2}>
    <icon name="folder" color="#D9A441" size="lg"/>
    **lib**
  </row>
  <box padding={{left:4}} gap={1}>
    <row align="center" gap={2}>
      <icon name="file-code" color="#4799D4"/>
      `normalize.ts`
    </row>
    <row align="center" gap={2}>
      <icon name="file-code" color="#4799D4"/>
      `ranking.ts`
    </row>
    <row align="center" gap={2}>
      <icon name="file-code" color="#4799D4"/>
      `csvParser.ts`
    </row>
  </box>
</box>

Your final `src` folder should look like this:

```text
src/
│
├── assets/
│
├── types/
│   └── company.ts
│
├── lib/
│   ├── normalize.ts
│   ├── ranking.ts
│   └── csvParser.ts
│
├── App.tsx
├── App.css
├── index.css
└── main.tsx
```

## What about App.css and assets?

You can leave them there for now. They are part of the original Vite template.

We won't need `App.css` because our styling will be inside `index.css`.

## What to do next

1. Right-click `src` and create a folder called `types`.
2. Create `company.ts` inside it.
3. Right-click `src` again and create `lib`.
4. Create the three `.ts` files inside `lib`.
5. Paste the corresponding code I provided earlier into each file.

**Don't run the application just yet.** Let's make sure all the files are in their correct locations first.

You're on the right track!

---

**User:**

not sure whsat's the issue but im unale to paste or copy or select anything in app.tsx in my vs code

---

**Assistant:**

Don't worry, this sounds like an editor issue rather than anything wrong with your project. Let's troubleshoot it before changing or deleting anything.

Since you're using VS Code on your Mac, try these steps in order.

### 1. Check whether the file is read-only

1. Open `App.tsx`.
2. Look at the top of the editor, near the filename.
3. Check whether you see a **lock icon** or a message saying `Read-only`.

If it is read-only, we need to change that first.

### 2. Try these keyboard shortcuts

Click somewhere inside the actual code editor (not the Explorer sidebar).

| Action | Mac shortcut |
|---|---|
| Select everything | `Cmd + A` |
| Copy | `Cmd + C` |
| Paste | `Cmd + V` |
| Undo | `Cmd + Z` |
| Save | `Cmd + S` |

### 3. Try reopening App.tsx

1. Right-click `App.tsx` in the Explorer.
2. Select **Reopen Editor** if available, or close the tab and double-click `App.tsx` again.
3. Try selecting the code.

### 4. Check whether VS Code is frozen

Press `Cmd + Shift + P` to open the Command Palette.

If it opens, VS Code is probably still responding.

---

### One thing I want to check

{@body const [symptom,setSymptom] = DIL.useState("nothing")}
{@body const [other,setOther] = DIL.useState("")}
<box border radius="lg" padding={3} gap={3}>
  **What exactly happens when you try to interact with App.tsx?**

  <radio-group direction="col" value={symptom} onChange={setSymptom}>
    <radio value="nothing">Nothing happens. I cannot select or click the text.</radio>
    <radio value="select">I can click, but I cannot select any text.</radio>
    <radio value="paste">I can select text, but copying/pasting doesn't work.</radio>
    <radio value="readonly">I can see the code, but cannot type or edit it.</radio>
    <radio value="frozen">VS Code seems completely frozen.</radio>
    <radio value="other">Something else.</radio>
  </radio-group>
  {#if symptom === "other"}
    <textarea value={other} onChange={setOther} placeholder="Tell me what happens..." rows={2}/>
  {/if}
  <button block onClick={()=>GenUI.issueNewTurn(symptom === "other" ? other : symptom)}>Submit</button>
</box>

If possible, also send me a screenshot of what your VS Code looks like with `App.tsx` open.

We'll fix this without disturbing the project you've already set up.

---

**User:**

i ran all thiese in my macook's terminal, should i switch to vs code's terminal?
public/data/companies.csv

zsh: permission denied: public/data/companies.csv

---

**Assistant:**

Ahh, I see the issue! You're trying to run the CSV file as a terminal command. That's why you're getting:

```text
zsh: permission denied: public/data/companies.csv
```

**You haven't done anything wrong with the project.** A CSV file isn't something you execute in the terminal.

### Should you switch to VS Code's terminal?

I'd recommend it! It makes things easier because the terminal will be directly associated with your project folder.

### Follow these steps

**Step 1. Open VS Code's terminal**

From the top menu:

`Terminal → New Terminal`

Or use:

`Ctrl + `` (backtick)

**Step 2. Check your current directory**

Type:

```bash
pwd
```

You should ideally see the location of your `filesure-company-search` folder.

**Step 3. Check your files**

Run:

```bash
ls
```

You should see something like:

```text
node_modules
public
src
package.json
vite.config.ts
```

**Step 4. Start your application**

Run:

```bash
npm run dev
```

You should get something similar to:

```text
VITE ready

Local: http://localhost:5173/
```

Open that address in your browser.

---

<badge color="success">Important</badge>

You do NOT need to run:

```bash
public/data/companies.csv
```

The application reads that file automatically through the code we wrote in `csvParser.ts`.

**One thing:** Use VS Code's terminal from now on for this project. It isn't technically necessary, but it'll make following my instructions much easier.

Tell me what happens when you run `npm run dev`.

---

**User:**

![Screenshot 2026-12-29 at 10.37.24 PM.webp](gptaha-image://file_00000000fe989211b4d309cf1860168f)

---

**Assistant:**

IT'S WORKING!! Your FileSure application is officially running! 🎉

I've checked your screenshot, and everything looks good so far.

### What I can confirm

<box border radius="lg" padding={3} gap={2}>
  <row align="center" gap={2}>
    <icon name="check-circle-filled" color="success"/>
    **Vite development server running**
  </row>
  <row align="center" gap={2}>
    <icon name="check-circle-filled" color="success"/>
    **CSV successfully loaded**
  </row>
  <row align="center" gap={2}>
    <icon name="check-circle-filled" color="success"/>
    **600 companies available**
  </row>
  <row align="center" gap={2}>
    <icon name="check-circle-filled" color="success"/>
    **Interface rendering correctly**
  </row>
  <row align="center" gap={2}>
    <icon name="check-circle-filled" color="success"/>
    **Example search chips visible**
  </row>
</box>

### Now let's test the actual search functionality.

Your website is open at `http://localhost:5173/`.

Try these three searches by clicking the example chips:

**1. Everline Foods**

Expected: Quillon Agro India Private Limited.

It should show the former-name match indicator.

**2. 100411**

Expected: Quillon Agro India Limited? 

More precisely, it should find the record with CIN `U91543WB1991PTC100411`, which belongs to Quillon Agro India Private Limited.

**3. Quilon Agro**

Expected: A fuzzy match for Quillon Agro India Private Limited.

### After that, test these two things:

- Click the Copy button next to the CIN. Paste it somewhere to confirm it copied correctly.
- Search for `Bluepeak Infra` and check whether the company details appear correctly.

**One important thing:** Don't close the terminal while testing. Your Vite server needs to remain running.

Tell me whether all three example searches work. Then we can address any ranking issues before deploying FileSure.

---

**User:**

all of those tasks are eing executed successfully

---

**Assistant:**

Excellent! That means our first working version of FileSure is up and running. 

We've successfully verified:

- <badge color="success">Working</badge> CSV loading (600 records).
- <badge color="success">Working</badge> Current company-name search.
- <badge color="success">Working</badge> Former company-name search.
- <badge color="success">Working</badge> Partial CIN search.
- <badge color="success">Working</badge> Fuzzy typo matching.
- <badge color="success">Working</badge> CIN copying.
- <badge color="success">Working</badge> Company information display.

### What I'd recommend doing next

Before deploying, I'd like to test three slightly more challenging cases:

1. **Former-name typo:** `Everlin Foods` — checks whether Fuse.js handles mistakes in former names.
2. **CIN middle section:** `WB1991` — checks partial CIN matching.
3. **Filter behaviour:** Search `Quillon Agro`, select Maharashtra, and check whether the interface tells you that filters are hiding the result.

These tests will help catch issues that ordinary searches might miss.

After that, we can move on to production checks and deployment.

**You're now past the initial setup stage.** FileSure has a functioning search interface and a working client-side data pipeline.

---

**User:**

all those three are done

---

**Assistant:**

Perfect! That means our core search functionality is working as intended. 

### FileSure development progress

<box border radius="lg" padding={3} gap={3}>
  <row align="center" justify="between">
    **Current milestone**
    <badge color="success">Completed</badge>
  </row>
  {#each ["Project setup and dependencies","CSV loading (600 records)","Company-name normalization","Exact and partial CIN search","Current and former-name search","Fuzzy typo matching","State and status filters","Filter-aware empty states","Copyable CIN","Responsive UI"] as item}
    <row align="center" gap={2}>
      <icon name="check-circle-filled" color="success" size="sm"/>
      <text size="sm">{item}</text>
    </row>
  {/each}
</box>

### What comes next?

I'd suggest moving into **Phase 2: Production readiness**.

Three things worth doing:

1. Test unusual inputs and malformed CSV records.
2. Check the production build using `npm run build`.
3. Deploy FileSure so it can be accessed through a public URL.

I'd start with the production build and fix any TypeScript or build errors before deployment.

Run:

```bash
npm run build
```

Send me the terminal output. We'll take it from there.

---

**User:**

npm run build

> filesure-company-search@1.0.0 build
> tsc -b && vite build

tsconfig.app.json:22:5 - error TS5023: Unknown compiler option 'erasableSyntaxOnly'.

22     "erasableSyntaxOnly": true,
       ~~~~~~~~~~~~~~~~~~~~

tsconfig.node.json:19:5 - error TS5023: Unknown compiler option 'erasableSyntaxOnly'.

19     "erasableSyntaxOnly": true,
       ~~~~~~~~~~~~~~~~~~~~


Found 2 errors.

---

**Assistant:**

Ah, we've found the issue! Don't worry, this is a **TypeScript version compatibility issue**, not a problem with your FileSure code.

I can see exactly what's happening.

### Why is this happening?

Your `tsconfig.app.json` and `tsconfig.node.json` contain this setting:

```json
"erasableSyntaxOnly": true
```

However, your installed TypeScript version is older than the version that supports this option.

This happened because our earlier `package.json` specified TypeScript 5.7.2, while the Vite template generated configuration using a newer TypeScript option.

### Let's fix it (2 minutes)

**Step 1. Open `tsconfig.app.json`**

Find this line:

```json
"erasableSyntaxOnly": true,
```

Delete that entire line.

**Step 2. Open `tsconfig.node.json`**

Find the same line:

```json
"erasableSyntaxOnly": true,
```

Delete that too.

**Step 3. Save both files**

Use `Cmd + S`.

**Step 4. Run the build again**

Go back to your VS Code terminal:

```bash
npm run build
```

### What should happen?

Ideally, you'll see something similar to:

```text
vite v6.x.x building for production...

✓ modules transformed.
✓ built successfully.

dist/
```

If another error appears, send me the complete terminal output.

**Important:** We aren't changing any of your search functionality, CSV data, ranking logic or UI. We're simply removing two optional TypeScript compiler settings that your installed version doesn't recognize.

Let's get that production build working!

---

**User:**

done, what next?

---

**Assistant:**

Great! We're moving into the final phase: **production testing and deployment**.

### Step 1. Preview the production build

In your VS Code terminal, run:

```bash
npm run preview
```

This starts a local server using the actual production files inside your `dist` folder, rather than the development server.

You'll get a URL similar to:

```text
http://localhost:4173/
```

Open it in your browser.

### Step 2. Test FileSure again

Check these things:

- Search by company name.
- Search by former name.
- Search using partial CIN.
- Fuzzy typo matching.
- State and status filters.
- Copy CIN functionality.
- Mobile responsiveness.

### Step 3. Deployment

Once the production preview works, I'd recommend **Vercel** for hosting FileSure.

<row align="center" gap={3}>
  <AsyncImage query="Vercel logo black white" aspectRatio="1:1" maxWidth="52px" fit="contain"/>
  <box flex="1" gap={1}>
    **<Entity value="Vercel" category="software" disambig="Web application hosting platform"/>**

    <text color="secondary" size="xs">Static website hosting · GitHub integration · Public URL</text>
    <Link url="https://vercel.com/" title="Open Vercel"/>
  </box>
</row>

You won't need to build a backend or purchase a server for this project.

**First, tell me: did `npm run build` finish successfully, and does `npm run preview` open FileSure correctly?**

---

**User:**

can we use netlify? vercel asks for money

---

**Assistant:**

Absolutely! We can use **Netlify instead of Vercel**, and you don't need to rewrite any of your FileSure code.

Netlify is a perfectly suitable option for our React + Vite static website.

<box border radius="lg" padding={3} gap={2}>
  <row align="center" gap={3}>
    <AsyncImage query="Netlify logo" aspectRatio="1:1" maxWidth="52px" fit="contain"/>
    <box flex="1" gap={1}>
      **<Entity value="Netlify" category="software" disambig="Static website hosting and deployment platform"/>**
      <badge color="success">Free plan available</badge>
    </box>
  </row>
  <title size="2xl" color="success">$0</title>
  <text color="secondary" size="xs">Free plan, subject to monthly usage limits.</text>
  - Static website hosting
  - Automatic HTTPS
  - Custom domain support
  - Global CDN
  - GitHub integration
  <text color="secondary" size="xs">Source: <Link ref="turn425635search0" title="Netlify official pricing"/>.</text>
</box>

## Let's deploy FileSure using Netlify

We'll use the simplest method: manually upload the production build.

### Step 1. Make sure your build is ready

In VS Code's terminal, run:

```bash
npm run build
```

You should have a folder called:

```text
dist/
```

**Important:** Upload the `dist` folder, NOT your entire project folder.

### Step 2. Create a Netlify account

Go to:

<Link url="https://app.netlify.com/signup" title="Netlify – Sign up"/>

You can sign up using GitHub.

### Step 3. Deploy your website

1. Open the Netlify dashboard.
2. Find the option to add a new project/site.
3. Choose the manual deployment option (usually called **Deploy manually**).
4. Drag and drop your `dist` folder into the deployment area.
5. Wait for Netlify to finish uploading.

### Step 4. Get your public URL

Netlify will assign your website an address similar to:

```text
https://filesure-company-search.netlify.app
```

The actual name may differ.

You can then share that URL with others.

### One important pricing note

Netlify's current Free plan has a 300-credit monthly limit. Production deployments, bandwidth and requests consume credits. If the limit is reached, sites can be paused until the next billing cycle. You won't automatically be charged on the Free plan. <Cite refs={["turn425635search0","turn425635search4"]}/>

---

**Let's do this one step at a time.**

First, run `npm run build` again and confirm that the `dist` folder exists. Then we'll deploy it to Netlify.

---

**User:**

how do i "upload" the dist folder?

---

**Assistant:**

You don't need to upload the folder through VS Code. We'll do it directly on the **Netlify website** using drag and drop.

### Step 1: Find your `dist` folder

1. Open **VS Code**.
2. Make sure your FileSure project is open.
3. Look at the file explorer on the left.
4. Find the folder named `dist` (it should be in the main project folder, alongside `src` and `public`).

<AsyncImage query="Visual Studio Code file explorer showing Vite React project folders src public dist" aspectRatio="5:4" maxHeight={220} fit="contain"/>

If you can't see `dist`, open the VS Code terminal and run:

```bash
npm run build
```

Wait until it finishes successfully.

### Step 2: Open Netlify

1. Go to [Netlify](https://app.netlify.com/).
2. Sign in to your account.
3. Open the option to **Add new site** or **Deploy manually**. Netlify's wording may vary slightly.

### Step 3: Upload the folder

Netlify should show an area asking you to drag and drop your site folder.

- Open Finder on your Mac.
- Navigate to your FileSure project folder.
- Find `dist`.
- Drag the **entire `dist` folder** into Netlify's upload area.

<AsyncImage query="Netlify manual deploy drag and drop folder deploy site interface" aspectRatio="16:9" maxHeight={220} fit="contain"/>

**Important:** Upload `dist`, not `src`, and not your entire FileSure project.

Once Netlify finishes deploying, it will give you a website URL.

**Before we continue:** Can you currently see the `dist` folder in your VS Code file explorer?

---

*This file was created with GPTAha Free. [Upgrade to remove this notice →](https://www.gptaha.com/pricing?utm_source=export_watermark)*
