// E02 experiment only: the two terrain-data fixes E01 pointed at, injected by
// run.mjs after the published terrain has loaded. Data comes from fetch_e02.py
// (gitignored data/ folder). Not imported by any published world.
//
// Both layers are placed in the inner mesh's own frame: loadGeoTerrain centres
// GEO_TERRAIN on its bbox centre, so these do too (not on meta.center).
import { terrainSampler } from '../../world-runtime/geo-terrain.js';

const DATA = '../../experiments/e01-atmosphere/data/';

async function load(THREE, name) {
  const meta = await fetch(DATA + name + '/terrain.json').then(r => { if (!r.ok) throw new Error(name + ' terrain.json ' + r.status); return r.json(); });
  const tex = await new THREE.TextureLoader().loadAsync(DATA + name + '/terrain.jpg');
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { meta, tex };
}

function frame(inner) {
  const b = inner.bbox, kx = 111320 * Math.cos(inner.center.lat * Math.PI / 180);
  const cLon = (b.west + b.east) / 2, cLat = (b.south + b.north) / 2;
  return { x: lon => (lon - cLon) * kx, z: lat => -(lat - cLat) * 110574, kx };
}

// Builds a plane over bbox b in the inner frame; heightFor(lat, lon, u, v) in metres above the inner datum.
function plane(THREE, inner, b, segments, heightFor) {
  const f = frame(inner);
  const g = new THREE.PlaneGeometry((b.east - b.west) * f.kx, (b.north - b.south) * 110574, segments, segments);
  g.rotateX(-Math.PI / 2);
  g.translate(f.x((b.west + b.east) / 2), 0, f.z((b.south + b.north) / 2));
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    p.setY(i, heightFor(b.south + v * (b.north - b.south), b.west + u * (b.east - b.west), u, v));
  }
  g.computeVertexNormals();
  return g;
}

const inside = (b, lat, lon, eps = 1e-9) => lat >= b.south - eps && lat <= b.north + eps && lon >= b.west - eps && lon <= b.east + eps;
const rectUv = (outer, b) => [(b.west - outer.west) / (outer.east - outer.west), (b.south - outer.south) / (outer.north - outer.south),
  (b.east - outer.west) / (outer.east - outer.west), (b.north - outer.south) / (outer.north - outer.south)];
const discardInside = (r) => `if ( vMapUv.x > ${r[0].toFixed(6)} && vMapUv.x < ${r[2].toFixed(6)} && vMapUv.y > ${r[1].toFixed(6)} && vMapUv.y < ${r[3].toFixed(6)} ) discard;`;
const addFragment = (mat, code) => {
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `${code}\n#include <map_fragment>`); };
  mat.needsUpdate = true;
};

// G: low-resolution context ring. A hole-shaped mesh: its grid lines are the
// ring's 1.1 km lines plus, across the inner span, every inner grid line, so
// the seam vertices are the inner edge vertices (same sampler, same heights)
// and the seam is watertight. Cells inside the inner bbox are not emitted.
// Assumes the desktop inner mesh (128 segments); coarse devices use 96.
export async function contextRing(THREE, scene, geo) {
  const { meta, tex } = await load(THREE, 'ring');
  const inner = geo.meta, ib = inner.bbox, rb = meta.bbox, ringAt = terrainSampler(meta), lift = meta.min_elevation_m - inner.min_elevation_m;
  const lines = (lo, hi, ilo, ihi, n, ni) => [...new Set([...Array(n).keys()].map(i => lo + (hi - lo) * i / (n - 1))
    .concat([...Array(ni).keys()].map(i => ilo + (ihi - ilo) * i / (ni - 1))).map(x => +x.toFixed(9)))].sort((a, b) => a - b);
  const lons = lines(rb.west, rb.east, ib.west, ib.east, meta.grid, inner.grid), lats = lines(rb.south, rb.north, ib.south, ib.north, meta.grid, inner.grid);
  const f = frame(inner), pos = [], uvs = [], idx = [];
  for (const lat of lats) for (const lon of lons) {
    pos.push(f.x(lon), inside(ib, lat, lon, 1e-7) ? geo.heightAt(lat, lon) : ringAt(lat, lon) + lift, f.z(lat));
    uvs.push((lon - rb.west) / (rb.east - rb.west), (lat - rb.south) / (rb.north - rb.south));
  }
  const W = lons.length;
  for (let j = 0; j < lats.length - 1; j++) for (let i = 0; i < W - 1; i++) {
    if (inside(ib, (lats[j] + lats[j + 1]) / 2, (lons[i] + lons[i + 1]) / 2)) continue;
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); mesh.name = 'E02_CONTEXT_RING'; scene.add(mesh);
  return { layer: 'G', triangles: idx.length / 3, vertices: W * lats.length, texturePx: [tex.image.width, tex.image.height] };
}

// H: higher-resolution patch near Snow Canyon. Over the outer 15% of the patch
// its heights and opacity blend into the inner terrain; inside that band the
// inner terrain is discarded so its coarser surface cannot poke through.
export async function canyonPatch(THREE, scene, geo, band = 0.15) {
  const { meta, tex } = await load(THREE, 'snow-canyon');
  const inner = geo.meta, pb = meta.bbox, hiAt = terrainSampler(meta), lift = meta.min_elevation_m - inner.min_elevation_m;
  const smooth = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const weight = (u, v) => smooth(0, band, Math.min(u, 1 - u, v, 1 - v));
  const g = plane(THREE, inner, pb, meta.grid - 1, (lat, lon, u, v) => {
    const lo = geo.heightAt(lat, lon); return lo + weight(u, v) * (hiAt(lat, lon) + lift - lo) + 1;
  });
  const uv = g.attributes.uv, rgba = new Float32Array(uv.count * 4);
  for (let i = 0; i < uv.count; i++) { rgba.set([1, 1, 1, weight(uv.getX(i), uv.getY(i))], i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, vertexColors: true, transparent: true,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'E02_SNOW_CANYON_PATCH'; mesh.renderOrder = 1; scene.add(mesh);
  const r = rectUv(inner.bbox, pb), du = (r[2] - r[0]) * (band + 0.005), dv = (r[3] - r[1]) * (band + 0.005);
  addFragment(geo.mesh.material, discardInside([r[0] + du, r[1] + dv, r[2] - du, r[3] - dv]));
  return { layer: 'H', triangles: g.index.count / 3, texturePx: [tex.image.width, tex.image.height] };
}
