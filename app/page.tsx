import { db } from "@/lib/db";
import { topics, digests } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import TopicsGrid from "./components/TopicsGrid";
import styles from "./page.module.scss";

export default async function Home() {
  const rows = await db
    .select({
      id: topics.id,
      slug: topics.slug,
      name: topics.name,
      description: topics.description,
      category: topics.category,
      latestDate: sql<string>`max(${digests.date})`.as("latest_date"),
      latestSummary: sql<string | null>`(
        array_agg(${digests.summary} order by ${digests.date} desc)
      )[1]`.as("latest_summary"),
    })
    .from(topics)
    .leftJoin(digests, eq(digests.topicId, topics.id))
    .where(eq(topics.active, true))
    .groupBy(topics.id)
    .orderBy(topics.category, topics.name);

  const topicsWithDigests = rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    category: r.category,
    latestDigest: r.latestDate
      ? { date: r.latestDate, summary: r.latestSummary ?? null }
      : null,
  }));

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.title}>Daily Digest</h1>
        </header>

        <TopicsGrid topics={topicsWithDigests} />
      </div>
    </main>
  );
}
