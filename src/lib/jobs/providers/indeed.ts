import * as cheerio from "cheerio";
import type { JobSearchProvider, NormalizedJob } from "../types";
import { fetchText, isIndeedBlocked } from "../scrape-utils";

function indeedHost(payRegion?: string): string {
  if (payRegion === "in") return "https://in.indeed.com";
  if (payRegion === "sg") return "https://sg.indeed.com";
  return "https://www.indeed.com";
}

export function createIndeedProvider(payRegionHint?: string): JobSearchProvider {
  return {
    id: "indeed",
    async search({ query, location }) {
      const base = indeedHost(payRegionHint);
      const params = new URLSearchParams({
        q: query.trim() || "software engineer",
      });
      if (location?.trim()) {
        params.set("l", location.trim());
      }

      const url = `${base}/jobs?${params}`;
      const html = await fetchText(url, { referer: base });

      if (isIndeedBlocked(html)) {
        throw new Error(
          "Indeed blocked this request (Cloudflare). Results may work from your browser IP later, or use LinkedIn/Foundit.",
        );
      }

      const $ = cheerio.load(html);
      const jobs: NormalizedJob[] = [];

      $("div.job_seen_beacon, div.jobsearch-SerpJobCard, .result").each((_, el) => {
        const card = $(el);
        const title = card.find("h2.jobTitle span").attr("title") ||
          card.find("h2.jobTitle").text().trim();
        const company = card.find('[data-testid="company-name"]').text().trim() ||
          card.find(".companyName").text().trim();
        const loc = card.find('[data-testid="text-location"]').text().trim() ||
          card.find(".companyLocation").text().trim();
        const link = card.find("h2.jobTitle a").attr("href") ||
          card.find("a.jcs-JobTitle").attr("href");
        const jk = card.find("[data-jk]").attr("data-jk") ||
          (link?.match(/jk=([a-f0-9]+)/)?.[1]);

        if (!title || !link) return;

        const jobUrl = link.startsWith("http") ? link : `${base}${link}`;

        jobs.push({
          source: "indeed",
          externalId: jk ?? jobUrl,
          title,
          company: company || "Unknown company",
          location: loc || undefined,
          url: jobUrl,
          description: card.find(".job-snippet").text().trim() || undefined,
        });
      });

      if (jobs.length === 0) {
        throw new Error(
          "Indeed returned no parseable jobs (page layout may have changed or access was limited).",
        );
      }

      return jobs;
    },
  };
}
