# E01 · St. George atmosphere, pinned comparison (and E02 · terrain data)

E01 (atmosphere, variants A–F) is below; E02 (terrain data, variants G–H) follows it in the same harness.

**Question:** Does physically based atmosphere make the existing St. George world more convincing, and at what cost?
**Status:** objective pass and 5-round timing done 2026-10-18. Blind human rating not done yet. **Not** a realism verdict.

## Setup (reproducible)

```
git worktree add --detach <dir> 9b24923
node experiments/e01-atmosphere/run.mjs <dir> experiments/e01-atmosphere/out
node experiments/e01-atmosphere/run.mjs <dir> <timing-dir> 5   # interleaved timing rounds
python3 experiments/e01-atmosphere/analyze.py experiments/e01-atmosphere/out
```

- Same geometry, imagery (30 m/px Esri, 129² elevation grid ≈ 275 m spacing), cameras and viewport (1440×900 @1x).
- Views: the product's own `overview` and `snow_canyon` places, each clicked and then held for 4 s.
- Machine: Apple M5, ANGLE Metal, Chrome 155 headless, vsync off.
- A capture counts only if real terrain was reported, the place was current and two frames 600 ms apart hashed identically. All 12 passed. A's place is unverified because `main` does not set `data-place`.
- C–F are injected at request time from `atmosphere.js`. Published world source is unchanged.

| Variant | What changes |
|---|---|
| A | `main` 9b24923: lit `MeshStandardMaterial` on satellite imagery, `FogExp2` 4e-5 |
| B | branch candidate: unlit map-mode imagery, `FogExp2` 8e-6 |
| C | B + uniform Beer–Lambert, Koschmieder V = 120 km (β = 3.26e-5 m⁻¹), existing colour |
| D | B + height-dependent Beer–Lambert, β(datum) as C, scale height H = 1.2 km |
| E | D + clear-sky airlight (#aebdcc) used for haze and horizon |
| F | B + terrain edge dissolving over the outer 12% into its own mean border colour (#7e735b), which also becomes the horizon |

## Results

| | far/near contrast (overview) | mean abs diff vs B (overview / canyon, 0–255) | draw calls (overview / canyon) |
|---|---|---|---|
| A | 0.026 / 0.052: terrain nearly invisible | 16.3 / 23.6 | 36 / 4 |
| B | 0.098 / 0.158 | 0 / 0 | 36 / 4 |
| C | 0.017 / 0.054: over-hazed | 12.1 / 3.1 | 36 / 4 |
| D | 0.110 / 0.160 | **0.6 / 1.5** | 36 / 4 |
| E | 0.163 / 0.201 (mostly colour) | 27.1 / 7.3 | 36 / 4 |
| F | ratio 0.49 vs B 0.62 (edge, not haze) | 14.7 / 2.7 | 36 / 4 |

**Timing (`out/timing-5-rounds.json`).** A–E were run in 5 rounds, each in a fresh seeded order, with 285 frames per view per round.
- Median-of-medians frame time: 1.8–2.3 ms (overview) and 1.2–2.3 ms (canyon). The ranges overlap.
- p95 is 2.7–3.0 ms for every variant.

**Atmosphere cost cannot be measured at this resolution on an M5.** Draw calls are identical by construction. The first single run (0.3–6.3 ms medians, p95 up to 34 ms) was dominated by run order, so it is superseded.

**Reproducibility.** Every view hashed identically in all 5 rounds and in the separate final run.

## Findings

1. **The largest defect on `main` was its own fog.** `FogExp2` 4e-5 at roughly 37 km leaves about 11% of the surface visible (exp(−(4e-5·37000)²)). The overview is flat orange: its far-band contrast is 0.026, against 0.098 in B. B already fixes this.
2. **Uniform haze is physically wrong for aerial cameras.** C repeats A's failure, because a 37 km ray at ground-level extinction gives τ ≈ 1.2.
3. **Physically correct height haze is almost invisible from these views.** D differs from B by 0.6/255. From 26 km up, the line of sight crosses only a thin aerosol layer. This is a valid negative result: at these camera heights, a better atmosphere model does not change the image.
4. **E is an art-direction choice, not a physics gain.** Its difference is the airlight and horizon colour. Only blind rating can say whether it is preferred.
5. **Close views are limited by source data, not atmosphere.** In `snow_canyon` the near band is softer than the far ridges (ratio > 1 in every variant). That is the expected result of 30 m/px imagery and 275 m elevation spacing seen from about 2 km.
6. **The overview's most visible artificial cue is the world edge:** a floating slab against a flat background. No atmosphere variant addresses it.
7. **F softens the slab without new geometry or draw calls, but does not remove it.** The terrain still reads as a tilted trapezoid. The border-derived horizon (#7e735b) is coherent with the imagery but drabber than the warm orange. This is a taste question for the blind pairs, not a physics question.

## Implications

- Do not build a general atmosphere system for the geo worlds now. Keep `atmosphere.js` as an experiment until a low or horizon-level view exists where it can matter.
- Higher-leverage candidates for the next comparison:
  - higher-resolution imagery and elevation near places (tiled / LOD)
  - an edge treatment: F tests the cheapest one; a wider context ring of low-resolution imagery would remove the trapezoid outright
- Prior art for both: CesiumJS 3D Tiles and its sky atmosphere.
- Remaining before any adoption decision:
  - blind review (`out/blind-review.html`, key in `out/blind-key.json`) by at least 3 raters who did not build it
  - a mobile device

---

# E02 · St. George terrain data: context ring and canyon detail

**Question:** E01 found that the visible defects are data, not atmosphere: the floating-slab world edge and 30 m/px imagery in close views. Do the two data-side fixes remove them, and at what cost?
**Status:** objective pass and 5-round timing done 2026-10-18. Blind human rating not done yet: pairs P11–P14 have been added to the same sheet.

## Setup (reproducible)

```
python3 experiments/e01-atmosphere/fetch_e02.py                 # tiles cached in data/ (gitignored)
node experiments/e01-atmosphere/run.mjs <dir> experiments/e01-atmosphere/out          # A–H final captures
E01_VARIANTS=B,G,H node experiments/e01-atmosphere/run.mjs <dir> <timing-dir> 5       # interleaved timing
python3 experiments/e01-atmosphere/analyze.py experiments/e01-atmosphere/out
```

- Same machine, viewport, views and acceptance rule as E01: real terrain reported, place verified, and two frames 600 ms apart hashing identically.
- Each fix is tested alone against B, with B's fog and colours untouched.
- G and H are injected by `run.mjs` (`terrain-data.js`, after the published terrain loads); published world source is unchanged.
- Sources are the world's own: Esri World Imagery and AWS Terrarium.
  - `e02-sources.json` (committed) records every tile URL, zoom, download byte count, output size and sha256.
  - Derived imagery stays in the gitignored `data/` folder, because Esri tiles may be displayed with attribution but not redistributed.
  - Attribution: Esri, Maxar, Earthstar Geographics and the GIS User Community; Terrarium (Mapzen; USGS 3DEP, SRTM et al.).

| Variant | What changes | Data |
|---|---|---|
| G | B + a low-resolution context ring around the 35×31 km bbox | 142×124 km; imagery z10 (30 tiles, 1165×1023 px = 122 m/px); elevation z9 (9 tiles) on a 129² grid (1.1 km) |
| H | B + a high-resolution patch near Snow Canyon only | 7.1×7.7 km; imagery z15 (72 tiles, 1864×2048 px = 3.8 m/px, 8× finer); elevation z14 (25 tiles) on a 257² grid (28 m, 10× finer) |

**Implementation choices (the first cut was wrong; these are the second):**
- **G seam.** The ring is a hole-shaped mesh. Its grid lines are the ring's 1.1 km lines plus every inner grid line across the inner span, so the seam vertices are the inner edge vertices and the seam is watertight.
  - A first version used a uniform 1.1 km grid lowered under the inner tile. It showed a jagged step of up to hundreds of metres along the mountainous north edge.
  - Esri's z10 mosaic comes from a warmer imagery collection than z12. The ring is therefore colour-matched offline to the inner imagery over their overlap (per-channel mean/std transfer; red offset −42/255, recorded in `e02-sources.json`). Without that, the seam reads as a tone break.
- **H blend.** Over the outer 15% of the patch, heights and opacity blend into the inner terrain. Inside that band, the inner terrain is discarded so its coarser surface cannot poke through.

## Results (`out/results.json`, `out/metrics.json`, `out/e02-contact-sheet.jpg`)

| | overview: background share of frame | canyon edge energy far / mid / near | canyon far/near contrast ratio | mean abs diff vs B (overview / canyon) | draw calls (overview / canyon) |
|---|---|---|---|---|---|
| B | 0.439 | 10.9 / 2.1 / 1.7 | 1.69 | 0 / 0 | 36 / 4 |
| F (E01 edge dissolve) | 0.001* | n/a | n/a | 14.7 / 2.7 | 36 / 4 |
| G | **0.001** | 14.3 / 2.1 / 1.7 | 1.97 | 17.9 / 3.3 | 37 / 5 |
| H | 0.439 | **16.4 / 15.2 / 11.6** | **1.03** | 0.1 / 13.5 | 37 / 5 |

\*F changes the background colour itself, so its share is not comparable. It removes the flat colour, not the trapezoid.

**Cost, measured in the page:**
- Texture bytes: from WebGL `texStorage2D`, including the mip chain.
- Buffer bytes: from `bufferData`.
- Download: the added files.

| | added download | GPU texture | GPU buffers | frame median-of-medians (overview / canyon) | p95 range |
|---|---|---|---|---|---|
| B | (inner: 554 KB) | 6.35 MB | 0.83 MB | 2.0 / 2.2 ms | 2.7–3.4 ms |
| G | +484 KB (+87%) | +6.35 MB (×2) | +2.03 MB | 2.2 / 2.2 ms | 2.8–4.7 ms |
| H | +1.97 MB (+356%) | +20.4 MB (×4.2) | +4.74 MB | 2.4 / 2.4 ms | 2.7–3.5 ms |

**Timing (`out/timing-e02-5-rounds.json`).**
- 5 rounds in seeded interleaved order, 285 frames per view per round.
- H's median frame time is 0.1–0.4 ms above B, inside the round-to-round spread that E01 already showed (B alone ranges 0.4–2.3 ms). On an M5 neither fix has a measurable frame cost.
- Real cost is bytes and memory, and that needs a mobile device to judge.

**Reproducibility.**
- All 12 E01 captures (A–F) re-ran to the same sha256 as before.
- G and H hashed identically in all 5 timing rounds and in the final run.
- Every view was verified and settled.

## Findings

1. **G removes the floating slab outright.**
   - The flat background share of the overview drops from 44% to 0.1%, and the ring's own outer edge is outside both views.
   - The trapezoid's outline is gone; what remains is a softness boundary where 30 m/px meets 122 m/px. That boundary is visible if you look for it, but it is not an edge of the world.
   - In the canyon view, the 8% band of flat horizon becomes distant terrain.
   - The far/near ratio rises in the overview (0.62 → 1.62) only because textured terrain replaces flat colour at the top of the frame. It is not lost depth.
2. **H removes the "near band is softer than far ridges" defect in the canyon view.**
   - Near and mid edge energy rise about 7×, and the far/near contrast ratio goes from 1.69 to 1.03.
   - Streets, lots, washes and rock fins are legible from the product camera.
   - It is the largest single change to a close view in E01–E02.
   - It is invisible in the overview (0.1/255).
3. **H exposes problems in the higher-zoom source data:**
   - Esri's z15 imagery over Snow Canyon contains thin cloud. It shows as milky patches in the mid-ground, and choosing a capture date is not possible with this source.
   - The world's overlays (illustrative route line, place markers) sample the coarse terrain. Where the finer surface is higher, they are buried, as the route line is in H's canyon view.
   - Any adoption must share one sampler between the mesh and the overlays, as `geo-terrain.js` already does for the coarse tile.
4. **G needs colour matching and seam work to look right.** That is product work, not a free data swap:
   - The naive ring showed a tone break and a jagged seam.
   - The watertight seam assumes the desktop inner mesh (128 segments). Coarse devices use 96 and would need their own seam.
5. **Side finding, not fixed (published source).** The inner mesh is centred on its bbox centre (37.14, −113.52), but `toWorld` places overlays relative to `geo.json` `center` (37.13, −113.53).
   - So every marker, route point and place camera target sits about 0.89 km east and 1.11 km north (1.4 km) of its true position on the imagery.
   - Their heights are still sampled at the true position, so they can float or sink.
   - This comes from reading `world-runtime/geo-terrain.js` and checking the arithmetic. It was not separately measured on screen.

## Recommendation

- **G: adopt** as the edge treatment for geo worlds, in preference to F. It fixes the defect F only softened, for +1 draw call, +484 KB, and +6 MB texture memory. Productise it as part of the terrain loader, not by keeping `terrain-data.js`:
  - offline colour match
  - watertight seam per segment count
  - ring extent chosen from the camera's maximum view distance
- **H: adopt the direction, not this implementation.** The gain is large and real, but a fixed hand-placed patch costs ~2 MB and 20 MB of GPU texture per place. Before building:
  - fix the overlay sampler and the 1.4 km registration offset first, since they matter more once detail is sharp;
  - then either bake one lazily loaded patch per place (6 places ≈ 12 MB download, only one resident at a time) or adopt tiled LOD (CesiumJS / 3D Tiles style);
  - screen candidate imagery for cloud.
- **Neither is final until the blind pairs P11–P14 are rated** by at least 3 raters who did not build it (`out/blind-review.html`; the E01 pairs P01–P10 are unchanged, and the key is in `out/blind-key.json`), and checked on a mobile device for memory.
- Release-gate completion for E02 is 100%. Epistemic confidence is moderate:
  - the objective deltas are large and reproducible;
  - realism preference is untested by people.
