"""Turn the content folders into JSON that the Astro pages read.

    games/<slug>/         ->  src/data/games.json
    notebooks/*.ipynb     ->  src/data/notebooks.json  (+ images in public/nb-assets/)

Run it before `astro build` (the GitHub Actions workflow does this for you):

    python scripts/build_content.py
"""
from __future__ import annotations

import base64
import datetime as dt
import html
import importlib.util
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import markdown
from latex2mathml.converter import convert as tex_to_mathml
from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import PythonLexer

ROOT = Path(__file__).resolve().parent.parent
NOTEBOOKS_DIR = ROOT / "notebooks"
GAMES_DIR = ROOT / "games"
DATA_DIR = ROOT / "src" / "data"
ASSETS_DIR = ROOT / "public" / "nb-assets"

ESCAPED_DOLLAR = "QCESCDOLLAR"
CODE_FORMATTER = HtmlFormatter(noclasses=True, nowrap=True, style="github-dark")


class ContentError(Exception):
    pass


# --------------------------------------------------------------------------- helpers

def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def strip_tags(fragment: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


def render_markdown(src: str, breaks: bool = False) -> str:
    """Markdown with $inline$ and $$block$$ LaTeX, rendered to HTML + MathML.

    With `breaks`, every line break starts a new paragraph (or list item).
    """
    store: list[tuple[str, str]] = []
    src = src.replace("\\$", ESCAPED_DOLLAR)

    def keep(mode):
        def inner(m):
            store.append((m.group(1), mode))
            token = f"QCMATH{len(store) - 1}X"
            return f"\n\n{token}\n\n" if mode == "block" else token
        return inner

    src = re.sub(r"\\\[(.+?)\\\]", keep("block"), src, flags=re.S)
    src = re.sub(r"\\\((.+?)\\\)", keep("inline"), src, flags=re.S)
    src = re.sub(r"\$\$(.+?)\$\$", keep("block"), src, flags=re.S)
    # $...$ may span lines but not a blank line; a multi-line environment is shown as a block
    src = re.sub(
        r"\$((?:[^$\n]|\n(?!\s*\n))+?)\$",
        lambda m: keep("block" if "\\begin{" in m.group(1) else "inline")(m),
        src,
    )
    if breaks:
        src = re.sub(r"(?<!\n)\n(?!\n)", "\n\n", src)
    # LaTeX text commands outside math -> Markdown
    src = re.sub(r"(?<=\w)--(?=\w)", "–", src)  # Black--Scholes
    src = re.sub(r"(?<!`)``(?!`)([^`\n]+?)''", r"“\1”", src)  # LaTeX quotes, not ``` fences
    src = re.sub(r"\\l?dots\\?", "…", src)
    src = re.sub(r"\\textbf\{([^{}]*)\}", r"**\1**", src)
    src = re.sub(r"\\(?:emph|textit)\{([^{}]*)\}", r"*\1*", src)
    src = re.sub(r"\\texttt\{([^{}]*)\}", r"`\1`", src)
    out = markdown.markdown(src, extensions=["tables", "fenced_code", "sane_lists", "md_in_html"])

    def math(index: int) -> str:
        tex, mode = store[index]
        tex = tex.replace(ESCAPED_DOLLAR, "\\$").strip()
        # commands latex2mathml does not know
        tex = re.sub(r"\\stackrel(?![a-zA-Z])", r"\\overset", tex)
        tex = re.sub(r"\\arg(?![a-zA-Z])", r"\\operatorname{arg}", tex)
        tex = re.sub(r"\\hline(?![a-zA-Z])", "", tex)
        tex = re.sub(r"``([^`]+?)''", r"“\1”", tex)
        tex = re.sub(r"\\xrightarrow\s*\{([^{}]*)\}", r"\\overset{\1}{\\longrightarrow}", tex)
        tex = re.sub(r"\\begin\{alignedat\}\{\d+\}", r"\\begin{align*}", tex)
        tex = re.sub(r"\\(begin|end)\{(?:aligned|alignedat|align|gathered)\}", r"\\\1{align*}", tex)
        try:
            mml = tex_to_mathml(tex, display=mode)
            for name, char in (("lfloor", "&#x230A;"), ("rfloor", "&#x230B;"), ("lceil", "&#x2308;"), ("rceil", "&#x2309;")):
                mml = mml.replace(f">\\{name}<", f">{char}<")
        except Exception as exc:  # keep the build going, show the source instead
            print(f"  ! could not render LaTeX: {tex!r} ({exc})", file=sys.stderr)
            return f"<code>{html.escape(tex)}</code>"
        mml = mml.replace(' xmlns="http://www.w3.org/1998/Math/MathML"', "")
        return f'<div class="math-block">{mml}</div>' if mode == "block" else mml

    out = re.sub(r"<p>\s*QCMATH(\d+)X\s*</p>", lambda m: math(int(m.group(1))), out)
    out = re.sub(r"QCMATH(\d+)X", lambda m: math(int(m.group(1))), out)
    return out.replace(ESCAPED_DOLLAR, "$")


def git_date(path: Path) -> str:
    """Date of the last commit touching the file (falls back to the file's mtime)."""
    try:
        out = subprocess.run(
            ["git", "log", "-1", "--format=%cs", "--", str(path)],
            cwd=ROOT, capture_output=True, text=True, check=True,
        ).stdout.strip()
        if out:
            return out
    except (subprocess.CalledProcessError, FileNotFoundError):
        pass
    return dt.date.fromtimestamp(path.stat().st_mtime).isoformat()


# --------------------------------------------------------------------------- notebooks

def render_output(output: dict, asset_dir: Path, asset_url: str, name: str) -> str | None:
    kind = output.get("output_type")
    data = output.get("data", {})
    if kind == "stream":
        return f"<pre>{html.escape(''.join(output.get('text', '')).rstrip())}</pre>"
    if kind == "error":
        return f"<pre>{html.escape(output.get('ename', '') + ': ' + output.get('evalue', ''))}</pre>"
    if "application/vnd.plotly.v1+json" in data:  # interactive figure: drawn in the browser from its JSON
        asset_dir.mkdir(parents=True, exist_ok=True)
        (asset_dir / f"{name}.json").write_text(json.dumps(data["application/vnd.plotly.v1+json"], separators=(",", ":")), encoding="utf-8")
        return f'<div class="plotly-fig" data-src="{asset_url}/{name}.json"></div>'
    if "image/png" in data:
        raw = data["image/png"]
        raw = "".join(raw) if isinstance(raw, list) else raw
        asset_dir.mkdir(parents=True, exist_ok=True)
        (asset_dir / f"{name}.png").write_bytes(base64.b64decode(raw))
        return f'<img src="{asset_url}/{name}.png" alt="Output of the cell above" loading="lazy">'
    if "text/html" in data:
        frag = "".join(data["text/html"])
        frag = re.sub(r"<style.*?</style>|<script.*?</script>", "", frag, flags=re.S)
        frag = re.sub(r'\s(border|class|style)="[^"]*"', "", frag)
        if not strip_tags(frag).strip():  # nothing left to show (an output that was only a script)
            return None
        return f'<div class="html">{frag}</div>'
    if "text/plain" in data:
        return f"<pre>{html.escape(''.join(data['text/plain']))}</pre>"
    return None


def build_notebook(path: Path, base_url: str) -> dict:
    nb = json.loads(path.read_text(encoding="utf-8"))
    rel = path.relative_to(NOTEBOOKS_DIR).with_suffix("")
    meta = nb.get("metadata", {}).get("quantcodex", {}) or {}
    domain = meta.get("domain") or (rel.parts[0] if len(rel.parts) > 1 else "general")
    slug = "/".join(slugify(part) for part in rel.parts)
    asset_dir = ASSETS_DIR / slug
    asset_url = f"{base_url}/nb-assets/{slug}"

    title, intro_text = rel.name.replace("_", " ").capitalize(), ""
    sections = [{"id": "introduction", "title": "Introduction", "html": []}]
    first_markdown = True
    cells = nb.get("cells", [])
    lead = ""  # text kept for the top of the notebook-style cell that follows

    def is_pinned(c: dict) -> bool:
        # a code cell tagged "show-code" is shown as in a notebook: its text, its code and its raw output in one box
        return c.get("cell_type") == "code" and "show-code" in (c.get("metadata", {}).get("tags") or [])

    for index, cell in enumerate(cells):
        src = "".join(cell.get("source", ""))
        if cell.get("cell_type") == "markdown":
            if first_markdown:
                first_markdown = False
                m = re.match(r"#\s+(.+)\n?", src)
                if m:
                    title, src = m.group(1).strip(), src[m.end():]
                intro_text = strip_tags(markdown.markdown(src.split("\n\n")[0])) if src.strip() else ""
            rendered = render_markdown(src)
            if index + 1 < len(cells) and is_pinned(cells[index + 1]):
                # the text under the last heading goes into the box of the next cell; the headings stay where they are
                ends = [m.end() for m in re.finditer(r"</h[2-4]>", rendered)]
                at = ends[-1] if ends else 0
                rendered, lead = rendered[:at], rendered[at:].strip()
            for piece in re.split(r"(?=<h2>)", rendered):
                head = re.match(r"<h2>(.*?)</h2>", piece, flags=re.S)
                if head:
                    name = strip_tags(head.group(1))
                    sections.append({"id": slugify(name) or f"s{len(sections)}", "title": name, "html": []})
                if piece.strip():
                    sections[-1]["html"].append(piece)
        elif cell.get("cell_type") == "code":
            number = cell.get("execution_count") or ""
            code = highlight(src, PythonLexer(), CODE_FORMATTER).rstrip("\n")
            pinned = " pinned" if is_pinned(cell) else ""  # stays visible when the code of the page is hidden
            block = [f'<div class="cell-code{pinned}"><div class="bar"><span>In [{number}]</span><span>python</span></div><pre>{code}</pre></div>']
            outputs = [render_output(o, asset_dir, asset_url, f"cell{index:02d}_{k}") for k, o in enumerate(cell.get("outputs", []))]
            outputs = [o for o in outputs if o]
            if pinned:
                if lead:
                    block.insert(0, f'<div class="cell-text">{lead}</div>')
                    lead = ""
                label = f'<div class="bar"><span>Out [{number}]</span></div>' if outputs else ""
                block.append(f'<div class="cell-out">{label}{"".join(outputs)}</div>')
                sections[-1]["html"].append(f'<div class="nb-cell">{"".join(block)}</div>')
                continue
            block.append(f'<div class="cell-out">{"".join(outputs)}</div>')
            sections[-1]["html"].append("".join(block))

    sections = [s for s in sections if s["html"] or s["id"] != "introduction"]
    seen = set()
    for s in sections:
        while s["id"] in seen:
            s["id"] += "-2"
        seen.add(s["id"])
        s["html"] = "\n".join(s["html"])

    summary = meta.get("summary") or intro_text[:200]
    return {
        "slug": slug,
        "path": f"notebooks/{path.relative_to(NOTEBOOKS_DIR).as_posix()}",
        "title": title,
        "summary": summary,
        "domain": domain,
        "cells": len(nb.get("cells", [])),
        "updated": git_date(path),
        "sections": sections,
    }


def build_notebooks(base_url: str) -> list[dict]:
    if ASSETS_DIR.exists():
        shutil.rmtree(ASSETS_DIR)
    notebooks = [build_notebook(p, base_url) for p in sorted(NOTEBOOKS_DIR.rglob("*.ipynb")) if ".ipynb_checkpoints" not in p.parts]
    return sorted(notebooks, key=lambda n: (n["updated"], n["title"]), reverse=True)


# --------------------------------------------------------------------------- games

def build_game(folder: Path) -> dict:
    """games/<slug>/: game.json (card and page header) + optional rules.md and proof.md."""
    path = folder / "game.json"
    name = f"games/{folder.name}/game.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ContentError(f"{name}: invalid JSON ({exc})") from exc
    for key in ("title", "family", "summary"):
        if not isinstance(data.get(key), str) or not data[key].strip():
            raise ContentError(f"{name}: needs a non-empty '{key}'")
    if not isinstance(data.get("order"), int):
        raise ContentError(f"{name}: needs a whole number 'order'")
    concepts = data.get("concepts", [])
    if not isinstance(concepts, list) or not all(isinstance(c, str) for c in concepts):
        raise ContentError(f"{name}: 'concepts' must be a list of texts")

    def section(file: str) -> str:
        md = folder / file
        return render_markdown(md.read_text(encoding="utf-8")) if md.exists() else ""

    return {
        "slug": folder.name,
        "order": data["order"],
        "title": data["title"],
        "family": data["family"],
        "summary": data["summary"],
        "concepts": concepts,
        "status": data.get("status", ""),
        "rules": section("rules.md"),
        "proof": section("proof.md"),
    }


def build_games() -> list[dict]:
    games = [build_game(p.parent) for p in GAMES_DIR.glob("*/game.json")]
    return sorted(games, key=lambda g: g["order"])


# --------------------------------------------------------------------------- main

def run_local_extensions() -> int:
    """Run every scripts/local_*.py. These files are git-ignored: they build content kept on this machine only."""
    for path in sorted(Path(__file__).parent.glob("local_*.py")):
        spec = importlib.util.spec_from_file_location(path.stem, path)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        try:
            module.main(sys.modules[__name__])
        except ContentError as exc:
            print(f"Content error: {exc}", file=sys.stderr)
            return 1
    return 0


def main() -> int:
    base_url = "/quantcodex"  # must match `base` in astro.config.mjs
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    try:
        notebooks = build_notebooks(base_url)
        games = build_games()
    except ContentError as exc:
        print(f"Content error: {exc}", file=sys.stderr)
        return 1
    (DATA_DIR / "notebooks.json").write_text(json.dumps(notebooks, ensure_ascii=False, indent=1), encoding="utf-8")
    (DATA_DIR / "games.json").write_text(json.dumps(games, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Built {len(notebooks)} notebooks and {len(games)} games.")
    return run_local_extensions()


if __name__ == "__main__":
    sys.exit(main())
