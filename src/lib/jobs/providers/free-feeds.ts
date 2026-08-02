import type { JobSearchProvider, NormalizedJob } from "../types";

function matchesQuery(job: NormalizedJob, query: string, location?: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = `${job.title ?? ""} ${job.company ?? ""} ${job.description ?? ""}`.toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);
  if (!terms.every((t) => hay.includes(t))) return false;
  if (location?.trim()) {
    const loc = (job.location ?? "").toLowerCase();
    const pref = location.toLowerCase();
    if (!loc.includes(pref.split(",")[0].trim()) && !loc.includes("remote")) {
      return false;
    }
  }
  return true;
}

export function createRemotiveProvider(): JobSearchProvider {
  return {
    id: "remotive",
    async search({ query, location }) {
      const url = new URL("https://remotive.com/api/remote-jobs");
      if (query.trim()) url.searchParams.set("search", query.trim());

      const res = await fetch(url.toString(), {
        headers: { Accept: "application/json" },
        next: { revalidate: 1800 },
      });
      if (!res.ok) throw new Error(`Remotive API error ${res.status}`);
      const data = (await res.json()) as {
        jobs?: Array<{
          id: number;
          title: string;
          company_name: string;
          candidate_required_location?: string;
          salary?: string;
          description?: string;
          url: string;
          publication_date?: string;
        }>;
      };

      return (data.jobs ?? [])
        .map((j): NormalizedJob => ({
          source: "remotive",
          externalId: String(j.id),
          title: j.title,
          company: j.company_name,
          location: j.candidate_required_location ?? "Remote",
          description: j.description,
          url: j.url,
          postedAt: j.publication_date ? new Date(j.publication_date) : undefined,
          salaryNotes: j.salary,
        }))
        .filter((j) => matchesQuery(j, query, location));
    },
  };
}

export function createArbeitnowProvider(): JobSearchProvider {
  return {
    id: "arbeitnow",
    async search({ query, location }) {
      const res = await fetch("https://www.arbeitnow.com/api/job-board-api", {
        headers: { Accept: "application/json" },
        next: { revalidate: 1800 },
      });
      if (!res.ok) throw new Error(`Arbeitnow API error ${res.status}`);
      const data = (await res.json()) as {
        data?: Array<{
          slug: string;
          title: string;
          company_name: string;
          location?: string;
          remote?: boolean;
          description?: string;
          url: string;
          created_at?: number;
        }>;
      };

      return (data.data ?? [])
        .map((j): NormalizedJob => ({
          source: "arbeitnow",
          externalId: j.slug,
          title: j.title,
          company: j.company_name,
          location: j.remote ? `Remote · ${j.location ?? ""}`.trim() : j.location,
          description: j.description,
          url: j.url,
          postedAt: j.created_at ? new Date(j.created_at * 1000) : undefined,
        }))
        .filter((j) => matchesQuery(j, query, location))
        .slice(0, 40);
    },
  };
}

export function createRemoteOkProvider(): JobSearchProvider {
  return {
    id: "remoteok",
    async search({ query, location }) {
      const res = await fetch("https://remoteok.com/api", {
        headers: {
          Accept: "application/json",
          "User-Agent": "Searchy/1.0 (personal job search)",
        },
        next: { revalidate: 1800 },
      });
      if (!res.ok) throw new Error(`RemoteOK API error ${res.status}`);
      const data = (await res.json()) as Array<Record<string, unknown>>;
      const rows = data.filter((row) => row.id && row.position);

      return rows
        .map((j): NormalizedJob => {
          const tags = Array.isArray(j.tags) ? (j.tags as string[]).join(" ") : "";
          return {
            source: "remoteok",
            externalId: String(j.id),
            title: String(j.position),
            company: String(j.company ?? "Unknown"),
            location: j.location ? String(j.location) : "Remote",
            description: `${tags} ${j.description ?? ""}`.trim(),
            url: j.url ? String(j.url) : `https://remoteok.com/remote-jobs/${j.id}`,
            postedAt: j.date ? new Date(String(j.date)) : undefined,
            salaryMin: typeof j.salary_min === "number" ? j.salary_min : undefined,
            salaryMax: typeof j.salary_max === "number" ? j.salary_max : undefined,
          };
        })
        .filter((j) => matchesQuery(j, query, location))
        .slice(0, 40);
    },
  };
}
