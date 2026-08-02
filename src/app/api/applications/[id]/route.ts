import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getLocalUserId } from "@/lib/local-user";
import { db } from "@/lib/db";
import { APPLICATION_STATUSES } from "@/lib/constants";
import type { ApplicationStatus } from "@/lib/constants";
import { applications } from "@/lib/db/schema";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const userId = getLocalUserId();
  const { id } = await params;
  const body = await req.json();

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (body.status !== undefined) {
    if (!APPLICATION_STATUSES.includes(body.status)) {
      return jsonError("Invalid status");
    }
    updates.status = body.status as ApplicationStatus;
    if (body.status === "applied" && !body.appliedAt) {
      updates.appliedAt = new Date();
    }
  }
  if (body.appliedAt !== undefined) {
    updates.appliedAt = body.appliedAt ? new Date(body.appliedAt) : null;
  }
  if (body.notes !== undefined) updates.notes = body.notes;
  if (body.title !== undefined) updates.title = body.title;
  if (body.company !== undefined) updates.company = body.company;
  if (body.location !== undefined) updates.location = body.location;
  if (body.salaryNotes !== undefined) updates.salaryNotes = body.salaryNotes;
  if (body.sourceUrl !== undefined) updates.sourceUrl = body.sourceUrl;
  if (body.contact !== undefined) updates.contact = body.contact;
  if (body.nextFollowUp !== undefined) {
    updates.nextFollowUp = body.nextFollowUp ? new Date(body.nextFollowUp) : null;
  }

  const [row] = await db
    .update(applications)
    .set(updates)
    .where(and(eq(applications.id, id), eq(applications.userId, userId)))
    .returning();

  if (!row) return jsonError("Not found", 404);
  return NextResponse.json({ application: row });
}

export async function DELETE(_req: Request, { params }: Params) {
  const userId = getLocalUserId();
  const { id } = await params;

  const [row] = await db
    .delete(applications)
    .where(and(eq(applications.id, id), eq(applications.userId, userId)))
    .returning();

  if (!row) return jsonError("Not found", 404);
  return NextResponse.json({ ok: true });
}
