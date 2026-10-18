# E01 · St. George atmosphere, pinned comparison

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
