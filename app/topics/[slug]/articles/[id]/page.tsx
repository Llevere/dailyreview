import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { articles, digests, topics } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { categoryAccent } from "@/lib/theme";
import ContentPill from "@/app/components/ContentPill";
import ArticleContent from "./ArticleContent";
import article from "@/app/components/article.module.scss";

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const articleId = parseInt(id, 10);
  if (isNaN(articleId)) notFound();

  const [row] = await db
    .select({
      id: articles.id,
      title: articles.title,
      url: articles.url,
      source: articles.source,
      snippet: articles.snippet,
      content: articles.content,
      contentType: articles.contentType,
      tldr: articles.tldr,
      keyQuotes: articles.keyQuotes,
      readTimeMinutes: articles.readTimeMinutes,
      mediaUrls: articles.mediaUrls,
      relevanceScore: articles.relevanceScore,
      publishedAt: articles.publishedAt,
      digestDate: digests.date,
      topicName: topics.name,
      topicSlug: topics.slug,
      topicCategory: topics.category,
    })
    .from(articles)
    .innerJoin(digests, eq(articles.digestId, digests.id))
    .innerJoin(topics, eq(digests.topicId, topics.id))
    .where(and(eq(articles.id, articleId), eq(topics.slug, slug)))
    .limit(1);

  if (!row) notFound();

  const accent = categoryAccent(row.topicCategory);
  const isFull = row.contentType === "full";

  return (
    <main style={{ minHeight: "100vh", backgroundColor: "#111" }}>
      <div style={{ maxWidth: "800px", margin: "0 auto", padding: "48px 40px" }}>
        {/* Back */}
        <Link href={`/topics/${slug}`} className="back-link">
          ← {row.topicName}
        </Link>

        {/* Header */}
        <header style={{ marginBottom: "32px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
            <span
              style={{
                fontSize: "10px",
                fontFamily: "var(--font-geist-mono), monospace",
                fontWeight: 600,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: accent,
              }}
            >
              {row.topicCategory}
            </span>
            <span style={{ color: "#333", fontSize: "10px" }}>·</span>
            <ContentPill type={row.contentType} />
          </div>

          <h1
            style={{
              fontSize: "20px",
              fontWeight: 600,
              color: "#e5e5e5",
              lineHeight: "1.4",
              letterSpacing: "-0.01em",
              marginBottom: "12px",
            }}
          >
            {row.title}
          </h1>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "12px",
              color: "#555",
              fontFamily: "var(--font-geist-mono), monospace",
              flexWrap: "wrap",
            }}
          >
            {row.source && <span>{row.source}</span>}
            {row.publishedAt && (
              <>
                <span>·</span>
                <span>{row.publishedAt}</span>
              </>
            )}
            {row.readTimeMinutes && (
              <>
                <span>·</span>
                <span>{row.readTimeMinutes} min read</span>
              </>
            )}
            {row.relevanceScore && (
              <>
                <span>·</span>
                <span>relevance {row.relevanceScore}/10</span>
              </>
            )}
            <a
              href={row.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ marginLeft: "auto", color: "#444" }}
              className={article.extLinkInline}
            >
              Open original ↗
            </a>
          </div>
        </header>

        {/* TL;DR */}
        {row.tldr && (
          <div
            style={{
              fontSize: "14px",
              lineHeight: "1.7",
              color: "#c8c8c8",
              padding: "14px 16px",
              backgroundColor: "#181818",
              borderLeft: `3px solid ${accent}`,
              borderRadius: "0 4px 4px 0",
              marginBottom: "28px",
            }}
          >
            {row.tldr}
          </div>
        )}

        {/* Key quotes */}
        {row.keyQuotes && row.keyQuotes.length > 0 && (
          <div style={{ marginBottom: "28px" }}>
            <p
              style={{
                fontSize: "10px",
                fontFamily: "var(--font-geist-mono), monospace",
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "#444",
                marginBottom: "10px",
              }}
            >
              Key quotes
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {row.keyQuotes.map((quote, i) => (
                <blockquote
                  key={i}
                  style={{
                    margin: 0,
                    paddingLeft: "12px",
                    borderLeft: "2px solid #2a2a2a",
                    fontSize: "13px",
                    lineHeight: "1.6",
                    color: "#888",
                    fontStyle: "italic",
                  }}
                >
                  {quote}
                </blockquote>
              ))}
            </div>
          </div>
        )}

        {/* Full content or source-only fallback */}
        {isFull && row.content ? (
          <>
            <div style={{ height: "1px", backgroundColor: "#1e1e1e", marginBottom: "28px" }} />
            <ArticleContent content={row.content} />
          </>
        ) : (
          <div
            style={{
              padding: "24px",
              backgroundColor: "#161616",
              borderRadius: "6px",
              textAlign: "center",
            }}
          >
            <p style={{ fontSize: "13px", color: "#555", marginBottom: "14px" }}>
              Full content could not be retrieved for this article.
            </p>
            <a
              href={row.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontSize: "13px",
                fontWeight: 500,
                color: accent,
                padding: "8px 16px",
                border: `1px solid ${accent}`,
                borderRadius: "4px",
                display: "inline-block",
                opacity: 0.8,
              }}
            >
              Read on {row.source ?? "original source"} ↗
            </a>
          </div>
        )}

        {/* Bottom external link for full articles */}
        {isFull && (
          <div style={{ marginTop: "40px", paddingTop: "20px", borderTop: "1px solid #1e1e1e" }}>
            <a
              href={row.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: "12px", color: "#444" }}
              className={article.extLinkInline}
            >
              Read original on {row.source ?? "source"} ↗
            </a>
          </div>
        )}
      </div>
    </main>
  );
}
