/**
 * @file penthouse-vault.js
 * @governance ond.ai · Spatial Division · Bellagio Penthouse & Luxor 3D Memory Layer
 * @purpose Guards the Bellagio Private Lift behind the "Forbidden pass, you need a key"
 *          biometric lock, builds the 3D lift laser gate, and dynamically mounts date-scoped
 *          photos, flight/hotel/email dossiers, Strava 3D route plinths, and Luxor markers
 *          fetched from the local Mac Memory Universe Bridge (/api/memory-universe/context).
 *          Contains zero hardcoded personal data.
 * @line_budget < 500 LOC (enforced by scripts/validate_governance.py)
 */

import * as THREE from 'three';
import {
  createMemoryUniverseHUD,
  isBiometricKeyUnlocked,
} from './penthouse-vault-ui.js';

/**
 * Exact wing centerline coordinate transform matching blender/penthouse.py (`wing_frame`).
 */
export function wingFrame(manifest, wingName, s, t, z) {
  const keyMap = { N: 'N', north: 'N', S: 'S', south: 'S', east: 'S', W: 'W', west: 'W' };
  const key = keyMap[wingName] || wingName;
  const w = manifest?.wings?.[key];
  if (!w) return { pos: new THREE.Vector3(0, z, 0), rotY: 0 };
  const [p0, p1, p2] = w.p;
  const n1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const n2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  let o, d;
  if (s <= w.L1) {
    d = [(p1[0] - p0[0]) / n1, (p1[1] - p0[1]) / n1];
    o = [p0[0] + d[0] * s, p0[1] + d[1] * s];
  } else {
    d = [(p2[0] - p1[0]) / n2, (p2[1] - p1[1]) / n2];
    o = [p1[0] + d[0] * (s - w.L1), p1[1] + d[1] * (s - w.L1)];
  }
  const sx = o[0] - d[1] * t;
  const sy = o[1] + d[0] * t;
  const pos = new THREE.Vector3(sx, z, -sy);
  const rotY = Math.atan2(d[0], -d[1]);
  return { pos, rotY };
}

function makeLabelTexture(title, subtitle, badge, accentHex = '#f5c86c') {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 240;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#121016';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
  ctx.fillStyle = accentHex;
  ctx.font = '700 20px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText((badge || 'MEMORY UNIVERSE ARTIFACT').slice(0, 44), 28, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText((title || '').slice(0, 38), 28, 92);
  ctx.fillStyle = '#d8d0c5';
  ctx.font = '400 19px -apple-system, BlinkMacSystemFont, sans-serif';
  const words = String(subtitle || '').split(/\s+/);
  let line = '', y = 132;
  for (const w of words) {
    if ((line + w).length > 52) {
      ctx.fillText(line, 28, y);
      line = w + ' ';
      y += 28;
      if (y > 215) break;
    } else {
      line += w + ' ';
    }
  }
  if (line && y <= 215) ctx.fillText(line, 28, y);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function playDeniedTone() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    for (const [freq, delay] of [[220, 0], [165, 0.16]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + delay);
      gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.24);
    }
  } catch (_) {}
}

export function createPenthouseVaultController({ scene, manifest, texLoader, W, goPlaceByName, flyToPosLook, showCaption }) {
  const vaultGroup = new THREE.Group();
  vaultGroup.name = 'MemoryUniverseVaultGroup';
  scene.add(vaultGroup);

  const dynamicArtifactsGroup = new THREE.Group();
  dynamicArtifactsGroup.name = 'MemoryUniverseDynamicArtifacts';
  vaultGroup.add(dynamicArtifactsGroup);

  const pickables = [];
  let laserBars = [];
  let scannerOrb = null;

  // 1. Ground Lobby Private Lift 3D Biometric Gate & Laser Barrier
  const L = manifest?.lift || { x: 16.2, y: -92.5, top: 107.02 };
  const gateGroup = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a35e, roughness: 0.22, metalness: 0.85 });
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.15, 20), brassMat);
  ped.position.copy(W(L.x - 1.35, L.y - 1.55, 0.58));
  gateGroup.add(ped);

  scannerOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  scannerOrb.position.copy(W(L.x - 1.35, L.y - 1.55, 1.24));
  gateGroup.add(scannerOrb);

  for (const h of [0.65, 1.15, 1.65]) {
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 2.1, 12),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.82 })
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.copy(W(L.x, L.y - 1.22, h));
    laserBars.push(bar);
    gateGroup.add(bar);
  }
  scene.add(gateGroup);

  // 2. Warm architectural Penthouse interior lights (enhancing Level 36 visual craft)
  const phLights = new THREE.Group();
  const warmSpots = [
    ['east', 87.2, 0, 111.4, 0xffdfa8, 18, 24],
    ['north', 28.0, 0, 112.2, 0xffe4b5, 22, 34],
    ['north', 65.0, 0, 112.0, 0xffd89b, 18, 28],
    ['north', 92.0, -3.5, 111.0, 0xffb36b, 15, 22],
    ['south', 25.0, 0, 110.2, 0xffdf9e, 18, 24],
    ['west', 32.0, 0, 111.5, 0xd8f3ff, 18, 28],
  ];
  for (const [wName, s, t, z, col, intensity, dist] of warmSpots) {
    const { pos } = wingFrame(manifest, wName, s, t, z);
    const pt = new THREE.PointLight(col, intensity, dist, 1.6);
    pt.position.copy(pos);
    phLights.add(pt);
  }
  vaultGroup.add(phLights);

  function syncLockVisuals() {
    const unlocked = isBiometricKeyUnlocked();
    vaultGroup.visible = unlocked;
    if (scannerOrb) scannerOrb.material.color.setHex(unlocked ? 0x10b981 : 0xef4444);
    for (const b of laserBars) {
      b.visible = !unlocked;
    }
  }

  function clearDynamicArtifacts() {
    while (dynamicArtifactsGroup.children.length > 0) {
      dynamicArtifactsGroup.remove(dynamicArtifactsGroup.children[0]);
    }
    pickables.length = 0;
  }

  function mountContextIn3D(ctx) {
    clearDynamicArtifacts();
    if (!ctx) return;

    // A. Mount real photos in Lake Como Salon & Dining Room frames/easels
    for (const photo of ctx.photos || []) {
      const pl = photo.placement || { wing: 'north', s: 20, t: -7.66, z: 110.22, w: 2.5, h: 1.7, wallSide: -1 };
      const { pos, rotY } = wingFrame(manifest, pl.wing || 'north', pl.s, pl.t, pl.z);
      const holder = new THREE.Group();
      holder.position.copy(pos);
      holder.rotation.y = rotY + (pl.easel ? 0.35 : pl.wallSide === 1 ? Math.PI : 0);

      // Gilded frame backplate
      const frameMesh = new THREE.Mesh(
        new THREE.BoxGeometry((pl.w || 2.5) + 0.14, (pl.h || 1.7) + 0.14, 0.05),
        brassMat
      );
      holder.add(frameMesh);

      const canvasMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      if (photo.url) {
        texLoader.load(photo.url, (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          canvasMat.map = tex;
          canvasMat.needsUpdate = true;
        });
      }
      const photoMesh = new THREE.Mesh(new THREE.PlaneGeometry(pl.w || 2.5, pl.h || 1.7), canvasMat);
      photoMesh.position.z = 0.032;
      photoMesh.userData.vaultItem = photo;
      photoMesh.userData.vaultKind = 'photos';
      holder.add(photoMesh);
      pickables.push(photoMesh);

      // Museum plaque beneath photo
      const plaqueTex = makeLabelTexture(photo.title, photo.caption, photo.timeLabel || photo.date, '#f5c86c');
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(1.15, 0.42),
        new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide })
      );
      plaque.position.set(0, -(pl.h || 1.7) * 0.5 - 0.32, 0.035);
      holder.add(plaque);

      dynamicArtifactsGroup.add(holder);
    }

    // B. Mount Flight, Hotel, Avis & Email Dossiers on Desert Moon Library Desk, Foyer, Bar & Bedroom
    for (const dos of ctx.dossiers || []) {
      const pl = dos.placement || { wing: 'south', s: 25.0, t: 0, z: 107.84, color: 0xf59e0b };
      const { pos, rotY } = wingFrame(manifest, pl.wing || 'south', pl.s, pl.t, pl.z);
      const folio = new THREE.Group();
      folio.position.copy(pos);
      folio.rotation.y = rotY;

      const cardTex = makeLabelTexture(dos.subject, dos.summary, `${dos.category} · ${dos.badge || dos.date}`, '#38bdf8');
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.36, 0.025),
        new THREE.MeshBasicMaterial({ map: cardTex })
      );
      slab.rotation.x = -0.42;
      slab.position.y = 0.22;
      slab.userData.vaultItem = dos;
      slab.userData.vaultKind = 'dossiers';
      folio.add(slab);
      pickables.push(slab);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.24, 0.28, 28),
        new THREE.MeshBasicMaterial({ color: pl.color || 0xf59e0b, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.015;
      folio.add(ring);

      dynamicArtifactsGroup.add(folio);
    }

    // C. Mount Strava 3D GPS Route Plinths in Glass Gallery
    const galleryActs = (ctx.activities || []).filter((a) => a.placement).slice(0, 4);
    for (const act of galleryActs) {
      const pl = act.placement;
      const { pos, rotY } = wingFrame(manifest, pl.wing || 'west', pl.s, pl.t, pl.z);
      const plinth = new THREE.Group();
      plinth.position.copy(pos);
      plinth.rotation.y = rotY;

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.58, 0.96, 24),
        new THREE.MeshStandardMaterial({ color: 0x191820, roughness: 0.3, metalness: 0.6 })
      );
      base.position.y = 0.48;
      plinth.add(base);

      const plaqueTex = makeLabelTexture(
        act.title,
        `${act.distanceKm} km · ${act.durationFormatted || act.duration || ''} · ${act.paceOrSpeed || ''} · ${act.avgWatts || '—'} W`,
        `STRAVA GPS · ${act.date}`,
        '#10b981'
      );
      const card = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, 0.36),
        new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide })
      );
      card.position.set(0, 1.18, 0);
      card.userData.vaultItem = act;
      card.userData.vaultKind = 'activities';
      plinth.add(card);
      pickables.push(card);

      // 3D GPS track ribbon above pedestal
      if (Array.isArray(act.track) && act.track.length > 4) {
        const lats = act.track.map((p) => p[0]), lons = act.track.map((p) => p[1]);
        const minLat = Math.min(...lats), maxLat = Math.max(...lats);
        const minLon = Math.min(...lons), maxLon = Math.max(...lons);
        const spanLat = Math.max(maxLat - minLat, 1e-4), spanLon = Math.max(maxLon - minLon, 1e-4);
        const curvePts = act.track.slice(0, 60).map((p, idx) => {
          const nx = ((p[1] - minLon) / spanLon - 0.5) * 0.85;
          const nz = ((p[0] - minLat) / spanLat - 0.5) * 0.85;
          const ny = 1.42 + Math.sin((idx / 60) * Math.PI) * 0.26;
          return new THREE.Vector3(nx, ny, -nz);
        });
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 48, 0.018, 8, false),
          new THREE.MeshBasicMaterial({ color: pl.color || 0x38bdf8 })
        );
        plinth.add(tube);
      }

      dynamicArtifactsGroup.add(plinth);
    }

    // D. Mount Luxor Pyramid Premier Suite 3D Beacon
    if (ctx.luxorSuite) {
      const lx = ctx.luxorSuite;
      const [sx, sy, sz] = lx.pos || [56.3, -1875.0, 58.0];
      const luxGroup = new THREE.Group();
      luxGroup.position.copy(W(sx, sy, sz));
      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(4.2, 0),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: false })
      );
      beacon.userData.vaultItem = lx;
      beacon.userData.vaultKind = 'dossiers';
      luxGroup.add(beacon);
      pickables.push(beacon);

      const bannerTex = makeLabelTexture(lx.title, lx.summary, lx.badge, '#fbbf24');
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 9.2),
        new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide })
      );
      banner.position.set(0, 10.5, 0);
      luxGroup.add(banner);
      dynamicArtifactsGroup.add(luxGroup);
    }
  }

  async function fetchAndMountWindow(fromDate = '', toDate = '', live = false) {
    try {
      const qs = new URLSearchParams({
        world: 'vegas',
        from: fromDate,
        to: toDate,
        live: live ? '1' : '0',
      });
      const res = await fetch(`/api/memory-universe/context?${qs.toString()}`);
      if (!res.ok) return null;
      const ctx = await res.json();
      mountContextIn3D(ctx);
      hud.updateContext(ctx);
      return ctx;
    } catch (_) {
      return null;
    }
  }

  const hud = createMemoryUniverseHUD({
    onUnlockSuccess: async (afterCb) => {
      syncLockVisuals();
      await fetchAndMountWindow('2022-10-24', '2022-11-01', false);
      if (typeof afterCb === 'function') afterCb();
    },
    onFetchWindow: async (f, t, live) => {
      const ctx = await fetchAndMountWindow(f, t, live);
      if (ctx) {
        showCaption({
          name: `Memory Universe · ${ctx.activeWindow.from} → ${ctx.activeWindow.to}`,
          note: `Mounted ${(ctx.photos || []).length} photos, ${(ctx.dossiers || []).length} emails/flights & ${(ctx.activities || []).length} Strava tracks in 3D.`,
          evidence: 'A · verified local Mac bridge',
        });
      }
    },
    onSelectArtifact: (item) => {
      if (item.camPos && item.camLook) {
        flyToPosLook(W(...item.camPos), W(...item.camLook), 2.2);
      } else if (item.room) {
        goPlaceByName(item.room);
      } else if (item.linkedRooms?.length) {
        goPlaceByName(item.linkedRooms[0]);
      }
      showCaption({
        name: item.title || item.subject || item.projectName || 'Memory Artifact',
        note: item.caption || item.summary || `${item.distanceKm || ''} km · ${item.paceOrSpeed || ''}`,
        evidence: item.badge || item.date || 'Memory Universe',
      });
    },
  });

  syncLockVisuals();
  if (isBiometricKeyUnlocked()) {
    fetchAndMountWindow('2022-10-24', '2022-11-01', false);
  }

  return {
    guardAccess(actionFn, reasonLabel) {
      if (isBiometricKeyUnlocked()) {
        actionFn();
        return true;
      }
      playDeniedTone();
      showCaption({
        name: 'Forbidden pass, you need a key',
        note: 'Biometric Key (Touch ID) required for the Bellagio Private Lift & Level 36 Penthouse.',
        evidence: 'LOCKED · BIOMETRIC KEY',
      });
      hud.showGateModal(reasonLabel, actionFn);
      return false;
    },
    checkWalkLiftProximity(camPos) {
      if (isBiometricKeyUnlocked()) return;
      const sx = camPos.x, sy = -camPos.z, sz = camPos.y;
      if (sz < 8 && Math.abs(sx - L.x) < 2.1 && sy > L.y - 2.3 && sy < L.y + 1.5) {
        camPos.z = -(L.y - 2.6);
        this.guardAccess(() => {}, 'Forbidden pass, you need a key — Unlock the Private Lift with Touch ID.');
      }
    },
    pickables,
  };
}
