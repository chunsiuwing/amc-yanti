#!/usr/bin/env python3
"""Build js/data.js for AMC 研題 from the cached LIVE by Po-Shen Loh source files.

Usage:
    python -X utf8 scripts/build_data.py

The bundle covers ten seasons of each contest: 50 papers / 1,250 questions
(AMC 10A/B and AMC 12A/B 2017-2026; AMC 8 2016-2020 and 2022-2026, because
there was no AMC 8 in calendar year 2021).

The source files under data/source/ are Simplified Chinese versions of the
official MAA problems with solutions curated by LIVE by Po-Shen Loh.  This
script converts them to Traditional Chinese (HK), sanitises the small amount
of inline HTML, rewrites figure paths to local copies and emits one compact
JavaScript data bundle.
"""
from __future__ import annotations

import html
import json
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from opencc import OpenCC

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "source"
OUT = ROOT / "js" / "data.js"

CC = OpenCC("s2hk")

# Ten seasons per contest, fifty papers in total:
#   * AMC 10 A/B and AMC 12 A/B: 2017-2026 (ten seasons each)
#   * AMC 8: 2016-2020 and 2022-2026 (the MAA did not hold an AMC 8 in
#     calendar year 2021, so 2016 completes the ten-paper AMC 8 set)
YEARS = list(range(2017, 2027))
AMC8_YEARS = [2016, 2017, 2018, 2019, 2020, 2022, 2023, 2024, 2025, 2026]


def _paper(contest: str, year: int, form: str) -> dict:
    if contest == "amc8":
        exam, duration, scoring = "AMC 8", 40, "amc8"
    elif contest == "amc10":
        exam, duration, scoring = f"AMC 10{form}", 75, "amc1012"
    else:
        exam, duration, scoring = f"AMC 12{form}", 75, "amc1012"
    return {
        "id": f"{contest}-{year}{form}", "contest": contest, "year": year, "form": form,
        "exam": exam, "session": year, "durationMin": duration, "scoring": scoring,
    }


def _build_papers() -> list[dict]:
    """Newest first; within a year AMC 8 → 10A → 10B → 12A → 12B."""
    papers: list[dict] = []
    for year in sorted(YEARS, reverse=True):
        if year in AMC8_YEARS:
            papers.append(_paper("amc8", year, ""))
        for contest in ("amc10", "amc12"):
            for form in ("A", "B"):
                papers.append(_paper(contest, year, form))
    for year in sorted(set(AMC8_YEARS) - set(YEARS), reverse=True):
        papers.append(_paper("amc8", year, ""))
    return papers


PAPERS = _build_papers()

CONTEST_META = {
    "amc8": {
        "label": "AMC 8", "short": "8", "full": "AMC 8", "color": "#0E9B87",
        "desc": "適合小學高年級至初中，建立穩固的數學直覺。",
    },
    "amc10": {
        "label": "AMC 10", "short": "10", "full": "AMC 10", "color": "#3D56D8",
        "desc": "適合初中至高中，涵蓋代數、幾何、數論與計數。",
    },
    "amc12": {
        "label": "AMC 12", "short": "12", "full": "AMC 12", "color": "#DF5A3D",
        "desc": "高中進階挑戰，加入對數、三角與複數等課題。",
    },
}

TOPICS = [
    {"id": "all", "label": "全部"},
    {"id": "algebra", "label": "代數"},
    {"id": "geometry", "label": "幾何"},
    {"id": "number", "label": "數論"},
    {"id": "counting", "label": "計數與機率"},
    {"id": "data", "label": "應用與數據"},
    {"id": "logic", "label": "邏輯與雜題"},
]
TOPIC_LABEL = {t["id"]: t["label"] for t in TOPICS}

# Chinese (Traditional, HK) names for every concept used by the source papers.
CONCEPT_ZH = {
    "casework": "分類討論",
    "divisibility": "整除性",
    "Pythagorean Theorem": "畢氏定理",
    "mean": "平均數",
    "modular arithmetic": "同餘運算",
    "coordinate geometry": "坐標幾何",
    "system of equations": "方程組",
    "linear equation": "一次方程",
    "similarity": "相似",
    "Diophantine Equation": "丟番圖方程",
    "fraction": "分數",
    "multiplication principle": "乘法原理",
    "polynomial": "多項式",
    "recursion": "遞推",
    "arithmetic sequence": "等差數列",
    "basic probability": "基礎概率",
    "combinations": "組合",
    "quadratic": "二次式",
    "area": "面積",
    "percentage": "百分數",
    "power scaling of length, area, and volume": "長度、面積與體積的縮放",
    "ratio and proportion": "比例",
    "symmetry": "對稱",
    "transformation": "變換",
    "triangle area": "三角形面積",
    "volume": "體積",
    "distance rate and time": "路程、速率與時間",
    "geometric probability": "幾何概率",
    "geometric sequence": "等比數列",
    "logarithm": "對數",
    "pairing and grouping": "配對與分組",
    "radical": "根式",
    "special right triangle": "特殊直角三角形",
    "systematic listing": "系統枚舉",
    "tangent circles": "相切圓",
    "area ratio": "面積比",
    "arrangements with restrictions": "有限制排列",
    "complex number": "複數",
    "conditional probability": "條件概率",
    "equilateral triangle": "等邊三角形",
    "extremal argument": "極值論證",
    "logical deduction": "邏輯推理",
    "optimization": "最優化",
    "place value": "位值",
    "random walk": "隨機遊走",
    "regular polygon": "正多邊形",
    "summation": "求和",
    "telescoping": "裂項相消",
    "trigonometric identity": "三角恆等式",
    "3D geometry": "立體幾何",
    "Vieta’s Formulas": "韋達定理",
    "bounding to limit cases": "極端情況估計",
    "circle area": "圓面積",
    "complementary counting": "互補計數",
    "counting integers in a range": "範圍內的整數計數",
    "difference of squares": "平方差",
    "exponent": "指數",
    "factoring": "因式分解",
    "graph theory": "圖論",
    "law of cosines": "餘弦定理",
    "median (data)": "中位數（數據）",
    "pattern recognition": "規律識別",
    "permutations": "排列",
    "recursive counting": "遞推計數",
    "recursive probability": "遞推概率",
    "sphere": "球體",
    "trapezoid": "梯形",
    "trigonometry": "三角學",
    "altitude": "高",
    "angle bisector theorem": "角平分線定理",
    "angle chasing": "追角",
    "angle sum": "內角和",
    "arc": "弧",
    "area decomposition": "面積分割",
    "circle": "圓",
    "circumcircle, circumcenter, and circumradius": "外接圓與外心",
    "counting intersections": "交點計數",
    "ellipse": "橢圓",
    "expected value": "期望值",
    "floor and ceiling functions": "取整函數",
    "inequality": "不等式",
    "lattice paths": "格路計數",
    "number base": "進位制",
    "parity": "奇偶性",
    "perfect square": "完全平方數",
    "prime factorization": "質因數分解",
    "pyramid": "錐體",
    "sampling without replacement": "不放回抽樣",
    "square (geometry)": "正方形",
    "substitution": "換元",
    "sum of first n squares": "平方和公式",
    "tiling": "密鋪",
    "triangle inequality": "三角不等式",
    "Burnside’s Lemma": "Burnside 引理",
    "Euler’s Polyhedron Formula": "歐拉多面體公式",
    "Pythagorean Triple": "畢氏三元數",
    "ages": "年齡問題",
    "algebraic manipulation": "代數變形",
    "bijection": "雙射",
    "binomial theorem": "二項式定理",
    "circular arrangements": "圓排列",
    "circumference": "圓周",
    "counting regions": "區域計數",
    "data and graph interpretation": "數據與圖表判讀",
    "digits": "數位",
    "estimation": "估算",
    "factorial": "階乘",
    "function": "函數",
    "greatest common divisor": "最大公因數",
    "harmonic mean": "調和平均數",
    "inclusion-exclusion": "容斥原理",
    "induction": "數學歸納法",
    "inscribed angle": "圓周角",
    "invariant": "不變量",
    "isosceles triangle": "等腰三角形",
    "median (geometry)": "中線",
    "mixture": "混合問題",
    "modular exponentiation": "模冪運算",
    "net (3D geometry)": "立體展開圖",
    "perimeter": "周界",
    "sampling with replacement": "放回抽樣",
    "slope": "斜率",
    "subsets": "子集",
    "tangent line": "切線",
    "triangular number": "三角形數",
    "truth-tellers and liars": "誠實者與說謊者",
    "units digit": "個位數字",
    "whole number operations": "整數運算",
    "work backwards": "倒推法",
    "Chinese Remainder Theorem": "中國剩餘定理",
    "Euler’s Totient Function": "歐拉函數",
    "Pascal’s Triangle": "巴斯卡三角形",
    "absolute value": "絕對值",
    "basic counting": "基礎計數",
    "chord": "弦",
    "clock": "時鐘問題",
    "complementary probability": "對立事件概率",
    "counting pairs": "數對計數",
    "cube geometry": "正方體",
    "cylinder": "圓柱",
    "derangements": "錯排",
    "dice (probability)": "骰子概率",
    "distance formula": "距離公式",
    "equiangular polygon": "等角多邊形",
    "factor counting": "因數計數",
    "geometric distribution": "幾何分佈",
    "hyperbola": "雙曲線",
    "incircle, incenter, and inradius": "內切圓與內心",
    "independent events": "獨立事件",
    "least common multiple": "最小公倍數",
    "partial fractions": "部分分式",
    "partitions and compositions": "分拆與組合",
    "perfect power": "完全冪",
    "pigeonhole principle": "抽屜原理",
    "polyhedron": "多面體",
    "power of 2": "2 的冪",
    "prime": "質數",
    "rational equation": "分式方程",
    "rectangular prism": "長方體",
    "reflection (geometry)": "反射",
    "relative speed": "相對速率",
    "sector": "扇形",
    "stars and bars": "隔板法",
    "sum and difference of cubes": "立方和與立方差",
    "sum of factors": "因數和",
    "surface area": "表面積",
    "symmetry (algebra)": "對稱式",
    "zero product property": "零積性質",
    # Concepts introduced by the 2016-2024 papers in the ten-year bundle.
    "factor": "因數",
    "unit conversion": "單位換算",
    "roots of unity": "單位根",
    "right triangle": "直角三角形",
    "rectangle": "長方形",
    "rate": "速率",
    "lattice point": "格點",
    "order of operations": "運算次序",
    "cone": "圓錐",
    "midpoint": "中點",
    "paper folding": "摺紙",
    "centroid": "重心",
    "mode": "眾數",
    "money": "金錢問題",
    "process simulation": "過程模擬",
    "rhombus": "菱形",
    "combinatorial game": "組合遊戲",
    "custom operation": "自訂運算",
    "completing the square": "配方法",
    "counterexample": "反例",
    "cyclic quadrilateral": "圓內接四邊形",
    "parallelogram": "平行四邊形",
    "perpendicular bisector": "垂直平分線",
    "repeating decimal": "循環小數",
    "vector": "向量",
    "date and time": "日期與時間",
    "decimal": "小數",
    "double counting": "雙重計數",
    "law of sines": "正弦定理",
    "parabola": "拋物線",
    "shoelace formula": "鞋帶公式",
    "AM-GM Inequality": "AM-GM 不等式",
    "annulus": "圓環",
    "continued fraction": "連分數",
    "Fibonacci": "斐波那契數列",
    "functional equation": "函數方程",
    "magic square": "幻方",
    "multiplicative order": "乘法階",
    "multiset permutations": "多重集排列",
    "radical axis": "根軸",
    "range": "全距",
    "Simon’s Favorite Factoring Trick": "Simon 的最愛因式分解技巧",
    "Bayes’ Theorem": "貝葉斯定理",
    "binomial probability": "二項分佈概率",
    "congruence (geometry)": "全等",
    "De Moivre’s Theorem": "棣美弗定理",
    "kite": "鳶形",
    "Legendre’s Formula": "勒讓德公式",
    "multiple": "倍數",
    "palindrome": "回文數",
    "parallel lines": "平行線",
    "power of a point": "點冪定理",
    "tree diagram": "樹狀圖",
    "Catalan Number": "卡塔蘭數",
    "Chicken McNugget Theorem": "雞塊定理",
    "counting shapes in figures": "圖形計數",
    "cryptarithm": "數字謎",
    "determinant": "行列式",
    "diagonal": "對角線",
    "fencepost counting": "植樹問題",
    "Heron’s Formula": "海倫公式",
    "Ptolemy’s Theorem": "托勒密定理",
    "rationalizing denominator": "分母有理化",
    "sum of first n odd numbers": "首 n 個奇數之和",
    "trailing zeros": "末尾零",
    "Venn Diagram": "文氏圖",
    "weighted mean": "加權平均數",
}

_GEOMETRY = {
    "Pythagorean Theorem", "coordinate geometry", "similarity", "area", "symmetry",
    "transformation", "triangle area", "volume", "geometric probability",
    "special right triangle", "tangent circles", "area ratio", "equilateral triangle",
    "regular polygon", "trigonometric identity", "3D geometry", "circle area",
    "law of cosines", "sphere", "trapezoid", "trigonometry", "altitude",
    "angle bisector theorem", "angle chasing", "angle sum", "arc", "area decomposition",
    "circle", "circumcircle, circumcenter, and circumradius", "ellipse", "inequality",
    "pyramid", "square (geometry)", "tiling", "triangle inequality",
    "Euler’s Polyhedron Formula", "Pythagorean Triple", "circumference", "inscribed angle",
    "isosceles triangle", "median (geometry)", "net (3D geometry)", "perimeter", "slope",
    "tangent line", "chord", "cube geometry", "cylinder", "distance formula",
    "equiangular polygon", "hyperbola", "incircle, incenter, and inradius", "polyhedron",
    "rectangular prism", "reflection (geometry)", "sector", "surface area",
    "power scaling of length, area, and volume", "right triangle", "rectangle", "cone",
    "midpoint", "paper folding", "centroid", "rhombus", "cyclic quadrilateral",
    "parallelogram", "perpendicular bisector", "vector", "law of sines", "shoelace formula",
    "annulus", "radical axis", "congruence (geometry)", "kite", "parallel lines",
    "power of a point", "counting shapes in figures", "diagonal", "Heron’s Formula",
    "Ptolemy’s Theorem", "lattice point",
}
_ALGEBRA = {
    "system of equations", "linear equation", "polynomial", "arithmetic sequence",
    "quadratic", "geometric sequence", "logarithm", "pairing and grouping", "radical",
    "complex number", "summation", "telescoping", "Vieta’s Formulas", "difference of squares",
    "exponent", "factoring", "floor and ceiling functions", "number base", "substitution",
    "sum of first n squares", "algebraic manipulation", "binomial theorem", "function",
    "harmonic mean", "induction", "absolute value", "partial fractions", "perfect power",
    "rational equation", "sum and difference of cubes", "symmetry (algebra)",
    "zero product property", "power of 2", "recursion", "pattern recognition",
    "roots of unity", "order of operations", "custom operation", "completing the square",
    "parabola", "AM-GM Inequality", "continued fraction", "Fibonacci", "functional equation",
    "Simon’s Favorite Factoring Trick", "De Moivre’s Theorem", "determinant",
    "rationalizing denominator",
}
_NUMBER = {
    "divisibility", "modular arithmetic", "Diophantine Equation", "place value",
    "parity", "perfect square", "prime factorization", "triangle inequality",
    "triangular number", "units digit", "Chinese Remainder Theorem",
    "Euler’s Totient Function", "counting integers in a range", "digits",
    "factor counting", "greatest common divisor", "least common multiple",
    "modular exponentiation", "perfect power", "prime", "sum of factors",
    "Pascal’s Triangle", "power of 2", "Pythagorean Triple", "number base",
    "factor", "multiple", "multiplicative order", "Legendre’s Formula",
    "repeating decimal", "palindrome", "cryptarithm", "trailing zeros",
    "sum of first n odd numbers",
}
_COUNTING = {
    "casework", "multiplication principle", "basic probability", "combinations",
    "geometric probability", "systematic listing", "arrangements with restrictions",
    "conditional probability", "random walk", "complementary counting", "graph theory",
    "permutations", "recursive counting", "recursive probability", "counting intersections",
    "expected value", "lattice paths", "sampling without replacement", "Burnside’s Lemma",
    "bijection", "circular arrangements", "counting regions", "factorial",
    "inclusion-exclusion", "invariant", "sampling with replacement", "subsets",
    "complementary probability", "counting pairs", "derangements", "dice (probability)",
    "geometric distribution", "independent events", "pigeonhole principle",
    "partitions and compositions", "stars and bars", "basic counting", "truth-tellers and liars",
    "estimator", "extreme", "double counting", "multiset permutations", "binomial probability",
    "tree diagram", "Catalan Number", "Chicken McNugget Theorem", "fencepost counting",
    "Venn Diagram",
}
_DATA = {
    "mean", "fraction", "percentage", "ratio and proportion", "distance rate and time",
    "median (data)", "ages", "mixture", "whole number operations", "data and graph interpretation",
    "estimation", "harmonic mean", "relative speed", "clock", "work backwards",
    "unit conversion", "rate", "money", "date and time", "decimal", "mode", "range",
    "weighted mean",
}
_LOGIC = {
    "extremal argument", "logical deduction", "optimization", "bounding to limit cases",
    "truth-tellers and liars", "invariant", "pattern recognition", "work backwards",
    "process simulation", "counterexample", "combinatorial game", "magic square",
}

_CONCEPT_TOPIC: dict[str, str] = {}
for _cid, _set in (
    ("geometry", _GEOMETRY), ("number", _NUMBER), ("algebra", _ALGEBRA),
    ("counting", _COUNTING), ("data", _DATA), ("logic", _LOGIC),
):
    for _c in _set:
        _CONCEPT_TOPIC.setdefault(_c, _cid)

# Words that are too generic to decide a topic on their own; the first concept
# gets these explicit overrides so broad labels such as "casework" do not hide
# the real subject of a question.
def topic_for_concepts(concepts: list[str]) -> str:
    if not concepts:
        return "logic"
    first = _CONCEPT_TOPIC.get(concepts[0])
    # Look at every concept, preferring the more specific subject when mixed.
    found = [_CONCEPT_TOPIC.get(c) for c in concepts if _CONCEPT_TOPIC.get(c)]
    if first in {"counting", "logic", "data"}:
        for t in ("geometry", "number", "algebra"):
            if t in found:
                return t
    if first:
        return first
    for t in ("geometry", "number", "algebra", "counting", "data", "logic"):
        if t in found:
            return t
    return "logic"


def difficulty_from_elo(elo: int) -> int:
    if elo < 1000:
        return 1
    if elo < 1400:
        return 2
    if elo < 1800:
        return 3
    if elo < 2200:
        return 4
    return 5


DIFFICULTY_LABEL = {1: "入門", 2: "基礎", 3: "進階", 4: "挑戰", 5: "壓軸"}


# ---------------------------------------------------------------------------
# Rich-text cleaning
# ---------------------------------------------------------------------------
ALLOWED_TAGS = {"b", "i", "em", "strong", "table", "tr", "td", "th"}
TAG_RE = re.compile(r"<\s*(/?)\s*([a-zA-Z0-9]+)([^>]*)>")
IMG_SRC_RE = re.compile(r'src\s*=\s*["\']([^"\']+)["\']', re.I)


def local_figure_name(src: str) -> str:
    return src.strip("/").replace("/", "_")


def sanitise_rich(text: str) -> str:
    """Convert simplified source text to Traditional Chinese and sanitise HTML.

    Only a small whitelist of inline/table tags is kept.  Every image is
    rewritten to the locally copied figure.  Text is escaped so that math
    containing ``<`` or ``&`` can never break out of a text node.  KaTeX is
    applied later by the browser.
    """
    text = CC.convert(str(text))
    out: list[str] = []
    pos = 0
    for m in TAG_RE.finditer(text):
        out.append(html.escape(html.unescape(text[pos:m.start()]), quote=False))
        closing, name, attrs = m.group(1), m.group(2).lower(), m.group(3)
        name = {"strong": "b", "em": "i"}.get(name, name)
        if name == "img":
            src_m = IMG_SRC_RE.search(attrs)
            if not closing and src_m:
                src = src_m.group(1)
                if re.match(r"^/amc(8|10|12)/[0-9A-Za-z/_-]+\.(svg|png|jpg)$", src):
                    out.append(
                        f'<img class="fig" src="assets/figures/{local_figure_name(src)}" '
                        f'alt="題目附圖" loading="lazy">'
                    )
        elif name in ALLOWED_TAGS:
            out.append(f"</{name}>" if closing else f"<{name}>")
        pos = m.end()
    out.append(html.escape(html.unescape(text[pos:]), quote=False))
    return "".join(out).strip()


# ---------------------------------------------------------------------------
# Plain-text previews and search
# ---------------------------------------------------------------------------
GREEK = {
    "alpha": "α", "beta": "β", "gamma": "γ", "delta": "δ", "epsilon": "ε",
    "theta": "θ", "lambda": "λ", "mu": "μ", "pi": "π", "rho": "ρ", "sigma": "σ",
    "tau": "τ", "phi": "φ", "omega": "ω", "Delta": "Δ", "Omega": "Ω", "Sigma": "Σ",
}
SYMBOLS = {
    "triangle": "△", "angle": "∠", "perp": "⊥", "parallel": "∥", "cdot": "·",
    "times": "×", "div": "÷", "pm": "±", "mp": "∓", "le": "≤", "leq": "≤",
    "ge": "≥", "geq": "≥", "ne": "≠", "neq": "≠", "approx": "≈", "equiv": "≡",
    "in": "∈", "notin": "∉", "subset": "⊂", "subseteq": "⊆", "cup": "∪", "cap": "∩",
    "infty": "∞", "circ": "°", "degree": "°", "ldots": "…", "dots": "…", "cdots": "…",
    "to": "→", "rightarrow": "→", "leftarrow": "←", "Rightarrow": "⇒", "Leftarrow": "⇐",
    "iff": "⇔", "sum": "Σ", "prod": "Π", "int": "∫", "sqrt": "√", "neg": "¬",
    "forall": "∀", "exists": "∃", "emptyset": "∅", "mid": "|", "vert": "|",
    "lfloor": "⌊", "rfloor": "⌋", "lceil": "⌈", "rceil": "⌉", "binom": "C",
    "qquad": "  ", "quad": " ", "left": "", "right": "", "displaystyle": "",
    "limits": "", "nolimits": "", "textstyle": "", "overline": "", "underline": "",
    "mathbf": "", "mathrm": "", "mathit": "", "mathbb": "", "mathcal": "", "text": "",
    "textbf": "", "textit": "", "operatorname": "", "hat": "", "bar": "", "vec": "",
    "begin": "", "end": "", "hline": "", "phantom": "", "space": " ", "hspace": " ",
}


def _read_group(s: str, i: int) -> tuple[str, int]:
    """Read a {...} group starting at index i (which may be whitespace)."""
    while i < len(s) and s[i].isspace():
        i += 1
    if i >= len(s):
        return "", i
    if s[i] != "{":
        return s[i], i + 1
    depth = 0
    start = i + 1
    j = i
    while j < len(s):
        if s[j] == "{":
            depth += 1
        elif s[j] == "}":
            depth -= 1
            if depth == 0:
                return s[start:j], j + 1
        j += 1
    return s[start:], len(s)


def tex_to_text(tex: str) -> str:
    """Light-weight TeX-to-Unicode conversion used only for list previews."""
    s = tex.strip()
    for _ in range(3):
        s = re.sub(r"\\begin\{[^}]+\}", " ", s)
        s = re.sub(r"\\end\{[^}]+\}", " ", s)

    out: list[str] = []
    i, n = 0, len(s)
    while i < n:
        c = s[i]
        if c == "\\":
            if i + 1 >= n:
                i += 1
                continue
            nx = s[i + 1]
            if not nx.isalpha():
                i += 2
                out.append({"%": "%", "$": "$", "&": "&", "#": "#", "_": "_",
                            "{": "{", "}": "}", " ": " ", ",": "", ";": " ",
                            ":": " ", "!": "", "\\": " "}.get(nx, nx))
                continue
            j = i + 1
            while j < n and s[j].isalpha():
                j += 1
            cmd, i = s[i + 1:j], j
            if cmd in {"frac", "dfrac", "tfrac"}:
                a, i = _read_group(s, i)
                b, i = _read_group(s, i)
                out.append(f"({tex_to_text(a)})/({tex_to_text(b)})")
            elif cmd == "sqrt":
                k = i
                while k < n and s[k].isspace():
                    k += 1
                idx = ""
                if k < n and s[k] == "[":
                    close = s.find("]", k)
                    if close != -1:
                        idx = tex_to_text(s[k + 1:close])
                        k = close + 1
                body, i = _read_group(s, k)
                out.append(f"{idx}√({tex_to_text(body)})")
            elif cmd in {"binom", "dbinom", "tbinom"}:
                a, i = _read_group(s, i)
                b, i = _read_group(s, i)
                out.append(f"C({tex_to_text(a)},{tex_to_text(b)})")
            elif cmd in {"text", "textbf", "textit", "mathrm", "mathbf", "mathit",
                         "mathbb", "mathcal", "operatorname", "overline", "underline",
                         "widehat", "hat", "bar", "vec", "overrightarrow"}:
                body, i = _read_group(s, i)
                out.append(tex_to_text(body))
            elif cmd in {"left", "right", "big", "Big", "bigg", "Bigg", "bigl", "bigr",
                         "Bigl", "Bigr"}:
                k = i
                while k < n and s[k].isspace():
                    k += 1
                if k < n and s[k] == "\\":
                    m = re.match(r"\\([a-zA-Z]+|.)", s[k:])
                    if m:
                        tok = m.group(1)
                        if tok in {"{", "}"}:
                            out.append(tok)
                        elif tok == "langle":
                            out.append("⟨")
                        elif tok == "rangle":
                            out.append("⟩")
                        elif tok in {"lvert", "rvert", "vert"}:
                            out.append("|")
                        i = k + m.end()
                elif k < n and s[k] in "()[]|.":
                    if s[k] != ".":
                        out.append(s[k])
                    i = k + 1
            elif cmd in {"begin", "end"}:
                _, i = _read_group(s, i)
            elif cmd in {"quad", "qquad"}:
                out.append(" ")
            elif cmd in GREEK:
                out.append(GREEK[cmd])
            elif cmd in SYMBOLS:
                sym = SYMBOLS[cmd]
                out.append(sym)
                if cmd in {"cdot", "times", "div", "pm", "mp", "le", "leq", "ge", "geq",
                           "ne", "neq", "approx", "equiv", "to", "rightarrow", "Rightarrow",
                           "in", "notin", "subset", "subseteq", "cup", "cap"}:
                    out.append(" ")
            elif cmd in {"sin", "cos", "tan", "sec", "csc", "cot", "log", "ln", "exp",
                         "max", "min", "gcd", "lcm", "mod"}:
                out.append(cmd + " ")
            elif cmd == "circ":
                out.append("°")
            else:
                out.append(" ")
        elif c == "^":
            j = i + 1
            while j < n and s[j].isspace():
                j += 1
            if j < n and s[j] == "\\":
                m = re.match(r"\\([a-zA-Z]+|.)", s[j:])
                if m and m.group(1) == "circ":
                    out.append("°")
                    i = j + m.end()
                    continue
                if m:
                    out.append("^" + m.group(1))
                    i = j + m.end()
                    continue
            if j < n and s[j] == "{":
                grp, k = _read_group(s, j)
                out.append("^" + tex_to_text(grp))
                i = k
                continue
            if j < n:
                out.append("^" + s[j])
                i = j + 1
                continue
            i += 1
        elif c == "_":
            j = i + 1
            if j < n and s[j] == "{":
                grp, k = _read_group(s, j)
                out.append("_" + tex_to_text(grp))
                i = k
            elif j < n:
                out.append("_" + s[j])
                i = j + 1
            else:
                i += 1
        elif c in "{}":
            i += 1
        elif c in "&~":
            out.append(" ")
            i += 1
        else:
            out.append(c)
            i += 1

    res = re.sub(r"\s+", " ", "".join(out)).strip()
    res = re.sub(r"\s+([????????])", r"\1", res)
    res = re.sub(r"([???])\s+", r"\1", res)
    return res


DISPLAY_RE = re.compile(r"\\\[(.+?)\\\]", re.S)
INLINE_RE = re.compile(r"\\\((.+?)\\\)", re.S)


def html_to_plain(value: str) -> str:
    """Turn sanitised rich text into a compact display-friendly plain string."""
    v = re.sub(r"<img[^>]*>", " [圖] ", value)
    v = re.sub(r"<[^>]+>", " ", v)
    v = html.unescape(v)
    return v


def make_plain(value: str, *, drop_display: bool = True) -> str:
    v = html_to_plain(value)
    if drop_display:
        v = DISPLAY_RE.sub(" ", v)
    else:
        v = DISPLAY_RE.sub(lambda m: " " + tex_to_text(m.group(1)) + " ", v)
    v = INLINE_RE.sub(lambda m: tex_to_text(m.group(1)), v)
    v = re.sub(r"\s+", " ", v).strip()
    v = re.sub(r"^[，。、；：\s]+", "", v)
    return v


def clean_preview(p: str, limit: int = 88) -> str:
    p = re.sub(r"\s+", " ", p).strip()
    if len(p) <= limit:
        return p
    cut = p[:limit]
    # Prefer cutting at punctuation or whitespace.
    for sep in ("。", "？", "！", "；", "，", " ", "）", ")"):
        idx = cut.rfind(sep)
        if idx >= limit * 0.55:
            return cut[: idx + 1].rstrip() + "…"
    return cut.rstrip() + "…"


def main() -> None:
    questions: dict[str, dict] = {}
    papers_out: list[dict] = []
    missing_concepts: Counter[str] = Counter()
    missing_figures: set[str] = set()
    answer_counter: Counter[str] = Counter()
    topic_counter: Counter[str] = Counter()

    for order, meta in enumerate(PAPERS):
        pid = meta["id"]
        src_path = SOURCE / f"{pid}.json"
        if not src_path.exists():
            print(f"!! missing source {src_path}", file=sys.stderr)
            sys.exit(1)
        raw = json.loads(src_path.read_text(encoding="utf-8"))
        rows = raw["data"]
        assert len(rows) == 25, f"{pid}: expected 25 questions, got {len(rows)}"
        contest = meta["contest"]
        qids: list[str] = []
        exam_label = meta["exam"]  # e.g. "AMC 10A"
        full_label = f"{meta['year']} {exam_label}"
        for n, row in enumerate(rows, start=1):
            qid = f"{pid}-q{n:02d}"
            qids.append(qid)
            answer = str(row["answer"]).strip().lower()
            if answer not in {"a", "b", "c", "d", "e"}:
                raise ValueError(f"{qid}: bad answer {answer!r}")
            answer_counter[answer.upper()] += 1

            concepts_en = [c.strip() for c in str(row.get("concepts", "")).split(";") if c.strip()]
            for c in concepts_en:
                if c not in CONCEPT_ZH:
                    missing_concepts[c] += 1
            concept_zh: list[str] = []
            for c in concepts_en:
                zh = CONCEPT_ZH.get(c, c)
                if zh not in concept_zh:
                    concept_zh.append(zh)
            topic = topic_for_concepts(concepts_en)
            topic_counter[topic] += 1

            question_html = sanitise_rich(row["question"])
            solution_html = sanitise_rich(row["solutions"])
            choices = {k.upper(): sanitise_rich(row[k]) for k in "abcde"}
            hints = [sanitise_rich(h) for h in row.get("hints", []) if str(h).strip()]
            for field in (question_html, solution_html, *choices.values(), *hints):
                for src in re.findall(r'<img[^>]+src="assets/figures/([^"]+)"', field):
                    if not (ROOT / "assets" / "figures" / src).exists():
                        missing_figures.add(src)

            preview = clean_preview(make_plain(question_html))
            if not preview:
                preview = f"{full_label} 第 {n} 題"
            raw_plain = make_plain(question_html, drop_display=False)
            choices_plain = " ".join(make_plain(v) for v in choices.values())
            elo = int(row.get("seedElo", 1200))
            difficulty = difficulty_from_elo(elo)
            search_text = " ".join(
                [full_label, f"第{n}題", str(meta["year"]), meta["exam"], CONTEST_META[contest]["label"],
                 TOPIC_LABEL[topic], *concept_zh, raw_plain, choices_plain]
            ).lower()

            questions[qid] = {
                "id": qid,
                "paperId": pid,
                "contest": contest,
                "year": meta["year"],
                "number": n,
                "label": full_label,
                "exam": exam_label,
                "topic": topic,
                "topicLabel": TOPIC_LABEL[topic],
                "concepts": concept_zh,
                "difficulty": difficulty,
                "difficultyLabel": DIFFICULTY_LABEL[difficulty],
                "elo": elo,
                "estSeconds": int(row.get("solveTimeSeconds", 60)),
                "answer": answer.upper(),
                "question": question_html,
                "choices": choices,
                "hints": hints,
                "solution": solution_html,
                "preview": preview,
                "plain": raw_plain,
                "searchText": search_text,
            }

        papers_out.append({
            "id": pid,
            "contest": contest,
            "contestLabel": CONTEST_META[contest]["label"],
            "year": meta["year"],
            "form": meta["form"],
            "label": full_label,
            "exam": exam_label,
            "shortLabel": f"{str(meta['year'])[2:]} {exam_label}",
            "durationMin": meta["durationMin"],
            "scoring": meta["scoring"],
            "maxScore": 25 if meta["scoring"] == "amc8" else 150,
            "questionIds": qids,
            "sourceUrl": raw["sourceUrl"],
            "sourceEnUrl": raw["sourceUrl"].replace("/zh/", "/"),
            "order": order,
            "session": meta["session"],
        })

    if missing_concepts:
        print("!! concepts missing Chinese names:", dict(missing_concepts), file=sys.stderr)
        sys.exit(1)
    if missing_figures:
        print("!! missing local figures:", sorted(missing_figures), file=sys.stderr)
        sys.exit(1)

    # Quick sanity checks on previews and options.
    for q in questions.values():
        assert q["answer"] in q["choices"]
        assert q["preview"], q["id"]
        for k, v in q["choices"].items():
            assert v.strip(), (q["id"], k)

    bundle = {
        "meta": {
            "version": "2.0.0",
            "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "title": "AMC 研題",
            "source": "LIVE by Po-Shen Loh",
            "sourceUrl": "https://live.poshenloh.com/past-contests",
            "questionCount": len(questions),
            "paperCount": len(papers_out),
            "note": "題目版權屬 MAA；中文題面與解析取自 LIVE by Po-Shen Loh，經繁體轉換與版面整理。",
        },
        "contests": CONTEST_META,
        "topics": TOPICS,
        "papers": papers_out,
        "questions": questions,
    }

    js = "/* Auto-generated by scripts/build_data.py — do not edit by hand. */\n"
    js += "window.AMC_DATA = " + json.dumps(bundle, ensure_ascii=False, separators=(",", ":")) + ";\n"
    js = js.replace("</", "<\\/")
    OUT.write_text(js, encoding="utf-8")

    size_kb = OUT.stat().st_size / 1024
    print(f"wrote {OUT.relative_to(ROOT)} ({size_kb:.1f} KB)")
    print(f"papers: {len(papers_out)}, questions: {len(questions)}")
    print("answers:", dict(sorted(answer_counter.items())))
    print("topics:", {TOPIC_LABEL[k]: v for k, v in topic_counter.most_common()})
    print("difficulty:", dict(sorted(Counter(q["difficulty"] for q in questions.values()).items())))


if __name__ == "__main__":
    main()
