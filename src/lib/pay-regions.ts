export const PAY_REGIONS = [
  {
    id: "us",
    label: "United States",
    currency: "USD",
    /** Local currency units per 1 USD (for converting listed USD jobs). */
    unitsPerUsd: 1,
    salaryHint: "e.g. 120000 – 180000",
  },
  {
    id: "eu",
    label: "European Union",
    currency: "EUR",
    unitsPerUsd: 0.92,
    salaryHint: "e.g. 55000 – 95000",
  },
  {
    id: "in",
    label: "India",
    currency: "INR",
    unitsPerUsd: 83,
    salaryHint: "e.g. 1500000 – 4000000",
  },
  {
    id: "sg",
    label: "Singapore",
    currency: "SGD",
    unitsPerUsd: 1.35,
    salaryHint: "e.g. 90000 – 180000",
  },
] as const;

export type PayRegionId = (typeof PAY_REGIONS)[number]["id"];

export function getPayRegion(id: string | null | undefined) {
  return PAY_REGIONS.find((r) => r.id === id) ?? PAY_REGIONS[0];
}

export function getUnitsPerUsd(currency: string): number {
  const region = PAY_REGIONS.find((r) => r.currency === currency);
  return region?.unitsPerUsd ?? 1;
}

export function convertSalary(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
): number {
  if (fromCurrency === toCurrency) return amount;
  const usd = amount / getUnitsPerUsd(fromCurrency);
  return Math.round(usd * getUnitsPerUsd(toCurrency));
}

/** Most free job feeds list compensation in USD. */
export function jobSalaryToLocal(
  amountUsd: number,
  regionId: string | null | undefined,
): number {
  const region = getPayRegion(regionId);
  return Math.round(amountUsd * region.unitsPerUsd);
}

export function formatSalaryRange(
  min: number | null | undefined,
  max: number | null | undefined,
  regionId: string | null | undefined,
): string | null {
  if (min == null && max == null) return null;
  const region = getPayRegion(regionId);
  const fmt = (n: number) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: region.currency,
      maximumFractionDigits: 0,
    }).format(n);

  if (min != null && max != null) return `${fmt(min)} – ${fmt(max)}`;
  if (min != null) return `from ${fmt(min)}`;
  return `up to ${fmt(max!)}`;
}
