// E03 · coastal water for geo worlds, injected into the Nice page at request time.
// W0 flat unlit plane in the median imagery sea colour (#030c15, from terrain.jpg where elevation <= 0.5 m).
// W1 water_surface_tile GLB material (lit, ripple normal map, sky reflection), opaque.
// W2 as W1 at 55% opacity, so the imagery's own sea colour and shallows show through.
// W3 as W1 without the depth offset (control: separates z-fighting from offset spill).
// The plane sits 0.5 m above the sea vertices and is masked by the terrain's depth.
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

const TILE_M = 40;   // one ripple tile per 40 m, as authored in the GLB

export async function addWater(THREE, scene, geo, variant) {
  const seaY = -geo.meta.min_elevation_m + 0.5;
  let mesh;
  if (variant === 'W0') {
    mesh = new THREE.Mesh(new THREE.PlaneGeometry(geo.width, geo.depth).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({color: new THREE.Color('#030c15'), toneMapped: false}));
  } else {
    const gltf = await new GLTFLoader().loadAsync('/glb/water_surface_tile.glb');
    let tile; gltf.scene.traverse(o => { if (o.isMesh) tile = o; });
    const m = tile.material;
    // Runtime adaptation (recorded): stretch the 40 m tile over the world and repeat its ripple map.
    for (const t of [m.normalMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(geo.width / TILE_M, geo.depth / TILE_M); t.anisotropy = 4; }
    const sky = new THREE.Color(scene.background), canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 128;
    const g = canvas.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#' + sky.clone().multiplyScalar(0.8).getHexString()); grad.addColorStop(0.5, '#' + sky.getHexString()); grad.addColorStop(1, '#2a3434');
    g.fillStyle = grad; g.fillRect(0, 0, 256, 128);
    const tex = new THREE.CanvasTexture(canvas); tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
    m.envMap = new THREE.PMREMGenerator(window.__e03renderer).fromEquirectangular(tex).texture;
    if (variant === 'W2') { m.transparent = true; m.opacity = 0.55; m.depthWrite = false; }
    mesh = new THREE.Mesh(new THREE.PlaneGeometry(geo.width, geo.depth).rotateX(-Math.PI / 2), m);
    mesh.geometry.computeTangents?.();
    window.__e03.water = {sha: 'water_surface_tile.glb', tileM: TILE_M, repeat: [geo.width / TILE_M, geo.depth / TILE_M]};
  }
  // Depth precision at 34 km is tens of metres; pull the water forward in depth so it does not z-fight the sea vertices.
  if (variant !== 'W3') mesh.material.polygonOffset = true; mesh.material.polygonOffsetFactor = -2; mesh.material.polygonOffsetUnits = -2;
  mesh.position.y = seaY; mesh.name = 'E03_WATER'; mesh.renderOrder = 1; scene.add(mesh);
  return {seaY, variant};
}
