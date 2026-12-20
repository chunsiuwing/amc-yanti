#!/usr/bin/env python3
"""Download the 10-year AMC paper bundle used by build_data.py.

Coverage: ten papers for each contest — 50 papers, 1,250 questions.
  * AMC 10 A/B and AMC 12 A/B: 2017-2026 (ten seasons each)
  * AMC 8: 2016-2020 and 2022-2026 (MAA did not hold an AMC 8 in calendar 2021,
    so 2016 completes the ten-paper AMC 8 set)

Usage:
    python -X utf8 scripts/fetch_sources.py                 # fetch missing sources + figures
    python -X utf8 scripts/fetch_sources.py --refresh       # re-fetch every source + figure
    python -X utf8 scripts/fetch_sources.py --figures-only  # only repair missing figures

Source: LIVE by Po-Shen Loh past contests — https://live.poshenloh.com/zh/past-contests
Every paper page embeds its Simplified Chinese question bank in the
__NEXT_DATA__ JSON (`initialI18nStore.zh["pastContest-<contest>-<year><form>"]`).
We keep only that public question data plus the locally cached figures it
references.  No login, paywall or CAPTCHA bypass is involved.

Cached files are validated before they are replaced; a failed request never
deletes or truncates an existing file.  Re-run later to fill any gaps.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import re
import sys
import threading
import time
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "data" / "source"
FIG_DIR = ROOT / "assets" / "figures"

YEARS = list(range(2017, 2027))  # ten AMC 10 / AMC 12 seasons: 2017 … 2026
# AMC 8 was not held in calendar year 2021 (MAA moved it to January from 2022),
# so the 2016 paper completes the ten-paper AMC 8 set: 2016-2020 and 2022-2026.
AMC8_YEARS = [2016, 2017, 2018, 2019, 2020, 2022, 2023, 2024, 2025, 2026]
IMAGE_BASE = "https://live.poshenloh.com/images/past-contests"
LOCALE = "zh"
LOCALE_CODE = "zh-Hans"
QUESTIONS_PER_PAPER = 25

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/126.0 Safari/537.36",
    "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8",
}

_thread_local = threading.local()


def session() -> requests.Session:
    """One keep-alive session per worker thread."""
    s = getattr(_thread_local, "session", None)
    if s is None:
        s = requests.Session()
        _thread_local.session = s
    return s


def all_papers() -> list[tuple[str, int, str]]:
    """(contest, year, form) in display order: newest first; AMC 8 → 10 → 12 within a year."""
    papers: list[tuple[str, int, str]] = []
    for year in sorted(YEARS, reverse=True):
        if year in AMC8_YEARS:
            papers.append(("amc8", year, ""))
        papers.extend([("amc10", year, "A"), ("amc10", year, "B"),
                       ("amc12", year, "A"), ("amc12", year, "B")])
    papers.append(("amc8", 2016, ""))  # tenth AMC 8 paper (there is no 2021 AMC 8)
    return papers


def slug(contest: str, year: int, form: str) -> str:
    return f"{contest}-{year}{form}"


def page_url(contest: str, year: int, form: str) -> str:
    return f"https://live.poshenloh.com/{LOCALE}/past-contests/{contest}/{year}{form}"


def extract_next_data(html: str) -> dict:
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    if not m:
        raise RuntimeError("__NEXT_DATA__ not found (page layout may have changed)")
    return json.loads(m.group(1))


def validate_bundle(bundle: dict, contest: str, year: int, form: str) -> None:
    rows = bundle.get("data")
    if not isinstance(rows, list) or len(rows) != QUESTIONS_PER_PAPER:
        raise RuntimeError(f"expected {QUESTIONS_PER_PAPER} questions, got {len(rows) if isinstance(rows, list) else 'no list'}")
    for i, row in enumerate(rows, 1):
        for key in ("question", "solutions", "a", "b", "c", "d", "e"):
            if not isinstance(row.get(key), str) or not row[key].strip():
                raise RuntimeError(f"row {i}: missing {key}")
        if str(row.get("answer", "")).strip().lower() not in "abcde":
            raise RuntimeError(f"row {i}: unexpected answer {row.get('answer')!r}")
        if not isinstance(row.get("hints"), list) or not row["hints"]:
            raise RuntimeError(f"row {i}: missing hints")


def fetch_paper(contest: str, year: int, form: str, tries: int = 4) -> dict:
    url = page_url(contest, year, form)
    page_year = f"{year}{form}"
    last_err: Exception | None = None
    for attempt in range(tries):
        try:
            r = session().get(url, headers=HEADERS, timeout=60)
            r.raise_for_status()
            nd = extract_next_data(r.text)
            store = nd["props"]["pageProps"]["_nextI18Next"]["initialI18nStore"][LOCALE]
            payload = store[f"pastContest-{contest}-{page_year}"]
            rows = [dict(sorted(row.items())) for row in payload["data"]]
            bundle = {
                "paperId": slug(contest, year, form),
                "contest": contest,
                "year": page_year,
                "locale": LOCALE_CODE,
                "sourceUrl": url,
                "data": rows,
            }
            validate_bundle(bundle, contest, year, form)
            return bundle
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            if attempt + 1 < tries:
                time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"failed to fetch {slug(contest, year, form)}: {last_err}")


IMG_TAG_RE = re.compile(r'<img[^>]+src=["\']([^"\']+)["\']', re.I)
IMG_EXT_RE = re.compile(r"\.(?:svg|png|jpe?g|gif)$", re.I)


def collect_paths_from_strings(node, out: set[str]) -> None:
    if isinstance(node, dict):
        for v in node.values():
            collect_paths_from_strings(v, out)
    elif isinstance(node, list):
        for v in node:
            collect_paths_from_strings(v, out)
    elif isinstance(node, str):
        for m in IMG_TAG_RE.finditer(node):
            src = m.group(1).strip()
            if src.startswith("/") and IMG_EXT_RE.search(src):
                out.add(src)


def local_figure_name(src: str) -> str:
    """Same flat naming rule as build_data.local_figure_name."""
    return src.strip("/").replace("/", "_")


def fetch_image(session_: requests.Session, rel: str, dest: Path, tries: int = 4) -> bool:
    url = IMAGE_BASE + "/" + rel.lstrip("/")
    last_err: Exception | None = None
    for attempt in range(tries):
        try:
            r = session_.get(url, headers=HEADERS, timeout=60)
            if r.status_code != 200 or not r.content:
                raise RuntimeError(f"HTTP {r.status_code}")
            tmp = dest.with_suffix(dest.suffix + ".part")
            tmp.write_bytes(r.content)
            tmp.replace(dest)
            return True
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            if attempt + 1 < tries:
                time.sleep(1.2 * (attempt + 1))
    print(f"[FAIL] figure {rel}: {last_err}")
    return False


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--refresh", action="store_true", help="re-download source JSON and figures even if cached")
    ap.add_argument("--figures-only", action="store_true", help="skip source pages; only download missing figures")
    args = ap.parse_args()

    SRC_DIR.mkdir(parents=True, exist_ok=True)
    FIG_DIR.mkdir(parents=True, exist_ok=True)
    papers = all_papers()
    failures = 0

    # ------------------------------------------------------------ source JSON
    if not args.figures_only:
        todo = []
        for contest, year, form in papers:
            name = slug(contest, year, form)
            dest = SRC_DIR / f"{name}.json"
            if dest.exists() and not args.refresh:
                print(f"[skip]   {name}: cached")
                continue
            todo.append((contest, year, form, dest))

        def source_job(job):
            contest, year, form, dest = job
            try:
                bundle = fetch_paper(contest, year, form)
            except Exception as exc:  # noqa: BLE001
                return form, year, contest, dest, None, str(exc)
            return form, year, contest, dest, bundle, None

        if todo:
            print(f"fetching {len(todo)} source papers from live.poshenloh.com …")
            with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
                for form, year, contest, dest, bundle, err in ex.map(source_job, todo):
                    name = slug(contest, year, form)
                    if err:
                        print(f"[FAIL]   {name}: {err}")
                        failures += 1
                        continue
                    tmp = dest.with_suffix(".json.part")
                    tmp.write_text(json.dumps(bundle, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
                    tmp.replace(dest)
                    print(f"[ok]     {name}: {len(bundle['data'])} questions ({dest.stat().st_size:,} bytes)")

    # -------------------------------------------------------------- verify set
    missing_sources = [slug(c, y, f) for c, y, f in papers if not (SRC_DIR / f"{slug(c, y, f)}.json").exists()]
    if missing_sources:
        print(f"!! missing {len(missing_sources)} source papers: {', '.join(missing_sources)}")
        failures += len(missing_sources)

    # ---------------------------------------------------------------- figures
    images: set[str] = set()
    for contest, year, form in papers:
        p = SRC_DIR / f"{slug(contest, year, form)}.json"
        if not p.exists():
            continue
        try:
            bundle = json.loads(p.read_text(encoding="utf-8"))
            validate_bundle(bundle, contest, year, form)
        except Exception as exc:  # noqa: BLE001
            print(f"[WARN]   {p.name}: invalid cached source ({exc})")
            failures += 1
            continue
        collect_paths_from_strings(bundle["data"], images)

    jobs = []
    for rel in sorted(images):
        dest = FIG_DIR / local_figure_name(rel)
        if dest.exists() and dest.stat().st_size > 0 and not args.refresh:
            continue
        jobs.append((rel, dest))

    if jobs:
        print(f"downloading {len(jobs)} missing figures …")
        def fig_job(job):
            rel, dest = job
            return rel, fetch_image(requests.Session(), rel, dest)

        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
            for rel, ok in ex.map(fig_job, jobs):
                print(f"[{'ok' if ok else 'FAIL'}]     figure {rel}")
                if not ok:
                    failures += 1

    fig_files = [d for d in FIG_DIR.glob("*") if d.is_file() and not d.name.endswith(".part")]
    total_bytes = sum(d.stat().st_size for d in fig_files)
    print(f"done: {len(papers) - len(missing_sources)}/{len(papers)} source papers, "
          f"{len(images)} figure references, {len(fig_files)} figure files "
          f"({total_bytes / 1024 / 1024:.1f} MB), {failures} failure(s)")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
