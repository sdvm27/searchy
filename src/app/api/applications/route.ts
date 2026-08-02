import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getLocalUserId } from "@/lib/local-user";
import { db } from "@/lib/db";
import { APPLICATION_STATUSES } from "@/lib/constants";
import { applications } from "@/lib/db/schema";
import type { ApplicationStatus } from "@/lib/constants";

export async function GET() {
  const userId = getLocalUserId();
  const rows = await db.query.applications.findMany({
    where: eq(applications.userId, userId),
    orderBy: [desc(applications.updatedAt)],
  });
  return NextResponse.json({ applications: rows });
}

export async function POST(req: Request) {
  const userId = getLocalUserId();
  const body = await req.json();

  if (!body.title || !body.company) {
    return jsonError("title and company are required");
  }

  const status = (body.status ?? "saved") as ApplicationStatus;
  if (!APPLICATION_STATUSES.includes(status)) {
    return jsonError("Invalid status");
  }

  const [row] = await db
    .insert(applications)
    .values({
      userId,
      jobListingId: body.jobListingId ?? null,
      status,
      title: body.title,
      company: body.company,
      location: body.location ?? null,
      salaryNotes: body.salaryNotes ?? null,
      sourceUrl: body.sourceUrl ?? null,
      source: body.source ?? null,
      fitScore: body.fitScore ?? null,
      fitBreakdown: body.fitBreakdown ?? null,
      appliedAt: body.appliedAt ? new Date(body.appliedAt) : null,
      notes: body.notes ?? null,
    })
    .returning();

  return NextResponse.json({ application: row });
}
