"""SEO reports need no personal Search Console exports or network in tests."""
import tempfile
import unittest
from datetime import date
from pathlib import Path
from zipfile import ZipFile

from scripts.seo.report import Metric, ORIGIN, clue_request, coverage, opportunities, read_export, render
from scripts.seo.schedule import config


class WeeklyReport(unittest.TestCase):
    def export(self, traditional=False, host=ORIGIN):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        path = Path(folder.name) / "export.zip"
        header = "點擊,曝光,點閱率,排名" if traditional else "Clicks,Impressions,CTR,Position"
        with ZipFile(path, "w") as archive:
            for en, zh, rows in [
                ("Top pages", "熱門網頁", f"{host}/clue/river,1,20,5%,5"),
                ("Top queries", "熱門查詢項目", 'river 4 letters,0,10,0%,9\n"<img src=x>,x",0,10,0%,19'),
                ("Country", "國家/地區", "United Kingdom,1,20,5%,12"),
                ("Date", "日期", "2026-12-18,0,0,,\n2026-12-19,1,20,5%,12"),
            ]:
                name = zh if traditional else en
                archive.writestr(name + ".csv", f"\ufeff{name},{header}\r\n{rows}\n")
        return path

    def test_export_languages_empty_day_escaping_and_stale_data(self):
        for language in [True, False]:
            rows = read_export(self.export(language))
            html = opportunities(rows, {"River": ["OUSE"]}, date(2027, 1, 15))
            self.assertIn("United Kingdom", html)
            self.assertIn("Historical data", html)
            self.assertIn("20 impressions · 1 click ·", html)
            self.assertIn("/clue/river", html)
            self.assertNotIn("<img", html)
            self.assertIn("&lt;img", html)

    def test_reject_unrelated_or_incomplete_reports(self):
        with self.assertRaises(ValueError):
            read_export(self.export(host=ORIGIN + ".example.org"))
        path = self.export()
        with ZipFile(path, "w") as archive:
            archive.writestr("Queries.csv", "Top queries,Clicks,Impressions,CTR,Position")
        with self.assertRaises(ValueError):
            read_export(path)

    def test_clue_requests_ignore_solver_keywords_and_cut_off_invalid_lengths(self):
        self.assertEqual(clue_request("garden bird crossword clue 5 letters"), ("garden bird", 5))
        self.assertEqual(clue_request("Garden bird 5-letters crossword"), ("garden bird", 5))
        self.assertEqual(clue_request("river crossword clue"), ("river", None))
        for query in ["5 letter words ending in y", "missing letter solver", "UK 41 letters", "7 letters"]:
            self.assertIsNone(clue_request(query))

    def test_flag_missing_lengths_group_variants_ignore_spaces(self):
        rows = [Metric(q, 0, n, 10) for q, n in [
            ("garden bird 5 letters", 6), ("garden bird crossword 5 letters", 7),
            ("fruit 7 letters", 4), ("frozen dessert 8 letters", 2), ("trout crossword clue", 1),
        ]]
        actions = coverage(rows, {"Garden bird": ["ROBIN"], "Fruit": ["APPLE"], "Frozen dessert": ["ICE CREAM"]})
        self.assertEqual([(k, n) for k, n, _ in actions], [("garden bird (5)", 13), ("fruit (7)", 4), ("trout", 1)])
        self.assertIn("No answer", actions[1][2])
        self.assertIn("synonyms", actions[2][2])

    def test_page_positions_inclusive_and_ctr_threshold(self):
        data = read_export(self.export())
        data["queries"] = [Metric("ignore", 2, 100, 6), Metric("select", 1, 100, 6)]
        data["pages"] = [Metric(ORIGIN + "/" + str(n), 1, 10, n) for n in [4, 5, 20, 21]]
        html = opportunities(data, {}, date(2026, 12, 20))
        self.assertIn("select", html)
        self.assertNotIn("ignore", html)
        self.assertNotIn("Historical data", html)
        for n in [4, 5, 20, 21]:
            self.assertEqual(f"<td>/{n}</td>" in html, 5 <= n <= 20)

    def test_findings_are_escaped_and_never_reported_as_success(self):
        output = render({"pages": 0, "issues": ["<error>"], "warnings": [],
                         "checkedLinks": 0, "guides": {}}, "", "Monday")
        self.assertIn("&lt;error&gt;", output)
        self.assertNotIn("No technical issues", output)

    def test_schedule_uses_only_local_code_and_no_shell_or_credentials(self):
        job = config("/usr/local/bin/node", "/usr/bin/python3")
        self.assertEqual(job["StartCalendarInterval"], {"Weekday": 1, "Hour": 9, "Minute": 0})
        self.assertEqual(job["ProgramArguments"][:2], ["/usr/bin/python3", "-I"])
        self.assertNotIn("RunAtLoad", job)
        self.assertNotIn("EnvironmentVariables", job)


if __name__ == "__main__":
    unittest.main()
