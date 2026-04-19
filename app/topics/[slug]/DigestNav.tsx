"use client";

import { useState } from "react";
import Link from "next/link";
import ContentPill from "@/app/components/ContentPill";
import styles from "./topic.module.scss";
import article from "@/app/components/article.module.scss";

interface Article {
  id: number;
  title: string;
  url: string;
  source: string | null;
  snippet: string | null;
  tldr: string | null;
  publishedAt: string | null;
  readTimeMinutes: number | null;
  relevanceScore: number | null;
  contentType: string;
}

interface DigestEntry {
  id: number;
  date: string;
  label: string;
  summary: string | null;
  articles: Article[];
}

export default function DigestNav({
  digests,
  slug,
}: {
  digests: DigestEntry[];
  slug: string;
}) {
  const [activeId, setActiveId] = useState(digests[0]?.id);
  const digest = digests.find((d) => d.id === activeId)!;

  return (
    <>
      {digests.length > 1 && (
        <div className={styles.tabBar}>
          {digests.map((d) => {
            const active = d.id === activeId;
            return (
              <button
                key={d.id}
                onClick={() => setActiveId(d.id)}
                className={`${styles.tab} ${active ? styles.tabActive : ""}`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
      )}

      <section>
        <div className={styles.digestMeta}>
          <div className={styles.digestDivider} />
          <span className={styles.digestCount}>
            {digest.articles.length} articles
          </span>
        </div>

        {digest.summary && (
          <p className={styles.digestSummary}>{digest.summary}</p>
        )}

        <div>
          {digest.articles.map((a) => (
            <div key={a.id} className={article.card}>
              <Link
                href={`/topics/${slug}/articles/${a.id}`}
                className={article.cardMain}
              >
                <div className={styles.articleHeader}>
                  <ContentPill type={a.contentType} />
                  <span className={article.title}>{a.title}</span>
                </div>

                {a.tldr && <p className={article.tldr}>{a.tldr}</p>}

                <div className={article.meta}>
                  {a.source && <span>{a.source}</span>}
                  {a.publishedAt && (
                    <>
                      <span>·</span>
                      <span>{a.publishedAt}</span>
                    </>
                  )}
                  {a.readTimeMinutes && (
                    <>
                      <span>·</span>
                      <span>{a.readTimeMinutes} min read</span>
                    </>
                  )}
                  {a.relevanceScore && (
                    <>
                      <span>·</span>
                      <span>relevance {a.relevanceScore}/10</span>
                    </>
                  )}
                </div>
              </Link>

              <a
                href={a.url}
                target="_blank"
                rel="noopener noreferrer"
                className={article.extLink}
                title="Open original source"
              >
                ↗
              </a>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
