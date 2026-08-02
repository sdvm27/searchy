export const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

export async function fetchText(
  url: string,
  init?: RequestInit & { referer?: string },
): Promise<string> {
  const { referer, ...rest } = init ?? {};
  const res = await fetch(url, {
    ...rest,
    headers: {
      ...BROWSER_HEADERS,
      ...(referer ? { Referer: referer } : {}),
      ...rest.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
  }
  return res.text();
}

export function isIndeedBlocked(html: string): boolean {
  return (
    html.includes("INDEED_CLOUDFLARE_STATIC_PAGE") ||
    html.includes("Security Check - Indeed.com") ||
    html.includes("PAGE_TYPE:\"captcha\"")
  );
}

export function isGlassdoorBlocked(html: string): boolean {
  return (
    html.includes("<title>Security | Glassdoor") ||
    html.includes("weren’t able to locate that page")
  );
}

export function jobIdFromUrl(url: string, pattern: RegExp): string {
  const m = url.match(pattern);
  return m?.[1] ?? url;
}
