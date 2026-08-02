import type { FitBreakdown } from "@/lib/db/schema";
import type { SeniorityBand } from "@/lib/constants";
import { convertSalary, formatSalaryRange, getPayRegion } from "@/lib/pay-regions";
import { extractSkillTokens } from "@/lib/resume/parse";

export type ProfileForScoring = {
  location?: string | null;
  remoteOnly?: boolean;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  payRegion?: string | null;
  experienceYears?: number | null;
  seniorityBand?: SeniorityBand | null;
  keywordsBlock?: string | null;
  keywordsBoost?: string | null;
  resumeText?: string | null;
};

export type JobForScoring = {
  title: string;
  company: string;
  location?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  description?: string | null;
};

function parseRequiredYears(text: string): number | null {
  const m = text.match(/(\d+)\+?\s*years?/i);
  return m ? parseInt(m[1], 10) : null;
}

const SENIORITY_RANK: Record<SeniorityBand, number> = {
  intern: 0,
  junior: 1,
  mid: 2,
  senior: 3,
  staff: 4,
  lead: 4,
};

function seniorityFromTitle(title: string | undefined | null): SeniorityBand | null {
  if (!title) return null;
  const t = title.toLowerCase();
  if (/\b(intern|internship)\b/.test(t)) return "intern";
  if (/\b(junior|jr\.?|entry)\b/.test(t)) return "junior";
  if (/\b(senior|sr\.?|staff|principal|lead)\b/.test(t)) return "senior";
  if (/\b(mid|ii|2)\b/.test(t)) return "mid";
  return null;
}

/** Simple TF-style overlap between resume and job text (no ML APIs). */
export function scoreTextOverlap(
  resumeText: string | null | undefined,
  job: JobForScoring,
): FitBreakdown["textMatch"] {
  if (!resumeText?.trim()) {
    return { score: 0, note: "Upload a resume for text matching" };
  }
  const resumeWords = new Set(
    resumeText
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3),
  );
  const jobWords = [
    ...new Set(
      `${job.title} ${job.description ?? ""}`
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length > 3),
    ),
  ];
  if (jobWords.length === 0) {
    return { score: 50, note: "Limited job description text" };
  }
  const overlap = jobWords.filter((w) => resumeWords.has(w)).length;
  const score = Math.round((overlap / jobWords.length) * 100);
  return {
    score,
    note: `${overlap} descriptive terms overlap with your resume`,
  };
}

export function scoreLocation(
  profile: ProfileForScoring,
  job: JobForScoring,
): FitBreakdown["location"] {
  const loc = (job.location ?? "").toLowerCase();
  const pref = (profile.location ?? "").toLowerCase();
  const remoteOnly = profile.remoteOnly ?? false;

  if (remoteOnly) {
    const remote =
      loc.includes("remote") ||
      (job.description ?? "").toLowerCase().includes("remote");
    return {
      pass: remote,
      note: remote ? "Remote-friendly" : "Remote required but not indicated",
    };
  }

  if (!pref) {
    return { pass: true, note: "No location preference set" };
  }

  const city = pref.split(",")[0].trim();
  const pass =
    loc.includes(city) ||
    loc.includes("remote") ||
    pref.split(",").some((part) => loc.includes(part.trim()));
  return {
    pass,
    note: pass ? "Location matches preference" : `Outside preferred area (${pref})`,
  };
}

export function scorePay(
  profile: ProfileForScoring,
  job: JobForScoring,
): FitBreakdown["pay"] {
  const userMin = profile.salaryMin;
  const region = getPayRegion(profile.payRegion);
  if (userMin == null) {
    return { pass: true, note: "No minimum salary set" };
  }
  const jobMaxRaw = job.salaryMax ?? job.salaryMin ?? 0;
  if (jobMaxRaw <= 0) {
    return { pass: true, note: "Salary not listed" };
  }
  const jobCurrency = job.salaryCurrency ?? "USD";
  const userCurrency = region.currency;
  const jobMaxLocal =
    jobCurrency === userCurrency
      ? jobMaxRaw
      : convertSalary(jobMaxRaw, jobCurrency, userCurrency);
  const pass = jobMaxLocal >= userMin;
  const formatted = formatSalaryRange(userMin, null, profile.payRegion);
  return {
    pass,
    note: pass
      ? `Listed pay meets your minimum (${formatted})`
      : `Listed max ~${formatSalaryRange(jobMaxLocal, null, profile.payRegion)} below min ${formatted}`,
  };
}

export function scoreExperience(
  profile: ProfileForScoring,
  job: JobForScoring,
): FitBreakdown["experience"] {
  const text = `${job.title} ${job.description ?? ""}`;
  const required = parseRequiredYears(text);
  const userYears = profile.experienceYears;
  const titleSeniority = seniorityFromTitle(job.title);
  const userRank = profile.seniorityBand
    ? SENIORITY_RANK[profile.seniorityBand]
    : 2;

  if (required != null && userYears != null) {
    const pass = userYears >= required;
    return {
      pass,
      note: pass
        ? `Meets ${required}+ years requirement`
        : `Requires ~${required} years; you have ${userYears}`,
    };
  }

  if (titleSeniority != null) {
    const jobRank = SENIORITY_RANK[titleSeniority];
    const pass = userRank >= jobRank - 1;
    return {
      pass,
      note: pass
        ? "Seniority level looks compatible"
        : `Role looks ${titleSeniority}; your band is ${profile.seniorityBand}`,
    };
  }

  return { pass: true, note: "Experience level unclear from listing" };
}

export function scoreSkills(
  resumeText: string | null | undefined,
  job: JobForScoring,
): { score: number; matched: string[]; note: string } {
  if (!resumeText) {
    return { score: 0, matched: [], note: "Upload a resume for skill matching" };
  }
  const resumeSkills = extractSkillTokens(resumeText);
  const jobSkills = extractSkillTokens(
    `${job.title} ${job.description ?? ""}`,
  );
  const resumeSet = new Set(resumeSkills);
  const matched = jobSkills.filter((s) => resumeSet.has(s));
  const score =
    jobSkills.length === 0 ? 50 : Math.round((matched.length / jobSkills.length) * 100);
  return {
    score,
    matched: matched.slice(0, 12),
    note: `${matched.length} skill terms overlap`,
  };
}

export async function scoreJob(
  profile: ProfileForScoring,
  job: JobForScoring,
): Promise<{ fitScore: number; fitBreakdown: FitBreakdown; hardExclude: boolean }> {
  const block = (profile.keywordsBlock ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const haystack = `${job.title ?? ""} ${job.company ?? ""} ${job.description ?? ""}`.toLowerCase();
  if (block.some((kw) => haystack.includes(kw))) {
    return {
      fitScore: 0,
      fitBreakdown: {
        skills: { score: 0, matched: [], note: "Blocked by keyword filter" },
      },
      hardExclude: true,
    };
  }

  const boost = (profile.keywordsBoost ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  let boostBonus = 0;
  if (boost.length > 0 && boost.some((kw) => haystack.includes(kw))) {
    boostBonus = 8;
  }

  const location = scoreLocation(profile, job);
  const pay = scorePay(profile, job);
  const experience = scoreExperience(profile, job);
  const skillsResult = scoreSkills(profile.resumeText, job);
  const textMatch = scoreTextOverlap(profile.resumeText, job);

  const hardExclude =
    (location && !location.pass && profile.remoteOnly) ||
    (pay && !pay.pass && (job.salaryMax ?? job.salaryMin ?? 0) > 0) ||
    (experience && !experience.pass && parseRequiredYears(`${job.description}`) != null);

  const weights = { location: 15, pay: 20, experience: 20, skills: 25, textMatch: 20 };
  let total = 0;
  let weightSum = 0;

  if (location) {
    total += (location.pass ? 1 : 0.3) * weights.location;
    weightSum += weights.location;
  }
  if (pay) {
    total += (pay.pass ? 1 : 0.2) * weights.pay;
    weightSum += weights.pay;
  }
  if (experience) {
    total += (experience.pass ? 1 : 0.4) * weights.experience;
    weightSum += weights.experience;
  }
  total += (skillsResult.score / 100) * weights.skills;
  weightSum += weights.skills;
  total += ((textMatch?.score ?? 0) / 100) * weights.textMatch;
  weightSum += weights.textMatch;

  let fitScore = weightSum > 0 ? Math.round((total / weightSum) * 100) : 0;
  fitScore = Math.min(100, fitScore + boostBonus);

  return {
    fitScore,
    fitBreakdown: {
      location,
      pay,
      experience,
      skills: skillsResult,
      textMatch,
    },
    hardExclude: Boolean(hardExclude),
  };
}
