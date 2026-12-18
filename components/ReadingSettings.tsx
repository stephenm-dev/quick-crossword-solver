"use client";
import { brand } from "@/lib/brand";
import { useEffect, useRef, useState } from "react";
import { Download, SlidersHorizontal, X } from "lucide-react";
import { usePreference } from "@/lib/preferences";
import { useTranslation } from "./i18n/Translation";

type InstallPrompt = Event & { prompt: () => Promise<void> };
const cachePrefix = "cluefold-offline-";
const statusText = {
  removingFiles: "Removing download…",
  savingFiles: "Saving tools and dictionaries…",
  filesRemoved: "Offline files removed.",
  filesReady: "Ready to use offline.",
  offlineError:
    "Could not update offline files. Check your connection and browser storage, then retry.",
  installFailed: `Use your browser’s install menu to add ${brand}.`,
};

async function installed() {
  const reg = await navigator.serviceWorker.getRegistration(
    location.origin + "/",
  );
  return reg?.scope === location.origin + "/" &&
    reg.active?.scriptURL === location.origin + "/sw.js"
    ? reg
    : undefined;
}
async function enable() {
  const scriptURL = location.origin + "/sw.js";
  const reg = await navigator.serviceWorker.register(scriptURL, {
    scope: location.origin + "/",
    updateViaCache: "none",
  });
  const worker = reg.installing ?? reg.waiting ?? reg.active;
  if (worker?.scriptURL !== scriptURL) throw new Error();
  await new Promise<void>((resolve, reject) => {
    function updated() {
      if (worker!.state === "activated") resolve();
      else if (worker!.state === "redundant") reject(new Error());
      else return;
      worker!.removeEventListener("statechange", updated);
    }
    worker.addEventListener("statechange", updated);
    updated();
  });
}
async function disable() {
  const reg = await installed();
  if (reg) await reg.unregister();
  for (const key of await caches.keys())
    if (key.startsWith(cachePrefix)) await caches.delete(key);
}

export function ReadingSettings() {
  const { t } = useTranslation();
  const label = t?.displaySettings ?? "Display and offline settings";
  const ref = useRef<HTMLDialogElement>(null);
  const [large, setLarge] = usePreference("largeText", false);
  const [available, setAvailable] = useState(false);
  const [offline, setOffline] = useState(false);
  const [status, setStatus] = useState<keyof typeof statusText>();
  const [busy, setBusy] = useState(false);
  const [install, setInstall] = useState<InstallPrompt>();
  useEffect(() => {
    document.documentElement.dataset.large = String(large);
  }, [large]);
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    function handle(e: Event) {
      e.preventDefault();
      setInstall(e as InstallPrompt);
    }
    window.addEventListener("beforeinstallprompt", handle);
    if (
      window.isSecureContext &&
      "serviceWorker" in navigator &&
      "caches" in window
    ) {
      installed()
        .then((reg) => {
          setAvailable(true);
          setOffline(!!reg);
        })
        .catch(() => {});
    }
    return () => window.removeEventListener("beforeinstallprompt", handle);
  }, []);
  useEffect(() => {
    if (!offline) return;
    // When offline use the saved HTML for navigation instead of a live Next RSC request.
    function follow(event: MouseEvent) {
      if (
        navigator.onLine ||
        event.defaultPrevented ||
        event.button ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[href]")
          : null;
      if (
        link &&
        link.origin === location.origin &&
        link.pathname !== location.pathname &&
        !link.target
      ) {
        event.preventDefault();
        location.assign(link.href);
      }
    }
    document.addEventListener("click", follow, true);
    return () => document.removeEventListener("click", follow, true);
  }, [offline]);
  async function toggleOffline() {
    setBusy(true);
    setStatus(offline ? "removingFiles" : "savingFiles");
    try {
      if (offline) await disable();
      else await enable();
      setOffline(!offline);
      setStatus(offline ? "filesRemoved" : "filesReady");
    } catch {
      setStatus("offlineError");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className="icon-button settings-button"
        aria-label={label}
        title={label}
        onClick={() => ref.current?.showModal()}
      >
        <SlidersHorizontal size={20} aria-hidden />
        <span>{label}</span>
      </button>
      <dialog
        ref={ref}
        className="privacy-panel reading-dialog"
        style={{ textAlign: "start", overflowWrap: "anywhere" }}
        aria-labelledby="display-title"
      >
        <div className="privacy-heading">
          <h2 id="display-title">{t?.display ?? "Display & offline"}</h2>
          <button
            className="shrink-0"
            aria-label={t?.close ?? "Close display settings"}
            onClick={() => ref.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <label>
          <input
            type="checkbox"
            checked={large}
            onChange={(e) => setLarge(e.target.checked)}
          />
          {t?.large ?? "Larger text"}
        </label>
        <p>
          {t?.largeInfo ??
            "Enlarge clues, labels and reading text in this browser."}
        </p>
        <h3>
          {t ? (
            <>
              <bdi>{brand}</bdi> · {t.offline}
            </>
          ) : (
            `Use ${brand} offline`
          )}
        </h3>
        {available ? (
          <>
            <p>
              {t?.offlineInfo ??
                "Save the word tools, dictionary and puzzles on this device (about 18 MB). Guides and individual word pages still need a connection."}
            </p>
            <button
              className="secondary w-full"
              onClick={toggleOffline}
              disabled={busy}
            >
              <Download size={18} />
              {offline
                ? (t?.removeFiles ?? "Remove offline files")
                : (t?.downloadFiles ?? "Download for offline use")}
            </button>
          </>
        ) : (
          <p>
            {process.env.NODE_ENV !== "production"
              ? (t?.developmentOffline ??
                "Offline downloads are available in the production build.")
              : (t?.unsupportedOffline ??
                "This browser does not currently offer offline storage.")}
          </p>
        )}
        <p role="status">{status && (t?.[status] ?? statusText[status])}</p>
        <h3>{t?.addHome ?? "Add to your home screen"}</h3>
        {install ? (
          <button
            className="primary mt-4"
            onClick={async () => {
              try {
                await install.prompt();
              } catch {
                setStatus("installFailed");
              } finally {
                setInstall(undefined);
              }
            }}
          >
            {t?.installApp ?? `Install ${brand}`}
          </button>
        ) : (
          <p>
            {t?.installInfo ??
              "Use your browser’s install option, or choose Add to Home Screen from the Share menu if available."}
          </p>
        )}
      </dialog>
    </>
  );
}
