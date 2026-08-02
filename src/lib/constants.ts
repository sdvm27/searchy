export const APPLICATION_STATUSES = [
  "saved",
  "applied",
  "phone_screen",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  saved: "Saved",
  applied: "Applied",
  phone_screen: "Phone screen",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

export const SENIORITY_BANDS = [
  "intern",
  "junior",
  "mid",
  "senior",
  "staff",
  "lead",
] as const;

export type SeniorityBand = (typeof SENIORITY_BANDS)[number];

export const JOB_FEEDS = [
  { id: "remotive", label: "Remotive (remote)" },
  { id: "arbeitnow", label: "Arbeitnow" },
  { id: "remoteok", label: "Remote OK" },
  { id: "foundit", label: "Foundit India (unofficial)" },
  { id: "linkedin", label: "LinkedIn (guest search)" },
  { id: "indeed", label: "Indeed (scrape)" },
  { id: "glassdoor", label: "Glassdoor (scrape)" },
] as const;

export type JobFeedId = (typeof JOB_FEEDS)[number]["id"];
