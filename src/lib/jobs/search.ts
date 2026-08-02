import { createFounditProvider } from "./providers/foundit";
import { createGlassdoorProvider } from "./providers/glassdoor";
import { createIndeedProvider } from "./providers/indeed";
import { createLinkedInProvider } from "./providers/linkedin";
import {
  createArbeitnowProvider,
  createRemoteOkProvider,
  createRemotiveProvider,
} from "./providers/free-feeds";
import { dedupeJobs, type JobSearchProvider, type NormalizedJob } from "./types";
import type { JobFeedId } from "@/lib/constants";
import { JOB_FEEDS } from "@/lib/constants";

const FEED_IDS = new Set(JOB_FEEDS.map((f) => f.id));

function getProvider(id: JobFeedId, payRegion?: string | null): JobSearchProvider {
  switch (id) {
    case "remotive":
      return createRemotiveProvider();
    case "arbeitnow":
      return createArbeitnowProvider();
    case "remoteok":
      return createRemoteOkProvider();
    case "foundit":
      return createFounditProvider();
    case "linkedin":
      return createLinkedInProvider();
    case "indeed":
      return createIndeedProvider(payRegion ?? undefined);
    case "glassdoor":
      return createGlassdoorProvider();
    default:
      throw new Error(`Unknown feed: ${id}`);
  }
}

export async function searchJobs(params: {
  query: string;
  location?: string;
  feeds?: string | null;
  payRegion?: string | null;
}): Promise<{ jobs: NormalizedJob[]; warnings: string[] }> {
  const feedIds = (params.feeds ?? "remotive,arbeitnow,remoteok")
    .split(",")
    .map((s) => s.trim())
    .filter((id): id is JobFeedId => FEED_IDS.has(id as JobFeedId));

  const providers = feedIds.map((id) => getProvider(id, params.payRegion));
  if (providers.length === 0) {
    throw new Error("Select at least one job feed in Profile.");
  }

  const batches = await Promise.allSettled(
    providers.map((p) =>
      p.search({ query: params.query, location: params.location, country: "us" }),
    ),
  );

  const warnings: string[] = [];
  const jobs: NormalizedJob[] = [];

  batches.forEach((result, i) => {
    const feedId = feedIds[i];
    if (result.status === "fulfilled") {
      jobs.push(...result.value);
    } else {
      const msg =
        result.reason instanceof Error
          ? result.reason.message
          : "Unknown error";
      warnings.push(`${feedId}: ${msg}`);
    }
  });

  const deduped = dedupeJobs(jobs).filter((j) => j.url);

  if (deduped.length === 0 && warnings.length > 0) {
    throw new Error(warnings.join(" · "));
  }

  return { jobs: deduped, warnings };
}
