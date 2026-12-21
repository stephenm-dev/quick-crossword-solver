import { crawlSite } from "./crawl.ts";

process.stdout.write(JSON.stringify(await crawlSite()));
