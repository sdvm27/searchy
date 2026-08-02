import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getLocalUserId } from "@/lib/local-user";
import { db } from "@/lib/db";
import { getOrCreateProfile } from "@/lib/profile";
import { scoreJob } from "@/lib/scoring";
import { fetchUrlMetadata } from "@/lib/url-metadata";
import { applications, resumes } from "@/lib/db/schema";

export async function POST(req: Request) {
  const userId = getLocalUserId();
  const body = await req.json();

  let title = body.title as string | undefined;
  let company = body.company as string | undefined;
  const location = body.location as string | undefined;
  let description = body.description as string | undefined;
  const sourceUrl = body.sourceUrl as string | undefined;
  const source = body.source as string | undefined;

  if (sourceUrl && (!title || !company)) {
    const meta = await fetchUrlMetadata(sourceUrl);
    title = title ?? meta.title;
    description = description ?? meta.description;
    if (!company && title) {
      const parts = title.split(/\s+[|\-–@]\s+/);
      if (parts.length > 1) {
        company = parts[parts.length - 1].trim();
        title = parts[0].trim();
      }
    }
  }

  if (!title) title = "Untitled role";
  if (!company) company = "Unknown company";

  const profile = await getOrCreateProfile(db, userId);
  const latestResume = await db.query.resumes.findFirst({
    where: eq(resumes.userId, userId),
    orderBy: [desc(resumes.uploadedAt)],
  });

  const { fitScore, fitBreakdown } = await scoreJob(
    {
      location: profile.location,
      remoteOnly: profile.remoteOnly === 1,
      salaryMin: profile.salaryMin,
      payRegion: profile.payRegion,
      experienceYears: profile.experienceYears,
      seniorityBand: profile.seniorityBand,
      keywordsBoost: profile.keywordsBoost,
      resumeText: latestResume?.parsedText,
    },
    { title, company, location, description },
  );

  const [application] = await db
    .insert(applications)
    .values({
      userId,
      status: "saved",
      title,
      company,
      location: location ?? null,
      sourceUrl: sourceUrl ?? null,
      source: source ?? (sourceUrl ? guessSource(sourceUrl) : "manual"),
      fitScore,
      fitBreakdown,
      notes: body.notes ?? null,
    })
    .returning();

  return NextResponse.json({ application });
}

function guessSource(url: string): string {
  if (url.includes("linkedin.com")) return "linkedin";
  if (url.includes("indeed.com")) return "indeed";
  if (url.includes("glassdoor.com")) return "glassdoor";
  return "import";
}
