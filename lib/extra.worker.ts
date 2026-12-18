import { makeExtraSearch, type ExtraRequest } from "./extraSearch";
import { fetchWordData } from "./engine";

const search = makeExtraSearch(fetchWordData, () => fetchWordData("rhymes"));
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
