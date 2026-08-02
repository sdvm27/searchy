import type { JobSearchProvider, NormalizedJob } from "../types";

const BASE = "https://www.foundit.in";

type FounditJob = {
  id: string;
  jobId: number;
  title: string;
  companyName: string;
  locations?: string;
  skills?: string;
  minimumSalary?: { currency?: string; absoluteValue?: number };
  maximumSalary?: { currency?: string; absoluteValue?: number };
  minimumSalaryINRFilter?: number;
  maximumSalaryINRFilter?: number;
  salary?: string;
  createdAt?: number;
  jdUrl?: string;
  seoJdUrl?: string;
  redirectUrl?: string;
};

type FounditResponse = {
  jobSearchStatus?: number;
  jobSearchResponse?: { data?: FounditJob[] };
  error?: boolean;
};

function pickSalary(job: FounditJob): {
  min?: number;
  max?: number;
  currency: string;
  notes?: string;
} {
  const currency =
    job.minimumSalary?.currency ?? job.maximumSalary?.currency ?? "INR";
  let min = job.minimumSalaryINRFilter || job.minimumSalary?.absoluteValue || 0;
  let max = job.maximumSalaryINRFilter || job.maximumSalary?.absoluteValue || 0;
  if (!min && !max && job.salary) {
    return { currency, notes: job.salary };
  }
  if (!min && max) min = max;
  if (min && !max) max = min;
  if (!min && !max) return { currency, notes: job.salary };
  return { min, max, currency };
}

function jobUrl(job: FounditJob): string {
  if (job.redirectUrl?.startsWith("http")) return job.redirectUrl;
  const path = job.seoJdUrl ?? job.jdUrl;
  if (path?.startsWith("/")) return `${BASE}${path}`;
  return `${BASE}/job/${job.jobId}`;
}

export function createFounditProvider(): JobSearchProvider {
  return {
    id: "foundit",
    async search({ query, location }) {
      const params = new URLSearchParams({
        query: query.trim() || "software engineer",
        start: "0",
        limit: "25",
      });
      if (location?.trim()) {
        const city = location.split(",")[0].trim();
        params.set("locations", city);
      } else {
        params.set("locations", "India");
      }

      const res = await fetch(`${BASE}/middleware/jobsearch?${params}`, {
        headers: {
          Accept: "application/json",
          "User-Agent": "Searchy/1.0 (local job search; personal use)",
          Referer: `${BASE}/srp/results?${params}`,
        },
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error(`Foundit returned ${res.status} — they may be blocking requests`);
      }

      const data = (await res.json()) as FounditResponse;
      if (data.error || data.jobSearchStatus !== 200) {
        throw new Error("Foundit search failed — try again later");
      }

      return (data.jobSearchResponse?.data ?? [])
        .filter((job) => job.title && job.companyName)
        .map((job): NormalizedJob => {
        const pay = pickSalary(job);
        return {
          source: "foundit",
          externalId: String(job.jobId ?? job.id),
          title: job.title,
          company: job.companyName,
          location: job.locations,
          description: job.skills,
          salaryMin: pay.min,
          salaryMax: pay.max,
          salaryCurrency: pay.currency,
          salaryNotes: pay.notes,
          url: jobUrl(job),
          postedAt: job.createdAt ? new Date(job.createdAt) : undefined,
        };
      });
    },
  };
}
