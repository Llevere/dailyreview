import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX_REQUESTS } from "./lib/config";

const store = new Map<string, { count: number; resetAt: number }>();

let lastPruned = Date.now();
function pruneExpired(now: number) {
  if (now - lastPruned < 600_000) return;
  for (const [ip, entry] of store) {
    if (now > entry.resetAt) store.delete(ip);
  }
  lastPruned = now;
}

function getIP(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"
  );
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export default function middleware(request: NextRequest) {
  const ip = getIP(request);
  const now = Date.now();

  pruneExpired(now);

  const entry = store.get(ip);

  if (!entry || now > entry.resetAt) {
    store.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return new NextResponse("Too Many Requests", {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "X-RateLimit-Limit": String(RATE_LIMIT_MAX_REQUESTS),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(Math.ceil(entry.resetAt / 1000)),
      },
    });
  } else {
    entry.count++;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/cron/:path*", "/api/scrape/:path*"],
};
