"use client";

import { useId, useRef, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import Link from "next/link";
import { useTranslation } from "./i18n/Translation";
import {
  gaAvailable,
  gaChoice,
  gaEnabled,
  saveGAChoice,
  subscribeGA,
} from "@/lib/google-analytics";
import { analyticsCopy } from "@/lib/i18n/analytics";
import {
  allowsMetrics,
  metricsEnabled,
  rememberSearches,
  saveHistoryChoice,
  saveMetricsChoice,
} from "@/lib/analytics";
import {
  adsEnabled,
  changeAdChoices,
  getPermission,
  getServerPermission,
  subscribeAds,
} from "@/lib/advertising";
import "./privacy.css";

export function PrivacySettings({ className }: { className?: string }) {
  const { t, code } = useTranslation();
  const title = t?.privacySettings ?? "Privacy settings";
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const analyticsInfo = useId();
  const [remember, setRemember] = useState(false);
  const [metrics, setMetrics] = useState(false);
  const showAnalytics = useSyncExternalStore(
    subscribeGA,
    gaAvailable,
    () => gaEnabled,
  );
  const savedAnalytics = useSyncExternalStore(
    subscribeGA,
    gaChoice,
    () => false,
  );
  const [analytics, setAnalytics] = useState<boolean | null>(null);
  const [error, setError] = useState(false);
  const permission = useSyncExternalStore(
    subscribeAds,
    getPermission,
    getServerPermission,
  );

  function open() {
    setRemember(rememberSearches());
    setMetrics(allowsMetrics());
    setAnalytics(null);
    setError(false);
    dialog.current?.showModal();
  }

  function save() {
    try {
      if (showAnalytics && (analytics !== null || savedAnalytics === null)) {
        if (!saveGAChoice(analytics ?? false)) {
          setError(true);
          return;
        }
      }
      saveMetricsChoice(metrics);
      saveHistoryChoice(remember);
      dialog.current?.close();
    } catch {
      setError(true);
    }
  }

  return (
    <>
      <button
        type="button"
        className={className ?? "privacy-link"}
        aria-haspopup="dialog"
        onClick={open}
      >
        {title}
      </button>
      <dialog
        className="privacy-panel"
        style={{ textAlign: "start", overflowWrap: "anywhere" }}
        aria-labelledby={heading}
        ref={dialog}
      >
        <div className="privacy-heading">
          <h2 id={heading}>{title}</h2>
          <button
            type="button"
            className="shrink-0"
            aria-label={t?.close ?? "Close privacy settings"}
            onClick={() => dialog.current?.close()}
          >
            <X size={20} aria-hidden />
          </button>
        </div>
        <label>
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />
          {t?.historyChoice ?? "Remember recent searches"}
        </label>
        <p>
          {t?.historyInfo ??
            "Keep up to 20 searches and the last unfinished search for each solver on this device. Turning this off clears both."}
        </p>
        {showAnalytics && (
          <>
            <label>
              <input
                type="checkbox"
                aria-describedby={analyticsInfo}
                checked={analytics ?? savedAnalytics ?? false}
                onChange={(e) => setAnalytics(e.target.checked)}
              />
              Google Analytics
            </label>
            <p id={analyticsInfo}>{analyticsCopy[code].description}</p>
          </>
        )}
        {metricsEnabled && (
          <>
            <label>
              <input
                type="checkbox"
                checked={metrics}
                onChange={(e) => setMetrics(e.target.checked)}
              />
              {t?.shareMetrics ?? "Share performance measurements"}
            </label>
            <p>
              {t?.metricsInfo ??
                "Share page speed, layout stability, the tool used, approximate search time and counts of results and clue matches. If you allow adverts, include which spaces filled and how long they took. Reports exclude search text."}
            </p>
          </>
        )}
        {adsEnabled && permission !== "unavailable" ? (
          <button
            type="button"
            className="privacy-link"
            onClick={() => {
              dialog.current?.close();
              changeAdChoices();
            }}
          >
            {t?.adChoices ?? "Manage advertising consent"}
          </button>
        ) : (
          <p>{t?.adsOff ?? "Advertising is off."}</p>
        )}
        <p>
          {!t && "See our "}
          <Link href="/cookies" onClick={() => dialog.current?.close()}>
            {t?.cookieDetails ?? "cookie policy"}
          </Link>
          {!t && " for details."}
        </p>
        {error && (
          <p role="alert">
            {t?.saveError ??
              "Your browser could not save these choices. Check your site storage settings."}
          </p>
        )}
        <button type="button" className="privacy-save" onClick={save}>
          {t?.saveChoices ?? "Save preferences"}
        </button>
      </dialog>
    </>
  );
}
