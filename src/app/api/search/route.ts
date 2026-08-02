import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getLocalUserId } from "@/lib/local-user";
import { db } from "@/lib/db";
import { getOrCreateProfile } from "@/lib/profile";
import { searchJobs } from "@/lib/jobs/search";
import { scoreJob } from "@/lib/scoring";
import { jobListings, resumes, searchResults, searchRuns } from "@/lib/db/schema";

export async function POST(req: Request) {
  const userId = getLocalUserId();
  const body = await req.json();

  const profile = await getOrCreateProfile(db, userId);
  const latestResume = await db.query.resumes.findFirst({
    where: eq(resumes.userId, userId),
    orderBy: [desc(resumes.uploadedAt)],
  });

  const query =
    body.query ??
    profile.keywordsBoost?.split(",")[0]?.trim() ??
    "software engineer";
  const location = body.location ?? profile.location ?? undefined;

  let jobs;
  let searchWarnings: string[] = [];
  try {
    const result = await searchJobs({
      query,
      location,
      feeds: profile.jobFeeds,
      payRegion: profile.payRegion,
    });
    jobs = result.jobs;
    searchWarnings = result.warnings;
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "Search failed", 502);
  }

  const [run] = await db
    .insert(searchRuns)
    .values({
      userId,
      querySnapshot: { query, location, feeds: profile.jobFeeds },
    })
    .returning();

  const profileForScoring = {
    location: profile.location,
    remoteOnly: profile.remoteOnly === 1,
    salaryMin: profile.salaryMin,
    salaryMax: profile.salaryMax,
    payRegion: profile.payRegion,
    experienceYears: profile.experienceYears,
    seniorityBand: profile.seniorityBand,
    keywordsBlock: profile.keywordsBlock,
    keywordsBoost: profile.keywordsBoost,
    resumeText: latestResume?.parsedText,
  };

  const results = [];
  for (const job of jobs) {
    const { fitScore, fitBreakdown, hardExclude } = await scoreJob(profileForScoring, {
      title: job.title,
      company: job.company,
      location: job.location,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      salaryCurrency: job.salaryCurrency,
      description: job.description,
    });
    if (hardExclude) continue;

    const [listing] = await db
      .insert(jobListings)
      .values({
        source: job.source,
        externalId: job.externalId,
        title: job.title,
        company: job.company,
        location: job.location,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        description: job.description,
        url: job.url,
        postedAt: job.postedAt,
      })
      .onConflictDoUpdate({
        target: [jobListings.source, jobListings.externalId],
        set: {
          title: job.title,
          company: job.company,
          location: job.location,
          salaryMin: job.salaryMin,
          salaryMax: job.salaryMax,
          description: job.description,
          url: job.url,
          cachedAt: new Date(),
        },
      })
      .returning();

    await db.insert(searchResults).values({
      searchRunId: run.id,
      jobListingId: listing.id,
      fitScore,
      fitBreakdown,
    });

    results.push({
      listing: {
        ...listing,
        salaryCurrency: job.salaryCurrency ?? null,
        salaryNotes: job.salaryNotes ?? null,
      },
      fitScore,
      fitBreakdown,
    });
  }

  results.sort((a, b) => b.fitScore - a.fitScore);

  return NextResponse.json({
    searchRunId: run.id,
    payRegion: profile.payRegion ?? "us",
    warnings: searchWarnings,
    results,
  });
}
