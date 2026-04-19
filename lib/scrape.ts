import { db } from "./db";
import { digests, articles } from "./db/schema";
import { searchTopic } from "./scraper";
import { fetchArticleContent } from "./content";
import { processSearchResults, type ArticleInput } from "./gemini";
import { eq, and } from "drizzle-orm";

type TopicRef = { id: number; name: string; searchQuery: string };

export type ScrapeResult =
  | { status: "ok"; articles: number }
  | { status: "skipped" }
  | { status: "error"; error: string };

export async function runScrapeForTopic(
  topic: TopicRef,
  date: string,
  force = false,
): Promise<ScrapeResult> {
  const existing = await db
    .select({ id: digests.id })
    .from(digests)
    .where(and(eq(digests.topicId, topic.id), eq(digests.date, date)))
    .limit(1);

  if (existing.length > 0) {
    if (!force) return { status: "skipped" };
    // Delete existing digest (cascades to articles via FK... or delete manually)
    await db.delete(articles).where(eq(articles.digestId, existing[0].id));
    await db.delete(digests).where(eq(digests.id, existing[0].id));
  }

  try {
    const searchResults = await searchTopic(topic.searchQuery);

    // Fetch full content for each article in parallel
    const articlesWithContent: ArticleInput[] = await Promise.all(
      searchResults.map(async (result) => {
        const fetched = await fetchArticleContent(result.url);
        return {
          ...result,
          content: fetched?.contentForGemini ?? null,
          fullContent: fetched?.fullContent ?? null,
          contentType: fetched
            ? ("full" as const) //Content is not blocked by authentication or paywalls, so we can provide the full text to Gemini
            : ("source_only" as const), //Content was blocked by authentication, paywalls, or other blockers, so just provide the source
          mediaUrls: fetched?.mediaUrls ?? [],
          readTimeMinutes: fetched?.readTimeMinutes ?? null,
        };
      }),
    );

    const processed = await processSearchResults(
      topic.name,
      articlesWithContent,
    );

    const [digest] = await db
      .insert(digests)
      .values({ topicId: topic.id, date, summary: processed.summary })
      .returning();

    if (processed.articles.length > 0) {
      await db.insert(articles).values(
        processed.articles.map((a) => ({
          digestId: digest.id,
          title: a.title,
          url: a.url,
          source: a.source,
          snippet: a.snippet,
          relevanceScore: a.relevanceScore,
          publishedAt: a.publishedAt,
          content: a.fullContent,
          contentType: a.contentType,
          tldr: a.tldr,
          keyQuotes: a.keyQuotes,
          readTimeMinutes: a.readTimeMinutes,
          mediaUrls: a.mediaUrls,
        })),
      );
    }

    return { status: "ok", articles: processed.articles.length };
  } catch (error) {
    console.error(`Scrape failed for "${topic.name}":`, error);
    return { status: "error", error: String(error) };
  }
}
