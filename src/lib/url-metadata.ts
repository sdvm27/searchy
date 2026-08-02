export async function fetchUrlMetadata(url: string): Promise<{
  title?: string;
  description?: string;
}> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Searchy/1.0",
      Accept: "text/html",
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return {};
  const html = await res.text();

  const og = (prop: string) => {
    const m = html.match(
      new RegExp(
        `<meta[^>]+property=["']og:${prop}["'][^>]+content=["']([^"']+)["']`,
        "i",
      ),
    );
    return m?.[1];
  };

  const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];

  return {
    title: og("title") ?? titleTag ?? undefined,
    description: og("description") ?? undefined,
  };
}
