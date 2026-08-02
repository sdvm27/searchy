import type { FitBreakdown } from "@/lib/db/schema";
import type { ApplicationStatus } from "@/lib/constants";

export type ApplicationRow = {
  id: string;
  status: ApplicationStatus;
  title: string;
  company: string;
  location: string | null;
  salaryNotes: string | null;
  sourceUrl: string | null;
  source: string | null;
  fitScore: number | null;
  fitBreakdown: FitBreakdown | null;
  appliedAt: string | null;
  notes: string | null;
  updatedAt: string;
};

export type SearchResultRow = {
  listing: {
    id: string;
    title: string;
    company: string;
    location: string | null;
    salaryMin: number | null;
    salaryMax: number | null;
    salaryCurrency?: string | null;
    salaryNotes?: string | null;
    url: string;
    source: string;
    description: string | null;
  };
  fitScore: number;
  fitBreakdown: FitBreakdown;
};
