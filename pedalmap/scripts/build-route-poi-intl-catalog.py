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


FRANCE_REGIONS = [
    ("alsace", "Alsace"), ("aquitaine", "Aquitaine"), ("auvergne", "Auvergne"),
    ("basse-normandie", "Basse-Normandie"), ("bourgogne", "Bourgogne"), ("bretagne", "Bretagne"),
    ("centre", "Centre"), ("champagne-ardenne", "Champagne-Ardenne"), ("corse", "Corse"),
    ("franche-comte", "Franche-Comté"), ("haute-normandie", "Haute-Normandie"),
    ("ile-de-france", "Île-de-France"), ("languedoc-roussillon", "Languedoc-Roussillon"),
    ("limousin", "Limousin"), ("lorraine", "Lorraine"), ("midi-pyrenees", "Midi-Pyrénées"),
    ("nord-pas-de-calais", "Nord-Pas-de-Calais"), ("pays-de-la-loire", "Pays de la Loire"),
    ("picardie", "Picardie"), ("poitou-charentes", "Poitou-Charentes"),
    ("provence-alpes-cote-d-azur", "Provence-Alpes-Côte d'Azur"), ("rhone-alpes", "Rhône-Alpes"),
]


LATAM_REGIONS = [
    ("mexico", "México", "north-america"),
    ("argentina", "Argentina", "south-america"),
    ("chile", "Chile", "south-america"),
    ("colombia", "Colombia", "south-america"),
    ("peru", "Perú", "south-america"),
    ("uruguay", "Uruguay", "south-america"),
    ("costa-rica", "Costa Rica", "central-america"),
    ("sudeste", "Brasil — Sudeste", "south-america/brazil"),
    ("sul", "Brasil — Sul", "south-america/brazil"),
    ("nordeste", "Brasil — Nordeste", "south-america/brazil"),
    ("centro-oeste", "Brasil — Centro-Oeste", "south-america/brazil"),
    ("norte", "Brasil — Norte", "south-america/brazil"),
]


def france_regions() -> list[tuple[str, str, str]]:
    return [(slug, f"Francia — {label}", "europe/france") for slug, label in FRANCE_REGIONS]


def load_national():
    spec = importlib.util.spec_from_file_location("route_poi_national", NATIONAL)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default="", help="comma list: portugal,andorra,france,latam")
    args = parser.parse_args()
    wanted = {x.strip() for x in args.only.split(",") if x.strip()} or {"portugal", "andorra", "france"}

    regions: list[tuple[str, str, str]] = []
    if "portugal" in wanted:
        regions.append(("portugal", "Portugal", "europe"))
    if "andorra" in wanted:
        regions.append(("andorra", "Andorra", "europe"))
    if "france" in wanted:
        regions.extend(france_regions())
    if "latam" in wanted:
        regions.extend(LATAM_REGIONS)

    national = load_national()
    temp_root = Path(os.environ.get("POI_TEMP_ROOT") or tempfile.mkdtemp(prefix="pedalmap-poi-intl-"))
    national.TEMP_ROOT = temp_root
    built_regions: list[dict] = []
    failed: list[str] = []
    # One region per run so a Geofabrik hiccup in one region doesn't sink the rest.
    for region in regions:
        stage_out = temp_root / f"out-{region[0]}"
        national.OUTPUT_ROOT = stage_out
        national.REGIONS = [region]
        try:
            if national.main() != 0:
                raise RuntimeError("builder returned non-zero")
        except Exception as exc:  # noqa: BLE001
            print(f"!! {region[0]} failed: {exc}", flush=True)
            failed.append(region[0])
            continue
        for r in json.loads((stage_out / "manifest.json").read_text(encoding="utf-8"))["regions"]:
            r["_src"] = str(stage_out / f"{r['id']}.json")
            built_regions.append(r)

    manifest_path = OUTPUT_ROOT / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    by_id = {r["id"]: r for r in manifest["regions"]}

    for region in built_regions:
        region_id = region["id"]
        if region_id in by_id and by_id[region_id]["label"] != region["label"]:
            raise RuntimeError(f"Region id clash with existing catalogue: {region_id}")
        src = Path(region.pop("_src"))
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
    labels = [r["label"] for r in manifest["regions"]]
    coverage = ["España (todas las comunidades)"]
    if any(l == "Portugal" for l in labels): coverage.append("Portugal")
    if any(l == "Andorra" for l in labels): coverage.append("Andorra")
    if any(l.startswith("Francia") for l in labels): coverage.append("Francia metropolitana")
    if any(l in {"México", "Argentina", "Chile", "Colombia", "Perú", "Uruguay", "Costa Rica"} or l.startswith("Brasil") for l in labels):
        coverage.append("Latinoamérica (México, Argentina, Chile, Colombia, Perú, Uruguay, Costa Rica, Brasil)")
    manifest["coverage"] = ", ".join(coverage)
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    shutil.rmtree(temp_root, ignore_errors=True)
    print(f"Manifest regions: {len(manifest['regions'])}; total POIs {manifest['count']:,}", flush=True)
    if failed:
        print(f"FAILED regions: {', '.join(failed)}", flush=True)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
