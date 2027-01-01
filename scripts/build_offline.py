#!/usr/bin/env python3
"""
Re-combines index.html, app.css, app.js and data/ into one self-contained
dist/cs-quiz-offline.html that works from file:// (USB, Downloads).

Usage: python3 scripts/build_offline.py
"""
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def sub_once(pattern, repl, text):
    out, n = re.subn(pattern, lambda _: repl, text, count=1)
    if n != 1:
        raise SystemExit("index.html no longer contains: " + pattern)
    return out


def main():
    read = lambda p: (ROOT / p).read_text(encoding="utf-8")
    html, css, js = read("index.html"), read("app.css"), read("app.js")
    i18n = read("i18n.js")
    fcss = read("fusion.css")
    xcss = read("extras.css")
    rcss = re.sub(r'url\("(fonts/[^"]+\.woff2)"\)',
                  lambda m: 'url("data:font/woff2;base64,' + base64.b64encode((ROOT / m[1]).read_bytes()).decode() + '")',
                  read("refine.css"))
    manifest = json.loads(read("data/manifest.json"))
    topics = {str(t["id"]): json.loads(read(t["file"])) for t in manifest["topics"]}
    # "<\/" is the same JSON string, but cannot close the surrounding <script>
    bundle = json.dumps({"manifest": manifest, "topics": topics},
                        ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    if "</script" in (js + i18n).lower():
        raise SystemExit("app.js contains '</script', which would break the inline bundle")

    html = sub_once(r'<script src="i18n\.js[^"]*" defer></script>\n?', "", html)
    html = sub_once(r'<noscript><link rel="stylesheet" href="app\.css[^>]*></noscript>\n?', "", html)
    html = sub_once(r'<link id="appcss"[^>]*>', f'<style id="appcss" media="all">{css}</style>', html)
    # Fusion look: its sheet stays switched off (media="not all") until that theme is picked
    html = sub_once(r'<link id="cssfx"[^>]*>', f'<style id="cssfx" media="not all">{fcss}</style>', html)
    html = sub_once(r'<link id="extras"[^>]*>', f'<style id="extras">{xcss}</style>', html)
    html = sub_once(r'<link rel="stylesheet" href="refine\.css[^>]*>', f'<style id="refine">{rcss}</style>', html)
    html = re.sub(r'<link rel="preload"[^>]*>\n?', "", html)
    # the offline file has no server, so no manifest / service worker / icon links
    html = re.sub(r'<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>\n?', "", html)
    html = sub_once(r'<script src="app\.js[^"]*" defer></script>\n?', "", html)
    # inline scripts ignore "defer", so the code goes at the end of <body>
    html = sub_once(r"</body>", f'<script id="offline-bundle" type="application/json">{bundle}</script>\n'
                                f"<script>{js}</script>\n<script>{i18n}</script>\n</body>", html)

    out = ROOT / "dist" / "cs-quiz-offline.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(html, encoding="utf-8")
    print(f"Built {out.relative_to(ROOT)} ({out.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
