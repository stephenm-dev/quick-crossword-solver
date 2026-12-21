"""Private weekly SEO report. Search Console data never goes on the network."""
import argparse
import csv
import io
import json
import math
import os
import re
import shutil
import subprocess
from collections import Counter
from datetime import date, datetime
from html import escape
from pathlib import Path
from typing import NamedTuple
from zipfile import BadZipFile, ZipFile

ROOT = Path.home() / "Quick Crossword Solver SEO"
HERE = Path(__file__).resolve().parent
ORIGIN = "https://quickcrosswordsolver.com"
# The first column identifies each Google table even if the files were renamed.
HEADINGS = {
    "top queries": "queries", "熱門查詢項目": "queries", "热门查询": "queries",
    "top pages": "pages", "熱門網頁": "pages", "热门网页": "pages",
    "date": "dates", "日期": "dates",
    "country": "countries", "國家/地區": "countries", "国家/地区": "countries",
}


class Metric(NamedTuple):
    label: str
    clicks: int
    impressions: int
    position: float


def read_export(path):
    """Read one non-comparison Google Performance export in memory, without extraction."""
    tables = {}
    if path.stat().st_size > 12_000_000:
        raise ValueError("Search Console ZIP is too large")
    with ZipFile(path) as archive:
        members = archive.infolist()
        if len(members) > 25 or sum(f.file_size for f in members) > 24_000_000:
            raise ValueError("Export exceeds the report's import limit")
        for entry in members:
            if not entry.filename.lower().endswith(".csv"):
                continue
            with archive.open(entry) as raw:
                reader = csv.reader(io.TextIOWrapper(raw, encoding="utf-8-sig", newline=""), strict=True)
                header = next(reader, [])
                kind = HEADINGS.get(header[0].strip().lower()) if header else None
                if not kind:
                    continue
                if kind in tables or len(header) != 5:
                    raise ValueError("Use a single Search Console date range without comparisons")
                rows = tables[kind] = []
                for row in reader:
                    if not row:
                        continue
                    if len(row) != 5 or len(rows) >= 5000:
                        raise ValueError("Unexpected Search Console table")
                    label, clicks, impressions, _, position = row
                    item = Metric(label.strip(), int(clicks), int(impressions), float(position or 0))
                    if (not item.label or len(item.label) > 1024 or
                            not 0 <= item.clicks <= item.impressions or
                            not math.isfinite(item.position) or
                            (item.impressions and item.position < 1)):
                        raise ValueError("Invalid Search Console data")
                    if kind == "dates":
                        date.fromisoformat(item.label)
                    rows.append(item)
    if not all(tables.get(key) for key in ["dates", "pages", "queries"]):
        raise ValueError("Expected a Performance ZIP containing chart, page and query rows")
    if not all(m.label.startswith(ORIGIN + "/") for m in tables["pages"]):
        raise ValueError("Use a Search Console export filtered to the live HTTPS site")
    return tables


def clue_request(query):
    """Recognise explicit English clue and length searches, not arbitrary searches."""
    q = " ".join(query.lower().replace("-", " ").split())
    number = re.search(r"\b(\d{1,2}) letters?\b", q)
    if not number and not re.search(r"\bcrossword clues?\b", q):
        return None
    if re.search(r"\b(solver|finder|quicksolve|puzzle|starting|ending|containing|words?)\b", q):
        return None
    length = int(number[1]) if number else None
    if length is not None and not 2 <= length <= 20:
        return None
    q = re.sub(r"\b(?:crossword(?: clues?)?|\d{1,2} letters?)\b", " ", q)
    q = " ".join(q.split()).strip(" ?.,()")
    if re.fullmatch(r"[a-z][a-z ']{1,75}", q):
        return q, length
    return None


def coverage(queries, guides):
    lengths = {name.lower(): {len(re.sub("[^A-Z]", "", word)) for word in words}
               for name, words in guides.items()}
    demand = Counter()
    for row in queries:
        key = clue_request(row.label)
        if key:
            demand[key] += row.impressions
    actions = []
    for (clue, size), count in demand.most_common():
        query = f"{clue} ({size})" if size else clue
        if clue not in lengths:
            action = "Check synonyms and existing pages before considering a guide."
        elif size and size not in lengths[clue]:
            action = "No answer of this length on the guide. Verify a candidate before adding it."
        elif count >= 10:
            action = "Check the answer and crossing example near the top of the guide."
        else:
            continue
        actions.append((query, count, action))
    return actions


def table(headers, rows):
    def cells(tag, fields):
        return "<tr>" + "".join(f"<{tag}>{escape(str(f))}</{tag}>" for f in fields) + "</tr>"
    if not rows:
        return "<p>No matches in this sample.</p>"
    return ('<div class="scroll"><table><thead>' + cells("th", headers) +
            "</thead><tbody>" + "".join(cells("td", row) for row in rows[:12]) +
            "</tbody></table></div>")


def opportunities(tables, guides, today):
    dates = tables["dates"]
    start, end = min(dates).label, max(dates).label
    clicks, views = sum(r.clicks for r in dates), sum(r.impressions for r in dates)
    countries = tables.get("countries", [])
    region = "Selected markets"
    if len(countries) == 1:
        region = countries[0].label
        if region in ("英國", "英国", "United Kingdom"):
            region = "United Kingdom"
    hint = ""
    if (today - date.fromisoformat(end)).days > 10:
        hint = '<p class="warn">Historical data. Add a newer export to see current search performance.</p>'
    if views < 500:
        hint += "<p>Small sample. Treat these results as early signals.</p>"
    def metrics(rows, label):
        selected = sorted(rows, key=lambda r: -r.impressions)
        data = [(r.label.removeprefix(ORIGIN) if label == "Page" else r.label,
                 r.impressions, r.clicks, f"{100*r.clicks/r.impressions:.1f}%", f"{r.position:.1f}")
                for r in selected if r.impressions]
        return table([label, "Impressions", "Clicks", "CTR", "Avg. position"], data)
    low = [r for r in tables["queries"] if r.impressions >= 10 and r.clicks / r.impressions < 0.02]
    near = [r for r in tables["pages"] if 5 <= r.position <= 20]
    actions = coverage(tables["queries"], guides) if guides else []
    return f"""
<h2>Google Search Console</h2>
<p>{escape(region)} · {escape(start)} to {escape(end)} · Last imported sample</p>
<p><strong>{views:,} impression{'' if views == 1 else 's'} · {clicks:,} click{'' if clicks == 1 else 's'} · {100*clicks/max(1,views):.1f}% CTR</strong></p>
{hint}
<h3>Queries to review</h3>
<p>At least 10 impressions and under 2% click-through. Check whether the title and opening answer fit the query.</p>
{metrics(low, 'Query')}
<h3>Pages in positions 5–20</h3>
<p>Improve useful examples and links on the most viewed pages first.</p>
{metrics(near, 'Page')}
<h3>Clue requests and possible gaps</h3>
<p>Grouped query wording compared with the live guides. Check the solver before adding an answer. Google omits some queries from exports.</p>
{table(['Clue and length', 'Impressions', 'Editorial check'], actions) if guides else '<p>Guide data unavailable.</p>'}
"""


def render(audit, search, timestamp):
    checks = [("Issue", msg) for msg in audit["issues"]] + [("Review", msg) for msg in audit["warnings"]]
    details = table(["Priority", "Finding"], checks) if checks else "<p>No technical issues found in these checks.</p>"
    if len(checks) > 12:
        details += "<details><summary>All findings</summary><ul>" + "".join(
            "<li>" + escape(msg) + "</li>" for _, msg in checks) + "</ul></details>"
    return f"""<!doctype html><html lang="en-GB"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'">
<title>Quick Crossword Solver | Weekly SEO report</title>
<style>
body{{margin:auto;padding:4vw 5vw;max-width:880px;background:#faf9f5;color:#1b243d;font:17px/1.55 system-ui}}
header{{border-top:6px solid #edbc43;padding-top:1em;color:#53338d}}h1,h2{{font-family:Georgia,serif}}
h2{{border-top:1px solid #dbd7e1;margin-top:1.5em;padding-top:1em}}h3{{margin:1.7em 0 0}}
p{{margin:.5em 0 1em}}.scroll{{overflow:auto}}table{{width:100%;background:white;border-collapse:collapse;font-size:16px}}
td,th{{border-bottom:1px solid #dbd7e1;padding:.75em;text-align:left;overflow-wrap:anywhere;min-width:5em}}
th{{background:#4d347e;color:white}}td:first-child{{min-width:11em}}.warn{{background:#fff0bd;padding:.8em}}
</style><header><strong>Quick Crossword Solver</strong><h1>Weekly SEO report</h1>{timestamp}</header>
<h2>Live site checks</h2>
<p>{audit['pages']} sitemap URLs · {audit['checkedLinks']} internal destinations · {len(audit['guides'])} clue guides · {len(checks)} finding{'' if len(checks) == 1 else 's'}</p>
{details}
<p>Checks cover crawl access, HTTP status, titles, descriptions, canonical URLs, indexing directives and internal links. Only Search Console can confirm Google’s indexing decisions.</p>
{search}</html>"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--folder", type=Path, default=ROOT)
    parser.add_argument("--node", default=shutil.which("node"))
    parser.add_argument("--export", type=Path, help="Optional Search Console performance ZIP")
    args = parser.parse_args()
    os.umask(0o077)
    now = datetime.now().astimezone()
    imports, reports = args.folder / "Imports", args.folder / "Reports"
    for folder in [imports, reports]:
        folder.mkdir(parents=True, exist_ok=True)
    try:
        if not args.node:
            raise ValueError("Node.js unavailable")
        raw = subprocess.check_output([args.node, "--experimental-strip-types", "check.mjs"],
                                      cwd=HERE, timeout=205, text=True)
        audit = json.loads(raw)
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        audit = {"pages": 0, "checkedLinks": 0, "guides": {}, "warnings": [],
                 "issues": [f"Live checks unavailable. Check Node.js and connectivity ({type(error).__name__})."]}
    selected = args.export or max((p for p in imports.glob("*.zip") if p.is_file() and not p.is_symlink()),
                                  key=lambda p: p.stat().st_mtime, default=None)
    search = "<h2>Search Console</h2><p>Add a Performance CSV ZIP to the Imports folder for ranking and clue suggestions.</p>"
    if selected:
        try:
            search = opportunities(read_export(selected), audit["guides"], now.date())
        except (OSError, ValueError, BadZipFile, csv.Error, RuntimeError, EOFError, OverflowError) as error:
            audit["warnings"].append("Could not read Performance export. Check the site, CSV language and date range.")
            print(f"Export unavailable ({type(error).__name__})")
    html = render(audit, search, now.strftime("%d %B %Y · %H:%M %Z"))
    for name in [f"{now.date()}.html", "Latest.html"]:
        temp = reports / f".{name}.{os.getpid()}.tmp"
        with temp.open("x", encoding="utf-8") as f:
            f.write(html)
        temp.replace(reports / name)
    print(f"{audit['pages']} pages, {len(audit['issues'])} issues, {len(audit['warnings'])} warnings")
    print(reports / "Latest.html")
    return int(bool(audit["issues"]))


if __name__ == "__main__":
    raise SystemExit(main())
