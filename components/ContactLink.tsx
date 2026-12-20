"use client";

// Cloudflare masks the rendered mailto link, but leaves Next.js page data
// untouched. Keep the two parts separate in that data, including on navigation.
export function ContactLink({ local, host }: { local: string; host: string }) {
  const address = `${local}@${host}`;
  return <a href={`mailto:${address}`}>{address}</a>;
}
