#!/usr/bin/env python3
"""Validate the generated AMC 研題 data bundle and PWA assets.

Usage:
    python -X utf8 scripts/validate_data.py

Reads the real artifacts (js/data.js, sw.js, manifest, figures) rather than
build-time structures, so it catches packaging mistakes before shipping.
Exits non-zero and prints every problem found.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import make_sw  # noqa: E402

EXPECTED_AMC8_YEARS = {2016, 2017, 2018, 2019, 2020, 2022, 2023, 2024, 2025, 2026}
EXPECTED_AMC1012_YEARS = set(range(2017, 2027))
QUESTIONS_PER_PAPER = 25
ALLOWED_TAGS = {"b", "i", "em", "strong", "table", "tr", "td", "th", "br", "sub", "sup"}
DELIMS = (("\\(", "\\)"), ("\\[", "\\]"))

problems: list[str] = []


def check(cond: bool, message: str) -> None:
    if not cond:
        problems.append(message)


def load_bundle() -> dict:
    text = (ROOT / "js" / "data.js").read_text(encoding="utf-8")
    prefix = "window.AMC_DATA = "
    start = text.index(prefix) + len(prefix)
    end = text.rindex(";")
    return json.loads(text[start:end].replace("<\\/", "</"))


def check_tags(field: str, text: str, qid: str) -> None:
    for m in re.finditer(r"<\s*(/?)\s*([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>", text):
        tag = m.group(2).lower()
        if tag == "img":
            check(bool(re.search(r'src="assets/figures/[^"]+"', m.group(0))), f"{qid} {field}: img without local src")
        else:
            check(tag in ALLOWED_TAGS, f"{qid} {field}: unexpected tag <{tag}>")


def check_delims(field: str, text: str, qid: str) -> None:
    plain = re.sub(r"<[^>]+>", " ", text)
    # A delimiter is an odd backslash before the bracket; "\\(" is a LaTeX
    # line break followed by "(" instead.
    pairs = ((r"(?<!\\)\\\(", r"(?<!\\)\\\)"), (r"(?<!\\)\\\[", r"(?<!\\)\\\]"))
    for opener, closer in pairs:
        n_open = len(re.findall(opener, plain))
        n_close = len(re.findall(closer, plain))
        check(n_open == n_close, f"{qid} {field}: unbalanced {opener} {closer} ({n_open} vs {n_close})")


def validate_bundle(D: dict) -> None:
    meta, papers, questions, contests, topics = D["meta"], D["papers"], D["questions"], D["contests"], D["topics"]

    check(len(papers) == 50, f"expected 50 papers, got {len(papers)}")
    check(len(questions) == 1250, f"expected 1250 questions, got {len(questions)}")
    check(meta["paperCount"] == len(papers) == 50, "meta.paperCount mismatch")
    check(meta["questionCount"] == len(questions) == 1250, "meta.questionCount mismatch")
    check(set(contests) == {"amc8", "amc10", "amc12"}, "contest metadata incomplete")
    check([t["id"] for t in topics] == ["all", "algebra", "geometry", "number", "counting", "data", "logic"],
          "unexpected topic list")
    topic_ids = {t["id"] for t in topics if t["id"] != "all"}

    pids = [p["id"] for p in papers]
    check(len(set(pids)) == len(pids), "duplicate paper ids")
    check([p["order"] for p in papers] == list(range(len(papers))), "paper order is not 0..n-1")
    check([p["year"] for p in papers] == sorted((p["year"] for p in papers), reverse=True),
          "papers are not sorted newest first")

    contest_years: dict[str, list[int]] = {"amc8": [], "amc10": [], "amc12": []}
    contest_papers: Counter[str] = Counter()
    seen_qids: set[str] = set()
    answers: Counter[str] = Counter()
    topics_seen: Counter[str] = Counter()
    figs_referenced: set[str] = set()
    for p in papers:
        contest_years[p["contest"]].append(p["year"])
        contest_papers[p["contest"]] += 1
        check(p["contestLabel"] == contests[p["contest"]]["label"], f"{p['id']}: contestLabel mismatch")
        check(len(p["questionIds"]) == QUESTIONS_PER_PAPER, f"{p['id']}: {len(p['questionIds'])} qids")
        check(p["durationMin"] == (40 if p["contest"] == "amc8" else 75), f"{p['id']}: duration")
        check(p["maxScore"] == (25 if p["contest"] == "amc8" else 150), f"{p['id']}: maxScore")
        check(p["scoring"] == ("amc8" if p["contest"] == "amc8" else "amc1012"), f"{p['id']}: scoring")
        check(p["sourceUrl"].startswith("https://live.poshenloh.com/zh/past-contests/"), f"{p['id']}: sourceUrl")
        expected_id = f"{p['contest']}-{p['year']}{p['form']}"
        check(p["id"] == expected_id, f"{p['id']}: id should be {expected_id}")
        for n, qid in enumerate(p["questionIds"], start=1):
            check(qid not in seen_qids, f"duplicate qid in papers: {qid}")
            seen_qids.add(qid)
            q = questions.get(qid)
            if q is None:
                problems.append(f"{p['id']}: missing question {qid}")
                continue
            check(q["paperId"] == p["id"] and q["number"] == n, f"{qid}: paper/number mismatch")
            check(q["label"] == f"{p['year']} {p['exam']}", f"{qid}: label {q['label']}")
            check(q["contest"] == p["contest"] and q["year"] == p["year"], f"{qid}: contest/year mismatch")

    check(contest_papers == {"amc8": 10, "amc10": 20, "amc12": 20},
          f"papers per contest: {dict(contest_papers)}")
    check(set(contest_years["amc8"]) == EXPECTED_AMC8_YEARS, f"AMC 8 years: {sorted(contest_years['amc8'])}")
    check(set(contest_years["amc10"]) == EXPECTED_AMC1012_YEARS, f"AMC 10 years: {sorted(contest_years['amc10'])}")
    check(set(contest_years["amc12"]) == EXPECTED_AMC1012_YEARS, f"AMC 12 years: {sorted(contest_years['amc12'])}")
    for contest in ("amc10", "amc12"):
        forms = sorted(p["form"] for p in papers if p["contest"] == contest and p["year"] == 2026)
        check(forms == ["A", "B"], f"{contest} 2026 forms: {forms}")

    check(set(questions) == seen_qids, "questions dict and paper questionIds differ")

    for qid, q in questions.items():
        for key in ("question", "solution", "preview", "plain", "topicLabel", "difficultyLabel"):
            check(isinstance(q.get(key), str) and q[key].strip(), f"{qid}: empty {key}")
        check(q["answer"] in "ABCDE", f"{qid}: bad answer {q['answer']!r}")
        check(q["answer"] in q["choices"], f"{qid}: answer missing from choices")
        answers[q["answer"]] += 1
        check(set(q["choices"]) == set("ABCDE"), f"{qid}: choices keys {sorted(q['choices'])}")
        check(q["topic"] in topic_ids, f"{qid}: unknown topic {q['topic']}")
        check(q["difficulty"] in {1, 2, 3, 4, 5}, f"{qid}: difficulty {q['difficulty']}")
        check(1 <= len(q["hints"]) <= 6, f"{qid}: hints {len(q['hints'])}")
        check(bool(q["concepts"]), f"{qid}: no concepts")
        topics_seen[q["topic"]] += 1
        for c in q["concepts"]:
            check(bool(c.strip()), f"{qid}: blank concept")
            check(not re.fullmatch(r"[A-Za-z0-9 ,.'’()\-]+", c), f"{qid}: untranslated concept {c!r}")
        for field in ("question", "solution"):
            check_tags(field, q[field], qid)
            check_delims(field, q[field], qid)
        for k, v in q["choices"].items():
            check(isinstance(v, str) and v.strip(), f"{qid}: empty choice {k}")
            check_tags(f"choice{k}", v, qid)
            check_delims(f"choice{k}", v, qid)
        for i, h in enumerate(q["hints"], 1):
            check_tags(f"hint{i}", h, qid)
            check_delims(f"hint{i}", h, qid)
        blob = " ".join([q["question"], q["solution"], *q["choices"].values(), *q["hints"]])
        for m in re.finditer(r'<img[^>]+src="(assets/figures/[^"]+)"', blob):
            figs_referenced.add(m.group(1))
        check(q["label"].lower() in q["searchText"] and q["topicLabel"].lower() in q["searchText"],
              f"{qid}: searchText missing label/topic")

    check(set(answers) == set("ABCDE"), f"answer distribution incomplete: {dict(answers)}")
    check(not (set(topics_seen) - topic_ids), "question topics outside topic list")

    missing_figs = sorted(rel for rel in figs_referenced if not (ROOT / rel).is_file())
    check(not missing_figs, f"missing referenced figures: {missing_figs[:5]}")
    empty_figs = sorted(rel for rel in figs_referenced
                        if (ROOT / rel).is_file() and (ROOT / rel).stat().st_size < 100)
    check(not empty_figs, f"suspiciously small figures: {empty_figs[:5]}")
    non_svg = sorted(rel for rel in figs_referenced
                     if (ROOT / rel).is_file() and b"<svg" not in (ROOT / rel).read_bytes()[:400])
    check(not non_svg, f"figures that are not SVG: {non_svg[:5]}")

    print(f"papers: {len(papers)} ({dict(contest_papers)}), questions: {len(questions)}")
    print(f"answers: {dict(sorted(answers.items()))}")
    print(f"topics: {dict(topics_seen)}")
    print(f"figures referenced: {len(figs_referenced)}, files on disk: {len(list((ROOT / 'assets' / 'figures').glob('*.svg')))}")


def validate_pwa() -> None:
    files = make_sw.collect()
    # make_sw.collect raises SystemExit when a required explicit file is missing.
    import hashlib
    h = hashlib.sha256()
    for rel in files:
        h.update(rel.encode("utf-8"))
        h.update((ROOT / rel).read_bytes())
    cache = f"amc-yanti-{h.hexdigest()[:12]}"
    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    m = re.search(r"const CACHE = '([^']+)';", sw)
    check(bool(m) and m.group(1) == cache, "sw.js cache version is stale — rerun scripts/make_sw.py")
    assets = re.findall(r'^  "(\./[^"]*)",?$', sw, re.M)
    expected_assets = ["./"] + ["./" + f for f in files]
    check(assets == expected_assets, "sw.js ASSETS list is stale — rerun scripts/make_sw.py")
    missing = [a for a in assets if a != "./" and not (ROOT / a[2:]).is_file()]
    check(not missing, f"sw.js precache files missing: {missing[:5]}")
    figs = [a for a in assets if a.startswith("./assets/figures/")]
    check(len(figs) >= 200, f"only {len(figs)} figures precached")

    manifest = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
    check(manifest.get("display") == "standalone", "manifest display should be standalone")
    check(manifest.get("start_url", "").split("#")[0] in ("./", "./index.html", "index.html"), "manifest start_url")
    for icon in manifest.get("icons", []):
        rel = icon["src"].lstrip("./")
        check((ROOT / rel).is_file(), f"manifest icon missing: {rel}")

    index = (ROOT / "index.html").read_text(encoding="utf-8")
    for ref in re.findall(r'(?:src|href)="([^"#][^"]*)"', index):
        if ref.startswith(("http://", "https://", "data:", "mailto:")):
            continue
        check((ROOT / ref).is_file(), f"index.html references missing file: {ref}")
    print(f"PWA: cache {cache}, {len(assets)} precache entries, {len(figs)} figures, manifest OK")


def validate_syntax() -> None:
    try:
        for rel in ("js/app.js", "js/data.js"):
            r = subprocess.run(["node", "--check", rel], cwd=ROOT, capture_output=True, text=True, timeout=60)
            check(r.returncode == 0, f"node --check {rel} failed: {r.stderr.strip()[:300]}")
    except FileNotFoundError:
        print("note: node not found; skipped JS syntax check")
    print("JS syntax: checked")


def main() -> int:
    D = load_bundle()
    validate_bundle(D)
    validate_pwa()
    validate_syntax()
    if problems:
        print(f"\nFAILED with {len(problems)} problem(s):")
        for p in problems[:40]:
            print("  -", p)
        return 1
    print("\nOK — all checks passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
