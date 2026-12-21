"""Install or remove only the current user's local Quick Crossword Solver job."""
import argparse
import os
import plistlib
import shutil
import subprocess
import sys
from pathlib import Path

LABEL = "com.quickcrosswordsolver.seo"
SOURCE = Path(__file__).resolve().parent
RUNTIME = Path.home() / "Library/Application Support/Quick Crossword Solver/SEO"
FOLDER = Path.home() / "Quick Crossword Solver SEO"
AGENT = Path.home() / "Library/LaunchAgents" / (LABEL + ".plist")
DOMAIN = f"gui/{os.getuid()}"
SERVICE = DOMAIN + "/" + LABEL


def config(node, python):
    return {
        "Label": LABEL,
        "ProgramArguments": [python, "-I", str(RUNTIME / "report.py"), "--node", node],
        "StartCalendarInterval": {"Weekday": 1, "Hour": 9, "Minute": 0},
        "ProcessType": "Background",
        "StandardOutPath": str(RUNTIME / "weekly.log"),
        "StandardErrorPath": str(RUNTIME / "errors.log"),
    }


def loaded():
    return subprocess.run(["/bin/launchctl", "print", SERVICE],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0


def replace(path, content):
    tmp = path.with_name(f".{path.name}.{os.getpid()}")
    with tmp.open("xb") as out:
        out.write(content)
    tmp.replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["install", "status", "remove"])
    args = parser.parse_args()
    if sys.platform != "darwin":
        parser.error("This scheduler uses macOS launchd. Use npm run seo:report on other systems.")
    os.umask(0o077)
    active = loaded()
    if args.action == "status":
        print("Loaded" if active else "Not loaded", SERVICE)
        print(FOLDER / "Reports/Latest.html")
        return 0 if active else 1
    if AGENT.is_symlink() or (active and not AGENT.is_file()):
        parser.error("An unmanaged job already uses this label.")
    if AGENT.exists():
        previous = plistlib.loads(AGENT.read_bytes())
        if previous.get("Label") != LABEL or str(RUNTIME / "report.py") not in previous.get("ProgramArguments", []):
            parser.error("The existing job belongs to another application.")
    if args.action == "remove":
        if active:
            subprocess.run(["/bin/launchctl", "bootout", SERVICE], check=True)
        AGENT.unlink(missing_ok=True)
        print("Stopped scheduling. Existing reports, exports and local script copies are unchanged.")
        return 0

    node = shutil.which("node")
    if not node or not Path(node).is_absolute():
        parser.error("Install Node.js 24 first.")
    # A pinned local copy keeps branch changes and future Git updates out of the job.
    for directory in [AGENT.parent, RUNTIME, FOLDER / "Reports", FOLDER / "Imports"]:
        directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    for file in ("report.py", "check.mjs", "crawl.ts", "package.json"):
        replace(RUNTIME / file, (SOURCE / file).read_bytes())
    subprocess.run([node, "--experimental-strip-types", "-e", "import('./crawl.ts')"],
                   cwd=RUNTIME, check=True)
    if active:
        subprocess.run(["/bin/launchctl", "bootout", SERVICE], check=True)
    replace(AGENT, plistlib.dumps(config(node, sys.executable)))
    subprocess.run(["/usr/bin/plutil", "-lint", str(AGENT)], check=True)
    subprocess.run(["/bin/launchctl", "bootstrap", DOMAIN, str(AGENT)], check=True)
    if not loaded():
        parser.error("The job was installed but could not be loaded.")
    print("Weekly report scheduled for Mondays at 09:00 local time.")
    print(FOLDER / "Reports/Latest.html")


if __name__ == "__main__":
    raise SystemExit(main())
