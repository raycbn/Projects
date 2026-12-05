#!/usr/bin/env python3
"""Build a small, ODbL-licensed PedalMap route-POI catalogue from a Geofabrik GPKG.

Uses only Python's standard library and a public Geofabrik regional extract.
The output is a derivative subset of OSM data and must remain available under ODbL.
"""
from __future__ import annotations

import argparse
import json
import sqlite3
import struct
from collections import Counter
from pathlib import Path
from typing import Any


POI_CLASSES: dict[str, tuple[str, str]] = {
    # Food/drink — deliberately do NOT infer "cycling friendly".
    "cafe": ("food", "Cafetería"),
    "restaurant": ("food", "Restaurante"),
    "fast_food": ("food", "Comida rápida"),
    "pub": ("food", "Pub"),
    "bar": ("food", "Bar"),
    "biergarten": ("food", "Terraza / cervecería"),
    "bakery": ("food", "Panadería"),
    "food_court": ("food", "Zona de restauración"),
    # Bicycle businesses in this source. Not all shops provide repairs.
    "bicycle_shop": ("bike_service", "Tienda de bicicletas"),
    "bicycle_rental": ("bike_service", "Alquiler de bicicletas"),
    # Water-related OSM tags are not a sanitary inspection.
    "drinking_water": ("water", "Agua etiquetada como potable en OSM"),
    "fountain": ("water", "Fuente"),
    "water_well": ("water", "Pozo"),
    # Natural/landscape features.
    "viewpoint": ("viewpoint", "Mirador"),
}
NATURAL_CLASSES = {
    "peak": ("viewpoint", "Cima"),
    "spring": ("water", "Manantial"),
}
TRANSPORT_CLASSES = {
    "railway_station": ("rail_station", "Estación ferroviaria"),
    "railway_halt": ("rail_station", "Apeadero"),
}


def point_from_gpkg(blob: bytes | None) -> tuple[float, float] | None:
    """Read a GeoPackage POINT blob (header + little/big-endian WKB)."""
    if not blob or len(blob) < 29 or blob[:2] != b"GP":
        return None
    wkb_offset = 8
    byte_order = blob[wkb_offset]
    if byte_order not in (0, 1):
        return None
    endian = "<" if byte_order == 1 else ">"
    geometry_type = struct.unpack_from(endian + "I", blob, wkb_offset + 1)[0]
    if geometry_type != 1:
        return None
    lon, lat = struct.unpack_from(endian + "dd", blob, wkb_offset + 5)
    if not (-180 <= lon <= 180 and -90 <= lat <= 90):
        return None
    return lon, lat


def boundary_bbox(path: Path) -> list[float]:
    doc = json.loads(path.read_text(encoding="utf-8"))
    coords: list[tuple[float, float]] = []

    def visit(value: Any) -> None:
        if isinstance(value, dict):
            for child in value.values():
                visit(child)
        elif isinstance(value, list):
            if (
                len(value) >= 2
                and isinstance(value[0], (int, float))
                and isinstance(value[1], (int, float))
            ):
                coords.append((float(value[0]), float(value[1])))
            else:
                for child in value:
                    visit(child)

    visit(doc)
    if not coords:
        raise ValueError(f"No coordinate boundary found in {path}")
    lons = [p[0] for p in coords]
    lats = [p[1] for p in coords]
    return [min(lons), min(lats), max(lons), max(lats)]


def osm_identity(raw_id: int) -> tuple[str, int]:
    # Geofabrik's free GIS exports encode OSM ways as negative IDs.
    # Point objects with positive IDs are nodes.
    if raw_id < 0:
        return "way", abs(raw_id)
    return "node", raw_id


def build_catalog(gpkg: Path, boundary: Path, region: str, label: str, snapshot: str) -> tuple[dict[str, Any], Counter[str]]:
    db = sqlite3.connect(str(gpkg))
    db.row_factory = sqlite3.Row
    items: list[dict[str, Any]] = []
    seen: set[tuple[str, int]] = set()
    counts: Counter[str] = Counter()

    layers = [
        ("gis_osm_pois_free", POI_CLASSES),
        ("gis_osm_natural_free", NATURAL_CLASSES),
        ("gis_osm_transport_free", TRANSPORT_CLASSES),
    ]

    for table, mapping in layers:
        exists = db.execute(
            "SELECT 1 FROM gpkg_contents WHERE table_name = ? AND data_type = 'features'",
            (table,),
        ).fetchone()
        if not exists:
            continue
        rows = db.execute(
            f'SELECT osm_id, fclass, name, geom FROM "{table}" WHERE fclass IN ({",".join("?" for _ in mapping)})',
            tuple(mapping.keys()),
        )
        for row in rows:
            try:
                raw_id = int(row["osm_id"])
            except (TypeError, ValueError):
                continue
            identity = osm_identity(raw_id)
            if identity in seen:
                continue
            point = point_from_gpkg(row["geom"])
            if point is None:
                continue
            lon, lat = point
            fclass = str(row["fclass"])
            category, label_es = mapping[fclass]
            name = str(row["name"]).strip() if row["name"] else ""
            items.append(
                {
                    "id": f"{identity[0]}/{identity[1]}",
                    "osmType": identity[0],
                    "osmId": identity[1],
                    "name": name or label_es,
                    "category": category,
                    "subtype": fclass,
                    "label": label_es,
                    "lat": round(lat, 7),
                    "lon": round(lon, 7),
                    "osmUrl": f"https://www.openstreetmap.org/{identity[0]}/{identity[1]}",
                }
            )
            seen.add(identity)
            counts[category] += 1

    db.close()
    items.sort(key=lambda item: (item["category"], item["name"].casefold(), item["id"]))
    bbox = boundary_bbox(boundary)
    return (
        {
            "region": region,
            "regionLabel": label,
            "snapshotAt": snapshot,
            "generatedAt": None,
            "license": "ODbL-1.0",
            "attribution": "© OpenStreetMap contributors · Extracto de Geofabrik",
            "sourceUrl": f"https://download.geofabrik.de/europe/spain/{region}/",
            "bbox": bbox,
            "count": len(items),
            "categoryCounts": dict(counts),
            "items": items,
        },
        counts,
    )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--gpkg", required=True, type=Path)
    parser.add_argument("--boundary", required=True, type=Path)
    parser.add_argument("--region", required=True)
    parser.add_argument("--label", required=True)
    parser.add_argument("--snapshot", required=True)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--manifest", required=True, type=Path)
    args = parser.parse_args()

    catalog, counts = build_catalog(
        args.gpkg, args.boundary, args.region, args.label, args.snapshot
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.manifest.parent.mkdir(parents=True, exist_ok=True)

    args.output.write_text(
        json.dumps(catalog, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    manifest = {
        "version": 1,
        "license": "ODbL-1.0",
        "attribution": "© OpenStreetMap contributors",
        "regions": [
            {
                "id": args.region,
                "label": args.label,
                "bbox": catalog["bbox"],
                "snapshotAt": args.snapshot,
                "url": f"/data/route-pois/{args.region}.json",
                "count": catalog["count"],
            }
        ],
    }
    args.manifest.write_text(
        json.dumps(manifest, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"Region: {args.label}")
    print(f"POIs: {catalog['count']}")
    print(f"Categories: {dict(counts)}")
    print(f"Snapshot: {args.snapshot}")
    print(f"Boundary bbox: {catalog['bbox']}")
    print(f"JSON size: {args.output.stat().st_size:,} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
