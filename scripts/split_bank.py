#!/usr/bin/env python3
"""
Splits the <script id="bank"> block of the monolithic index.html into
data/manifest.json and one file per topic under data/topics/.

Usage: python3 scripts/split_bank.py path/to/monolithic.html [--out data]

Input row:   [lecture, question, code, options, answer, explanation, tags, lectureCovered?]
Output row:  [prompt|idx, code|null, [option|idx], answer, explanation, [tagIdx], lectureCovered, timesInBank]
             (the last two are dropped when they are 0 / 1)
"""
import argparse
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "topic"


def dumps(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def norm(text):
    return re.sub(r"\s+", " ", str(text)).strip().lower()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("source", type=Path)
    ap.add_argument("--out", type=Path, default=ROOT / "data")
    args = ap.parse_args()

    html = args.source.read_text(encoding="utf-8")
    bank = re.search(r'<script[^>]*id="bank"[^>]*>(.*?)</script>', html, re.S)
    if not bank:
        raise SystemExit("Could not find <script id='bank'> in " + str(args.source))
    rows = json.loads(bank.group(1))

    titles_src = re.search(r"const TOPICS=\[(.*?)\];", html, re.S)
    if not titles_src:
        raise SystemExit("Could not find the TOPICS list in " + str(args.source))
    titles = [None if m == "null" else m[1:-1]
              for m in re.findall(r"null|'(?:[^'\\]|\\.)*'", titles_src.group(1))]

    freq = Counter()
    tags = []
    repeats = Counter()
    for r in rows:
        freq[r[1]] += 1
        freq.update(r[3])
        repeats[(norm(r[1]), norm(r[2] or ""))] += 1
        for t in r[6] if len(r) > 6 else []:
            if t not in tags:
                tags.append(t)
    # most frequent first, so the commonest strings get the shortest indices
    strings = [s for s, n in freq.most_common() if n >= 3 and len(s) > 3]
    index = {s: i for i, s in enumerate(strings)}

    def enc(s):
        return index.get(s, s)

    by_topic = {}
    for r in rows:
        times = repeats[(norm(r[1]), norm(r[2] or ""))]
        row = [enc(r[1]), r[2] or None, [enc(o) for o in r[3]], r[4], r[5] or "",
               [tags.index(t) for t in (r[6] if len(r) > 6 else [])],
               r[7] if len(r) > 7 else 0, times]
        if times == 1:
            row.pop()
            if not row[6]:
                row.pop()
        by_topic.setdefault(r[0], []).append(row)

    out_topics = args.out / "topics"
    out_topics.mkdir(parents=True, exist_ok=True)
    for old in out_topics.glob("*.json"):
        old.unlink()

    topics = []
    for tid in sorted(by_topic):
        if tid >= len(titles) or not titles[tid]:
            raise SystemExit(f"Questions use topic {tid}, which has no title in TOPICS")
        name = f"{tid:02d}-{slugify(titles[tid])[:40].rstrip('-')}.json"
        text = dumps(by_topic[tid])
        (out_topics / name).write_text(text, encoding="utf-8")
        topics.append({"id": tid, "title": titles[tid], "file": f"data/topics/{name}",
                       "count": len(by_topic[tid]),
                       "finals": sum(1 for r in by_topic[tid] if any(tags[i].startswith("Final") for i in r[5])),
                       "v": hashlib.sha256(text.encode()).hexdigest()[:8]})

    manifest = {
        "version": 1,
        "totalQuestions": len(rows),
        "recurring": sum(n for n in repeats.values() if n > 1),
        "strings": strings,
        "tags": tags,
        "topics": topics,
    }
    (args.out / "manifest.json").write_text(dumps(manifest), encoding="utf-8")
    print(f"Split {len(rows)} questions across {len(topics)} topic files.")
    print(f"Deduplicated {len(strings)} shared strings and {len(tags)} tags.")


if __name__ == "__main__":
    main()
