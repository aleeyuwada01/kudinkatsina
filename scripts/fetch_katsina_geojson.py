"""
KudinKatsina — Fetch Authentic Open-Source Katsina State (ADM1) & 34-LGA (ADM2)
GeoJSON Borders and generate a precision Orion Hex-Matrix clipped strictly
inside Katsina State's real geographic boundaries.

Sources:
- geoBoundaries Open License (CC BY 4.0) NGA ADM1 / ADM2
- temikeezy/nigeria-geojson-data (fallback open-source Nigeria LGA GeoJSON)
"""

import json
import math
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "data"
LEDGER_PATH = OUT_DIR / "katsina_osint_ledger.json"

USER_AGENT = "KudinKatsina-OSINT-Observatory/1.0"

ADM1_URLS = [
    "https://github.com/wmgeolab/geoBoundaries/raw/9469f09/releaseData/gbOpen/NGA/ADM1/geoBoundaries-NGA-ADM1_simplified.geojson",
    "https://github.com/wmgeolab/geoBoundaries/raw/main/releaseData/gbOpen/NGA/ADM1/geoBoundaries-NGA-ADM1_simplified.geojson",
    "https://raw.githubusercontent.com/temikeezy/nigeria-geojson-data/main/data/full.json",
]

ADM2_URLS = [
    "https://github.com/wmgeolab/geoBoundaries/raw/9469f09/releaseData/gbOpen/NGA/ADM2/geoBoundaries-NGA-ADM2_simplified.geojson",
    "https://github.com/wmgeolab/geoBoundaries/raw/main/releaseData/gbOpen/NGA/ADM2/geoBoundaries-NGA-ADM2_simplified.geojson",
    "https://raw.githubusercontent.com/qedsoftware/geojson_data/master/nigeria-lga.geojson",
]


def fetch_json(url: str) -> Any:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=25) as resp:
        return json.loads(resp.read().decode("utf-8"))


def normalize_name(name: str) -> str:
    s = name.lower().strip()
    s = s.replace("'", "").replace("’", "").replace("-", "").replace(" ", "")
    aliases = {
        "danmusa": "danmusa",
        "dutsinma": "dutsinma",
        "maiadua": "maiadua",
        "sabuwa": "sabuwa",
        "sabwa": "sabuwa",
        "katsinalga": "katsina",
        "jibiya": "jibia",
        "kankiya": "kankia",
        "charanci": "charanchi",
        "kurfi": "kurfi",
        "baure": "baure",
    }
    return aliases.get(s, s)


def point_in_ring(lng: float, lat: float, ring: list[list[float]]) -> bool:
    inside = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if ((yi > lat) != (yj > lat)) and (lng < (xj - xi) * (lat - yi) / ((yj - yi) or 1e-12) + xi):
            inside = not inside
        j = i
    return inside


def point_in_geom(lng: float, lat: float, geom: dict[str, Any]) -> bool:
    gtype = geom.get("type")
    coords = geom.get("coordinates", [])
    if gtype == "Polygon":
        if not coords:
            return False
        if not point_in_ring(lng, lat, coords[0]):
            return False
        for hole in coords[1:]:
            if point_in_ring(lng, lat, hole):
                return False
        return True
    if gtype == "MultiPolygon":
        for poly in coords:
            if poly and point_in_ring(lng, lat, poly[0]):
                if not any(point_in_ring(lng, lat, h) for h in poly[1:]):
                    return True
    return False


def bbox_of_geom(geom: dict[str, Any]) -> tuple[float, float, float, float]:
    xs: list[float] = []
    ys: list[float] = []

    def walk(obj: Any) -> None:
        if isinstance(obj, list) and len(obj) >= 2 and isinstance(obj[0], (int, float)):
            xs.append(float(obj[0]))
            ys.append(float(obj[1]))
        elif isinstance(obj, list):
            for item in obj:
                walk(item)

    walk(geom.get("coordinates", []))
    return min(xs), min(ys), max(xs), max(ys)


def round_coords(obj: Any, digits: int = 4) -> Any:
    if isinstance(obj, float):
        return round(obj, digits)
    if isinstance(obj, list):
        return [round_coords(x, digits) for x in obj]
    return obj


def make_hex(cx: float, cy: float, r_deg: float) -> list[list[float]]:
    # Account for cos(lat) at Katsina (~12.3 deg N -> cos ~ 0.977)
    cos_lat = math.cos(math.radians(cy))
    pts = []
    for k in range(6):
        ang = math.radians(60 * k + 30)
        px = round(cx + (r_deg / cos_lat) * math.cos(ang), 4)
        py = round(cy + r_deg * math.sin(ang), 4)
        pts.append([px, py])
    pts.append(pts[0])
    return pts


def main() -> None:
    ledger = json.loads(LEDGER_PATH.read_text(encoding="utf-8"))
    ledger_lgas = ledger["lgas"]
    lga_by_norm = {normalize_name(l["name"]): l for l in ledger_lgas}

    # 1. Fetch Katsina ADM1 State Border
    state_feature = None
    for url in ADM1_URLS:
        try:
            print(f"Fetching ADM1 from {url} ...")
            data = fetch_json(url)
            feats = data.get("features", []) if isinstance(data, dict) else []
            for f in feats:
                props = f.get("properties", {})
                vals = " ".join(str(v) for v in props.values()).lower()
                if "katsina" in vals:
                    state_feature = {
                        "type": "Feature",
                        "properties": {"name": "Katsina State", "source": "geoBoundaries Open ADM1"},
                        "geometry": {
                            "type": f["geometry"]["type"],
                            "coordinates": round_coords(f["geometry"]["coordinates"], 4),
                        },
                    }
                    break
            if state_feature:
                print("  OK — Found real Katsina State ADM1 border!")
                break
        except Exception as exc:
            print(f"  WARN: {exc}")

    if not state_feature:
        raise RuntimeError("Could not fetch real Katsina State ADM1 border from open sources.")

    min_x, min_y, max_x, max_y = bbox_of_geom(state_feature["geometry"])
    print(f"  Katsina State BBox: [{min_x:.3f}, {min_y:.3f}] -> [{max_x:.3f}, {max_y:.3f}]")

    # 2. Fetch Nigeria ADM2 LGAs & isolate all 34 Katsina LGAs
    matched_lga_features: list[dict[str, Any]] = []
    for url in ADM2_URLS:
        try:
            print(f"Fetching ADM2 from {url} ...")
            data = fetch_json(url)
            feats = data.get("features", []) if isinstance(data, dict) else []
            candidates: dict[str, dict[str, Any]] = {}
            for f in feats:
                props = f.get("properties", {})
                geom = f.get("geometry")
                if not geom:
                    continue
                # Quick spatial check via bbox center inside Katsina State bbox
                bx0, by0, bx1, by1 = bbox_of_geom(geom)
                cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
                if not (min_x - 0.1 <= cx <= max_x + 0.1 and min_y - 0.1 <= cy <= max_y + 0.1):
                    continue
                raw_name = str(
                    props.get("shapeName")
                    or props.get("NAME_2")
                    or props.get("admin2Name")
                    or props.get("lga")
                    or props.get("name")
                    or ""
                )
                norm = normalize_name(raw_name)
                lga_meta = lga_by_norm.get(norm)
                if not lga_meta and point_in_geom(cx, cy, state_feature["geometry"]):
                    # Fallback nearest LGA centroid in ledger if spelling differs slightly
                    best = min(ledger_lgas, key=lambda l: (l["lng"] - cx) ** 2 + (l["lat"] - cy) ** 2)
                    if math.hypot(best["lng"] - cx, best["lat"] - cy) < 0.35:
                        lga_meta = best
                if lga_meta and point_in_geom(cx, cy, state_feature["geometry"]):
                    candidates[lga_meta["name"]] = {
                        "type": "Feature",
                        "properties": {
                            "name": lga_meta["name"],
                            "zone": lga_meta["zone"],
                            "wards": lga_meta["wards"],
                            "cum_38m_net_bn": lga_meta["cum_38m_net_bn"],
                            "avg_monthly_25_26_m": lga_meta["avg_monthly_25_26_m"],
                            "security_tier": lga_meta["security_tier"],
                            "projects_count": len(lga_meta["key_projects"]),
                            "source_shape_name": raw_name,
                        },
                        "geometry": {
                            "type": geom["type"],
                            "coordinates": round_coords(geom["coordinates"], 4),
                        },
                    }
            print(f"  Matched {len(candidates)}/34 Katsina LGAs from {url}")
            if len(candidates) >= 30:
                matched_lga_features = list(candidates.values())
                break
        except Exception as exc:
            print(f"  WARN: {exc}")

    # 3. Generate Orion Honeycomb Hex-Grid Matrix strictly inside Katsina State's REAL boundary!
    r_deg = 0.042  # Crisp Orion hexagon density (~450-550 glowing cells inside Katsina!)
    dx = math.sqrt(3) * r_deg / math.cos(math.radians(12.2))
    dy = 1.5 * r_deg
    hex_features: list[dict[str, Any]] = []

    row = 0
    y = min_y
    while y <= max_y:
        x_offset = (dx / 2) if (row % 2 == 1) else 0.0
        x = min_x + x_offset
        while x <= max_x:
            if point_in_geom(x, y, state_feature["geometry"]):
                # Assign containing LGA (exact polygon check first, nearest centroid fallback)
                owner = None
                for lf in matched_lga_features:
                    if point_in_geom(x, y, lf["geometry"]):
                        owner = lf["properties"]
                        break
                if owner is None:
                    best = min(ledger_lgas, key=lambda l: (l["lng"] - x) ** 2 + (l["lat"] - y) ** 2)
                    owner = {
                        "name": best["name"],
                        "zone": best["zone"],
                        "cum_38m_net_bn": best["cum_38m_net_bn"],
                        "avg_monthly_25_26_m": best["avg_monthly_25_26_m"],
                        "security_tier": best["security_tier"],
                        "projects_count": len(best["key_projects"]),
                    }
                hex_features.append({
                    "type": "Feature",
                    "properties": {
                        "lga": owner["name"],
                        "zone": owner["zone"],
                        "faac_bn": owner["cum_38m_net_bn"],
                        "monthly_m": owner["avg_monthly_25_26_m"],
                        "security_tier": owner["security_tier"],
                        "projects_count": owner["projects_count"],
                    },
                    "geometry": {
                        "type": "Polygon",
                        "coordinates": [make_hex(x, y, r_deg * 0.86)],
                    },
                })
            x += dx
        y += dy
        row += 1

    # Write lightweight GeoJSON artifacts to public/data/
    (OUT_DIR / "katsina_state_border.geojson").write_text(
        json.dumps({"type": "FeatureCollection", "features": [state_feature]}, separators=(",", ":")),
        encoding="utf-8",
    )
    (OUT_DIR / "katsina_lgas_34.geojson").write_text(
        json.dumps({"type": "FeatureCollection", "features": matched_lga_features}, separators=(",", ":")),
        encoding="utf-8",
    )
    (OUT_DIR / "katsina_hex_matrix.geojson").write_text(
        json.dumps({"type": "FeatureCollection", "features": hex_features}, separators=(",", ":")),
        encoding="utf-8",
    )

    print(
        f"OK — Generated authentic Katsina GeoJSON assets:\n"
        f"  State border: katsina_state_border.geojson\n"
        f"  LGA borders:  katsina_lgas_34.geojson ({len(matched_lga_features)} LGAs)\n"
        f"  Hex matrix:   katsina_hex_matrix.geojson ({len(hex_features)} glowing Orion hex cells)"
    )


if __name__ == "__main__":
    main()
