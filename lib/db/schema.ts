import {
  pgTable,
  serial,
  text,
  timestamp,
  boolean,
  integer,
  date,
  unique,
  index,
} from "drizzle-orm/pg-core";

export const topics = pgTable(
  "topics",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    searchQuery: text("search_query").notNull(),
    category: text("category").default("General").notNull(),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("topics_slug_idx").on(t.slug)]
);

export const digests = pgTable(
  "digests",
  {
    id: serial("id").primaryKey(),
    topicId: integer("topic_id")
      .references(() => topics.id, { onDelete: "cascade" })
      .notNull(),
    date: date("date").notNull(),
    summary: text("summary"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    unique().on(t.topicId, t.date),
    index("digests_topic_id_idx").on(t.topicId),
    index("digests_date_idx").on(t.date),
  ]
);

export const articles = pgTable(
  "articles",
  {
    id: serial("id").primaryKey(),
    digestId: integer("digest_id")
      .references(() => digests.id, { onDelete: "cascade" })
      .notNull(),
    title: text("title").notNull(),
    url: text("url").notNull(),
    source: text("source"),
    snippet: text("snippet"),
    relevanceScore: integer("relevance_score"),
    publishedAt: text("published_at"),
    content: text("content"),
    contentType: text("content_type")
      .$type<"full" | "source_only">()
      .default("source_only")
      .notNull(),
    tldr: text("tldr"),
    keyQuotes: text("key_quotes").array(),
    readTimeMinutes: integer("read_time_minutes"),
    mediaUrls: text("media_urls").array(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("articles_digest_id_idx").on(t.digestId),
    index("articles_relevance_idx").on(t.digestId, t.relevanceScore),
  ]
);

export type Topic = typeof topics.$inferSelect;
export type Digest = typeof digests.$inferSelect;
export type Article = typeof articles.$inferSelect;
export type ContentType = "full" | "source_only";
