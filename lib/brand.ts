/** The example domain and mailbox are placeholders until publication. */
export const brand = "Quick Crossword Solver";
export const domain = "quickcrosswordsolver.com";

// These values are published in HTML. Fail builds with unsafe configuration
// without printing the value, which might accidentally contain credentials.
export function siteOrigin(value: string) {
  if (URL.canParse(value) && /^https?:\/\/[^/?#@\\\s]+\/?$/i.test(value)) {
    const url = new URL(value);
    if (
      url.protocol === "https:" ||
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    )
      return url;
  }
  throw new Error(
    "NEXT_PUBLIC_SITE_URL must be an HTTPS origin or a local development URL.",
  );
}

export function contactAddress(value: string) {
  // One plain mailbox only. Disallow mailto headers and encoded separators.
  const [local, host, extra] = value.split("@");
  if (
    value.length <= 254 &&
    local.length <= 64 &&
    /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*$/i.test(local) &&
    host?.includes(".") &&
    extra === undefined &&
    host
      .split(".")
      .every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
  )
    return value;
  throw new Error(
    "NEXT_PUBLIC_CONTACT_EMAIL must be a single plain email address.",
  );
}
