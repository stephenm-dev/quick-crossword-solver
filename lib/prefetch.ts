export const pagesPreview = process.env.NEXT_PUBLIC_PAGES_PREVIEW === "1";

// Static exports fetch several files per visible link. Let Pages load those
// routes on navigation and keep the default Next.js behaviour elsewhere.
export const routePrefetch = pagesPreview ? false : undefined;
