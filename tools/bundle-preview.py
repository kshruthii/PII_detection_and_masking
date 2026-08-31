#!/usr/bin/env python3
"""Flatten src/ into a single-file React component for quick preview.

The Vite app is the real project. This script exists so the same code can also be
dropped into a single-file React environment: it strips the local imports, inlines the
stylesheet, and swaps localStorage for an in-memory store.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"

ORDER = [
    "lib/entities.js",
    "lib/recognizers.js",
    "lib/analyzer.js",
    "lib/anonymizer.js",
    "lib/policies.js",
    "lib/stats.js",
    "lib/api.js",
    "components/Sidebar.jsx",
    "components/TopBar.jsx",
    "components/HighlightedText.jsx",
    "components/EntityTable.jsx",
    "components/PolicyEditor.jsx",
    "components/Stats.jsx",
    "components/HistoryTable.jsx",
    "pages/Detection.jsx",
    "pages/Dashboard.jsx",
    "pages/Policies.jsx",
    "pages/Analytics.jsx",
]

MEMORY_STORAGE = """// Preview build: policies and history live in memory for the length of the session.
const __store = new Map();
const load = (key, fallback) => (__store.has(key) ? __store.get(key) : fallback);
const save = (key, value) => { __store.set(key, value); return true; };
"""

react_names = set()


def strip(source: str, keep_default_export: bool = False) -> str:
    out = []
    for line in source.split("\n"):
        m = re.match(r"import\s+(?:\{([^}]*)\}|\w+)\s+from\s+'react';?\s*$", line)
        if m:
            if m.group(1):
                react_names.update(n.strip() for n in m.group(1).split(",") if n.strip())
            continue
        if re.match(r"import\s+.*from\s+'[.@/][^']*';?\s*$", line):
            continue
        if re.match(r"import\s+'[^']*';?\s*$", line):
            continue
        if not keep_default_export:
            line = re.sub(r"^export default (function|const|class)\b", r"\1", line)
        line = re.sub(r"^export (function|const|class)\b", r"\1", line)
        out.append(line)
    return "\n".join(out).strip()


def main(target: Path) -> None:
    css = (SRC / "styles.css").read_text().replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")
    bodies = [strip((SRC / rel).read_text()) for rel in ORDER]
    app = strip((SRC / "App.jsx").read_text(), keep_default_export=True)

    header = (
        "/* Veil — PII detection and privacy protection, Phase 1 preview build.\n"
        "   Generated from src/ by tools/bundle-preview.py. Edit the source, not this file. */\n\n"
        "import { " + ", ".join(sorted(react_names)) + " } from 'react';\n\n"
        "const APP_CSS = `" + css + "`;\n\n"
        "if (typeof document !== 'undefined' && !document.getElementById('veil-styles')) {\n"
        "  const tag = document.createElement('style');\n"
        "  tag.id = 'veil-styles';\n"
        "  tag.textContent = APP_CSS;\n"
        "  document.head.appendChild(tag);\n"
        "}\n\n" + MEMORY_STORAGE
    )
    target.write_text(header + "\n" + "\n\n".join(bodies) + "\n\n" + app + "\n")
    print(f"wrote {target} ({target.stat().st_size // 1024} kB)")


if __name__ == "__main__":
    main(Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "preview" / "VeilPreview.jsx"))
