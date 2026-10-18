#!/usr/bin/env python3
"""E02 data: the two terrain-data fixes E01 pointed at, from the sources the
St. George world already uses (Esri World Imagery, AWS Terrarium).

  G  context ring  - low-resolution imagery + elevation around the 35x31 km bbox
  H  canyon patch  - higher-resolution imagery + elevation near Snow Canyon only

    python3 experiments/e01-atmosphere/fetch_e02.py

Writes experiments/e01-atmosphere/data/ (gitignored: Esri imagery may not be
redistributed) and the committed source record e02-sources.json (URLs, zooms,
bytes, attribution; no imagery). Tiles are cached, so re-runs are offline.
"""
import hashlib, io, json, math, sys, urllib.request
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "tools"))
from build_geo_world import lon2x, lat2y, x2lon, y2lat, terrarium_elev  # noqa: E402

DATA = HERE / "data"
WORLD = json.loads((HERE.parents[1] / "worlds/st-george/geo/terrain.json").read_text())
INNER = WORLD["bbox"]
IMAGERY = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
ELEVATION = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
ATTRIBUTION = "Imagery: Esri World Imagery (Esri, Maxar, Earthstar Geographics, and the GIS User Community) · Elevation: AWS Terrarium (Mapzen / Linux Foundation; USGS 3DEP, SRTM et al.)"

# G: the inner grid has 128 cells; a ring cell is 4 inner cells, so the inner
# edges fall exactly on ring vertex lines (32 ring cells inside, 48 each side).
dlon, dlat = (INNER["east"] - INNER["west"]) / 32, (INNER["north"] - INNER["south"]) / 32
RING = {"west": INNER["west"] - 48 * dlon, "east": INNER["east"] + 48 * dlon,
        "south": INNER["south"] - 48 * dlat, "north": INNER["north"] + 48 * dlat}
# H: a 7 x 8 km patch around Snow Canyon, shifted toward the product camera
# (which sits 1.7 km east and 1.7 km south of the place, looking north-west).
PATCH = {"west": -113.675, "east": -113.595, "south": 37.165, "north": 37.235}

SPECS = {
    "ring": {"bbox": RING, "imageryZoom": 10, "elevationZoom": 9, "grid": 129, "maxTexture": 2048},
    "snow-canyon": {"bbox": PATCH, "imageryZoom": 15, "elevationZoom": 14, "grid": 257, "maxTexture": 2048},
}
UA = {"User-Agent": "caldas-world-builder/1.0 (E02 experiment)"}


def tile(url, cache):
    p = DATA / "tiles" / cache
    if not p.exists():
        p.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
            p.write_bytes(r.read())
    return p.read_bytes()


def mosaic(b, z, url, kind):
    x0, x1 = math.floor(lon2x(b["west"], z)), math.floor(lon2x(b["east"], z))
    y0, y1 = math.floor(lat2y(b["north"], z)), math.floor(lat2y(b["south"], z))
    img, urls, nbytes = Image.new("RGB", ((x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256)), [], 0
    for ty in range(y0, y1 + 1):
        for tx in range(x0, x1 + 1):
            u = url.format(z=z, x=tx, y=ty)
            raw = tile(u, f"{kind}/{z}/{tx}/{ty}")
            urls.append(u); nbytes += len(raw)
            img.paste(Image.open(io.BytesIO(raw)).convert("RGB"), ((tx - x0) * 256, (ty - y0) * 256))
    return img, (x0, y0), urls, nbytes


def colour_match(img, b):
    from PIL import ImageStat
    inner = Image.open(HERE.parents[1] / "worlds/st-george/geo/terrain.jpg").convert("RGB")
    fx = lambda lon: (lon - b["west"]) / (b["east"] - b["west"]) * img.width
    fy = lambda lat: (b["north"] - lat) / (b["north"] - b["south"]) * img.height
    ov = img.crop(tuple(int(round(v)) for v in (fx(INNER["west"]), fy(INNER["north"]), fx(INNER["east"]), fy(INNER["south"]))))
    so, si = ImageStat.Stat(ov), ImageStat.Stat(inner)
    gain = [si.stddev[c] / max(so.stddev[c], 1e-6) for c in range(3)]
    off = [si.mean[c] - so.mean[c] * gain[c] for c in range(3)]
    bands = [ch.point(lambda v, g=gain[c], o=off[c]: max(0, min(255, round(v * g + o)))) for c, ch in enumerate(img.split())]
    return Image.merge("RGB", bands), {"method": "per-channel mean/std transfer in sRGB, ring overlap -> inner terrain.jpg",
                                       "gain": [round(g, 3) for g in gain], "offset": [round(o, 1) for o in off]}


def build(name, s):
    b, out = s["bbox"], DATA / name
    out.mkdir(parents=True, exist_ok=True)
    zi, ze = s["imageryZoom"], s["elevationZoom"]
    img, (ix0, iy0), iurls, ibytes = mosaic(b, zi, IMAGERY, "imagery")
    crop = img.crop(tuple(int(round(v)) for v in ((lon2x(b["west"], zi) - ix0) * 256, (lat2y(b["north"], zi) - iy0) * 256,
                                                   (lon2x(b["east"], zi) - ix0) * 256, (lat2y(b["south"], zi) - iy0) * 256)))
    if max(crop.size) > s["maxTexture"]:
        k = s["maxTexture"] / max(crop.size); crop = crop.resize((round(crop.width * k), round(crop.height * k)), Image.LANCZOS)
    match = None
    if name == "ring":  # Esri's z10 mosaic is a different, warmer collection than z12:
        crop, match = colour_match(crop, b)  # match its mean/std to the inner imagery over their overlap
    crop.save(out / "terrain.jpg", quality=88, optimize=True, progressive=True)

    eimg, (ex0, ey0), eurls, ebytes = mosaic(b, ze, ELEVATION, "terrarium")
    px = eimg.load()

    def elev(lat, lon):  # bilinear on pixel centres
        fx = (lon2x(lon, ze) - ex0) * 256 - .5; fy = (lat2y(lat, ze) - ey0) * 256 - .5
        x, y = int(math.floor(fx)), int(math.floor(fy)); ax, ay = fx - x, fy - y
        g = lambda i, j: terrarium_elev(px[min(eimg.width - 1, max(0, i)), min(eimg.height - 1, max(0, j))])
        return (g(x, y) * (1 - ax) + g(x + 1, y) * ax) * (1 - ay) + (g(x, y + 1) * (1 - ax) + g(x + 1, y + 1) * ax) * ay

    n = s["grid"]
    rows = [[round(elev(b["north"] + (b["south"] - b["north"]) * gy / (n - 1), b["west"] + (b["east"] - b["west"]) * gx / (n - 1)), 2)
             for gx in range(n)] for gy in range(n)]
    flat = [h for r in rows for h in r]
    meta = {"schema": "caldas.geo-terrain/v1", "id": f"st-george-e02-{name}", "center": WORLD["center"], "bbox": b, "grid": n,
            "min_elevation_m": round(min(flat), 2), "max_elevation_m": round(max(flat), 2), "vertical_scale": 1,
            "attribution": ATTRIBUTION, "elevations": rows}
    (out / "terrain.json").write_text(json.dumps(meta, separators=(",", ":")))
    kx = 111320 * math.cos(math.radians(WORLD["center"]["lat"]))
    wm, hm = (b["east"] - b["west"]) * kx, (b["north"] - b["south"]) * 110574
    files = {f: {"bytes": (out / f).stat().st_size, "sha256": hashlib.sha256((out / f).read_bytes()).hexdigest()} for f in ("terrain.jpg", "terrain.json")}
    return {"bbox": b, "colourMatch": match, "extentKm": [round(wm / 1000, 1), round(hm / 1000, 1)],
            "imagery": {"zoom": zi, "tiles": len(iurls), "downloadBytes": ibytes, "texturePx": list(crop.size),
                        "metresPerPixel": round(wm / crop.width, 1), "urls": iurls},
            "elevation": {"zoom": ze, "tiles": len(eurls), "downloadBytes": ebytes, "grid": n,
                          "spacingM": round(wm / (n - 1), 1), "urls": eurls},
            "files": files, "addedBytes": sum(f["bytes"] for f in files.values())}


if __name__ == "__main__":
    base = {f: (HERE.parents[1] / "worlds/st-george/geo" / f).stat().st_size for f in ("terrain.jpg", "terrain.json")}
    rec = {"experiment": "E02-st-george-terrain-data", "attribution": ATTRIBUTION,
           "licenceNote": "Esri World Imagery tiles may be displayed with attribution but not redistributed; derived files stay in the gitignored data/ folder. Terrarium is open data.",
           "inner": {"bbox": INNER, "grid": WORLD["grid"], "bytes": base}, "layers": {k: build(k, s) for k, s in SPECS.items()}}
    (HERE / "e02-sources.json").write_text(json.dumps(rec, indent=1))
    for k, v in rec["layers"].items():
        print(k, v["extentKm"], v["imagery"]["texturePx"], v["imagery"]["metresPerPixel"], "m/px", v["elevation"]["spacingM"], "m grid", v["addedBytes"], "bytes")
