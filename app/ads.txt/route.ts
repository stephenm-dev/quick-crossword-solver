import { adsenseAccount } from "@/lib/advertising";

export const dynamic = "force-static";

export function GET() {
  if (!adsenseAccount) return new Response(null, { status: 404 });

  // Google omits the HTML tag's "ca-" prefix in ads.txt.
  const publisherId = adsenseAccount.replace(/^ca-/, "");
  return new Response(
    `google.com, ${publisherId}, DIRECT, f08c47fec0942fa0\n`,
    {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    },
  );
}
