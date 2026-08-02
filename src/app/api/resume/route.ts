import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getLocalUserId } from "@/lib/local-user";
import { db } from "@/lib/db";
import { profiles, resumes } from "@/lib/db/schema";
import { inferExperienceYears, parseResumeBuffer } from "@/lib/resume/parse";
import { getOrCreateProfile } from "@/lib/profile";

export async function POST(req: Request) {
  const userId = getLocalUserId();

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return jsonError("Missing file");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let parsedText: string;
  try {
    parsedText = await parseResumeBuffer(buffer, file.type || "application/octet-stream");
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "Parse failed");
  }

  if (!parsedText) {
    return jsonError("Could not extract text from file");
  }

  await db.insert(resumes).values({
    userId,
    fileName: file.name,
    mimeType: file.type || "application/octet-stream",
    parsedText,
  });

  const years = inferExperienceYears(parsedText);
  const profile = await getOrCreateProfile(db, userId);

  await db
    .update(profiles)
    .set({
      experienceYears: years ?? profile.experienceYears,
      updatedAt: new Date(),
    })
    .where(eq(profiles.userId, userId));

  const latestResume = await db.query.resumes.findFirst({
    where: eq(resumes.userId, userId),
    orderBy: [desc(resumes.uploadedAt)],
  });

  return NextResponse.json({ resume: latestResume, parsedLength: parsedText.length });
}
