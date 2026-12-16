import { searchWords, type SearchQuery } from "./engine";

self.onmessage = async ({
  data,
}: {
  data: { query: SearchQuery; locale: "en-GB" | "en-US"; id: number };
}) => {
  const { query, locale, id } = data;
  try {
    const results = await searchWords(query, locale);
    self.postMessage({ id, results });
  } catch {
    self.postMessage({ id, error: true });
  }
};
