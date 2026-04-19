import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { topics, digests, articles } from "@/lib/db/schema";
import { eq, desc, inArray } from "drizzle-orm";
import { categoryAccent } from "@/lib/theme";
import { formatDate } from "@/lib/utils";
import DigestNav from "./DigestNav";
import styles from "./topic.module.scss";

export default async function TopicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [topic] = await db
    .select()
    .from(topics)
    .where(eq(topics.slug, slug))
    .limit(1);

  if (!topic) notFound();

  const allDigests = await db
    .select()
    .from(digests)
    .where(eq(digests.topicId, topic.id))
    .orderBy(desc(digests.date));

  const digestIds = allDigests.map((d) => d.id);
  const allArticles =
    digestIds.length > 0
      ? await db
          .select()
          .from(articles)
          .where(inArray(articles.digestId, digestIds))
          .orderBy(desc(articles.relevanceScore))
      : [];

  const articlesByDigest = new Map<number, typeof allArticles>();
  for (const article of allArticles) {
    const list = articlesByDigest.get(article.digestId) ?? [];
    list.push(article);
    articlesByDigest.set(article.digestId, list);
  }

  const digestsWithArticles = allDigests.map((d) => ({
    ...d,
    articles: articlesByDigest.get(d.id) ?? [],
  }));

  const accent = categoryAccent(topic.category);

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href="/" className="back-link">← back</Link>

        <header className={styles.header}>
          <div className={styles.category} style={{ color: accent }}>
            {topic.category}
          </div>
          <h1 className={styles.title}>{topic.name}</h1>
          {topic.description && (
            <p className={styles.description}>{topic.description}</p>
          )}
        </header>

        {digestsWithArticles.length === 0 ? (
          <p className={styles.empty}>No digests yet. Check back tomorrow.</p>
        ) : (
          <DigestNav
            slug={slug}
            digests={digestsWithArticles.map((d) => ({
              id: d.id,
              date: d.date,
              label: formatDate(d.date),
              summary: d.summary ?? null,
              articles: d.articles,
            }))}
          />
        )}
      </div>
    </main>
  );
}
