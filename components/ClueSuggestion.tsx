"use client";

import { ChevronDown, Copy, Mail } from "lucide-react";
import { useId, useState } from "react";
import { contactAddress } from "@/lib/brand";
import { countLetters } from "@/lib/solve-help";

// A preview with no configured mailbox can still prepare a local draft.
const recipient = process.env.NEXT_PUBLIC_CONTACT_EMAIL
  ? contactAddress(process.env.NEXT_PUBLIC_CONTACT_EMAIL)
  : undefined;

export function ClueSuggestion({ initialClue = "" }: { initialClue?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="group mb-3"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="text-action w-fit">
        <ChevronDown size={17} className="group-open:rotate-180" aria-hidden />
        Suggest a clue or answer
      </summary>
      {open && <Draft initialClue={initialClue} />}
    </details>
  );
}

function Draft({ initialClue }: { initialClue: string }) {
  const help = useId();
  const [clue, setClue] = useState(initialClue);
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState<"copied" | "manual">();
  // Keep the body to single-line fields, including pasted or restored text.
  const text = clue.replace(/[\p{C}\s]+/gu, " ").trim();
  const word = answer.trim().replace(/ +/g, " ");
  const length = countLetters(word.toUpperCase());
  const validClue = /[a-z0-9]/i.test(text) && text.length <= 140;
  const validAnswer =
    !word ||
    (/^[a-z]+(?:[- ][a-z]+)*$/i.test(word) && length >= 2 && length <= 20);
  const draft =
    validClue && validAnswer
      ? "Clue\r\n" +
        text +
        (word ? "\r\n\r\nSuggested answer\r\n" + word.toUpperCase() : "")
      : "";

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  return (
    <div
      className="grid min-w-0 gap-3 py-3"
      onChange={() => setStatus(undefined)}
    >
      <p className="small [overflow-wrap:anywhere]">
        {recipient
          ? "Review the draft to " +
            recipient +
            " in your email app before sending."
          : "Email suggestions are unavailable here. Copy a draft to share later."}{" "}
        Leave out personal details.
      </p>
      <label className="field">
        Clue to suggest
        <input
          className="control"
          autoComplete="off"
          maxLength={140}
          value={clue}
          onChange={(event) => setClue(event.target.value)}
          aria-invalid={!validClue}
          aria-describedby={help}
        />
      </label>
      <label className="field">
        Suggested answer (optional)
        <input
          className="control"
          autoComplete="off"
          maxLength={39}
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          aria-invalid={!validAnswer}
          aria-describedby={help}
        />
      </label>
      <p id={help} role="status" className="small empty:hidden">
        {!validClue
          ? "Enter a clue with at least one letter or number."
          : !validAnswer
            ? "Use 2 to 20 English letters. Separate words with spaces or hyphens."
            : status === "copied"
              ? "Draft copied. Nothing has been sent."
              : status === "manual"
                ? "Select the draft below and copy it."
                : null}
      </p>
      {status === "manual" && draft && (
        <textarea
          readOnly
          className="w-full rounded-lg border p-2"
          rows={5}
          aria-label="Suggestion draft"
          onFocus={(event) => event.target.select()}
          value={draft}
        />
      )}
      <div className="flex flex-wrap gap-x-5">
        {recipient && draft && (
          <a
            className="text-action"
            href={
              "mailto:" +
              recipient +
              "?subject=Crossword%20suggestion&body=" +
              encodeURIComponent(draft)
            }
          >
            <Mail size={17} aria-hidden /> Open email draft
          </a>
        )}
        <button
          className="text-action disabled:opacity-60"
          type="button"
          disabled={!draft}
          onClick={copy}
        >
          <Copy size={17} aria-hidden /> Copy draft
        </button>
      </div>
    </div>
  );
}
