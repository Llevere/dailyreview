import { GoogleGenerativeAI } from "@google/generative-ai";
import type { SearchResult } from "./scraper";
import { GEMINI_RETRY_COUNT, GEMINI_RETRY_DELAY_MS } from "./config";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export interface ArticleInput extends SearchResult {
  content: string | null;
  fullContent: string | null;
  contentType: "full" | "source_only";
  mediaUrls: string[];
  readTimeMinutes: number | null;
}

export interface ProcessedArticle extends ArticleInput {
  relevanceScore: number;
  tldr: string;
  keyQuotes: string[];
}

export interface ProcessedResult {
  articles: ProcessedArticle[];
  summary: string;
}

interface GeminiArticleOutput {
  index: number;
  relevanceScore: number;
  tldr: string;
  keyQuotes: string[];
}

interface GeminiResponse {
  articles: GeminiArticleOutput[];
  summary: string;
}

//Gemini was giving 503 errors due to load,
//so keep trying for n times for this case, otherwise fail.
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  retries = GEMINI_RETRY_COUNT,
  delayMs = GEMINI_RETRY_DELAY_MS,
): Promise<T> {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const isLast = attempt === retries - 1;
      const is503 = String(err).includes("503");
      if (isLast || !is503) throw err;
      const wait = delayMs * 2 ** attempt;
      console.log(
        `[gemini] 503 on attempt ${attempt + 1}/${retries}, retrying in ${wait / 1000}s...`,
      );
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  throw new Error("Unreachable");
}

function parseGeminiJson(text: string): GeminiResponse {
  // Strip markdown code fences if present
  const stripped = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  // Extract first complete JSON object (non-greedy inner content)
  const match = stripped.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error(
      `No JSON object found in Gemini response: ${text.slice(0, 200)}`,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(match[0]);
  } catch {
    throw new Error(`Failed to parse Gemini JSON: ${match[0].slice(0, 200)}`);
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !Array.isArray((parsed as GeminiResponse).articles) ||
    typeof (parsed as GeminiResponse).summary !== "string"
  ) {
    throw new Error(
      `Unexpected Gemini response shape: ${JSON.stringify(parsed).slice(0, 200)}`,
    );
  }

  return parsed as GeminiResponse;
}

export async function processSearchResults(
  topicName: string,
  inputArticles: ArticleInput[],
): Promise<ProcessedResult> {
  if (inputArticles.length === 0) {
    return { articles: [], summary: "No results found for this topic today." };
  }

  const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL ?? "gemini-2.0-flash" });

  const articlesJson = JSON.stringify(
    inputArticles.map((a, i) =>
      a.contentType === "full"
        ? {
            index: i,
            title: a.title,
            source: a.source,
            type: "full",
            content: a.content,
          }
        : {
            index: i,
            title: a.title,
            source: a.source,
            type: "source_only",
            snippet: a.snippet,
          },
    ),
  );

  const prompt = `You are a news curator for the topic: "${topicName}".

The articles below were retrieved in the past 24 hours. Each is either "full" (full article text available) or "source_only" (title + snippet only).

Your tasks:
1. Remove articles that are clearly off-topic for "${topicName}". Be strict — if an article is only loosely related or covers the general subject area but not the specific topic, score it 1–3 and it will be filtered. Do not keep articles just because they mention a keyword from the topic name.
2. Remove near-duplicates — keep the most detailed or authoritative source.
3. For each article you keep, produce:
   - "relevanceScore": integer 1–10 (10 = directly about the core topic)
   - "tldr": exactly 1 sentence, max 20 words, active voice, present tense. Use article content if full; title/snippet if source_only.
   - "keyQuotes": array of 0–3 verbatim quotes copied exactly from the article text. Use an empty array [] if source_only or no notable quotes exist. Never paraphrase.
4. Write a "summary": 2–3 sentences covering today's key developments for this topic. Be specific — name products, people, or numbers if present.

Articles:
${articlesJson}

Rules:
- Respond with a single JSON object and nothing else. No markdown, no explanation.
- Follow this exact schema:
{"articles":[{"index":0,"relevanceScore":9,"tldr":"One sentence here.","keyQuotes":["exact quote"]}],"summary":"2-3 sentences."}`;

  const result = await retryWithBackoff(() => model.generateContent(prompt));
  const text = result.response.text().trim();
  const parsed = parseGeminiJson(text);

  const articles = parsed.articles
    .filter(
      (item): item is GeminiArticleOutput =>
        typeof item.index === "number" &&
        item.index >= 0 &&
        item.index < inputArticles.length &&
        typeof item.relevanceScore === "number" &&
        typeof item.tldr === "string",
    )
    .map((item) => ({
      ...inputArticles[item.index],
      relevanceScore: Math.min(
        10,
        Math.max(1, Math.round(item.relevanceScore)),
      ),
      tldr: item.tldr.trim(),
      keyQuotes: Array.isArray(item.keyQuotes)
        ? item.keyQuotes.filter((q) => typeof q === "string")
        : [],
    }))
    .sort((a, b) => b.relevanceScore - a.relevanceScore);

  return { articles, summary: parsed.summary.trim() };
}
