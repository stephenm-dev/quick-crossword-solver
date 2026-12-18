"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { Cookie } from "lucide-react";
import { gaChoice, saveGAChoice, subscribeGA } from "@/lib/google-analytics";
import { analyticsCopy } from "@/lib/i18n/analytics";
import { useTranslation } from "./i18n/Translation";
import { PrivacySettings } from "./PrivacySettings";
import "./privacy.css";

export function AnalyticsConsent() {
  const { code, t } = useTranslation();
  const copy = analyticsCopy[code];
  const heading = useId();
  const [error, setError] = useState(false);
  const choice = useSyncExternalStore(subscribeGA, gaChoice, () => false);
  if (choice !== null && !error) return null;

  function choose(allowed: boolean) {
    setError(!saveGAChoice(allowed));
  }

  return (
    <section className="wrap analytics-consent" aria-labelledby={heading}>
      <div className="analytics-notice">
        <div>
          <h2 id={heading}>
            <Cookie aria-hidden size={22} />
            {copy.title}
          </h2>
          <p>{copy.description}</p>
          {error && (
            <p role="alert">
              {t?.saveError ??
                "Your browser could not save these choices. Check your site storage settings."}
            </p>
          )}
        </div>
        <div className="analytics-actions">
          <button type="button" onClick={() => choose(true)}>
            {copy.accept}
          </button>
          <button type="button" onClick={() => choose(false)}>
            {copy.decline}
          </button>
          <PrivacySettings />
        </div>
      </div>
    </section>
  );
}
