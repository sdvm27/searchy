import mammoth from "mammoth";

export async function parseResumeBuffer(
  buffer: Buffer,
  mimeType: string,
): Promise<string> {
  if (mimeType === "application/pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    await parser.destroy();
    return result.text.trim();
  }

  if (
    mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mimeType === "application/msword"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value.trim();
  }

  if (mimeType.startsWith("text/")) {
    return buffer.toString("utf-8").trim();
  }

  throw new Error("Unsupported file type. Upload PDF, DOCX, or plain text.");
}

export function inferExperienceYears(resumeText: string): number | null {
  const patterns = [
    /(\d+)\+?\s*years?\s+(?:of\s+)?experience/i,
    /experience[:\s]+(\d+)\+?\s*years?/i,
  ];
  for (const p of patterns) {
    const m = resumeText.match(p);
    if (m) return parseInt(m[1], 10);
  }
  return null;
}

const SKILL_STOPWORDS = new Set([
  "and",
  "the",
  "with",
  "for",
  "experience",
  "years",
  "work",
  "team",
]);

export function extractSkillTokens(text: string): string[] {
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !SKILL_STOPWORDS.has(w));

  const phrases = text.match(
    /\b(?:typescript|javascript|python|java|react|node\.?js|aws|docker|kubernetes|sql|postgres|mongodb|go|rust|c\+\+|\.net|angular|vue|next\.?js|graphql|terraform|ci\/cd)\b/gi,
  );

  const set = new Set<string>();
  for (const w of raw) set.add(w);
  if (phrases) {
    for (const p of phrases) set.add(p.toLowerCase());
  }
  return [...set].slice(0, 80);
}
