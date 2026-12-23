/**
 * @file dubai-landmarks.js
 * Core 3D Architectural Builders for Dubai as of February 2020
 * (Ahead of IRONMAN 70.3 Dubai — February 7, 2020).
 * Strictly < 500 lines of code.
 */

import * as THREE from 'three';
import { buildDubaiCoastalSkyline } from './dubai-coastal-skyline.js';
import { buildDubaiUrbanFabric } from './dubai-urban-fabric.js';

function makeWindowTexture(bgHex, litHex, cols = 12, rows = 36) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, c.width, c.height);
  const cw = c.width / cols;
  const ch = c.height / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const seed = Math.sin(r * 19.7 + k * 37.3) * 43758.5453;
      const frac = seed - Math.floor(seed);
      ctx.fillStyle = frac > 0.42 ? litHex : 'rgba(180,220,255,0.16)';
      ctx.fillRect(k * cw + 2, r * ch + 2, Math.max(2, cw - 4), Math.max(2, ch - 4));
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function buildDubaiLandmarks(scene, geo) {
  const root = new THREE.Group();
  root.name = 'DUBAI_2020_LANDMARKS';
  scene.add(root);

  const glassTex = makeWindowTexture('#0b1f33', '#7dd3fc', 14, 42);
  const goldTex = makeWindowTexture('#241a0b', '#fcd34d', 12, 36);

  const M = {
    sailWhite: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.18,
      roughness: 0.35,
      metalness: 0.1,
      side: THREE.DoubleSide,
    }),
    steelWhite: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.65 }),
    glassBlue: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      map: glassTex,
      emissive: 0x0284c7,
      emissiveMap: glassTex,
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.78,
    }),
    glassSilver: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      map: glassTex,
      emissive: 0xbae6fd,
      emissiveMap: glassTex,
      emissiveIntensity: 0.28,
      roughness: 0.14,
      metalness: 0.86,
    }),
    goldClad: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      map: goldTex,
      emissive: 0xd97706,
      emissiveIntensity: 0.25,
      roughness: 0.22,
      metalness: 0.85,
    }),
    coralPink: new THREE.MeshStandardMaterial({ color: 0xeab69f, roughness: 0.62, metalness: 0.12 }),
    sandstone: new THREE.MeshStandardMaterial({ color: 0xd6bfa3, roughness: 0.78, metalness: 0.05 }),
    concrete2020: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82, metalness: 0.15 }),
    craneYellow: new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.3,
      roughness: 0.4,
      metalness: 0.5,
    }),
    craneRed: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    }),
    turquoisePool: new THREE.MeshBasicMaterial({ color: 0x06b6d4 }),
    emeraldGreen: new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }),
    helipadPad: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 }),
  };

  const animated = [];

  function addTowerCrane(parent, x, y, z, mastH = 95, jibLen = 58, angle = 0.6, mat = M.craneYellow) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = angle;
    const mast = new THREE.Mesh(new THREE.BoxGeometry(3.2, mastH, 3.2), mat);
    mast.position.y = mastH / 2;
    const jib = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, jibLen), mat);
    jib.position.set(0, mastH + 14, jibLen * 0.38);
    jib.rotation.x = -0.38;
    const counterJib = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.8, 18), M.craneRed);
    counterJib.position.set(0, mastH + 2, -8);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(1.8, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2222 })
    );
    beacon.position.set(0, mastH + 26, jibLen * 0.72);
    g.add(mast, jib, counterJib, beacon);
    parent.add(g);
    animated.push((t) => {
      g.rotation.y = angle + Math.sin(t * 0.35 + x * 0.01) * 0.22;
    });
  }

  // =========================================================================
  // 1. BURJ AL ARAB (321 m) + 2016 NORTH DECK + FEB 2020 MARSA RECLAMATION
  // =========================================================================
  {
    const base = geo.toWorld(25.1412, 55.1852, 0);
    const g = new THREE.Group();
    g.position.copy(base);
    g.userData = { placeId: 'burj_al_arab' };

    const island = new THREE.Mesh(new THREE.CylinderGeometry(95, 110, 6, 8), M.sandstone);
    island.position.y = 3;
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(75, 82, 4.5, 6), M.sandstone);
    terrace.position.set(-55, 2.2, -55);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(42, 42, 4.8, 24), M.turquoisePool);
    pool.position.set(-55, 2.3, -55);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(14, 4, 280), M.sandstone);
    bridge.position.set(95, 3, 95);
    bridge.rotation.y = Math.PI / 4;
    const spine = new THREE.Mesh(new THREE.BoxGeometry(28, 275, 26), M.glassBlue);
    spine.position.set(16, 140, 16);
    g.add(island, terrace, pool, bridge, spine);

    const slices = 22;
    for (let i = 0; i < slices; i++) {
      const u = i / (slices - 1);
      const h = 275 / slices;
      const y = 6 + i * h + h / 2;
      const swell = Math.sin(u * Math.PI * 0.88 + 0.15);
      const radius = 14 + swell * 42 * (1 - u * 0.35);
      const slice = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.92, radius, h * 1.03, 18, 1, false, 0, Math.PI * 1.15),
        i % 4 === 0 ? M.steelWhite : M.sailWhite
      );
      slice.position.set(-swell * 14, y, -swell * 14);
      slice.rotation.y = Math.PI * 0.68;
      g.add(slice);
    }

    for (const s of [-1, 1]) {
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.8, 290, 10), M.steelWhite);
      arch.position.set(s * 26, 146, -s * 18);
      arch.rotation.z = s * 0.09;
      g.add(arch);
    }

    const skybar = new THREE.Mesh(new THREE.BoxGeometry(88, 11, 22), M.steelWhite);
    skybar.position.set(0, 200, 0);
    skybar.rotation.y = Math.PI / 4;
    const heliStrut = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.5, 42, 8), M.steelWhite);
    heliStrut.position.set(-36, 202, -36);
    heliStrut.rotation.z = -0.65;
    heliStrut.rotation.y = Math.PI / 4;
    const helipad = new THREE.Mesh(new THREE.CylinderGeometry(24, 22, 3.5, 28), M.steelWhite);
    helipad.position.set(-48, 212, -48);
    const heliRing = new THREE.Mesh(new THREE.RingGeometry(15, 18, 28), M.helipadPad);
    heliRing.rotation.x = -Math.PI / 2;
    heliRing.position.set(-48, 213.9, -48);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 4.2, 65, 12), M.steelWhite);
    mast.position.set(14, 292, 14);
    const reclamation = new THREE.Mesh(new THREE.BoxGeometry(220, 3.2, 110), M.sandstone);
    reclamation.position.set(260, 1.6, -120);
    reclamation.rotation.y = -0.45;
    g.add(skybar, heliStrut, helipad, heliRing, mast, reclamation);
    root.add(g);
  }

  // =========================================================================
  // 2. JUMEIRAH BEACH HOTEL (104 m Wave) & MADINAT JUMEIRAH WIND TOWERS
  // =========================================================================
  {
    const wavePos = geo.toWorld(25.1417, 55.1912, 0);
    const g = new THREE.Group();
    g.position.copy(wavePos);
    g.userData = { placeId: 'jumeirah_wave' };
    for (let i = 0; i < 18; i++) {
      const u = i / 17;
      const x = (u - 0.5) * 275;
      const z = Math.sin(u * Math.PI * 1.35) * 32;
      const h = 34 + Math.sin(u * Math.PI) * 72 + (u > 0.55 ? 18 : 0);
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(17, h, 26),
        i % 3 === 0 ? M.steelWhite : M.glassBlue
      );
      seg.position.set(x, h / 2, z);
      seg.rotation.y = -0.55;
      g.add(seg);
    }
    root.add(g);

    const madPos = geo.toWorld(25.1332, 55.1846, 0);
    const mg = new THREE.Group();
    mg.position.copy(madPos);
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const r = 90 + (i % 3) * 55;
      const bx = Math.cos(angle) * r;
      const bz = Math.sin(angle) * r;
      const palace = new THREE.Mesh(new THREE.BoxGeometry(58, 24, 42), M.sandstone);
      palace.position.set(bx, 12, bz);
      const barjeel = new THREE.Mesh(new THREE.BoxGeometry(10, 38, 10), M.sandstone);
      barjeel.position.set(bx + 14, 19, bz + 10);
      mg.add(palace, barjeel);
    }
    root.add(mg);
  }

  // =========================================================================
  // 3. BURJ KHALIFA (828 m Y-Plan Spire), DUBAI FOUNTAIN & DOWNTOWN DUBAI
  // =========================================================================
  {
    const bkPos = geo.toWorld(25.1972, 55.2744, 0);
    const g = new THREE.Group();
    g.position.copy(bkPos);
    g.userData = { placeId: 'burj_khalifa' };

    const tiers = 18;
    let curY = 0;
    for (let i = 0; i < tiers; i++) {
      const u = i / tiers;
      const tierH = (710 / tiers) * (1 + u * 0.25);
      const coreR = Math.max(4.5, 44 * Math.pow(1 - u, 1.32));
      const core = new THREE.Mesh(new THREE.CylinderGeometry(coreR * 0.88, coreR, tierH, 6), M.glassSilver);
      core.position.y = curY + tierH / 2;
      g.add(core);
      for (let w = 0; w < 3; w++) {
        const wingCutoff = 1 - (w * 0.05 + u * 0.92);
        if (wingCutoff > 0.08) {
          const a = (w * Math.PI * 2) / 3;
          const wingLen = coreR * 1.65;
          const wing = new THREE.Mesh(new THREE.BoxGeometry(coreR * 0.72, tierH * 0.98, wingLen), M.glassSilver);
          wing.position.set(Math.sin(a) * (wingLen * 0.48), curY + tierH / 2, Math.cos(a) * (wingLen * 0.48));
          wing.rotation.y = a;
          g.add(wing);
        }
      }
      curY += tierH;
    }

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 4.2, 165, 12), M.steelWhite);
    spire.position.y = curY + 82;
    const aviationBeacon = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    aviationBeacon.position.y = curY + 166;
    const lake = new THREE.Mesh(new THREE.CylinderGeometry(240, 240, 2, 32), M.turquoisePool);
    lake.position.set(-140, 1.2, 160);
    g.add(spire, aviationBeacon, lake);

    const fountainJets = [];
    for (let j = 0; j < 18; j++) {
      const jet = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 4.5, 95, 8),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78 })
      );
      jet.position.set(-240 + j * 14, 48, 120 + Math.sin(j * 0.45) * 45);
      g.add(jet);
      fountainJets.push({ mesh: jet, phase: j * 0.55 });
    }
    animated.push((t) => {
      for (const f of fountainJets) {
        const s = 0.35 + 0.85 * Math.abs(Math.sin(t * 2.1 + f.phase));
        f.mesh.scale.y = s;
        f.mesh.position.y = (95 * s) / 2;
      }
    });

    const dtOffsets = [
      [-260, 210, 52, 302, 42, M.glassBlue],
      [210, 140, 48, 260, 44, M.glassSilver],
      [-180, -220, 46, 240, 46, M.glassSilver],
      [240, -160, 50, 220, 44, M.glassBlue],
      [310, 220, 380, 38, 260, M.sandstone],
    ];
    for (const [dx, dz, w, h, d, mat] of dtOffsets) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(dx, h / 2, dz);
      g.add(m);
    }
    root.add(g);
  }

  // =========================================================================
  // 4. MUSEUM OF THE FUTURE (FEB 2020 CONSTRUCTION + CRANES) & EMIRATES TOWERS
  // =========================================================================
  {
    const mPos = geo.toWorld(25.2192, 55.2819, 0);
    const g = new THREE.Group();
    g.position.copy(mPos);
    g.userData = { placeId: 'museum_future_2020' };

    const mound = new THREE.Mesh(new THREE.CylinderGeometry(85, 135, 22, 28), M.emeraldGreen);
    mound.position.y = 11;
    const torus = new THREE.Mesh(new THREE.TorusGeometry(42, 16, 20, 42), M.glassSilver);
    torus.scale.set(1.35, 1.0, 0.72);
    torus.position.y = 58;
    const diagrid = new THREE.Mesh(
      new THREE.TorusGeometry(42.6, 16.4, 12, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, wireframe: true })
    );
    diagrid.scale.set(1.35, 1.0, 0.72);
    diagrid.position.y = 58;
    g.add(mound, torus, diagrid);

    addTowerCrane(g, -68, 0, 24, 105, 62, 0.4);
    addTowerCrane(g, 72, 0, -20, 98, 56, 2.5);

    for (const [ex, ez, eh] of [
      [-180, -160, 355],
      [-90, -220, 309],
    ]) {
      const et = new THREE.Mesh(new THREE.CylinderGeometry(28, 32, eh, 3), M.glassSilver);
      et.position.set(ex, eh / 2, ez);
      g.add(et);
    }
    root.add(g);
  }

  // =========================================================================
  // 5. DUBAI FRAME (150 m, Jan 2018) & ONE ZA'ABEEL (FEB 2020 PRE-LINK STATE)
  // =========================================================================
  {
    const fPos = geo.toWorld(25.2355, 55.3003, 0);
    const g = new THREE.Group();
    g.position.copy(fPos);
    g.userData = { placeId: 'dubai_frame' };

    const legL = new THREE.Mesh(new THREE.BoxGeometry(22, 150, 22), M.goldClad);
    legL.position.set(-42, 75, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(22, 150, 22), M.goldClad);
    legR.position.set(42, 75, 0);
    const bridgeTop = new THREE.Mesh(new THREE.BoxGeometry(106, 18, 22), M.goldClad);
    bridgeTop.position.set(0, 141, 0);
    const bridgeBase = new THREE.Mesh(new THREE.BoxGeometry(106, 12, 24), M.goldClad);
    bridgeBase.position.set(0, 6, 0);
    g.add(legL, legR, bridgeTop, bridgeBase);
    root.add(g);

    const ozPos = geo.toWorld(25.2248, 55.2882, 0);
    const oz = new THREE.Group();
    oz.position.copy(ozPos);
    const tA = new THREE.Mesh(new THREE.BoxGeometry(38, 195, 38), M.concrete2020);
    tA.position.set(-45, 97.5, 0);
    const tB = new THREE.Mesh(new THREE.BoxGeometry(38, 155, 38), M.concrete2020);
    tB.position.set(45, 77.5, 0);
    oz.add(tA, tB);
    addTowerCrane(oz, -45, 195, 0, 55, 48, 1.1);
    addTowerCrane(oz, 45, 155, 0, 55, 48, -0.8);
    root.add(oz);
  }

  // 6–8: Palm Jumeirah, Marina, Ain Dubai (2020), Ski Dubai & E11 Corridor
  buildDubaiCoastalSkyline(root, geo, M, addTowerCrane);

  // 9: Extrude all 12,082 Real Feb 2020 OSM Buildings + 3D Palm Fronds + 3D World Islands + Metro
  buildDubaiUrbanFabric(root, geo, M);

  return {
    root,
    update(dt, elapsed) {
      for (const fn of animated) fn(elapsed);
    },
  };
}
