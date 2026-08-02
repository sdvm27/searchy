import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getLocalUserId } from "@/lib/local-user";
import { db } from "@/lib/db";
import { getPayRegion } from "@/lib/pay-regions";
import { getOrCreateProfile } from "@/lib/profile";
import { profiles, resumes } from "@/lib/db/schema";

export async function GET() {
  const userId = getLocalUserId();
  const profile = await getOrCreateProfile(db, userId);
  const latestResume = await db.query.resumes.findFirst({
    where: eq(resumes.userId, userId),
    orderBy: [desc(resumes.uploadedAt)],
  });
  return NextResponse.json({ profile, latestResume });
}

export async function PATCH(req: Request) {
  const userId = getLocalUserId();
  const body = await req.json();

  await getOrCreateProfile(db, userId);

  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (body.location !== undefined) patch.location = body.location;
  if (body.remoteOnly !== undefined) patch.remoteOnly = body.remoteOnly ? 1 : 0;
  if (body.salaryMin !== undefined) patch.salaryMin = body.salaryMin;
  if (body.salaryMax !== undefined) patch.salaryMax = body.salaryMax;
  if (body.salaryCurrency !== undefined) patch.salaryCurrency = body.salaryCurrency;
  if (body.salaryPeriod !== undefined) patch.salaryPeriod = body.salaryPeriod;
  if (body.experienceYears !== undefined) patch.experienceYears = body.experienceYears;
  if (body.seniorityBand !== undefined) patch.seniorityBand = body.seniorityBand;
  if (body.keywordsBoost !== undefined) patch.keywordsBoost = body.keywordsBoost;
  if (body.keywordsBlock !== undefined) patch.keywordsBlock = body.keywordsBlock;
  if (body.jobFeeds !== undefined) patch.jobFeeds = body.jobFeeds;
  if (body.payRegion !== undefined) {
    patch.payRegion = body.payRegion;
    patch.salaryCurrency = getPayRegion(body.payRegion).currency;
  }

  const [updated] = await db
    .update(profiles)
    .set(patch)
    .where(eq(profiles.userId, userId))
    .returning();

  if (!updated) return jsonError("Profile not found", 404);
  return NextResponse.json({ profile: updated });
}
