"use client";

import Script from "next/script";
import { allowsMetrics, recordAdTiming } from "@/lib/analytics";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  getPermission,
  getServerPermission,
  hasSlot,
  publisher,
  slots,
  subscribeAds,
} from "@/lib/advertising";
import "./privacy.css";

type Placement = keyof typeof slots;
declare global {
  interface Window {
    adsbygoogle?: object[];
  }
}

export function AdSlot({ placement }: { placement: Placement }) {
  const slot = slots[placement];
  if (!hasSlot(slot)) return null;
  return (
    <div className={`ad-space ad-${placement}`}>
      <ReservedSpace slot={slot!} placement={placement} />
    </div>
  );
}

function ReservedSpace({
  slot,
  placement,
}: {
  slot: string;
  placement: Placement;
}) {
  const permission = useSyncExternalStore(
    subscribeAds,
    getPermission,
    getServerPermission,
  );
  const element = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (permission !== "granted") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries.some(
            (entry) =>
              entry.isIntersecting && entry.boundingClientRect.width > 0,
          )
        ) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px" },
    );
    observer.observe(element.current!);
    return () => observer.disconnect();
  }, [permission]);

  return (
    <div className="ad-reserved" ref={element}>
      {visible && permission === "granted" && (
        <DisplayAd slot={slot} placement={placement} />
      )}
    </div>
  );
}

function DisplayAd({
  slot,
  placement,
}: {
  slot: string;
  placement: Placement;
}) {
  const unit = useRef<HTMLModElement>(null);
  useEffect(() => {
    const node = unit.current;
    if (!node || !allowsMetrics() || getPermission() !== "granted") return;
    const start = performance.now();
    const observer = new MutationObserver(() => {
      const state = node.dataset.adStatus;
      if (!state) return;
      observer.disconnect();
      recordAdTiming(placement, state, performance.now() - start);
    });
    observer.observe(node, {
      attributes: true,
      attributeFilter: ["data-ad-status"],
    });
    return () => observer.disconnect();
  }, [placement]);
  const requested = useRef(false);
  useEffect(() => {
    if (requested.current || getPermission() !== "granted") return;
    requested.current = true;
    try {
      (window.adsbygoogle ??= []).push({});
    } catch {
      // An unavailable advertising service must never interrupt the puzzle.
    }
  }, []);
  return (
    <>
      <span>Advertisement</span>
      <ins
        ref={unit}
        className="adsbygoogle"
        data-ad-client={publisher}
        data-ad-slot={slot}
      />
      <Script
        async
        crossOrigin="anonymous"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisher}`}
      />
    </>
  );
}
