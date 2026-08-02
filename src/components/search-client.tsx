"use client";

import { useState } from "react";
import { ExternalLink, Link2, Loader2, Search } from "lucide-react";
import { convertSalary, formatSalaryRange, getPayRegion } from "@/lib/pay-regions";
import type { SearchResultRow } from "@/lib/types";
import { companyInitials } from "@/lib/utils";
import { FitBreakdownList, FitScoreBadge } from "@/components/fit-score";
import { useBottomBanner } from "@/components/bottom-banner";
import { Button } from "@/components/ui/button";

export function SearchClient() {
  const { showBanner } = useBottomBanner();
  const [query, setQuery] = useState("software engineer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResultRow[]>([]);
  const [payRegion, setPayRegion] = useState("us");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [importUrl, setImportUrl] = useState("");
  const [importing, setImporting] = useState(false);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl tracking-tight">Job search</h1>
        <p className="mt-1 text-sm text-stone-600">
          Aggregated listings scored against your resume and preferences.
        </p>
      </div>

      <form
        className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:flex-row"
        onSubmit={async (e) => {
          e.preventDefault();
          setLoading(true);
          setError(null);
          const res = await fetch("/api/search", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query }),
          });
          setLoading(false);
          const data = await res.json();
          if (!res.ok) {
            const msg = data.error ?? "Search failed";
            setError(msg);
            showBanner(msg, "error");
            return;
          }
          const count = (data.results ?? []).length;
          setResults(data.results ?? []);
          if (data.payRegion) setPayRegion(data.payRegion);
          const w: string[] = data.warnings ?? [];
          setWarnings(w);
          if (w.length > 0) {
            showBanner(`Found ${count} jobs · ${w.length} feed(s) had issues`, "warning");
          } else {
            showBanner(`Found ${count} matching job${count === 1 ? "" : "s"}`, "success");
          }
        }}
      >
        <input
          className="flex-1 rounded-xl border border-stone-200 px-4 py-3 text-sm"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Job title or keywords"
        />
        <Button type="submit" size="xl" disabled={loading} className="btn-shimmer min-w-[140px]">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Search jobs
        </Button>
      </form>

      {warnings.length > 0 && (
        <ul className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          {warnings.map((w) => (
            <li key={w}>• {w}</li>
          ))}
        </ul>
      )}
      {error && <p className="text-sm text-red-700">{error}</p>}

      <section className="rounded-2xl border border-stone-200 bg-white p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Link2 className="h-4 w-4" /> Import from job URL
        </h2>
        <p className="mt-1 text-xs text-stone-600">
          Paste a LinkedIn, Indeed, or Glassdoor link to save it to your tracker.
        </p>
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={async (e) => {
            e.preventDefault();
            setImporting(true);
            setError(null);
            const res = await fetch("/api/applications/import", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sourceUrl: importUrl }),
            });
            setImporting(false);
            const data = await res.json();
            if (!res.ok) {
              const msg = data.error ?? "Import failed";
              setError(msg);
              showBanner(msg, "error");
              return;
            }
            setImportUrl("");
            showBanner("Job saved to tracker", "success");
            window.setTimeout(() => {
              window.location.href = "/tracker";
            }, 600);
          }}
        >
          <input
            className="flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm"
            placeholder="https://..."
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
          />
          <Button type="submit" variant="secondary" disabled={importing || !importUrl}>
            {importing ? "Importing…" : "Save to tracker"}
          </Button>
        </form>
      </section>

      <div className="space-y-4">
        {results.map(({ listing, fitScore, fitBreakdown }) => (
          <article
            key={listing.id}
            className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm shadow-stone-200/30"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100 text-sm font-bold">
                  {companyInitials(listing.company)}
                </div>
                <div>
                  <h2 className="text-lg font-semibold leading-tight">{listing.title}</h2>
                  <p className="text-sm text-stone-600">
                    {listing.company}
                    {listing.location ? ` · ${listing.location}` : ""}
                  </p>
                  {(listing.salaryMin || listing.salaryMax || listing.salaryNotes) && (
                    <p className="mt-1 text-xs text-stone-500">
                      {listing.salaryNotes ??
                        formatSalaryRange(
                          listing.salaryMin
                            ? convertSalary(
                                listing.salaryMin,
                                listing.salaryCurrency ?? "USD",
                                getPayRegion(payRegion).currency,
                              )
                            : null,
                          listing.salaryMax
                            ? convertSalary(
                                listing.salaryMax,
                                listing.salaryCurrency ?? "USD",
                                getPayRegion(payRegion).currency,
                              )
                            : null,
                          payRegion,
                        )}
                    </p>
                  )}
                </div>
              </div>
              <FitScoreBadge score={fitScore} />
            </div>
            <FitBreakdownList breakdown={fitBreakdown} />
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={listing.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-stone-200 px-3 py-1.5 text-xs font-medium"
              >
                View listing <ExternalLink className="h-3 w-3" />
              </a>
              <Button
                type="button"
                size="sm"
                className="btn-shimmer"
                onClick={async () => {
                  await fetch("/api/applications", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      title: listing.title,
                      company: listing.company,
                      location: listing.location,
                      sourceUrl: listing.url,
                      source: listing.source,
                      jobListingId: listing.id,
                      fitScore,
                      fitBreakdown,
                      status: "saved",
                    }),
                  });
                  showBanner(`Saved ${listing.title} to tracker`, "success");
                }}
              >
                Save to tracker
              </Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
