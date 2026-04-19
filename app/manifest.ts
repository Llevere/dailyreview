import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Daily Digest",
    short_name: "Digest",
    description: "A daily web scrape for topics Matt and Crimson care about.",
    start_url: "/",
    display: "standalone",
    background_color: "#111111",
    theme_color: "#111111",
    icons: [
      {
        src: "/daily-digest-icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/daily-digest-icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
