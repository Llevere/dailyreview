export type AccentKey = "blue" | "red" | "default";

const CATEGORY_ACCENT: Record<string, AccentKey> = {
  Matt: "blue",
  Crimson: "red",
};

export function categoryAccent(category: string): AccentKey {
  return CATEGORY_ACCENT[category] ?? "default";
}
