import { db } from "@/lib/db";
import { topics } from "@/lib/db/schema";
import { runScrapeForTopic } from "@/lib/scrape";
import { timingSafeEqual } from "@/middleware";
import { eq } from "drizzle-orm";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const authHeader = request.headers.get("authorization");
  if (!timingSafeEqual(authHeader ?? "", `Bearer ${process.env.CRON_SECRET ?? ""}`)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { slug } = await params;

  const [topic] = await db
    .select()
    .from(topics)
    .where(eq(topics.slug, slug))
    .limit(1);

  if (!topic) {
    return Response.json(
      { error: `Topic "${slug}" not found` },
      { status: 404 }
    );
  }

  if (!topic.active) {
    return Response.json(
      { error: `Topic "${slug}" is inactive` },
      { status: 400 }
    );
  }

  const today = new Date().toISOString().split("T")[0];
  const force = new URL(request.url).searchParams.get("force") === "true";
  const result = await runScrapeForTopic(
    { id: topic.id, name: topic.name, searchQuery: topic.searchQuery },
    today,
    force
  );

  return Response.json({ topic: topic.name, date: today, ...result });
}
