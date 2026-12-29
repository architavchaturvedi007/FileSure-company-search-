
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