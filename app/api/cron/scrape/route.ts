import { db } from "@/lib/db";
import { topics } from "@/lib/db/schema";
import { runScrapeForTopic } from "@/lib/scrape";
import { timingSafeEqual } from "@/middleware";
import { eq } from "drizzle-orm";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (
    !timingSafeEqual(
      authHeader ?? "",
      `Bearer ${process.env.CRON_SECRET ?? ""}`,
    )
  ) {
    return new Response("Unauthorized", { status: 401 });
  }

  const today = new Date().toISOString().split("T")[0];
  const force = new URL(request.url).searchParams.get("force") === "true";
  const activeTopics = await db
    .select()
    .from(topics)
    .where(eq(topics.active, true));

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(
        encoder.encode(
          `[cron] Starting scrape for ${activeTopics.length} topics — ${today}${force ? " (force)" : ""}\n`,
        ),
      );

      for (const topic of activeTopics) {
        //Show progress in the logs as each topic is processed,
        //since some topics can take a while to scrape and process and to view them in real time in the logs
        controller.enqueue(encoder.encode(`[${topic.name}] scraping\n`));
        const result = await runScrapeForTopic(
          { id: topic.id, name: topic.name, searchQuery: topic.searchQuery },
          today,
          force,
        );
        const detail =
          result.status === "ok"
            ? `${result.articles} articles saved`
            : result.status === "skipped"
              ? "skipped"
              : `error — ${result.error}`;
        controller.enqueue(encoder.encode(`[${topic.name}] ${detail}\n`));
      }

      controller.enqueue(encoder.encode(`[cron] done\n`));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
