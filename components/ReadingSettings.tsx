"use client";
import { brand } from "@/lib/brand";
import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { usePreference } from "@/lib/preferences";

type InstallPrompt = Event & { prompt: () => Promise<void> };
const cachePrefix = "cluefold-offline-";

async function installed() {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return reg?.active?.scriptURL === location.origin + "/sw.js"
    ? reg
    : undefined;
}
async function enable() {
  const reg = await navigator.serviceWorker.register("/sw.js", {
    scope: "/",
    updateViaCache: "none",
  });
  const worker = reg.installing ?? reg.waiting ?? reg.active;
  if (!worker) throw new Error();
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
  const ref = useRef<HTMLDialogElement>(null);
  const [large, setLarge] = usePreference("largeText", false);
  const [available, setAvailable] = useState(false);
  const [offline, setOffline] = useState(false);
  const [status, setStatus] = useState("");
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
    if ("serviceWorker" in navigator && "caches" in window) {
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
    setStatus(
      offline ? "Removing download…" : "Saving tools and dictionaries…",
    );
    try {
      if (offline) await disable();
      else await enable();
      setOffline(!offline);
      setStatus(offline ? "Offline files removed." : "Ready to use offline.");
    } catch {
      setStatus(
        "Could not update offline files. Check your connection and browser storage, then retry.",
      );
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
        aria-label="Display and offline settings"
        title="Display and offline settings"
        onClick={() => ref.current?.showModal()}
      >
        Aa
      </button>
      <dialog
        ref={ref}
        className="privacy-panel reading-dialog"
        aria-labelledby="display-title"
      >
        <div className="privacy-heading">
          <h2 id="display-title">Display &amp; offline</h2>
          <button
            aria-label="Close display settings"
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
          Larger text
        </label>
        <p>Enlarge clues, labels and reading text in this browser.</p>
        <h3>Use {brand} offline</h3>
        {available ? (
          <>
            <p>
              Save the word tools, dictionary and puzzles on this device (about
              11 MB). Guides and individual word pages still need a connection.
            </p>
            <button
              className="secondary w-full"
              onClick={toggleOffline}
              disabled={busy}
            >
              <Download size={18} />
              {offline ? "Remove offline files" : "Download for offline use"}
            </button>
            <p role="status">{status}</p>
          </>
        ) : (
          <p>
            {process.env.NODE_ENV !== "production"
              ? "Offline downloads are available in the production build."
              : "This browser does not currently offer offline storage."}
          </p>
        )}
        <h3>Add to your home screen</h3>
        {install ? (
          <button
            className="primary mt-4"
            onClick={async () => {
              try {
                await install.prompt();
              } catch {
                setStatus(`Use your browser’s install menu to add ${brand}.`);
              } finally {
                setInstall(undefined);
              }
            }}
          >
            Install {brand}
          </button>
        ) : (
          <p>
            Use your browser’s install option, or choose Add to Home Screen from
            the Share menu if available.
          </p>
        )}
      </dialog>
    </>
  );
}
