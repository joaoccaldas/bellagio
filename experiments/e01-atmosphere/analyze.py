"""Objective image descriptors for E01 captures. These are depth-cue proxies,
not realism scores: realism needs the blind review sheet.

far/near = top and bottom thirds of the frame (the pinned views look down,
so the top of the frame is farther away). Lower far/near contrast ratio means
a stronger atmospheric-perspective cue; ~1.0 means none.
    python3 analyze.py <out-dir>
"""
import json, sys, random
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter, ImageStat

out = Path(sys.argv[1])
res = json.loads((out / "results.json").read_text())


def band(img, i):
    w, h = img.size
    return img.crop((0, i * h // 3, w, (i + 1) * h // 3))


def desc(img):
    L = img.convert("L")
    S = img.convert("HSV").getchannel("S")
    d = {}
    for name, i in (("far", 0), ("near", 2)):
        st = ImageStat.Stat(band(L, i))
        d[name] = {"meanL": round(st.mean[0], 1), "rmsContrast": round(st.stddev[0] / max(st.mean[0], 1), 3),
                   "meanSat": round(ImageStat.Stat(band(S, i)).mean[0], 1)}
    # E02: detail = mean edge energy per band (FIND_EDGES on luminance), and the
    # share of the frame showing the flat B background (#b98361 within 6/255),
    # i.e. how much of the view is "edge of the world" rather than terrain.
    E = L.filter(ImageFilter.FIND_EDGES)
    for name, i in (("far", 0), ("mid", 1), ("near", 2)):
        d.setdefault(name, {})["edgeEnergy"] = round(ImageStat.Stat(band(E, i)).mean[0], 2)
    px = img.getdata()
    d["backgroundFraction"] = round(sum(1 for r, g, b in px if abs(r - 185) <= 6 and abs(g - 131) <= 6 and abs(b - 97) <= 6) / len(px), 3)
    d["farNearContrastRatio"] = round(d["far"]["rmsContrast"] / max(d["near"]["rmsContrast"], 1e-6), 3)
    return d


metrics = {}
for r in res["results"]:
    for view, v in r["views"].items():
        metrics[f'{r["variant"]}-{view}'] = desc(Image.open(out / v["file"]).convert("RGB"))
for key in list(metrics):
    var, view = key.split("-", 1)
    ref = Image.open(out / f"B-{view}.png").convert("RGB")
    diff = ImageChops.difference(Image.open(out / f"{key}.png").convert("RGB"), ref)
    metrics[key]["meanAbsDiffVsB"] = round(sum(ImageStat.Stat(diff).mean) / 3, 2)
(out / "metrics.json").write_text(json.dumps(metrics, indent=2))

# Blind pairs: B (current candidate) vs each other variant, per view, order and
# labels randomised with a recorded seed; the key is kept in a separate file.
rng = random.Random(20261018)
pairs, key = [], []
for view in ("overview", "snow_canyon"):
    for other in ("A", "C", "D", "E", "F"):
        left, right = rng.sample(["B", other], 2)
        pid = f"P{len(pairs) + 1:02d}"
        pairs.append((pid, f"{left}-{view}.png", f"{right}-{view}.png"))
        key.append({"pair": pid, "view": view, "left": left, "right": right})
rng.shuffle(pairs)
# E02 pairs (G, H vs B) are appended with their own seed, so the E01 pairs,
# their order and their ids are unchanged for anyone already rating.
have = {r["variant"] for r in res["results"]}
rng2, e02 = random.Random(20261019), []
for view in ("overview", "snow_canyon"):
    for other in [v for v in ("G", "H") if v in have]:
        left, right = rng2.sample(["B", other], 2)
        pid = f"P{len(pairs) + len(e02) + 1:02d}"
        e02.append((pid, f"{left}-{view}.png", f"{right}-{view}.png"))
        key.append({"pair": pid, "view": view, "left": left, "right": right, "experiment": "E02"})
rng2.shuffle(e02)
pairs += e02
(out / "blind-key.json").write_text(json.dumps({"seed": 20261018, "e02Seed": 20261019, "pairs": key}, indent=2))
rows = "".join(
    f'<section><h2>{p}</h2><div class="row"><figure><img src="{l}"><figcaption>Left</figcaption></figure>'
    f'<figure><img src="{r}"><figcaption>Right</figcaption></figure></div>'
    f'<p>More realistic: <label><input type="radio" name="{p}" value="L">Left</label> '
    f'<label><input type="radio" name="{p}" value="R">Right</label> '
    f'<label><input type="radio" name="{p}" value="=">No difference</label> · Depth/scale clearer: '
    f'<label><input type="radio" name="{p}d" value="L">Left</label> <label><input type="radio" name="{p}d" value="R">Right</label> '
    f'<label><input type="radio" name="{p}d" value="=">Same</label></p></section>'
    for p, l, r in pairs)
(out / "blind-review.html").write_text(
    '<!doctype html><meta charset="utf-8"><title>E01–E02 blind review</title>'
    '<style>body{font:14px system-ui;margin:16px;background:#111;color:#eee}.row{display:flex;gap:8px;flex-wrap:wrap}'
    'figure{margin:0;flex:1 1 420px}img{width:100%}section{margin-bottom:28px}</style>'
    '<h1>E01–E02 · St. George blind pairs</h1><p>Do not open blind-key.json until all pairs are rated. '
    'Rate on the same screen, full-screen browser. Answer every question, then download your ratings.</p>'
    '<p><label>Rater initials <input id="rater" maxlength="12" autocomplete="off"></label></p>'
    + rows +
    '<p><button id="save" type="button">Download ratings</button> <span id="msg"></span></p>'
    '<script>document.getElementById("save").onclick=()=>{const r=document.getElementById("rater").value.trim().replace(/[^A-Za-z0-9_-]/g,"");'
    'const q=[...new Set([...document.querySelectorAll("input[type=radio]")].map(i=>i.name))];'
    'const a=Object.fromEntries([...document.querySelectorAll("input:checked")].map(i=>[i.name,i.value]));'
    'const m=document.getElementById("msg");if(!r){m.textContent="Add your initials first.";return}'
    'const miss=q.filter(n=>!(n in a));if(miss.length){m.textContent=miss.length+" questions unanswered.";return}'
    'const b=new Blob([JSON.stringify({experiment:"E01-E02",rater:r,at:new Date().toISOString(),screen:screen.width+"x"+screen.height,answers:a},null,2)],{type:"application/json"});'
    'const l=document.createElement("a");l.href=URL.createObjectURL(b);l.download="ratings-"+r+".json";l.click();m.textContent="Saved ratings-"+r+".json";};</script>')
print(json.dumps(metrics, indent=1))
