/**
 * @file main.js
 * @governance ond.ai · Spatial Division · Bellagio & Las Vegas Strip Digital Twin Entrypoint
 * @purpose Orchestrates WebGL/AgX rendering, dual-lightmap asset loading, time-of-day atmosphere,
 *          UI panels, KONA portable rooms, and the Biometric Memory Universe controller.
 * @line_budget < 500 LOC (enforced by scripts/validate_governance.py)
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { Fountains, SHOWS } from './fountains.js';
import { makePlaces, INFO } from './places.js';
import { saveCanvasView } from '../../world-runtime/places.js';
import { bakedMaterial, roomGlass, cityMaterial, chihuly, WATER_SHADER, makeGradeShader } from './materials.js';
import { createNavigationController } from './navigation.js';
import { createPenthouseVaultController } from './penthouse-vault.js';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
const A = window.__BELLAGIO_ASSETS || 'assets/', W = (x, y, z) => new THREE.Vector3(x, z, -y);

let PLACES = [];
const BELLAGIO_ROOM_NAMES = [
  'Main lobby', 'Fiori di Como', 'Conservatory & Botanical Gardens', 'Lift foyer',
  'Lake Como salon', 'Dining room', 'Rat Pack bar', 'Glass gallery',
  'Spa & indoor pool', 'Library', 'Desert Moon bedroom', 'Master bath',
  'Dressing room', 'Rotunda', 'Roof terrace', 'Belvedere (lantern)',
];
const PORTABLE_ROOMS = [
  { semanticId: 'room:konam:nor3-winter', label: 'NOR // 3 · KONA WINTER', role: 'Engineering benchmark', href: 'kona-rooms/index.html?reviewRoom=nor3-winter' },
  { semanticId: 'room:konam:beast-cave', label: 'Beast Cave', role: 'Athlete experience', href: 'kona-rooms/index.html?reviewRoom=beast-cave' },
  { semanticId: 'room:konam:breitling-kona', label: 'Breitling × KONA · Finish-Line Atelier', role: 'Hero product benchmark', href: 'kona-rooms/index.html?reviewRoom=breitling-kona' },
  { semanticId: 'room:konam:norseman-training', label: 'Fjord to Summit · Norseman training', role: 'Event training room', href: 'kona-rooms/index.html?reviewRoom=norseman-training' },
  { semanticId: 'room:konam:decision-room', label: 'The Decision Room · Finance', role: 'Planning review room', href: 'kona-rooms/index.html?reviewRoom=decision-room' },
];

const S = { tod: 0.72, night: 0, quality: coarse ? 'balanced' : 'high', mode: 'orbit', walkY: 0, busy: false, exposure: 1.0, bloom: 0.55, showInfo: true, sound: false };
try { Object.assign(S, JSON.parse(localStorage.getItem('bellagio.settings') || '{}')); } catch (_) {}
const save = () => { try { localStorage.setItem('bellagio.settings', JSON.stringify({ tod: S.tod, quality: S.quality, exposure: S.exposure, bloom: S.bloom })); } catch (_) {} };

const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, powerPreference: 'high-performance', logarithmicDepthBuffer: false });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.AgXToneMapping;
renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.08, 12000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.07; controls.zoomToCursor = true;
controls.maxDistance = 9000; controls.minDistance = 0.5; controls.maxPolarAngle = Math.PI * 0.495;

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: coarse ? 0 : 2 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.6, 0.92);
composer.addPass(bloom);
const grade = new ShaderPass(makeGradeShader(coarse));
composer.addPass(grade);
composer.addPass(new OutputPass());

function resize() {
  const cap = coarse ? (S.quality === 'ultra' ? 1.35 : S.quality === 'high' ? 1.2 : 1.0) : (S.quality === 'high' ? 1.75 : S.quality === 'ultra' ? 2 : 1.25);
  const pr = Math.min(devicePixelRatio, cap);
  renderer.setPixelRatio(pr); composer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight, false); composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  grade.uniforms.uRes.value.set(innerWidth * pr, innerHeight * pr);
}
let resizeRAF = 0;
addEventListener('resize', () => { cancelAnimationFrame(resizeRAF); resizeRAF = requestAnimationFrame(resize); }, { passive: true });
if (window.visualViewport) visualViewport.addEventListener('resize', () => { cancelAnimationFrame(resizeRAF); resizeRAF = requestAnimationFrame(resize); }, { passive: true });

// Sky, stars, and Spring Mountains ring
const sky = new Sky(); sky.scale.setScalar(9000); scene.add(sky);
const su = sky.material.uniforms;
su.turbidity.value = 3.2; su.rayleigh.value = 1.1; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.82;
const sunDir = new THREE.Vector3();
const sunLight = new THREE.DirectionalLight(0xfff1e0, 3.2); scene.add(sunLight, sunLight.target);
const hemi = new THREE.HemisphereLight(0xbfd6ff, 0x6b5a45, 0.6); scene.add(hemi);
const stars = (() => {
  const n = 2500, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random(), v = Math.random() * 0.9 + 0.1, th = u * 6.283, ph = Math.acos(v);
    p.set([Math.sin(ph) * Math.cos(th) * 8000, Math.cos(ph) * 8000, Math.sin(ph) * Math.sin(th) * 8000], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }));
})();
scene.add(stars);

const mountains = (() => {
  const seg = 256, g = new THREE.CylinderGeometry(7000, 7000, 1, seg, 1, true);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), top = pos.getY(i) > 0, a = Math.atan2(z, x);
    const west = Math.max(0, Math.cos(a - Math.PI)) ** 1.5;
    const hgt = 90 + 520 * west + 140 * Math.abs(Math.sin(a * 7.3)) * (0.4 + west) + 60 * Math.sin(a * 23.1) ** 2;
    pos.setY(i, top ? hgt : -20);
  }
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x8a8378, fog: false, side: THREE.BackSide, transparent: true, opacity: 0.85 }));
})();
scene.add(mountains);
scene.fog = new THREE.FogExp2(0xb9c6d6, 0.000014);

const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const texLoader = new THREE.TextureLoader();
const hdrLoader = new HDRLoader();
const pmrem = new THREE.PMREMGenerator(renderer);
let manifest, lm = {}, env = {}, fountains, lake, lakeRefl, vaultController = null;
const collide = [], floors = [], walls = [], dyn = {}, pick = [], bakedMats = [];
const progress = (p) => { $('#bar').style.width = (p * 100).toFixed(0) + '%'; };

function showCaption(place) {
  const el = $('#caption');
  el.innerHTML = `<b>${place.name}</b><span>${place.note || ''}</span>${place.evidence ? `<em class="ev ev-${place.evidence[0]}">${place.evidence}</em>` : ''}`;
  el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 6500);
}

const nav = createNavigationController({
  camera, controls, canvas, S, W, floors, walls,
  getManifest: () => manifest,
  getDyn: () => dyn,
  getFountains: () => fountains,
  getVaultController: () => vaultController,
  applyTime,
  showCaption,
});

addEventListener('keydown', (e) => {
  nav.walk.keys[e.code] = true;
  if (e.code === 'KeyF' && fountains) fountains.play(Object.keys(SHOWS)[Math.floor(Math.random() * 3)]);
});
addEventListener('keyup', (e) => { nav.walk.keys[e.code] = false; });

function addSolid(o, { floor = false, wall = false } = {}) {
  collide.push(o); if (floor) floors.push(o); if (wall) walls.push(o);
}

function dressCity(root) {
  const file = { wide: 'city_wide.jpg', valley: 'city_valley.jpg', strip: 'city_strip.jpg', luxor: 'luxor_sat.jpg' };
  root.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.name, ud = o.userData || {};
    o.frustumCulled = true;
    if (ud.beam) {
      o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(...(ud.emit || [0.9, 0.95, 1])), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
      (dyn.beams = dyn.beams || []).push(o);
    } else if (ud.emit) {
      const c = new THREE.Color(...ud.emit);
      o.material = new THREE.MeshBasicMaterial({ color: c });
      o.userData.baseStrength = ud.strength || 20; o.userData.dynKind = ud.dyn; o.userData.emitColor = c;
      (dyn.emit = dyn.emit || []).push(o);
    } else if (ud.ground === 'plain') {
      o.material = new THREE.MeshStandardMaterial({ color: 0x8d7b64, roughness: 0.96, metalness: 0 });
      addSolid(o, { floor: true });
    } else if (ud.ground) {
      const key = ud.ground;
      o.material = key === 'luxor' ? new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
      if (key === 'luxor') (dyn.satellite = dyn.satellite || []).push(o);
      texLoader.load(A + file[key], (t) => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; o.material.map = t; o.material.needsUpdate = true; });
      addSolid(o, { floor: true });
    } else if (n.startsWith('CITY_') || n === 'eiffel') {
      o.material = cityMaterial(ud.city || (n === 'eiffel' ? 'steel' : 'block'));
      addSolid(o, { floor: true, wall: true });
    } else if (ud.mat === 'luxor_glass' || n.includes('pyramid')) {
      o.material = new THREE.MeshPhysicalMaterial({ color: 0x10141a, roughness: 0.16, metalness: 0.1, ior: 1.5, clearcoat: 0.25, clearcoatRoughness: 0.12, envMapIntensity: 0.65, side: THREE.DoubleSide });
      addSolid(o, { floor: true, wall: true });
    } else if (n.startsWith('LUXOR_')) {
      if (o.material) {
        o.material = o.material.clone();
        o.material.color.set(n.includes('sphinx') ? 0xb69a70 : n.includes('obelisk') ? 0xc2ae8d : n.includes('apex') ? 0xa98d57 : 0x9c9891);
        o.material.envMapIntensity = 0.55; o.material.roughness = n.includes('apex') ? 0.35 : 0.78;
      }
      addSolid(o, { floor: true, wall: true });
    }
  });
  scene.add(root);
}

function build(root, cityRoot) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.name, ud = o.userData || {};
    o.matrixAutoUpdate = false; o.updateMatrix();
    if (ud.baked) {
      o.material = bakedMaterial(ud.baked, lm, bakedMats);
      addSolid(o, { floor: true, wall: true }); pick.push(o);
    } else if (n.startsWith('GLASS_tower') || n.startsWith('GLASS_spa') || n.startsWith('GLASS_village')) {
      o.material = roomGlass(n.startsWith('GLASS_village')); pick.push(o);
    } else if (n.startsWith('WATER_lake')) {
      lake = o;
    } else if (n.startsWith('WATER')) {
      o.material = new THREE.MeshStandardMaterial({ color: 0x1a6f86, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.85 });
    } else if (n.startsWith('GLASS_chihuly')) {
      o.material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, transmission: 0, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide });
      o.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = vColor.rgb * 1.6;'); };
    } else if (n.startsWith('GLASS')) {
      o.material = new THREE.MeshPhysicalMaterial({ color: 0xe8f2f2, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
    } else if (ud.beam) {
      o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(...ud.emit), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      (dyn.beams = dyn.beams || []).push(o);
    } else if (ud.emit) {
      const c = new THREE.Color(...ud.emit);
      o.material = new THREE.MeshBasicMaterial({ color: c });
      o.userData.baseStrength = ud.strength; o.userData.dynKind = ud.dyn; o.userData.emitColor = c;
      (dyn.emit = dyn.emit || []).push(o);
    } else if (n.startsWith('DYN_lift')) {
      o.matrixAutoUpdate = true; (dyn.lift = dyn.lift || []).push(o);
    } else if (n.startsWith('TREE_')) {
      o.visible = false;
    } else if (o.material) {
      o.material.envMapIntensity = 1.0;
    }
  });
  scene.add(root);

  if (lake) {
    const pa = lake.geometry.attributes.position, ix = lake.geometry.index;
    lake.updateMatrixWorld();
    const flat = new THREE.BufferGeometry(), fp = new Float32Array(pa.count * 3), v = new THREE.Vector3();
    let ly = 0;
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(lake.matrixWorld); fp.set([v.x, -v.z, 0], i * 3); ly = v.y; }
    flat.setAttribute('position', new THREE.BufferAttribute(fp, 3)); if (ix) flat.setIndex(ix);
    const pr = S.quality === 'high' ? 0.5 : 0.33;
    lakeRefl = new Reflector(flat, { clipBias: 0.003, textureWidth: innerWidth * pr, textureHeight: innerHeight * pr, color: 0x9fb8b4, shader: WATER_SHADER });
    lakeRefl.rotation.x = -Math.PI / 2; lakeRefl.position.y = ly;
    lakeRefl.material.uniforms.uDeep = { value: new THREE.Color(0x0a3b38) };
    scene.add(lakeRefl); lake.visible = false;
  }

  const protos = {}, byKind = {};
  root.traverse((o) => { if (o.isMesh && o.name.startsWith('TREE_')) protos[o.name.slice(5)] = o; });
  for (const t of manifest.trees) (byKind[t.k] = byKind[t.k] || []).push(t);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  for (const [k, list] of Object.entries(byKind)) {
    const p = protos[k]; if (!p) continue;
    const im = new THREE.InstancedMesh(p.geometry, p.material, list.length);
    list.forEach((t, i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.r); sc.setScalar(t.s); m4.compose(W(t.x, t.y, 0), q, sc); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; scene.add(im);
  }
  if (manifest.chihuly_pieces) scene.add(chihuly(manifest.chihuly_pieces, W));
  let folded = false;
  root.traverse((o) => { if (o.name.startsWith('LUXOR_') || o.name.startsWith('CITY_')) folded = true; });
  if (cityRoot && !folded) dressCity(cityRoot);
  for (const o of collide) if (!o.geometry.boundsTree) o.geometry.computeBoundsTree();
  fountains = new Fountains(scene, manifest.nozzles, manifest.lake_level + 0.05, W);
  fountains.play('Grand finale');
  for (const o of dyn.lift || []) o.userData.rest = o.position.clone();

  vaultController = createPenthouseVaultController({
    scene, manifest, texLoader, W,
    goPlaceByName: (name) => {
      const p = PLACES.find((q) => q.name && q.name.toLowerCase() === String(name).toLowerCase() && q.pos);
      if (p) nav.go(p, 1.4);
    },
    flyToPosLook: (pos, look, dur) => nav.flyTo(pos, look, dur),
    showCaption,
  });

  applyTime(true);
  $('#loading').classList.add('done');
  window.__survey = () => ({ x: camera.position.x, y: -camera.position.z, z: camera.position.y, tx: controls.target.x, ty: -controls.target.z });
  window.__enterWalk = () => { nav.setMode('walk'); nav.syncWalkFromCamera(); return window.__survey(); };
  window.__goPlace = (name) => {
    const p = PLACES.find((q) => q.name && q.name.toLowerCase() === String(name).toLowerCase() && q.pos);
    if (p) nav.go(p, 0.4);
    return !!p;
  };
  const asked = decodeURIComponent((location.hash || '').slice(1)) || document.body.dataset.initialPlace || '';
  const hit = asked && PLACES.find((q) => q.name && q.name.toLowerCase() === asked.toLowerCase() && q.pos);
  nav.go(hit || PLACES[0], hit ? 0.05 : 0);
}

let wasIn = null;
function applyTime() {
  const t = S.tod, el = Math.sin((t - 0.25) * Math.PI * 2) * 72, az = 90 + (t - 0.25) * 360;
  const phi = THREE.MathUtils.degToRad(90 - el), th = THREE.MathUtils.degToRad(az);
  sunDir.set(Math.sin(th) * Math.sin(phi), Math.cos(phi), -Math.cos(th) * Math.sin(phi));
  su.sunPosition.value.copy(sunDir);
  const day = clamp((el + 4) / 14);
  S.night = 1 - day;
  sunLight.position.copy(sunDir).multiplyScalar(500); sunLight.intensity = 3.2 * day;
  sunLight.color.setHSL(0.09, 0.6, 0.6 + 0.3 * clamp(el / 40));
  hemi.intensity = 0.15 + 0.55 * day;
  sky.visible = day > 0.02;
  stars.material.opacity = clamp((S.night - 0.5) * 2) * 0.9;
  scene.background = new THREE.Color().setRGB(0.008, 0.01, 0.022).lerp(new THREE.Color(0.55, 0.65, 0.8), day * 0.0);
  scene.fog.color.setRGB(lerp(0.025, 0.72, day), lerp(0.03, 0.78, day), lerp(0.055, 0.86, day));
  mountains.material.color.setRGB(lerp(0.04, 0.54, day), lerp(0.035, 0.5, day), lerp(0.05, 0.47, day));
  scene.environment = S.night > 0.5 ? (env.night || null) : (env.day || null);
  renderer.toneMappingExposure = S.exposure * lerp(1.08, 0.84, day) * (wasIn ? 0.78 : 1);
  for (const o of dyn.satellite || []) o.material.color.setScalar(lerp(0.16, 1, day));
  for (const m of bakedMats) m.userData.u.uMix.value = S.night;
  for (const o of dyn.emit || []) {
    const k = o.userData.dynKind === 'always' ? 1 : S.night;
    o.material.color.copy(o.userData.emitColor).multiplyScalar(k * Math.min(1.25, 0.35 + o.userData.baseStrength / 40));
  }
  scene.traverse((o) => { if (o.material?.userData?.u?.uNight) o.material.userData.u.uNight.value = S.night; });
  if (lakeRefl) lakeRefl.material.uniforms.uNight.value = S.night;
  for (const o of dyn.beams || []) o.material.opacity = 0.32 * S.night;
  bloom.strength = S.bloom * (0.25 + 0.45 * S.night); bloom.threshold = 0.95;
  $('#tod').value = S.tod;
  const m = Math.round(t * 24 * 60) % 1440;
  $('#todLabel').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

let portableRoomPoll = 0;
function closePortableRoom() {
  clearInterval(portableRoomPoll); portableRoomPoll = 0;
  const overlay = $('#roomOverlay'), frame = $('#roomFrame');
  overlay?.classList.remove('on'); overlay?.setAttribute('aria-hidden', 'true');
  if (frame) frame.src = 'about:blank';
  if ($('#roomStatus')) $('#roomStatus').textContent = '';
}
function openPortableRoom(room) {
  closePanels();
  const overlay = $('#roomOverlay'), frame = $('#roomFrame'), title = $('#roomTitle'), status = $('#roomStatus');
  if (!overlay || !frame) return;
  overlay.classList.add('on'); overlay.setAttribute('aria-hidden', 'false');
  if (title) title.textContent = room.label;
  if (status) status.textContent = 'Loading exact room…';
  frame.src = room.href;
  clearInterval(portableRoomPoll);
  let checks = 0;
  portableRoomPoll = setInterval(() => {
    checks++;
    try {
      const got = frame.contentWindow?.__reviewRoomIdentity || frame.contentWindow?.__museum?.reviewRoomIdentity || null;
      if (got === room.semanticId) {
        clearInterval(portableRoomPoll); portableRoomPoll = 0;
        if (status) status.textContent = room.semanticId + ' · verified';
        return;
      }
    } catch (_) {}
    if (checks >= 150) { clearInterval(portableRoomPoll); portableRoomPoll = 0; }
  }, 200);
}

function closePanels() { $$('.panel').forEach((p) => p.classList.remove('on')); }

function ui() {
  const list = $('#places');
  $('#saveView').onclick = async () => {
    const button = $('#saveView');
    try {
      composer.render();
      await saveCanvasView(canvas, 'vegas-' + (document.body.dataset.place || 'view').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png');
      button.textContent = 'View prepared';
    } catch (_) { button.textContent = 'Could not save view · try again'; }
  };
  let lastGroup = '';
  PLACES.forEach((p) => {
    if (p.group !== lastGroup) { const h = document.createElement('h4'); h.textContent = p.group; list.appendChild(h); lastGroup = p.group; }
    const b = document.createElement('button'); b.textContent = p.name;
    b.onclick = () => { if (p.lift) nav.rideLift(p.lift === 'up'); else nav.go(p); closePanels(); };
    list.appendChild(b);
  });
  const roomList = $('#rooms');
  if (roomList) {
    const nativeHead = document.createElement('h4'); nativeHead.textContent = 'Bellagio · native'; roomList.appendChild(nativeHead);
    for (const name of BELLAGIO_ROOM_NAMES) {
      const place = PLACES.find((p) => p.name === name);
      const b = document.createElement('button');
      b.innerHTML = '<b>' + name + '</b><span class="room-meta">' + (place?.note || 'Existing Bellagio destination') + '</span>';
      b.disabled = !place;
      b.onclick = () => { if (!place) return; if (place.lift) nav.rideLift(place.lift === 'up'); else nav.go(place); closePanels(); };
      roomList.appendChild(b);
    }
    const konaHead = document.createElement('h4'); konaHead.textContent = 'KONA · final recovered rooms'; roomList.appendChild(konaHead);
    for (const room of PORTABLE_ROOMS) {
      const b = document.createElement('button');
      b.innerHTML = '<span class="room-semantic">' + room.role + '</span><b>' + room.label + '</b><span class="room-meta">' + room.semanticId + '</span>';
      b.onclick = () => openPortableRoom(room);
      roomList.appendChild(b);
    }
  }
  const sh = $('#shows');
  for (const name of Object.keys(SHOWS)) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => fountains.play(name); sh.appendChild(b); }
  $('#tod').oninput = (e) => { S.tod = +e.target.value; applyTime(); save(); };
  $('#modeBtn').onclick = () => { nav.setMode(S.mode === 'orbit' ? 'walk' : 'orbit'); if (S.mode === 'walk') nav.syncWalkFromCamera(); };
  $('#placesBtn').onclick = () => { closePanels(); $('#placesPanel').classList.toggle('on'); };
  $('#roomsBtn').onclick = () => { closePanels(); $('#roomsPanel').classList.toggle('on'); };
  $('#roomBack').onclick = closePortableRoom;
  $('#infoBtn').onclick = () => { closePanels(); $('#infoPanel').classList.toggle('on'); };
  document.querySelectorAll('.close').forEach(b => b.onclick = closePanels);
  if (new URLSearchParams(location.search).get('rooms') === '1') $('#roomsPanel')?.classList.add('on');
  $('#quality').value = S.quality; $('#quality').onchange = (e) => { S.quality = e.target.value; resize(); save(); };
  $('#exposure').value = S.exposure; $('#exposure').oninput = (e) => { S.exposure = +e.target.value; applyTime(); save(); };
  const st = $('#stick'); let sid = null, c0 = null;
  st.addEventListener('pointerdown', (e) => { sid = e.pointerId; c0 = { x: e.clientX, y: e.clientY }; st.setPointerCapture(sid); });
  st.addEventListener('pointermove', (e) => { if (e.pointerId !== sid) return; nav.walk.stick.x = clamp((e.clientX - c0.x) / 50, -1, 1); nav.walk.stick.y = clamp(-(e.clientY - c0.y) / 50, -1, 1); });
  st.addEventListener('pointerup', () => { sid = null; nav.walk.stick.x = nav.walk.stick.y = 0; });
  $('#infoBody').innerHTML = INFO;
}

// Click-to-inspect 3D Memory Universe artifacts
const clickRay = new THREE.Raycaster(), clickMouse = new THREE.Vector2();
canvas.addEventListener('click', (e) => {
  if (!vaultController?.pickables?.length) return;
  clickMouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  clickRay.setFromCamera(clickMouse, camera);
  const hit = clickRay.intersectObjects(vaultController.pickables, false)[0];
  if (hit?.object?.userData?.vaultItem) {
    const it = hit.object.userData.vaultItem;
    showCaption({
      name: it.title || it.subject || 'Memory Artifact',
      note: it.caption || it.summary || `${it.distanceKm || ''} km · ${it.paceOrSpeed || ''}`,
      evidence: it.badge || it.date || 'Biometric Memory Vault',
    });
  }
});

async function loadAll() {
  const steps = [];
  manifest = await (await fetch(A + 'manifest.json')).json();
  const groups = ['tower', 'site', 'village', 'interior', 'penthouse', 'luxor'];
  let done = 0; const total = groups.length * 2 + 3;
  const tick = () => progress(++done / total);
  for (const g of groups) for (const st of ['day', 'night']) {
    steps.push(new Promise((res) => texLoader.load(A + `lm_${g}_${st}.webp`, (t) => {
      t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
      (lm[g] = lm[g] || {})[st] = t; tick(); res();
    }, undefined, () => { tick(); res(); })));
  }
  for (const st of ['day', 'night']) steps.push(new Promise((res) => hdrLoader.load(A + `env_${st}.hdr`, (t) => {
    t.mapping = THREE.EquirectangularReflectionMapping; env[st] = pmrem.fromEquirectangular(t).texture; tick(); res();
  }, undefined, () => { tick(); res(); })));
  const gltf = await new Promise((res, rej) => loader.load(A + 'bellagio.glb', (g) => { tick(); res(g); }, undefined, rej));
  const cityGltf = await new Promise((res) => loader.load(A + 'city.glb?v=20221030d', (g) => res(g), undefined, () => res(null)));
  await Promise.all(steps);
  PLACES = makePlaces(manifest);
  ui();
  build(gltf.scene, cityGltf && cityGltf.scene);
}

const clock = new THREE.Clock();
function indoors() {
  if (!manifest) return false;
  const p = camera.position, x = p.x, y = -p.z, z = p.y;
  const inBox = (b) => b && x > b[0] && x < b[2] && y > b[1] && y < b[3] && z < b[4] + 3;
  if (inBox(manifest.lobby) || inBox(manifest.conservatory) || inBox(manifest.passage)) return true;
  const c = manifest.core, fl = manifest.penthouse.fl;
  return z > fl - 1 && z < 124 && Math.hypot(x - c[0], y - c[1]) < 135;
}
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  nav.update(dt);
  if (fountains) fountains.update(dt, S.night, renderer.getPixelRatio());
  const inn = indoors();
  if (inn !== wasIn) { wasIn = inn; scene.fog.density = inn ? 0 : 0.000025; applyTime(); }
  if (lakeRefl) lakeRefl.material.uniforms.uTime.value += dt;
  if (!coarse) grade.uniforms.uTime.value += dt * 0.12;
  composer.render();
  requestAnimationFrame(frame);
}

window.__b = { scene, camera, renderer, bakedMats, S };
window.__snap = async (name) => {
  composer.render();
  const data = renderer.domElement.toDataURL('image/jpeg', 0.9);
  await fetch('/snap', { method: 'POST', body: JSON.stringify({ name, data }) });
  return data.length;
};
window.__go = (i) => nav.go(PLACES[i], 0.01);
window.__places = () => PLACES.map((p) => p.name);
window.__time = (t) => { S.tod = t; applyTime(); };
resize();
loadAll().catch((err) => { $('#loading').querySelector('p').textContent = 'Could not load the model: ' + err.message; console.error(err); });
frame();
