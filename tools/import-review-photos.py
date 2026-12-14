#!/usr/bin/env python3
"""Import every customer review photo listed in internal/reviews/photo-manifest.json.

For each photo: download it (retrying network failures), or take it from a
folder given with --from-dir; check its SHA-256 and pixel size against the
manifest, so a wrong or altered file is never published; write it byte for
byte to its destination under public/images/reviews/. No count limit; files
already present with the right checksum are kept.

Exit status 0 only when every photo in the manifest is in place and verified.

Usage:
  python3 tools/import-review-photos.py                 # download from the source
  python3 tools/import-review-photos.py --from-dir DIR  # use files named <basename of sourceUrl>
"""
import argparse
import hashlib
import json
import pathlib
import struct
import sys
import time
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "internal/reviews/photo-manifest.json"


def webp_size(data: bytes):
    """Pixel size of a WebP (VP8, VP8L or VP8X), or None if it is not one."""
    if len(data) < 30 or data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        return None
    kind = data[12:16]
    if kind == b"VP8 ":
        w, h = struct.unpack("<HH", data[26:30])
        return w & 0x3FFF, h & 0x3FFF
    if kind == b"VP8L":
        b = data[21:25]
        w = 1 + (((b[1] & 0x3F) << 8) | b[0])
        h = 1 + (((b[3] & 0x0F) << 10) | (b[2] << 2) | ((b[1] & 0xC0) >> 6))
        return w, h
    if kind == b"VP8X":
        w = 1 + int.from_bytes(data[24:27], "little")
        h = 1 + int.from_bytes(data[27:30], "little")
        return w, h
    return None


def fetch(url: str, tries: int = 4) -> bytes:
    last = None
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "EverMerry review photo import"})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except Exception as e:  # network errors are retried with backoff
            last = e
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"download failed after {tries} tries: {last}")


def verify(p: dict, data: bytes):
    problems = []
    digest = hashlib.sha256(data).hexdigest()
    if digest != p["sha256"]:
        problems.append(f"checksum {digest[:12]}… does not match the manifest")
    size = webp_size(data)
    if size != (p["width"], p["height"]):
        problems.append(f"size {size} does not match {p['width']}x{p['height']}")
    return problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--from-dir", type=pathlib.Path)
    args = ap.parse_args()
    m = json.loads(MANIFEST.read_text())
    photos = m["photos"]
    ok, failed, kept = [], [], []
    seen = set()
    for p in photos:
        key = p["sha256"]
        if key in seen:
            failed.append((p, "duplicate of another photo in the manifest"))
            continue
        seen.add(key)
        dest = ROOT / p["dest"]
        if dest.exists() and not verify(p, dest.read_bytes()):
            kept.append(p)
            continue
        try:
            if args.from_dir:
                data = (args.from_dir / p["sourceUrl"].rsplit("/", 1)[-1]).read_bytes()
            else:
                data = fetch(p["sourceUrl"])
        except Exception as e:
            failed.append((p, str(e)))
            continue
        problems = verify(p, data)
        if problems:
            failed.append((p, "; ".join(problems)))
            continue
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        ok.append(p)

    in_place = len(ok) + len(kept)
    reviews = {p["reviewId"] for p in photos}
    print(f"source: {m['sourceReviewCount']} reviews, {m['sourcePhotoCount']} photos (on {len(reviews)} reviews)")
    print(f"photos in place and verified: {in_place}/{len(photos)} (new {len(ok)}, already present {len(kept)})")
    for p, why in failed:
        print(f"NOT IMPORTED {p['reviewId']} #{p['index']} ({p['author']}): {why}")
    sys.exit(0 if in_place == len(photos) == m["sourcePhotoCount"] else 1)


if __name__ == "__main__":
    main()
