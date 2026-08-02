import { eq } from "drizzle-orm";
import type { Db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";

export async function getOrCreateProfile(database: Db, userId: string) {
  const existing = await database.query.profiles.findFirst({
    where: eq(profiles.userId, userId),
  });
  if (existing) return existing;

  const [created] = await database
    .insert(profiles)
    .values({ userId })
    .returning();
  return created;
}
