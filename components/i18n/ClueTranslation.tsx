"use client";

import { Languages } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Messages } from "@/lib/i18n/messages";
import { clueTranslation, useTranslation } from "./Translation";

type Pair = { sourceLanguage: "en"; targetLanguage: string };
type Session = {
  translate(text: string): Promise<string>;
  destroy(): void;
};
type TranslatorAPI = {
  availability(
    pair: Pair,
  ): Promise<"unavailable" | "downloadable" | "downloading" | "available">;
  create(
    options: Pair & {
      signal: AbortSignal;
      monitor: (monitor: {
        addEventListener(
          event: "downloadprogress",
          listener: (event: { loaded: number }) => void,
        ): void;
      }) => void;
    },
  ): Promise<Session>;
};
type Support = { api: TranslatorAPI; pair: Pair; mayDownload: boolean };

export function ClueTranslation({ text }: { text: string }) {
  const { code, clues, t } = useTranslation();
  const local = clueTranslation(clues, text);
  const [support, setSupport] = useState<Support>();
  const targetLanguage = code === "zh-hant" ? "zh-Hant" : code;
  const checkBrowser = !local && !!t && /[A-Za-z]/.test(text);

  useEffect(() => {
    if (!checkBrowser) return;
    const api = (window as Window & { Translator?: TranslatorAPI }).Translator;
    if (!api?.availability || !api.create) return;
    let active = true;
    const pair: Pair = { sourceLanguage: "en", targetLanguage };
    // Check the pair only. No text or download until the user asks.
    async function check(api: TranslatorAPI) {
      try {
        const state = await api.availability(pair);
        if (active && state !== "unavailable")
          setSupport({ api, pair, mayDownload: state !== "available" });
      } catch {
        // Browsers may disable translation by policy.
      }
    }
    void check(api);
    return () => {
      active = false;
    };
  }, [checkBrowser, targetLanguage]);

  if (local)
    return (
      <p className="clue-translation" dir="auto">
        {local}
      </p>
    );
  if (
    !checkBrowser ||
    !support ||
    support.pair.targetLanguage !== targetLanguage ||
    !t
  )
    return null;
  return <DeviceTranslation key={text} text={text} support={support} t={t} />;
}

function DeviceTranslation({
  text,
  support,
  t,
}: {
  text: string;
  support: Support;
  t: Messages;
}) {
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number>();
  const [failed, setFailed] = useState(false);
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => current.current?.abort(), []);

  async function translate() {
    if (current.current) return;
    const { api, pair } = support;
    const controller = new AbortController();
    current.current = controller;
    const { signal } = controller;
    setBusy(true);
    setFailed(false);
    setProgress(undefined);
    let session: Session | undefined;
    try {
      session = await api.create({
        ...pair,
        signal,
        monitor(monitor) {
          monitor.addEventListener("downloadprogress", ({ loaded }) => {
            if (!signal.aborted) setProgress(Math.round(loaded * 100));
          });
        },
      });
      if (signal.aborted) return;
      const translation = (await session.translate(text)).trim();
      if (!translation) throw new Error("Empty translation");
      if (!signal.aborted) setOutput(translation);
    } catch {
      if (!signal.aborted) setFailed(true);
    } finally {
      current.current = null;
      if (!signal.aborted) setBusy(false);
      session?.destroy();
    }
  }

  return (
    <div className="clue-translation">
      {!output && (
        <button
          type="button"
          className="text-action"
          onClick={translate}
          disabled={busy}
        >
          <Languages size={16} aria-hidden />{" "}
          {busy ? t.translating : t.translate}
        </button>
      )}
      <span role="status">
        {output ? (
          <>
            <bdi>{output}</bdi> <small>({t.machineTranslation})</small>
          </>
        ) : failed ? (
          t.translationFailed
        ) : busy ? (
          progress !== undefined && progress < 100 ? (
            progress + "%"
          ) : null
        ) : support.mayDownload ? (
          t.languagePack
        ) : null}
      </span>
    </div>
  );
}
