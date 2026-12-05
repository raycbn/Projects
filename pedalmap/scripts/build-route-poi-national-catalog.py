#!/usr/bin/env python3
"""Build regional PedalMap POI catalogues from Geofabrik's free OSM GPKG extracts."""
from __future__ import annotations

import importlib.util
from datetime import timezone
from email.utils import parsedate_to_datetime
import json
import math
import re
import shutil
import sys
import tempfile
import urllib.request
import zipfile
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
TEMP_ROOT = Path(r"E:\Temp\pedalmap-poi-national")
OUTPUT_ROOT = ROOT / "public" / "data" / "route-pois"
BUILDER_PATH = ROOT / "scripts" / "build-route-poi-catalog.py"
USER_AGENT = "PedalMap-POI-catalog-builder/1.0 (OpenStreetMap ODbL data)"

REGIONS = [
    ("andalucia", "Andalucía", "europe/spain"),
    ("aragon", "Aragón", "europe/spain"),
    ("asturias", "Asturias", "europe/spain"),
    ("cantabria", "Cantabria", "europe/spain"),
    ("castilla-la-mancha", "Castilla-La Mancha", "europe/spain"),
    ("castilla-y-leon", "Castilla y León", "europe/spain"),
    ("cataluna", "Cataluña", "europe/spain"),
    ("ceuta", "Ceuta", "europe/spain"),
    ("extremadura", "Extremadura", "europe/spain"),
    ("galicia", "Galicia", "europe/spain"),
    ("islas-baleares", "Islas Baleares", "europe/spain"),
    ("la-rioja", "La Rioja", "europe/spain"),
    ("madrid", "Comunidad de Madrid", "europe/spain"),
    ("melilla", "Melilla", "europe/spain"),
    ("murcia", "Región de Murcia", "europe/spain"),
    ("navarra", "Navarra", "europe/spain"),
    ("pais-vasco", "País Vasco", "europe/spain"),
    ("valencia", "Comunidad Valenciana", "europe/spain"),
    ("canary-islands", "Canarias", "africa"),
]

class TextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []

    def handle_data(self, data: str) -> None:
        self.parts.append(data)

def load_builder():
    spec = importlib.util.spec_from_file_location("route_poi_builder", BUILDER_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load regional POI builder: {BUILDER_PATH}")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module

def request(url: str, method: str = "GET"):
    req = urllib.request.Request(url, method=method, headers={"User-Agent": USER_AGENT})
    return urllib.request.urlopen(req, timeout=90)

def download(url: str, destination: Path) -> int:
    destination.parent.mkdir(parents=True, exist_ok=True)
    with request(url) as response, destination.open("wb") as out:
        total = int(response.headers.get("Content-Length", "0"))
        written = 0
        while True:
            chunk = response.read(1024 * 1024)
            if not chunk:
                break
            out.write(chunk)
            written += len(chunk)
            if total and written % (32 * 1024 * 1024) < len(chunk):
                print(f"    downloaded {written / 1024 / 1024:.0f}/{total / 1024 / 1024:.0f} MiB", flush=True)
    return written

def latest_snapshot(page_url: str, archive_url: str) -> str:
    # Geofabrik pages expose relative "hours ago" text for the OSM cut-off.
    # The archive's HTTP Last-Modified is an exact, verifiable publication time.
    with request(page_url) as response:
        response.read(1024)
    with request(archive_url, method="HEAD") as response:
        last_modified = response.headers.get("Last-Modified")
    if not last_modified:
        raise RuntimeError(f"Geofabrik did not supply Last-Modified for {archive_url}")
    published = parsedate_to_datetime(last_modified).astimezone(timezone.utc)
    return published.isoformat(timespec="seconds").replace("+00:00", "Z")

def padded_bbox(bbox: list[float]) -> list[float]:
    # 2.5 km proximity radius plus margin: include POIs just across admin borders.
    min_lon, min_lat, max_lon, max_lat = bbox
    lat_pad = 0.04
    mid_lat = (min_lat + max_lat) / 2
    lon_pad = min(0.08, 0.04 / max(0.25, abs(math.cos(math.radians(mid_lat)))))
    return [
        max(-180, min_lon - lon_pad),
        max(-90, min_lat - lat_pad),
        min(180, max_lon + lon_pad),
        min(90, max_lat + lat_pad),
    ]

def safe_extract_gpkg(archive_path: Path, target_dir: Path) -> Path:
    with zipfile.ZipFile(archive_path) as archive:
        members = [m for m in archive.infolist() if m.filename.lower().endswith(".gpkg")]
        if not members:
            raise RuntimeError(f"No GeoPackage found in {archive_path.name}")
        member = max(members, key=lambda item: item.file_size)
        destination = target_dir / Path(member.filename).name
        with archive.open(member) as src, destination.open("wb") as dst:
            shutil.copyfileobj(src, dst, length=1024 * 1024)
        return destination

def main() -> int:
    builder = load_builder()
    TEMP_ROOT.mkdir(parents=True, exist_ok=True)
    stage = Path(tempfile.mkdtemp(prefix="stage-", dir=TEMP_ROOT))
    cache_root = TEMP_ROOT / "region-cache"
    cache_root.mkdir(parents=True, exist_ok=True)
    staged_regions: list[dict[str, Any]] = []
    aggregate: Counter[str] = Counter()
    total = 0

    try:
        for index, (slug, label, parent) in enumerate(REGIONS, start=1):
            parent_url = f"https://download.geofabrik.de/{parent}/"
            page_url = f"{parent_url}{slug}.html"
            boundary_url = f"{parent_url}{slug}/{slug}.geojson"
            archive_url = f"{parent_url}{slug}/{slug}-latest-free.gpkg.zip"
            work = TEMP_ROOT / f"work-{slug}"
            work.mkdir(parents=True, exist_ok=True)
            print(f"[{index}/{len(REGIONS)}] {label}: resolving current source", flush=True)

            snapshot = latest_snapshot(page_url, archive_url)
            source_url = page_url
            archive_path = work / f"{slug}-latest-free.gpkg.zip"
            gpkg = work / f"{slug}.gpkg"
            boundary = work / f"{slug}.geojson"
            cache_path = cache_root / f"{slug}.json"
            output_path = stage / f"{slug}.json"

            cached_catalog = None
            if cache_path.is_file():
                try:
                    candidate = json.loads(cache_path.read_text(encoding="utf-8"))
                    if candidate.get("snapshotAt") == snapshot and candidate.get("region") == slug:
                        cached_catalog = candidate
                except (OSError, json.JSONDecodeError):
                    cached_catalog = None

            if cached_catalog is not None:
                catalog = cached_catalog
                counts = Counter(catalog.get("categoryCounts", {}))
                shutil.copy2(cache_path, output_path)
                print(
                    f"    reused staged region cache: {catalog['count']:,} POIs",
                    flush=True,
                )
            else:
                if not gpkg.is_file():
                    valid_archive = False
                    if archive_path.is_file():
                        try:
                            with zipfile.ZipFile(archive_path) as archive:
                                valid_archive = archive.testzip() is None
                        except (OSError, zipfile.BadZipFile):
                            valid_archive = False
                    if not valid_archive:
                        archive_path.unlink(missing_ok=True)
                        print(
                            f"    downloading {archive_url} (extract published {snapshot})",
                            flush=True,
                        )
                        size = download(archive_url, archive_path)
                    else:
                        size = archive_path.stat().st_size
                        print(
                            f"    reusing complete download ({size / 1024 / 1024:.1f} MiB)",
                            flush=True,
                        )
                    print(
                        f"    archive: {size / 1024 / 1024:.1f} MiB; extracting GeoPackage",
                        flush=True,
                    )
                    extracted = safe_extract_gpkg(archive_path, work)
                    if extracted != gpkg:
                        extracted.replace(gpkg)

                if not boundary.is_file():
                    print(f"    downloading region boundary {boundary_url}", flush=True)
                    download(boundary_url, boundary)

                catalog, counts = builder.build_catalog(
                    gpkg=gpkg,
                    boundary=boundary,
                    region=slug,
                    label=label,
                    snapshot=snapshot,
                )
                catalog["extentBbox"] = catalog["bbox"]
                catalog["bbox"] = padded_bbox(catalog["bbox"])
                catalog["sourceUrl"] = source_url
                catalog["attribution"] = "© OpenStreetMap contributors — Extracto de Geofabrik"
                serialized = json.dumps(
                    catalog,
                    ensure_ascii=False,
                    separators=(",", ":"),
                )
                output_path.write_text(serialized, encoding="utf-8")
                cache_path.write_text(serialized, encoding="utf-8")

            if catalog.get("count") != len(catalog.get("items", [])):
                raise RuntimeError(f"POI record count mismatch for {slug}")

            staged_regions.append({
                "id": slug,
                "label": label,
                "bbox": catalog["bbox"],
                "snapshotAt": snapshot,
                "url": f"/data/route-pois/{slug}.json",
                "count": catalog["count"],
                "categoryCounts": dict(counts),
            })
            aggregate.update(counts)
            total += catalog["count"]
            print(
                f"    OK: {catalog['count']:,} POIs; {dict(counts)}; "
                f"{output_path.stat().st_size / 1024 / 1024:.2f} MiB JSON",
                flush=True,
            )

            archive_path.unlink(missing_ok=True)
            gpkg.unlink(missing_ok=True)
            boundary.unlink(missing_ok=True)
            try:
                work.rmdir()
            except OSError:
                pass

        manifest = {
            "version": 1,
            "coverage": "España: 17 comunidades autónomas y 2 ciudades autónomas, incluidas Islas Baleares y Canarias",
            "license": "ODbL-1.0",
            "attribution": "© OpenStreetMap contributors",
            "regions": staged_regions,
            "count": total,
            "categoryCounts": dict(aggregate),
        }
        (stage / "manifest.json").write_text(
            json.dumps(manifest, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )

        readme = f"""# Catálogo de puntos de interés de PedalMap

- Cobertura: España — 17 comunidades autónomas y 2 ciudades autónomas, incluidas Islas Baleares y Canarias
- Regiones: {len(staged_regions)}
- Registros de POI: {total:,}
- Fuente: extractos regionales GeoPackage de Geofabrik derivados de OpenStreetMap
- Fecha de publicación de cada extracto: consultar manifest.json (UTC)
- Atribución: © OpenStreetMap contributors
- Licencia de la base de datos: Open Database License 1.0 (ODbL-1.0)
- Texto de licencia: https://opendatacommons.org/licenses/odbl/1-0/
- Índice de extractos peninsulares y Baleares: https://download.geofabrik.de/europe/spain.html
- Fuente de Canarias: https://download.geofabrik.de/africa/canary-islands.html

Los catálogos JSON son bases de datos derivadas de OSM y se distribuyen bajo ODbL-1.0. Se pueden copiar y reutilizar respetando las condiciones de esa licencia. Esta nota no cambia la licencia de la aplicación PedalMap ni de sus recursos independientes.

Los puntos son datos cartográficos comunitarios. No son negocios ni servicios verificados individualmente. El catálogo no certifica horarios, apertura, disponibilidad, seguridad, potabilidad del agua ni que un establecimiento sea específicamente adecuado para ciclistas.

El catálogo incluye intencionadamente entidades de tipo punto presentes en el extracto GIS gratuito de Geofabrik. No incluye todas las entidades representadas como polígonos; por tanto, los recuentos no son un censo completo de los objetos OSM.

Categorías incluidas:
- Agua: etiquetas OSM de agua potable, fuentes, pozos y manantiales
- Comer y beber: cafeterías, restaurantes, comida rápida, pubs, bares, panaderías y zonas de restauración
- Bicicleta: tiendas y puntos de alquiler
- Paisaje: miradores y cimas
- Transporte: estaciones y apeaderos ferroviarios

El extracto no ofrece atributos suficientes para certificar talleres de reparación ni puntos de carga de bicicletas eléctricas. Esas categorías no se infieren a partir de tiendas no equivalentes o cargadores de vehículos.

Recuento por categoría: {dict(aggregate)}
"""
        (stage / "README.md").write_text(readme, encoding="utf-8")

        OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
        for file in stage.iterdir():
            destination = OUTPUT_ROOT / file.name
            temp_destination = OUTPUT_ROOT / f".{file.name}.tmp"
            shutil.copy2(file, temp_destination)
            temp_destination.replace(destination)

        json_total = sum(
            (OUTPUT_ROOT / (region["id"] + ".json")).stat().st_size
            for region in staged_regions
        )
        print("\nNATIONAL CATALOGUE COMPLETE", flush=True)
        print(f"Regions: {len(staged_regions)}", flush=True)
        print(f"Total POIs: {total:,}", flush=True)
        print(f"Categories: {dict(aggregate)}", flush=True)
        print(f"JSON total: {json_total / 1024 / 1024:.2f} MiB", flush=True)
        print(f"Manifest: {OUTPUT_ROOT / 'manifest.json'}", flush=True)
        return 0
    except Exception:
        print("National catalogue build failed; previous manifest/catalogue remains intact.", flush=True)
        raise
    finally:
        shutil.rmtree(stage, ignore_errors=True)

if __name__ == "__main__":
    raise SystemExit(main())
