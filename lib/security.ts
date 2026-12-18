// Only the optional AdSense integration needs external origins. Consent is
// still required by AdSlot before the browser makes any request.
const adScript = "https://pagead2.googlesyndication.com";
const adContent =
  "https://*.googlesyndication.com https://*.doubleclick.net https://*.googleadservices.com";

export function securityHeaders(development: boolean, ads: boolean) {
  // Next's static pages have different bootstrap scripts on each route.
  // scripts/secure-pages.mjs adds a second, per-document hash policy.
  const policy = [
    "default-src 'none'",
    "base-uri 'none'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'none'",
    "script-src 'self' 'unsafe-inline'" +
      (development ? " 'unsafe-eval'" : "") +
      (ads ? " " + adScript : ""),
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'" + (development ? " blob:" : ""),
    "connect-src 'self'" +
      (development ? " ws://localhost:* ws://127.0.0.1:*" : "") +
      (ads ? " " + adContent : ""),
    "img-src 'self' data:" + (ads ? " " + adContent : ""),
    "frame-src " + (ads ? adContent : "'none'"),
  ];
  const headers = [
    { key: "Content-Security-Policy", value: policy.join("; ") },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "no-referrer" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=()",
    },
  ];
  if (!development)
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=31536000",
    });
  return headers;
}
