// Jina Reader
export const JINA_BASE = "https://r.jina.ai/";
export const JINA_TIMEOUT_MS = 12_000;
export const MAX_CONTENT_CHARS = 25_000;
export const GEMINI_CONTENT_CHARS = 6_000;

// Serper
export const SERPER_NUM_RESULTS = 10;
export const SERPER_TIME_FILTER = "qdr:d"; // past 24 hours

// Gemini retry
export const GEMINI_RETRY_COUNT = 6;
export const GEMINI_RETRY_DELAY_MS = 5_000;

// Rate limiting
export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX_REQUESTS = 20;
