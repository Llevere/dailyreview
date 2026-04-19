import {
  JINA_BASE,
  JINA_TIMEOUT_MS,
  MAX_CONTENT_CHARS,
  GEMINI_CONTENT_CHARS,
} from "./config";

export interface FetchedContent {
  fullContent: string;
  contentForGemini: string;
  mediaUrls: string[];
  readTimeMinutes: number;
}

export async function fetchArticleContent(
  url: string
): Promise<FetchedContent | null> {
  try {
    const res = await fetch(`${JINA_BASE}${url}`, {
      headers: { Accept: "text/markdown" },
      signal: AbortSignal.timeout(JINA_TIMEOUT_MS),
    });

    if (!res.ok) return null;

    const text = await res.text();
    if (!text || text.length < 150) return null;
    if (text.length > MAX_CONTENT_CHARS) return null;
    if (isJinaError(text)) return null;

    const mediaUrls = extractMediaUrls(text);
    const words = text.split(/\s+/).filter(Boolean).length;
    const readTimeMinutes = Math.max(1, Math.round(words / 200));

    return {
      fullContent: text,
      contentForGemini:
        text.length > GEMINI_CONTENT_CHARS
          ? text.slice(0, GEMINI_CONTENT_CHARS) + "\n\n[truncated]"
          : text,
      mediaUrls,
      readTimeMinutes,
    };
  } catch {
    return null;
  }
}

function isJinaError(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes("target url returned error 4") ||
    lower.includes("target url returned error 5") ||
    lower.includes("captcha") ||
    lower.includes("please make sure you are authorized") ||
    lower.includes("access denied") ||
    lower.includes("403 forbidden") ||
    lower.includes("401 unauthorized") ||
    /markdown content:\s*$/i.test(text.trim())
  );
}

function extractMediaUrls(markdown: string): string[] {
  const urls = new Set<string>();

  for (const m of markdown.matchAll(
    /!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/g
  )) {
    urls.add(m[1]);
  }

  for (const m of markdown.matchAll(
    /https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/g
  )) {
    urls.add(m[0]);
  }

  return [...urls].slice(0, 10);
}
