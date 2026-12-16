"use client";

import { useId, useRef, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import Link from "next/link";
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
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [remember, setRemember] = useState(false);
  const [metrics, setMetrics] = useState(false);
  const [error, setError] = useState(false);
  const permission = useSyncExternalStore(
    subscribeAds,
    getPermission,
    getServerPermission,
  );

  function open() {
    setRemember(rememberSearches());
    setMetrics(allowsMetrics());
    setError(false);
    dialog.current?.showModal();
  }

  function save() {
    try {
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
        Privacy settings
      </button>
      <dialog className="privacy-panel" aria-labelledby={heading} ref={dialog}>
        <div className="privacy-heading">
          <h2 id={heading}>Privacy settings</h2>
          <button
            type="button"
            aria-label="Close privacy settings"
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
          Remember recent searches
        </label>
        <p>
          Keep up to 20 searches and the last unfinished search for each solver
          on this device. Turning this off clears both.
        </p>
        {metricsEnabled && (
          <>
            <label>
              <input
                type="checkbox"
                checked={metrics}
                onChange={(e) => setMetrics(e.target.checked)}
              />
              Share performance measurements
            </label>
            <p>
              Share page speed, layout stability, the tool used, approximate
              search time and result count. If you allow adverts, include which
              spaces filled and how long they took. Reports exclude search text.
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
            Manage advertising consent
          </button>
        ) : (
          <p>Advertising is off.</p>
        )}
        <p>
          See our{" "}
          <Link href="/cookies" onClick={() => dialog.current?.close()}>
            cookie policy
          </Link>{" "}
          for details.
        </p>
        {error && (
          <p role="alert">
            Your browser could not save these choices. Check your site storage
            settings.
          </p>
        )}
        <button type="button" className="privacy-save" onClick={save}>
          Save preferences
        </button>
      </dialog>
    </>
  );
}
