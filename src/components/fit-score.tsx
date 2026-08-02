import type { FitBreakdown } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

export function FitScoreBadge({ score }: { score: number | null | undefined }) {
  if (score == null) return null;
  const tone =
    score >= 75 ? "bg-emerald-100 text-emerald-900" : score >= 50 ? "bg-amber-100 text-amber-900" : "bg-stone-200 text-stone-700";
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums", tone)}>
      {score}% fit
    </span>
  );
}

export function FitBreakdownList({ breakdown }: { breakdown: FitBreakdown | null | undefined }) {
  if (!breakdown) return null;
  const items = [
    breakdown.location?.note,
    breakdown.pay?.note,
    breakdown.experience?.note,
    breakdown.skills?.note,
    breakdown.textMatch?.note,
  ].filter(Boolean);
  if (items.length === 0) return null;
  return (
    <ul className="mt-2 space-y-1 text-xs text-stone-600">
      {items.map((note) => (
        <li key={note}>• {note}</li>
      ))}
    </ul>
  );
}
