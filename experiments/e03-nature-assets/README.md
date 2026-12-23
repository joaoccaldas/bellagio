# E03 · Nature assets: vegetation LOD, coastal water, wet paving

**Question:** can our procedural batch workflow make reusable nature assets whose gain beats a simpler baseline at measured cost?
**Status:** objective pass and 5 interleaved rounds done 2026-10-18. Not rated by people.

```
node experiments/e03-nature-assets/run.mjs <batch-dir> <variants-dir> <three-dir> <studio-web-dir> <out-dir> 5
python3 experiments/e03-nature-assets/analyze.py <out-dir>
```

Assets come from the gaudí registry via `batch_assets.py` (receipt and GLBs in `gaudi-nexus-visual/projects/gaudi-nexus/output/nature-assets-2026-10-18/`). The harness serves the GLBs, studio three 0.186.1 and the studio variant helper read-only from one local origin. Nice (`water`) is the published page with `water.js` injected at request time; its source is unchanged. Acceptance per view: page ready, view verified, two frames 600 ms apart identical. All 26 views hashed identically in all 5 rounds.

| Suite | Result | Decision |
|---|---|---|
| grove (180 trees) | Per-tree meshes 334 draws, 4.4 ms; instanced 7 draws, 4.3 ms, 2.46 M triangles; instanced + LOD 13–19 draws, 0.54–0.69 M triangles, 2.2–2.7 ms; image change vs LOD0 6.8 / 2.2 per 255; sky share unchanged | adopt instancing + LOD |
| water (Nice) | Flat plane / tile with depth offset cover 6.8 / 7.6% of the overview frame on land; without offset z-fights; swim start loses imagery shallows | reject |
| paving | Runtime wet tweak 0 MB, glare 4.6%; wet maps +5.6 MB GPU, glare 4.3%, puddles repeat per slab and read as stains; variant package Wet frame identical to wet file | runtime tweak; puddles rejected |

Limits: Apple M5 headless Chrome only (~2.2 ms frame floor); bands fixed per camera; instances not culled individually; Esri-derived captures are for internal review only.
