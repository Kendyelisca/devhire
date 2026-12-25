import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useSavedJobs } from "../context/SavedJobsContext";
import SaveJobButton from "../components/SaveJobButton";
import MainNavbar from "../components/MainNavbar";
import { searchJobs } from "../utils/jobApi";

import "../App.css";
import "./JobsPage.css";

const PAGE_SIZE = 12;

const workplaceOptions = [
  ["REMOTE", "Remote"],
  ["HYBRID", "Hybrid"],
  ["ONSITE", "On-site"],
];

const employmentOptions = [
  ["FULL_TIME", "Full-time"],
  ["PART_TIME", "Part-time"],
  ["CONTRACT", "Contract"],
  ["FREELANCE", "Freelance"],
  ["INTERNSHIP", "Internship"],
];

const experienceOptions = [
  ["ENTRY", "Entry-level"],
  ["JUNIOR", "Junior"],
  ["MID", "Mid-level"],
  ["SENIOR", "Senior"],
  ["LEAD", "Lead"],
];

const currencyOptions = [
  ["USD", "USD"],
  ["BRL", "BRL"],
  ["EUR", "EUR"],
  ["GBP", "GBP"],
];

const sortOptions = [
  ["newest", "Recently published"],
  ["oldest", "Oldest first"],
  ["salary_high", "Highest salary"],
  ["salary_low", "Lowest salary"],
];

function validOption(value, options, fallback = "") {
  return options.some(([key]) => key === value)
    ? value
    : fallback;
}

function validSalary(value) {
  return /^\d{1,10}(\.\d{1,2})?$/.test(value || "")
    ? value
    : "";
}

function readFilters(params) {
  const currency = validOption(
    params.get("currency"),
    currencyOptions,
  );

  const sort = validOption(
    params.get("sort"),
    sortOptions,
    "newest",
  );

  const rawPage = params.get("page") || "1";

  return {
    q: (params.get("q") || "").trim().slice(0, 150),
    location: (params.get("location") || "")
      .trim()
      .slice(0, 150),

    workplaceType: validOption(
      params.get("workplaceType"),
      workplaceOptions,
    ),

    employmentType: validOption(
      params.get("employmentType"),
      employmentOptions,
    ),

    experienceLevel: validOption(
      params.get("experienceLevel"),
      experienceOptions,
    ),

    currency,

    minSalary: currency
      ? validSalary(params.get("minSalary"))
      : "",

    maxSalary: currency
      ? validSalary(params.get("maxSalary"))
      : "",

    sort: sort.startsWith("salary_") && !currency
      ? "newest"
      : sort,

    page: /^[1-9]\d{0,3}$/.test(rawPage)
      ? Number(rawPage)
      : 1,

    limit: PAGE_SIZE,
  };
}

function createSearchParams(filters) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (
      value === "" ||
      value == null ||
      key === "limit" ||
      (key === "page" && Number(value) === 1) ||
      (key === "sort" && value === "newest")
    ) {
      return;
    }

    params.set(key, String(value));
  });

  return params;
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
  placeholder = "Any",
}) {
  return (
    <label className="job-board-field">
      <span>{label}</span>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{placeholder}</option>

        {options.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

function JobCard({ job }) {
  const experience = experienceOptions.find(
    ([key]) => key === job.experienceLevel,
  )?.[1];

  return (
    <article className="job-card job-board-card">
      <div className="job-card-top">
        <div className={`company-logo ${job.color}`}>
          {job.initials}
        </div>

        <div className="job-card-actions">
          <span className="job-type">{job.type}</span>
          <SaveJobButton job={job} />
        </div>
      </div>

      <h3>
        <Link to={`/jobs/${job.id}`}>
          {job.role}
        </Link>
      </h3>

      <p className="company-name">
        {job.company} <span>&middot;</span> {job.location}
      </p>

      {job.geographicLocation && (
        <p className="company-name">
          {job.geographicLocation}
        </p>
      )}

      {experience && (
        <span className="job-board-experience">
          {experience}
        </span>
      )}

      <div className="job-tags">
        {(job.tags || []).map((tag, index) => (
          <span key={`${tag}-${index}`}>{tag}</span>
        ))}
      </div>

      <div className="job-card-bottom">
        <strong>{job.salary}</strong>

        <Link
          className="apply-button"
          to={`/jobs/${job.id}`}
          aria-label={`View ${job.role} at ${job.company}`}
        >
          &#8599;
        </Link>
      </div>
    </article>
  );
}

function JobsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const { user } = useAuth();

  const {
    savedJobs,
    loading: savedLoading,
    error: savedError,
    refreshSavedJobs,
  } = useSavedJobs();

  const filters = readFilters(searchParams);
  const requestKey = createSearchParams(filters).toString();

  const [query, setQuery] = useState(filters.q);
  const [location, setLocation] = useState(filters.location);

  const [minSalary, setMinSalary] = useState(filters.minSalary);
  const [maxSalary, setMaxSalary] = useState(filters.maxSalary);

  const [activeTab, setActiveTab] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [salaryError, setSalaryError] = useState("");

  const showingSaved =
    activeTab === "saved" && user?.role === "candidate";

  useEffect(() => {
    setQuery(filters.q);
  }, [filters.q]);

  useEffect(() => {
    setLocation(filters.location);
  }, [filters.location]);

  useEffect(() => {
    setMinSalary(filters.minSalary);
    setMaxSalary(filters.maxSalary);
    setSalaryError("");
  }, [
    filters.minSalary,
    filters.maxSalary,
    filters.currency,
  ]);

  function updateFilters(changes, replace = false) {
    const next = {
      ...filters,
      ...changes,
      page: changes.page ?? 1,
    };

    if (!next.currency) {
      next.minSalary = "";
      next.maxSalary = "";

      if (next.sort.startsWith("salary_")) {
        next.sort = "newest";
      }
    }

    setSearchParams(createSearchParams(next), { replace });
  }

  useEffect(() => {
    if (showingSaved) return;

    const nextQuery = query.trim();

    if (nextQuery === filters.q) return;

    const timer = window.setTimeout(() => {
      setSearchParams((current) => {
        const next = readFilters(current);

        next.q = nextQuery;
        next.page = 1;

        return createSearchParams(next);
      }, { replace: true });
    }, 400);

    return () => window.clearTimeout(timer);
  }, [
    query,
    filters.q,
    showingSaved,
    setSearchParams,
  ]);

  useEffect(() => {
    if (showingSaved) return;

    const controller = new AbortController();
    let active = true;

    async function loadJobs() {
      setLoading(true);
      setError("");

      const currentFilters = readFilters(
        new URLSearchParams(requestKey),
      );

      try {
        const data = await searchJobs(currentFilters, {
          signal: controller.signal,
        });

        if (!active) return;

        if (
          currentFilters.page > 1 &&
          currentFilters.page > data.pagination.totalPages
        ) {
          setSearchParams(
            createSearchParams({
              ...currentFilters,
              page: Math.max(
                1,
                data.pagination.totalPages,
              ),
            }),
            { replace: true },
          );

          return;
        }

        setResult({
          ...data,
          requestKey,
        });
      } catch (err) {
        if (!active || controller.signal.aborted) return;

        setError(
          err.details?.[0]?.message ||
          err.message ||
          "Unable to load opportunities.",
        );

        setResult(null);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadJobs();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    requestKey,
    reloadKey,
    showingSaved,
    setSearchParams,
  ]);

  function openSavedJobs() {
    if (!user) {
      navigate("/login");
      return;
    }

    if (user.role !== "candidate") return;

    setActiveTab("saved");
    refreshSavedJobs();
  }

  function handleSearch(event) {
    event.preventDefault();

    updateFilters({
      q: query.trim(),
      location: location.trim(),
    });
  }

  function clearFilters() {
    setQuery("");
    setLocation("");
    setMinSalary("");
    setMaxSalary("");
    setSalaryError("");

    setSearchParams(new URLSearchParams());
  }

  function applySalary(event) {
    event.preventDefault();
    setSalaryError("");

    if (!filters.currency) {
      setSalaryError("Select a currency first.");
      return;
    }

    if (
      (minSalary && !validSalary(minSalary)) ||
      (maxSalary && !validSalary(maxSalary))
    ) {
      setSalaryError("Enter valid non-negative salary amounts.");
      return;
    }

    if (
      minSalary &&
      maxSalary &&
      Number(minSalary) > Number(maxSalary)
    ) {
      setSalaryError(
        "Maximum salary must be at least the minimum salary.",
      );

      return;
    }

    updateFilters({
      minSalary,
      maxSalary,
    });
  }

  function changePage(page) {
    updateFilters({ page });

    document.getElementById("job-board-results")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  }

  const activeFilters = [
    ["q", filters.q],
    ["location", filters.location],

    ["workplaceType", workplaceOptions.find(
      ([key]) => key === filters.workplaceType,
    )?.[1]],

    ["employmentType", employmentOptions.find(
      ([key]) => key === filters.employmentType,
    )?.[1]],

    ["experienceLevel", experienceOptions.find(
      ([key]) => key === filters.experienceLevel,
    )?.[1]],

    ["currency", filters.currency],

    ["minSalary", filters.minSalary
      ? `Min: ${filters.minSalary}`
      : ""],

    ["maxSalary", filters.maxSalary
      ? `Max: ${filters.maxSalary}`
      : ""],
  ].filter(([, value]) => Boolean(value));

  const currentResult =
    result?.requestKey === requestKey ? result : null;

  const pageLoading = showingSaved
    ? savedLoading
    : loading || (!currentResult && !error);

  const displayedJobs = showingSaved
    ? savedJobs
    : currentResult?.jobs || [];

  const pagination = currentResult?.pagination;

  const total = showingSaved
    ? savedJobs.length
    : pagination?.total || 0;

  return (
    <div className="app job-board-page">
      <MainNavbar />

      <main>
        <section className="jobs-section">
          <div className="section-heading">
            <div>
              <span className="section-kicker">
                THE DEVHIRE JOB BOARD
              </span>

              <h1>
                Find your next{" "}
                <span className="gradient-text">
                  opportunity.
                </span>
              </h1>

              <p>
                Discover developer opportunities that match
                your skills, ambitions and lifestyle.
              </p>
            </div>
          </div>

          <div className="job-tabs">
            <button
              type="button"
              className={!showingSaved ? "active" : ""}
              aria-pressed={!showingSaved}
              onClick={() => setActiveTab("all")}
            >
              All Jobs
            </button>

            <button
              type="button"
              className={showingSaved ? "active" : ""}
              aria-pressed={showingSaved}
              onClick={openSavedJobs}
              disabled={Boolean(
                user && user.role !== "candidate",
              )}
            >
              Saved Jobs ({savedJobs.length})
            </button>
          </div>

          {!showingSaved && (
            <form
              className="search-bar job-board-search"
              onSubmit={handleSearch}
            >
              <span className="search-icon" aria-hidden="true">
                &#8981;
              </span>

              <input
                aria-label="Search jobs"
                value={query}
                maxLength={150}
                onChange={(event) =>
                  setQuery(event.target.value)
                }
                placeholder="Job title, skill or company..."
              />

              {query && (
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={() => {
                    setQuery("");
                    updateFilters({ q: "" });
                  }}
                >
                  Clear
                </button>
              )}

              <button
                type="submit"
                className="btn btn-primary"
              >
                Search jobs
              </button>
            </form>
          )}

          <div className={`job-board-layout ${
            showingSaved ? "saved-layout" : ""
          }`}>
            {!showingSaved && (
              <aside className="job-board-sidebar">
                <button
                  type="button"
                  className="btn btn-ghost job-board-mobile-toggle"
                  aria-expanded={filtersOpen}
                  aria-controls="job-board-filters"
                  onClick={() => setFiltersOpen(!filtersOpen)}
                >
                  Filters ({activeFilters.length})
                </button>

                <div
                  id="job-board-filters"
                  className={`job-board-filter-panel ${
                    filtersOpen ? "is-open" : ""
                  }`}
                >
                  <div className="job-board-filter-heading">
                    <h2>Filters</h2>

                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={clearFilters}
                    >
                      Clear all
                    </button>
                  </div>

                  <FilterSelect
                    label="Workplace"
                    value={filters.workplaceType}
                    options={workplaceOptions}
                    onChange={(value) =>
                      updateFilters({ workplaceType: value })
                    }
                  />

                  <FilterSelect
                    label="Employment type"
                    value={filters.employmentType}
                    options={employmentOptions}
                    onChange={(value) =>
                      updateFilters({ employmentType: value })
                    }
                  />

                  <FilterSelect
                    label="Experience level"
                    value={filters.experienceLevel}
                    options={experienceOptions}
                    onChange={(value) =>
                      updateFilters({ experienceLevel: value })
                    }
                  />

                  <form onSubmit={handleSearch}>
                    <label className="job-board-field">
                      <span>Geographic location</span>

                      <input
                        value={location}
                        maxLength={150}
                        onChange={(event) =>
                          setLocation(event.target.value)
                        }
                        placeholder="Country or region"
                      />
                    </label>

                    <button
                      type="submit"
                      className="btn btn-ghost"
                    >
                      Apply location
                    </button>
                  </form>

                  <div className="job-board-salary-filter">
                    <h3>Compensation</h3>

                    <FilterSelect
                      label="Currency"
                      value={filters.currency}
                      options={currencyOptions}
                      onChange={(value) =>
                        updateFilters({ currency: value })
                      }
                    />

                    <form onSubmit={applySalary}>
                      <label className="job-board-field">
                        <span>Minimum salary</span>

                        <input
                          type="number"
                          min="0"
                          max="9999999999.99"
                          step="0.01"
                          disabled={!filters.currency}
                          value={minSalary}
                          onChange={(event) =>
                            setMinSalary(event.target.value)
                          }
                          placeholder="No minimum"
                        />
                      </label>

                      <label className="job-board-field">
                        <span>Maximum salary</span>

                        <input
                          type="number"
                          min="0"
                          max="9999999999.99"
                          step="0.01"
                          disabled={!filters.currency}
                          value={maxSalary}
                          onChange={(event) =>
                            setMaxSalary(event.target.value)
                          }
                          placeholder="No maximum"
                        />
                      </label>

                      {salaryError && (
                        <p role="alert" className="create-job-error">
                          {salaryError}
                        </p>
                      )}

                      <button
                        type="submit"
                        className="btn btn-ghost"
                        disabled={!filters.currency}
                      >
                        Apply salary
                      </button>
                    </form>

                    <p className="demo-note">
                      Salary filters use structured amounts only.
                      Pay periods are not normalized.
                    </p>
                  </div>
                </div>
              </aside>
            )}

            <section
              id="job-board-results"
              className="job-board-results"
              aria-busy={pageLoading}
            >
              <div className="job-board-toolbar">
                <p className="search-summary" aria-live="polite">
                  {pageLoading
                    ? "Loading opportunities..."
                    : !showingSaved && error
                      ? "Unable to load opportunities"
                      : `${total} ${
                          total === 1
                            ? "opportunity"
                            : "opportunities"
                        } found`}
                </p>

                {!showingSaved && (
                  <div className="sort-control">
                    <label htmlFor="job-board-sort">
                      Sort by:
                    </label>

                    <select
                      id="job-board-sort"
                      value={filters.sort}
                      onChange={(event) =>
                        updateFilters({
                          sort: event.target.value,
                        })
                      }
                    >
                      {sortOptions.map(([key, name]) => (
                        <option
                          key={key}
                          value={key}
                          disabled={
                            key.startsWith("salary_") &&
                            !filters.currency
                          }
                        >
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {!showingSaved && activeFilters.length > 0 && (
                <div className="job-board-active-filters">
                  {activeFilters.map(([key, value]) => (
                    <button
                      key={key}
                      type="button"
                      className="filter-button active"
                      aria-label={`Remove ${value} filter`}
                      onClick={() => {
                        if (key === "q") setQuery("");
                        if (key === "location") setLocation("");

                        updateFilters({ [key]: "" });
                      }}
                    >
                      {value} &times;
                    </button>
                  ))}
                </div>
              )}

              {savedError && user?.role === "candidate" && (
                <div className="create-job-error" role="alert">
                  <p>{savedError}</p>

                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={savedLoading}
                    onClick={refreshSavedJobs}
                  >
                    Retry saved jobs
                  </button>
                </div>
              )}

              {!showingSaved && error && !pageLoading ? (
                <div className="job-board-empty" role="alert">
                  <h3>Unable to load jobs</h3>
                  <p>{error}</p>

                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() =>
                      setReloadKey((value) => value + 1)
                    }
                  >
                    Try again
                  </button>
                </div>
              ) : pageLoading ? (
                <div className="job-board-skeletons" role="status">
                  <span>Finding opportunities...</span>

                  {[1, 2, 3].map((key) => (
                    <div
                      key={key}
                      className="job-board-skeleton"
                      aria-hidden="true"
                    />
                  ))}
                </div>
              ) : displayedJobs.length > 0 ? (
                <div className="job-grid job-board-grid">
                  {displayedJobs.map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </div>
              ) : (
                <div className="job-board-empty">
                  <h3>
                    {showingSaved
                      ? "No saved opportunities"
                      : "No matching opportunities"}
                  </h3>

                  <p>
                    {showingSaved
                      ? "Save jobs you are interested in."
                      : "Try another keyword or adjust your filters."}
                  </p>

                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={showingSaved
                      ? () => setActiveTab("all")
                      : clearFilters}
                  >
                    {showingSaved
                      ? "Explore jobs"
                      : "Clear filters"}
                  </button>
                </div>
              )}

              {!showingSaved &&
                !pageLoading &&
                !error &&
                pagination?.totalPages > 1 && (
                  <nav
                    className="job-board-pagination"
                    aria-label="Job results pagination"
                  >
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={!pagination.hasPreviousPage}
                      onClick={() =>
                        changePage(pagination.page - 1)
                      }
                    >
                      Previous
                    </button>

                    <span aria-live="polite">
                      Page {pagination.page} of{" "}
                      {pagination.totalPages}
                    </span>

                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={
                        !pagination.hasNextPage ||
                        pagination.page >= 9999
                      }
                      onClick={() =>
                        changePage(pagination.page + 1)
                      }
                    >
                      Next
                    </button>
                  </nav>
                )}

              <p className="demo-note">
                Employer-published listings are not independently
                verified by DevHire.
              </p>
            </section>
          </div>

          <Link to="/">&#8592; Back to the homepage</Link>
        </section>
      </main>
    </div>
  );
}

export default JobsPage;
