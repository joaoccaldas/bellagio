"""E03 objective descriptors and timing summary. Proxies, not realism scores.

    python3 analyze.py <out-dir>      (reads results.json and the last round's PNGs)

grove : mean abs diff vs T1 (LOD visual cost), sky share (crown coverage proxy)
paving: mean abs diff vs P0, mean luminance, highlight share (luminance > 235)
water : mean abs diff vs B, changed share (> 12/255), land spill = changed pixels
        where B shows land (not dark-blue sea, not the flat sky background)
timing: per variant/view median-of-medians and p95 range over rounds; whether
        every round produced the same frame hash.
"""
import json, sys, statistics
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

out = Path(sys.argv[1])
res = json.loads((out / "results.json").read_text())
BASE = {"grove": "T1", "paving": "P0", "water": "B"}


def load(name):
    return Image.open(out / name).convert("RGB")


def mad(a, b):
    return round(sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3, 2)


summary = {}
for r in res["results"]:
    for view, v in r["views"].items():
        k = (r["suite"], r["variant"], view)
        s = summary.setdefault(k, {"frame": [], "p95": [], "hashes": set(), "draws": v["drawCalls"]["median"],
                                   "tris": v["triangles"]["median"], "texMB": round(v["gl"]["texBytes"] / 1e6, 2),
                                   "bufMB": round(v["gl"]["bufBytes"] / 1e6, 2), "info": v.get("info"), "file": v["file"]})
        s["frame"].append(v["frameMs"]["median"]); s["p95"].append(v["frameMs"]["p95"]); s["hashes"].add(v["sha256"])

metrics = {}
for (suite, var, view), s in summary.items():
    img, ref = load(s["file"]), load(f"{suite}-{BASE[suite]}-{view}.png")
    m = {"draws": s["draws"], "trianglesPerFrame": int(s["tris"]), "texMB": s["texMB"], "bufMB": s["bufMB"],
         "frameMedianOfMedians": round(statistics.median(s["frame"]), 2), "frameMedians": [round(x, 2) for x in s["frame"]],
         "p95Range": [round(min(s["p95"]), 2), round(max(s["p95"]), 2)], "roundsIdentical": len(s["hashes"]) == 1,
         "meanAbsDiffVsBase": mad(img, ref)}
    px, rp = list(img.getdata()), list(ref.getdata())
    if suite == "grove":
        m["skyShare"] = round(sum(1 for p in px if abs(p[0] - 191) < 8 and abs(p[1] - 212) < 8 and abs(p[2] - 230) < 8) / len(px), 4)
        info = s["info"]; m.update(lodCounts=info["lodCounts"], geometryMB=round(info["geometryBytes"] / 1e6, 2),
                                   instanceKB=round(info["instanceBytes"] / 1e3, 1), glbMB=round(sum(info["glbBytes"].values()) / 1e6, 2))
    if suite == "paving":
        L = img.convert("L"); m["meanLum"] = round(ImageStat.Stat(L).mean[0], 1)
        m["highlightShare"] = round(sum(1 for p in L.getdata() if p > 235) / len(px), 4); m["glbMB"] = round(s["info"]["glbBytes"] / 1e6, 2)
    if suite == "water":
        changed = land = 0
        for a, b in zip(px, rp):
            if sum(abs(x - y) for x, y in zip(a, b)) / 3 > 12:
                changed += 1
                sky = abs(b[0] - 169) < 6 and abs(b[1] - 206) < 6 and abs(b[2] - 216) < 6
                sea = b[2] > b[0] + 12 and sum(b) / 3 < 110
                land += not (sky or sea)
        m["changedShare"] = round(changed / len(px), 4); m["landSpillShare"] = round(land / len(px), 4)
    metrics[f"{suite}-{var}-{view}"] = m
(out / "metrics.json").write_text(json.dumps(metrics, indent=1))
for k, m in metrics.items():
    print(k, {x: m[x] for x in m if x not in ("frameMedians",)})
