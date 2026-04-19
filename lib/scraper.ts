import { SERPER_NUM_RESULTS, SERPER_TIME_FILTER } from "./config";

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
  publishedAt?: string;
}

export async function searchTopic(
  query: string,
  numResults = SERPER_NUM_RESULTS
): Promise<SearchResult[]> {
  const response = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "X-API-KEY": process.env.SERPER_API_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      q: query,
      num: numResults,
      tbs: SERPER_TIME_FILTER,
    }),
  });

  if (!response.ok) {
    throw new Error(`Serper API error: ${response.status}`);
  }

  const data = await response.json();

  return (data.organic ?? []).map((result: SerperOrganicResult) => ({
    title: result.title,
    url: result.link,
    snippet: result.snippet ?? "",
    source: (() => {
      try {
        return new URL(result.link).hostname.replace("www.", "");
      } catch {
        return result.link;
      }
    })(),
    publishedAt: result.date,
  }));
}

interface SerperOrganicResult {
  title: string;
  link: string;
  snippet?: string;
  date?: string;
}
