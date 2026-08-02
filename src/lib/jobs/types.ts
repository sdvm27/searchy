export type NormalizedJob = {
  source: string;
  externalId: string;
  title: string;
  company: string;
  location?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryNotes?: string;
  description?: string;
  url: string;
  postedAt?: Date;
};

export interface JobSearchProvider {
  id: string;
  search(params: {
    query: string;
    location?: string;
    country: string;
    page?: number;
  }): Promise<NormalizedJob[]>;
}

export function dedupeJobs(jobs: NormalizedJob[]): NormalizedJob[] {
  const seen = new Set<string>();
  const out: NormalizedJob[] = [];
  for (const job of jobs) {
    const key = `${(job.company ?? "").toLowerCase()}|${(job.title ?? "").toLowerCase()}|${(job.location ?? "").toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(job);
  }
  return out;
}
