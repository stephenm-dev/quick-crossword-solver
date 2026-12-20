import { brand } from "@/lib/brand";
export const dynamic = "force-static";

import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand,
    short_name: "Quick Crossword",
    id: "/",
    lang: "en-GB",
    description:
      "Solve crossword clues, explore English words and play a daily puzzle.",
    display: "standalone",
    start_url: "/",
    scope: "/",
    background_color: "#faf9f6",
    theme_color: "#6035c5",
    icons: [192, 512].map((size) => ({
      src: "/quick-crossword-solver-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
    shortcuts: [
      { name: "Daily Puzzle", url: "/daily-crossword" },
      { name: "Anagram Solver", url: "/anagram-solver" },
      { name: "Mini Crossword", url: "/mini-crossword" },
    ],
  };
}
