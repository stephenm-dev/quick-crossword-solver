// Allow each provider separately. The client still waits for permission.
const adScript = "https://pagead2.googlesyndication.com";
const adContent =
  "https://*.googlesyndication.com https://*.doubleclick.net https://*.googleadservices.com";
const googleTag = "https://www.googletagmanager.com";
const analytics = googleTag + " https://*.google-analytics.com";

export function securityHeaders(
  development: boolean,
  ads: boolean,
  ga = false,
) {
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
      (ga ? " " + googleTag : "") +
      (ads ? " " + adScript : ""),
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'" + (development ? " blob:" : ""),
    "connect-src 'self'" +
      (development ? " ws://localhost:* ws://127.0.0.1:*" : "") +
      (ga
        ? " " +
          analytics +
          " https://analytics.google.com https://region1.analytics.google.com"
        : "") +
      (ads ? " " + adContent : ""),
    "img-src 'self' data:" +
      (ga ? " " + analytics : "") +
      (ads ? " " + adContent : ""),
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
