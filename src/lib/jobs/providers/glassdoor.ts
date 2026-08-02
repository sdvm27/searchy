import type { JobSearchProvider, NormalizedJob } from "../types";
import { fetchText, isGlassdoorBlocked } from "../scrape-utils";

type GlassdoorJob = {
  jobListingId?: number;
  jobview?: {
    job?: {
      listingId?: number;
      jobTitleText?: string;
      employer?: { name?: string };
      location?: { name?: string };
      header?: { adOrderId?: number };
      jobDesc?: string;
      payPeriodAdjustedPay?: { p10?: number; p90?: number };
    };
  };
};

type GlassdoorResponse = {
  success?: boolean;
  data?: {
    jobListings?: GlassdoorJob[];
  };
};

export function createGlassdoorProvider(): JobSearchProvider {
  return {
    id: "glassdoor",
    async search({ query, location }) {
      const params = new URLSearchParams({
        "sc.keyword": query.trim() || "software engineer",
        jobType: "all",
        fromAge: "-1",
        minSalary: "0",
        includeNoSalaryJobs: "true",
        radius: "100",
        cityId: "-1",
        minRating: "0.0",
        sgId: "-1",
        seniorityType: "all",
        companyId: "-1",
        employerSizes: "0",
        applicationType: "0",
        remoteWorkType: "0",
      });

      if (location?.trim()) {
        params.set("locKeyword", location.trim());
        params.set("locT", "C");
      }

      const url = `https://www.glassdoor.com/Services/job/search.htm?${params}`;
      const body = await fetchText(url, {
        referer: "https://www.glassdoor.com/",
        headers: {
          Accept: "application/json, text/javascript, */*; q=0.01",
          "X-Requested-With": "XMLHttpRequest",
        },
      });

      if (isGlassdoorBlocked(body)) {
        throw new Error(
          "Glassdoor blocked this request (security page). Try LinkedIn or Foundit instead.",
        );
      }

      let parsed: GlassdoorResponse;
      try {
        parsed = JSON.parse(body) as GlassdoorResponse;
      } catch {
        throw new Error(
          "Glassdoor did not return JSON (likely blocked or layout changed).",
        );
      }

      const listings = parsed.data?.jobListings ?? [];
      const jobs: NormalizedJob[] = [];

      for (const row of listings) {
        const job = row.jobview?.job;
        if (!job?.jobTitleText) continue;

        const id = String(job.listingId ?? row.jobListingId ?? job.header?.adOrderId ?? "");
        const payMin = job.payPeriodAdjustedPay?.p10;
        const payMax = job.payPeriodAdjustedPay?.p90;

        jobs.push({
          source: "glassdoor",
          externalId: id || job.jobTitleText,
          title: job.jobTitleText,
          company: job.employer?.name ?? "Unknown company",
          location: job.location?.name,
          description: job.jobDesc?.slice(0, 2000),
          salaryMin: payMin ? Math.round(payMin) : undefined,
          salaryMax: payMax ? Math.round(payMax) : undefined,
          salaryCurrency: "USD",
          url: id
            ? `https://www.glassdoor.com/job-listing/j?jl=${id}`
            : `https://www.glassdoor.com/Job/jobs.htm?sc.keyword=${encodeURIComponent(query)}`,
        });
      }

      if (jobs.length === 0) {
        throw new Error("Glassdoor returned no jobs for this query.");
      }

      return jobs;
    },
  };
}
