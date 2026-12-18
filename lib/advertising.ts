export const publisher = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";
// Site verification can be published before any ad units are configured.
export const adsenseAccount = /^ca-pub-\d{16}$/.test(publisher)
  ? publisher
  : undefined;

export const slots = {
  "below-solver": process.env.NEXT_PUBLIC_ADSENSE_BELOW_SOLVER,
  sidebar: process.env.NEXT_PUBLIC_ADSENSE_SIDEBAR,
  "in-content": process.env.NEXT_PUBLIC_ADSENSE_IN_CONTENT,
  mobile: process.env.NEXT_PUBLIC_ADSENSE_MOBILE,
  footer: process.env.NEXT_PUBLIC_ADSENSE_FOOTER,
};

export function hasSlot(slot?: string) {
  return !!adsenseAccount && /^\d{10}$/.test(slot ?? "");
}

export const adsEnabled = Object.values(slots).some(hasSlot);

// Connect only to the final consent decision reported by a certified CMP.
type AdPermission = "unavailable" | "denied" | "granted";
let permission: AdPermission = "unavailable";
let openConsent: (() => void) | undefined;
const listeners = new Set<() => void>();

export const getPermission = () => permission;
export const getServerPermission = (): AdPermission => "unavailable";
export const changeAdChoices = () => openConsent?.();

export function subscribeAds(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function updateAdConsent(granted: boolean, manage: () => void) {
  if (typeof window === "undefined" || !adsEnabled) return;
  const revoke = permission === "granted" && granted !== true;
  permission = granted === true ? "granted" : "denied";
  openConsent = manage;
  listeners.forEach((listener) => listener());
  // A script already running in this document cannot be unloaded by React.
  if (revoke) window.location.reload();
}
