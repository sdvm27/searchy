import {
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import type { ApplicationStatus, SeniorityBand } from "@/lib/constants";

export type FitBreakdown = {
  location?: { pass: boolean; note: string };
  pay?: { pass: boolean; note: string };
  experience?: { pass: boolean; note: string };
  skills?: { score: number; matched: string[]; note: string };
  textMatch?: { score: number; note: string };
};

export const users = sqliteTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  email: text("email").notNull().unique(),
  name: text("name"),
  passwordHash: text("password_hash").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const profiles = sqliteTable("profiles", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().unique(),
  location: text("location"),
  remoteOnly: integer("remote_only").notNull().default(0),
  salaryMin: integer("salary_min"),
  salaryMax: integer("salary_max"),
  salaryCurrency: text("salary_currency").default("USD"),
  salaryPeriod: text("salary_period").default("annual"),
  payRegion: text("pay_region").$type<import("@/lib/pay-regions").PayRegionId>().default("us"),
  experienceYears: integer("experience_years"),
  seniorityBand: text("seniority_band").$type<SeniorityBand>().default("mid"),
  keywordsBoost: text("keywords_boost"),
  keywordsBlock: text("keywords_block"),
  /** Comma-separated feed ids: remotive, arbeitnow, remoteok */
  jobFeeds: text("job_feeds").default("remotive,arbeitnow,remoteok"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const resumes = sqliteTable("resumes", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull(),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  parsedText: text("parsed_text").notNull(),
  uploadedAt: integer("uploaded_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const jobListings = sqliteTable(
  "job_listings",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    source: text("source").notNull(),
    externalId: text("external_id").notNull(),
    title: text("title").notNull(),
    company: text("company").notNull(),
    location: text("location"),
    salaryMin: integer("salary_min"),
    salaryMax: integer("salary_max"),
    description: text("description"),
    url: text("url").notNull(),
    postedAt: integer("posted_at", { mode: "timestamp" }),
    cachedAt: integer("cached_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("job_listings_source_external_idx").on(t.source, t.externalId),
  ],
);

export const searchRuns = sqliteTable("search_runs", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull(),
  querySnapshot: text("query_snapshot", { mode: "json" }).$type<
    Record<string, unknown>
  >(),
  ranAt: integer("ran_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const searchResults = sqliteTable("search_results", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  searchRunId: text("search_run_id")
    .notNull()
    .references(() => searchRuns.id, { onDelete: "cascade" }),
  jobListingId: text("job_listing_id")
    .notNull()
    .references(() => jobListings.id, { onDelete: "cascade" }),
  fitScore: real("fit_score").notNull(),
  fitBreakdown: text("fit_breakdown", { mode: "json" }).$type<FitBreakdown>(),
});

export const applications = sqliteTable("applications", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull(),
  jobListingId: text("job_listing_id").references(() => jobListings.id, {
    onDelete: "set null",
  }),
  status: text("status").$type<ApplicationStatus>().notNull().default("saved"),
  title: text("title").notNull(),
  company: text("company").notNull(),
  location: text("location"),
  salaryNotes: text("salary_notes"),
  sourceUrl: text("source_url"),
  source: text("source"),
  fitScore: real("fit_score"),
  fitBreakdown: text("fit_breakdown", { mode: "json" }).$type<FitBreakdown>(),
  appliedAt: integer("applied_at", { mode: "timestamp" }),
  notes: text("notes"),
  contact: text("contact"),
  nextFollowUp: integer("next_follow_up", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const searchQuota = sqliteTable(
  "search_quota",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id").notNull(),
    day: text("day").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [uniqueIndex("search_quota_user_day_idx").on(t.userId, t.day)],
);
