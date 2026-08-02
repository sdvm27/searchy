import * as cheerio from "cheerio";
import type { JobSearchProvider, NormalizedJob } from "../types";
import { fetchText, jobIdFromUrl } from "../scrape-utils";

const GUEST_SEARCH =
  "https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search";

export function createLinkedInProvider(): JobSearchProvider {
  return {
    id: "linkedin",
    async search({ query, location, page = 1 }) {
      const start = ((page ?? 1) - 1) * 25;
      const params = new URLSearchParams({
        keywords: query.trim() || "software engineer",
        start: String(start),
      });
      if (location?.trim()) {
        params.set("location", location.trim());
      }

      const url = `${GUEST_SEARCH}?${params}`;
      const html = await fetchText(url, {
        referer: "https://www.linkedin.com/jobs/search/",
      });

      const $ = cheerio.load(html);
      const jobs: NormalizedJob[] = [];

      $(".job-search-card").each((_, el) => {
        const card = $(el);
        const href = card.find("a.base-card__full-link").attr("href");
        const title =
          card.find("h3.base-search-card__title").text().trim() ||
          card.find(".sr-only").first().text().trim();
        const company =
          card.find("h4.base-search-card__subtitle").text().trim() ||
          card.find(".artdeco-entity-lockup__subtitle").text().trim();
        const loc = card.find(".job-search-card__location").text().trim();
        const urn = card.attr("data-entity-urn");
        const id =
          urn?.match(/jobPosting:(\d+)/)?.[1] ??
          (href ? jobIdFromUrl(href, /-(\d+)(?:\?|$)/) : "");

        if (!title || !company || !href) return;

        jobs.push({
          source: "linkedin",
          externalId: id || href,
          title,
          company,
          location: loc || undefined,
          url: href.startsWith("http") ? href : `https://www.linkedin.com${href}`,
          description: card.find(".job-search-card__snippet").text().trim() || undefined,
        });
      });

      if (jobs.length === 0 && html.length < 500) {
        throw new Error("LinkedIn returned no jobs — may be rate-limited");
      }

      return jobs;
    },
  };
}
