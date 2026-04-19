"use client";

import Link from "next/link";
import { useLocalStorage } from "@/app/hooks/useLocalStorage";
import { categoryAccent } from "@/lib/theme";
import { formatDateShort } from "@/lib/utils";
import styles from "./topics-grid.module.scss";
import accents from "./accents.module.scss";

export type TopicWithDigest = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  category: string;
  latestDigest: { date: string; summary: string | null } | null;
};

const STORAGE_KEY = "digest-filter";
enum Filter {
  All = "All",
}

export default function TopicsGrid({ topics }: { topics: TopicWithDigest[] }) {
  const categories = [...new Set(topics.map((t) => t.category))];
  const [filter, setFilter] = useLocalStorage<string>(
    STORAGE_KEY,
    Filter.All,
    (val) => val === Filter.All || categories.includes(val),
  );

  const visible =
    filter === Filter.All
      ? topics
      : topics.filter((t) => t.category === filter);

  const grouped = visible.reduce<Record<string, TopicWithDigest[]>>(
    (acc, t) => {
      (acc[t.category] ??= []).push(t);
      return acc;
    },
    {},
  );

  return (
    <div>
      <div className={styles.filterBar}>
        {[Filter.All, ...categories].map((cat) => {
          const active = filter === cat;
          return (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`${styles.tab} ${active ? styles.tabActive : ""} ${accents[categoryAccent(cat)]}`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <div className={styles.categories}>
        {Object.entries(grouped).map(([category, items]) => (
          <section key={category}>
            <div className={styles.categoryHeader}>
              <span
                className={`${styles.categoryLabel} ${accents[categoryAccent(category)]}`}
              >
                {category}
              </span>
              <div className={styles.divider} />
            </div>

            <div>
              {items.map((topic) => (
                <TopicRow key={topic.id} topic={topic} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function TopicRow({ topic }: { topic: TopicWithDigest }) {
  return (
    <Link href={`/topics/${topic.slug}`} className={styles.row}>
      <div className={styles.rowContent}>
        <div className={styles.rowName}>{topic.name}</div>
        {topic.description && (
          <div className={styles.rowDesc}>{topic.description}</div>
        )}
      </div>
      <div className={styles.rowDate}>
        {topic.latestDigest ? formatDateShort(topic.latestDigest.date) : "—"}
      </div>
    </Link>
  );
}
