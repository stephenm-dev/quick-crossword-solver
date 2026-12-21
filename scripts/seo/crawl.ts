// This checks the public, static Pages export. Only Search Console can tell
// whether Google has actually indexed a URL.
const origin = "https://quickcrosswordsolver.com";
const maxPages = 1500;
const maxLinks = 2000;

export type CrawlReport = {
  pages: number;
  checkedLinks: number;
  issues: string[];
  warnings: string[];
  guides: Record<string, string[]>;
};

// Only audit public paths. Never replay a search, a fragment or credentials.
function publicPath(url: URL) {
  return (
    url.origin === origin &&
    !url.username &&
    !url.password &&
    url.pathname.length < 256 &&
    /^\/[a-z\d./_-]*$/i.test(url.pathname) &&
    !url.pathname.startsWith("/cdn-cgi/")
  );
}

async function read(path: string, deadline: AbortSignal) {
  const response = await fetch(origin + path, {
    credentials: "omit",
    redirect: "manual",
    signal: AbortSignal.any([deadline, AbortSignal.timeout(12_000)]),
  });
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel();
    throw Error("HTTP " + response.status);
  }
  const decoder = new TextDecoder();
  let text = "";
  for await (const chunk of response.body) {
    text += decoder.decode(chunk, { stream: true });
    if (text.length > 2_000_000) throw Error("Response too large to check");
  }
  return { text: text + decoder.decode(), headers: response.headers };
}

// Our static export uses quoted attributes. Skip scripts (including embedded
// React page data) and comments so they cannot supply links or metadata.
function tags(html: string) {
  const result = {
    canonical: [] as string[],
    links: [] as string[],
    robots: "",
    description: "",
    title: "",
  };
  const clean = html.replace(
    /<script\b[^>]*>[\s\S]*?<\/script>|<!--[\s\S]*?-->/gi,
    "",
  );
  result.title = clean.match(/<title\b[^>]*>([^<]*)<\/title>/i)?.[1] ?? "";
  for (const [tag, element] of clean.matchAll(/<(meta|link|a)\s+[^>]*>/gi)) {
    const attrs = new Map<string, string>();
    for (const [, key, , value] of tag.matchAll(
      /\s([\w-]+)\s*=\s*(["'])(.*?)\2/gs,
    ))
      attrs.set(key.toLowerCase(), value);
    const name = attrs.get("name")?.toLowerCase();
    const href = attrs.get("href");
    switch (element.toLowerCase()) {
      case "meta":
        if (name === "description")
          result.description = attrs.get("content") ?? "";
        if (name === "robots" || name === "googlebot")
          result.robots += " " + attrs.get("content");
        break;
      case "link":
        if (attrs.get("rel")?.toLowerCase() === "canonical" && href)
          result.canonical.push(href);
        break;
      case "a":
        if (href && !href.startsWith("#")) result.links.push(href);
    }
  }
  return result;
}

// DirectoryPage uses the same answers for its visible rows and its ItemList.
// Read only that JSON so the weekly report follows the deployed release.
function guideAnswers(html: string) {
  for (const [, text] of html.matchAll(
    /<script\b[^>]*\stype=["']application\/ld\+json["'][^>]*>([^<]*)<\/script>/gi,
  )) {
    try {
      const schema = JSON.parse(text);
      if (schema?.["@type"] !== "ItemList" || typeof schema.name !== "string")
        continue;
      const title = schema.name.match(
        /^([a-z][a-z '-]{0,99}) crossword answers$/i,
      )?.[1];
      const items = schema.itemListElement;
      if (!title || !Array.isArray(items) || !items.length) continue;
      const words: string[] = [];
      for (const item of items) {
        const word = item?.name;
        if (typeof word !== "string" || !/^[A-Z]+(?:[ -][A-Z]+)*$/.test(word))
          return;
        words.push(word);
      }
      return { title, words };
    } catch {
      // Other JSON-LD blocks, such as breadcrumbs, can precede the list.
      continue;
    }
  }
}

export async function crawlSite(): Promise<CrawlReport> {
  const deadline = AbortSignal.timeout(180_000);
  const issues = new Set<string>();
  const warnings = new Set<string>();
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();
  const paths = new Set<string>();
  const sources = new Map<string, string>();
  const failures = new Map<string, string>();
  const checked = new Set<string>();
  const guides = new Map<string, string[]>();

  async function get(path: string) {
    checked.add(path);
    try {
      return await read(path, deadline);
    } catch (error) {
      failures.set(
        path,
        error instanceof Error ? error.message : "Request failed",
      );
    }
  }

  const robots = await get("/robots.txt");
  if (robots) {
    const rules = robots.text
      .replace(/#.*$/gm, "")
      .split(/\r?\n/)
      .map((line) => line.trim());
    if (
      !rules.some(
        (line) =>
          line.match(/^sitemap:\s*(\S+)$/i)?.[1] === origin + "/sitemap.xml",
      )
    )
      issues.add("/robots.txt — missing sitemap declaration");
    // This site publishes a simple global Allow rule. Surface other policies
    // for review instead of implementing a partial Googlebot rules engine.
    if (
      !rules.some((line) => /^user-agent:\s*\*$/i.test(line)) ||
      rules.some((line) => /^disallow:\s*\S/i.test(line))
    )
      issues.add("/robots.txt — check crawl restrictions for Googlebot");
  }
  const sitemap = await get("/sitemap.xml");
  if (sitemap) {
    for (const [, value] of sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/gi)) {
      const url = URL.parse(value.trim());
      if (!url || !publicPath(url) || url.hash || url.search) {
        issues.add(
          "/sitemap.xml — remove invalid, external or parameterised URLs",
        );
        continue;
      }
      if (paths.has(url.pathname))
        issues.add(url.pathname + " — duplicate in sitemap");
      if (paths.size >= maxPages) {
        issues.add(`Sitemap check limited to ${maxPages} pages`);
        break;
      }
      paths.add(url.pathname);
    }
    if (!paths.has("/")) issues.add("/sitemap.xml — missing homepage");
  }

  function unique(
    field: string,
    value: string,
    path: string,
    seen: Map<string, string>,
  ) {
    const key = value.trim().replace(/\s+/g, " ").toLowerCase();
    if (!key) issues.add(`${path} — missing ${field}`);
    else if (seen.has(key))
      issues.add(`${path} — same ${field} as ${seen.get(key)}`);
    else seen.set(key, path);
  }

  function audit(path: string, response: Awaited<ReturnType<typeof read>>) {
    const { text, headers } = response;
    if (!headers.get("content-type")?.startsWith("text/html")) {
      issues.add(path + " — expected an HTML page");
      return;
    }
    const page = tags(text);
    if (/^\/(?:clue|crossword-clues?)\/[^/]+$/.test(path)) {
      const guide = guideAnswers(text);
      if (guide) guides.set(guide.title, guide.words);
      else issues.add(path + " — missing or invalid guide answers in JSON-LD");
    }
    if (
      /\b(?:noindex|none)\b/i.test(
        page.robots + " " + headers.get("x-robots-tag"),
      )
    )
      issues.add(path + " — noindex on a sitemap page");
    if (
      page.canonical.length !== 1 ||
      URL.parse(page.canonical[0])?.href !== origin + path
    )
      issues.add(path + " — missing or incorrect canonical URL");
    unique("title", page.title, path, titles);
    unique("description", page.description, path, descriptions);
    for (const href of page.links) {
      const url = URL.parse(href, origin + path);
      if (
        !url ||
        !publicPath(url) ||
        url.pathname === path ||
        sources.has(url.pathname)
      )
        continue;
      if (sources.size >= maxLinks) {
        issues.add(`Internal link check limited to ${maxLinks} destinations`);
        break;
      }
      sources.set(url.pathname, path);
    }
  }

  // Fetch in small batches and process in sitemap order so a slow page
  // doesn't change which URL we cite for a duplicate or a broken link.
  async function check(items: string[]) {
    for (let i = 0; i < items.length; i += 4) {
      if (deadline.aborted) {
        issues.add("Crawl timed out before checking all links");
        return;
      }
      const batch = items.slice(i, i + 4);
      const responses = await Promise.all(batch.map(get));
      responses.forEach((response, index) => {
        if (response && paths.has(batch[index])) audit(batch[index], response);
      });
    }
  }

  await check([...paths]);
  // Saved words, archive and licence links should work but intentionally
  // carry noindex. Check their status without applying sitemap SEO rules.
  await check([...sources.keys()].filter((path) => !checked.has(path)));
  for (const [path, reason] of failures) {
    const source = sources.get(path);
    issues.add(
      `${path} — ${reason}${source ? " (linked from " + source + ")" : ""}`,
    );
  }
  if (!deadline.aborted)
    for (const path of paths)
      if (path !== "/" && !sources.has(path))
        warnings.add(
          path + " — no incoming link found on another sitemap page",
        );

  return {
    pages: [...paths].filter((path) => checked.has(path)).length,
    checkedLinks: [...sources.keys()].filter((path) => checked.has(path))
      .length,
    issues: [...issues].sort(),
    guides: Object.fromEntries(guides),
    warnings: [...warnings].sort(),
  };
}
