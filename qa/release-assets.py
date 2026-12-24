#!/usr/bin/env python3
"""One authoritative release-asset list for checksum generation and publishing."""
from pathlib import Path
import argparse
import hashlib
import re
import tempfile

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "qa/release-assets-v16.txt"
CHECKSUM = "SHA256SUMS-release.txt"
REQUIRED = {"LittleWorlds-16.0-preview.apk", "LittleWorlds-16.0-offline.html", "validation-v16.json"}

def names(manifest):
    rows = [x.strip() for x in manifest.read_text(encoding="utf-8").splitlines() if x.strip()]
    if len(rows) != len(set(rows)) or CHECKSUM in rows or not REQUIRED.issubset(rows):
        raise ValueError("Invalid or incomplete release-asset list")
    if any(not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]*", x) for x in rows):
        raise ValueError("Release asset must be a safe basename")
    return rows

def checksum(root, rows):
    lines = []
    for name in rows:
        path = root / name
        if not path.is_file() or path.is_symlink() or path.stat().st_size == 0:
            raise ValueError(f"Missing, empty or invalid release asset: {name}")
        with path.open("rb") as data:
            digest = hashlib.file_digest(data, "sha256").hexdigest()
        lines.append(f"{digest}  {name}\n")
    return "".join(lines).encode("ascii")

def write(root, rows):
    data = checksum(root, rows)
    (root / CHECKSUM).write_bytes(data)
    verify(root, rows)

def verify(root, rows):
    expected = checksum(root, rows)
    if (root / CHECKSUM).read_bytes() != expected:
        raise ValueError("Release asset checksums do not match the complete manifest")

def fails(call):
    try:
        call()
    except (ValueError, FileNotFoundError):
        return
    raise AssertionError("Invalid release snapshot accepted")

def self_test(rows):
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        for name in rows:
            (root / name).write_bytes(("fixture:" + name).encode())
        write(root, rows)
        verify(root, rows)
        for name in [rows[0], rows[-1]]:
            path = root / name
            before = path.read_bytes()
            path.write_bytes(before + b"x")
            fails(lambda: verify(root, rows))
            path.write_bytes(before)
        last = root / rows[-1]
        last.unlink()
        fails(lambda: verify(root, rows))
        last.write_bytes(b"")
        fails(lambda: write(root, rows))
        manifest = root / "invalid.txt"
        for bad in [[*rows, rows[0]], [*rows, "../bad"], [*rows, CHECKSUM], [x for x in rows if x not in REQUIRED]]:
            manifest.write_text("\n".join(bad), encoding="utf-8")
            fails(lambda: names(manifest))
        assert len((root / CHECKSUM).read_text().splitlines()) == len(rows)
    print(f"PASS: {len(rows)} release assets; missing, empty, changed, duplicate and unsafe assets rejected")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["write", "paths", "self-test"])
    parser.add_argument("--root", type=Path, default=Path("build-output"))
    args = parser.parse_args()
    assets = names(MANIFEST)
    if args.mode == "self-test":
        self_test(assets)
    elif args.mode == "write":
        write(args.root, assets)
        print(f"PASS: all {len(assets)} release asset SHA-256 digests")
    else:
        verify(args.root, assets)
        for name in [CHECKSUM, *assets]:
            print(args.root / name)

if __name__ == "__main__":
    main()
