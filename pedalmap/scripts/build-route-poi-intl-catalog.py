#!/usr/bin/env python3
"""Add Portugal, Andorra and France to the PedalMap POI catalogue.

Reuses build-route-poi-national-catalog.py (same Geofabrik GPKG pipeline and the
same record format) and merges the new regions into the existing manifest
without touching the Spanish catalogues.

Usage (CI or any machine with ~5 GB free):
    python3 scripts/build-route-poi-intl-catalog.py [--only portugal,andorra]
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import os
import re
import shutil
import sys
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT_ROOT = ROOT / "public" / "data" / "route-pois"
NATIONAL = ROOT / "scripts" / "build-route-poi-national-catalog.py"
USER_AGENT = "PedalMap-POI-catalog-builder/1.0 (OpenStreetMap ODbL data)"

# Overseas departments are far from the target cycling markets; skip them.
FRANCE_SKIP = {"guadeloupe", "guyane", "martinique", "mayotte", "reunion"}


def france_regions() -> list[tuple[str, str, str]]:
    req = urllib.request.Request(
        "https://download.geofabrik.de/europe/france.html",
        headers={"User-Agent": USER_AGENT},
    )
    html = urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "replace")
    slugs = sorted(set(re.findall(r'href="france/([a-z0-9-]+)\.html"', html)))
    out = []
    for slug in slugs:
        if slug in FRANCE_SKIP:
            continue
        label = slug.replace("-", " ").title().replace("D Azur", "d'Azur")
        out.append((slug, f"Francia — {label}", "europe/france"))
    if len(out) < 10:
        raise RuntimeError(f"Unexpected Geofabrik France index: {slugs}")
    return out


def load_national():
    spec = importlib.util.spec_from_file_location("route_poi_national", NATIONAL)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default="", help="comma list: portugal,andorra,france")
    args = parser.parse_args()
    wanted = {x.strip() for x in args.only.split(",") if x.strip()} or {"portugal", "andorra", "france"}

    regions: list[tuple[str, str, str]] = []
    if "portugal" in wanted:
        regions.append(("portugal", "Portugal", "europe"))
    if "andorra" in wanted:
        regions.append(("andorra", "Andorra", "europe"))
    if "france" in wanted:
        regions.extend(france_regions())

    national = load_national()
    temp_root = Path(os.environ.get("POI_TEMP_ROOT") or tempfile.mkdtemp(prefix="pedalmap-poi-intl-"))
    stage_out = temp_root / "out"
    national.TEMP_ROOT = temp_root
    national.OUTPUT_ROOT = stage_out
    national.REGIONS = regions
    rc = national.main()
    if rc != 0:
        return rc

    built = json.loads((stage_out / "manifest.json").read_text(encoding="utf-8"))
    manifest_path = OUTPUT_ROOT / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    by_id = {r["id"]: r for r in manifest["regions"]}

    for region in built["regions"]:
        region_id = region["id"]
        if region_id in by_id and region_id not in {"portugal", "andorra"} and not by_id[region_id]["label"].startswith("Francia"):
            raise RuntimeError(f"Region id clash with existing catalogue: {region_id}")
        src = stage_out / f"{region_id}.json"
        catalog = json.loads(src.read_text(encoding="utf-8"))
        catalog["attribution"] = "© OpenStreetMap contributors — Extracto de Geofabrik"
        (OUTPUT_ROOT / f"{region_id}.json").write_text(
            json.dumps(catalog, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
        )
        by_id[region_id] = region
        print(f"merged {region_id}: {region['count']:,} POIs", flush=True)

    manifest["regions"] = list(by_id.values())
    manifest["count"] = sum(r["count"] for r in manifest["regions"])
    totals: dict[str, int] = {}
    for r in manifest["regions"]:
        for k, v in (r.get("categoryCounts") or {}).items():
            totals[k] = totals.get(k, 0) + v
    manifest["categoryCounts"] = totals
    manifest["coverage"] = "España (todas las comunidades), Portugal, Andorra y Francia metropolitana"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    shutil.rmtree(temp_root, ignore_errors=True)
    print(f"Manifest regions: {len(manifest['regions'])}; total POIs {manifest['count']:,}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
