"use client";

import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { stageSearch } from "@/lib/i18n/switch";

export function ClueIndex({
  guides,
}: {
  guides: { title: string; slug: string }[];
}) {
  const [value, setValue] = useState("");
  const router = useRouter();
  const clue = value.trim();
  const matches = guides.filter(({ title }) =>
    title.toLowerCase().includes(clue.toLowerCase()),
  );

  return (
    <>
      <form
        className="clue-directory-search"
        role="search"
        aria-label="Clue guides"
        onSubmit={(event) => {
          event.preventDefault();
          const target = "/crossword-solver";
          // Transfer a clue to the shared solver in memory, never in a URL.
          stageSearch(
            target,
            clue
              ? {
                  query: { mode: "crossword", clue },
                  submitted: true,
                  hints: false,
                }
              : undefined,
          );
          router.push(target);
        }}
      >
        <label className="field">
          Find a clue guide
          <input
            className="control"
            type="search"
            placeholder="e.g. Very happy"
            maxLength={140}
            autoComplete="off"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <button type="submit" className="primary">
          <Search size={19} aria-hidden /> Search all clues
        </button>
      </form>
      <p className="small my-4" role="status">
        {matches.length
          ? `${matches.length} ${matches.length === 1 ? "guide" : "guides"} shown. Search all clues to use the full crossword solver.`
          : "No guide matches. Choose Search all clues to try the full crossword solver."}
      </p>
      <ul className="clue-directory">
        {matches.map(({ title, slug }) => (
          <li key={slug}>
            <Link href={"/" + slug} prefetch={false}>
              {title}
              <ArrowRight size={17} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
