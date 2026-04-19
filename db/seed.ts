import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { topics } from "../lib/db/schema";
import { eq } from "drizzle-orm";
/*
  How to run this file:
  node --env-file=.env --import tsx .\db\seed.ts
*/

const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client);
enum TopicCategory {
  Matt = "Matt",
  Crimson = "Crimson",
}

const seedTopics = [
  {
    slug: "claude-news",
    name: "Claude AI News",
    description: "Updates from Anthropic and the Claude model family",
    searchQuery: "Anthropic Claude AI news updates",
    category: TopicCategory.Matt,
  },
  {
    slug: "breaking-tech",
    name: "Breaking Tech News",
    description: "Top technology headlines from the past 24 hours",
    searchQuery: "breaking technology news today",
    category: TopicCategory.Matt,
  },
  {
    slug: "ai-dev-tools",
    name: "AI Dev Tools",
    description: "How developers are using AI tools in their workflow",
    searchQuery: "AI developer tools Cursor Copilot Claude coding 2026",
    category: TopicCategory.Matt,
  },
  {
    slug: "webdev-jobs",
    name: "Web Dev Jobs & Industry",
    description: "Hiring trends, salaries, and what companies are building",
    searchQuery: "web developer jobs hiring trends industry news 2026",
    category: TopicCategory.Matt,
  },
  {
    slug: "system-design",
    name: "System Design",
    description:
      "Architecture patterns, scalability, and engineering best practices",
    searchQuery:
      "system design software architecture engineering best practices",
    category: TopicCategory.Matt,
  },
  {
    slug: "ai-software",
    name: "AI in Software Industry",
    description: "How AI is shaping software development and the tech industry",
    searchQuery: "AI artificial intelligence software industry news 2026",
    category: TopicCategory.Matt,
  },
  {
    slug: "ai-era-projects",
    name: "AI-Era Projects & Career Strategy",
    description: "How to survive in AI Era as a software dev",
    searchQuery:
      "software engineer AI projects portfolio github skills jobs hiring 2026",
    category: TopicCategory.Matt,
  },
  {
    slug: "jdm-cars",
    name: "JDM & Project Cars",
    description: "JDM culture, builds, modifications, and tuning news",
    searchQuery: "JDM cars project car builds modifications tuning news 2026",
    category: TopicCategory.Crimson,
  },
  {
    slug: "streaming-growth",
    name: "Streaming Growth & Strategy",
    description: "Tips and strategies for a steamer",
    searchQuery: "Twitch YouTube streaming growth strategy gaming 2026",
    category: TopicCategory.Crimson,
  },
  {
    slug: "powerlifting",
    name: "Powerlifting & Physique",
    description: "Powerlifting and physique training",
    searchQuery:
      "powerlifting natural physique training intermediate advanced 2026",
    category: TopicCategory.Crimson,
  },
  {
    slug: "low-cal-meals",
    name: "Low Cal Meal Prep",
    description: "High protein, low calorie meal prep ideas",
    searchQuery: "high protein low calorie meal prep ideas snacks 2026",
    category: TopicCategory.Crimson,
  },
  {
    slug: "self-improvement",
    name: "Self Improvement",
    description: "Habits, productivity, discipline, and social skills",
    searchQuery:
      "self improvement habits productivity discipline social skills 2026",
    category: TopicCategory.Crimson,
  },
];

async function seed() {
  for (const topic of seedTopics) {
    await db
      .insert(topics)
      .values(topic)
      .onConflictDoUpdate({
        target: topics.slug,
        set: {
          name: topic.name,
          description: topic.description,
          searchQuery: topic.searchQuery,
          category: topic.category,
          active: true,
        },
      });
  }
  console.log("DB Updated");
  await client.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
// async function listTopics() {
//   const allTopics = await db.select().from(topics);
//   console.log("Current topics in database:");
//   console.log(allTopics.map((t) => `  - ${t.slug} (${t.name})`).join("\n"));
// }
// listTopics()
//   .catch((err) => {
//     console.error(err);
//     process.exit(1);
//   })
//   .finally(() => client.end());
