#!/usr/bin/env python3
"""Convert published FMJ-compatible LIB files into a startup script."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
SOURCE_DIR = ROOT / "Fmj" / "fmj_offline" / "custom-libs"
OUTPUT_FILE = ROOT / "Fmj" / "fmj_offline" / "js" / "libs" / "custom-fmj-versions.js"


def version_id(path: Path) -> str:
    digest = hashlib.sha1(path.name.encode("utf-8")).hexdigest()[:10]
    return "custom_" + digest


def build_versions() -> list[dict[str, object]]:
    versions = []
    files = [path for path in SOURCE_DIR.iterdir() if path.is_file() and path.suffix.casefold() == ".lib"]
    for path in sorted(files, key=lambda item: item.name.casefold()):
        data = path.read_bytes()
        if not data.startswith(b"LIB"):
            print("Skipped (not an FMJ LIB):", path.name)
            continue
        versions.append(
            {
                "id": version_id(path),
                "name": path.stem,
                "bytes": len(data),
                "hex": data.hex().upper(),
            }
        )
        print("Added:", path.name, "(%d bytes)" % len(data))
    return versions


def main() -> None:
    SOURCE_DIR.mkdir(parents=True, exist_ok=True)
    versions = build_versions()
    payload = json.dumps(versions, ensure_ascii=True, separators=(",", ":"))
    OUTPUT_FILE.write_text(
        "(function () {\n"
        "  window.FMJ_CUSTOM_LIB_VERSIONS = " + payload + ";\n\n"
        "  window.applyCustomFmjVersion = function () {\n"
        "    var selected = localStorage.getItem(\"fmjCustomVersion\") || \"\";\n"
        "    var versions = window.FMJ_CUSTOM_LIB_VERSIONS || [];\n"
        "    var version = versions.find(function (item) { return item.id === selected; });\n"
        "    if (!version || !version.hex) return;\n"
        "    window.choiceLibName = \"FMJ\";\n"
        "    fmj.rom[\"FMJ.LIB\"] = version.hex;\n"
        "    window.currentCustomFmjVersion = version;\n"
        "    document.title = \"FMJ - \" + version.name;\n"
        "  };\n\n"
        "  window.applyCustomFmjVersion();\n"
        "})();\n",
        encoding="utf-8",
    )
    print("Wrote:", OUTPUT_FILE.relative_to(ROOT))


if __name__ == "__main__":
    main()
