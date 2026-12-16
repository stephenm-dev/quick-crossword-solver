import { makeExtraSearch, type ExtraRequest } from "./extraSearch";

const search = makeExtraSearch(
  async (length) => {
    const response = await fetch("/dictionary/" + length + ".json");
    if (!response.ok) throw new Error();
    return (await response.json()).rows;
  },
  async () => {
    const response = await fetch("/extra/rhymes.json");
    if (!response.ok) throw new Error();
    return (await response.json()).groups;
  },
);
self.onmessage = async ({
  data: { id, query, locale },
}: {
  data: ExtraRequest;
}) => {
  try {
    self.postMessage({ id, outcome: await search(query, locale) });
  } catch {
    self.postMessage({
      id,
      error:
        "The dictionary could not load. Check your connection and try again.",
    });
  }
};
