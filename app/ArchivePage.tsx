import { Suspense } from "react";
import { Archive } from "@/components/Archive";
import { Breadcrumbs } from "@/components/Content";
import { meta } from "@/lib/seo";

export const metadata = meta(
  "/daily-crossword/archive",
  "Daily Puzzle Archive",
  "Play a previous daily crossword clue and review your puzzle history.",
  true,
);

export default function ArchivePage() {
  return (
    <div className="narrow">
      <Breadcrumbs
        items={[
          ["/daily-crossword", "Daily Puzzle"],
          ["/daily-crossword/archive", "Archive"],
        ]}
      />
      <Suspense fallback={<h1>Daily puzzle archive</h1>}>
        <Archive />
      </Suspense>
    </div>
  );
}
