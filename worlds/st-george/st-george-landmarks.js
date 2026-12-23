/**
 * @file st-george-landmarks.js
 * @governance ond.ai · Spatial Division · St. George Oct 2022 70.3 WC 3D Landmarks
 * @purpose Builds 3D Navajo sandstone mesas, Sand Hollow turquoise reservoir & swim buoys,
 *          Historic Town Square World Championship finish chute, and Dixie Tabernacle spire
 *          so St. George reads as a dramatic low-angle 3D world on entry.
 * @line_budget < 500 LOC (enforced by scripts/validate_governance.py)
 */

export function buildStGeorge3DLandmarks(THREE, scene, geo, P) {
  const group = new THREE.Group();
  group.name = 'ST_GEORGE_2022_3D_LANDMARKS';
  scene.add(group);

  const navajoRed = new THREE.MeshStandardMaterial({ color: 0xb84a2c, roughness: 0.86 });
  const sandstoneLight = new THREE.MeshStandardMaterial({ color: 0xe3b898, roughness: 0.82 });
  const basaltBlack = new THREE.MeshStandardMaterial({ color: 0x262220, roughness: 0.92 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f1eb, roughness: 0.55 });
  const redCarpetMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 });
  const goldGlow = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

  // 1. Town Square Park — 2022 IRONMAN 70.3 World Championship Finish Chute & Tabernacle
  const pTown = geo.toWorld(P.town_square.lat, P.town_square.lon, 2);
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(16, 1.2, 220), redCarpetMat);
  carpet.position.copy(pTown).add(new THREE.Vector3(0, 0.8, 0));
  group.add(carpet);

  // Championship Finish Arch + Grandstands
  for (const dx of [-14, 14]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(4.5, 34, 4.5), basaltBlack);
    pillar.position.copy(pTown).add(new THREE.Vector3(dx, 17, 0));
    const grandstand = new THREE.Mesh(new THREE.BoxGeometry(18, 14, 140), basaltBlack);
    grandstand.position.copy(pTown).add(new THREE.Vector3(dx * 1.9, 7, 10));
    group.add(pillar, grandstand);
  }
  const archHeader = new THREE.Mesh(new THREE.BoxGeometry(34, 6.5, 5.5), redCarpetMat);
  archHeader.position.copy(pTown).add(new THREE.Vector3(0, 32, 0));
  const archCrown = new THREE.Mesh(new THREE.BoxGeometry(28, 2.5, 6), goldGlow);
  archCrown.position.copy(pTown).add(new THREE.Vector3(0, 36.2, 0));
  group.add(archHeader, archCrown);

  // Historic St. George Tabernacle & Clock Spire + Expo Village Pavilions
  const tabBase = new THREE.Mesh(new THREE.BoxGeometry(44, 24, 68), navajoRed);
  tabBase.position.copy(pTown).add(new THREE.Vector3(-68, 12, -30));
  const tabTower = new THREE.Mesh(new THREE.BoxGeometry(16, 42, 16), navajoRed);
  tabTower.position.copy(pTown).add(new THREE.Vector3(-68, 28, 4));
  const tabSpire = new THREE.Mesh(new THREE.ConeGeometry(10, 28, 8), whiteMat);
  tabSpire.position.copy(pTown).add(new THREE.Vector3(-68, 63, 4));
  group.add(tabBase, tabTower, tabSpire);

  for (let i = 0; i < 10; i++) {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(12, 11, 4), whiteMat);
    tent.rotation.y = Math.PI / 4;
    tent.position.copy(pTown).add(new THREE.Vector3(48 + (i % 2) * 26, 8, -75 + Math.floor(i / 2) * 34));
    group.add(tent);
  }

  // Downtown St. George Urban Massing around Town Square & T2
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const dist = 160 + (i % 4) * 85;
    const bw = 28 + (i % 3) * 14;
    const bh = 14 + (i % 4) * 8;
    const bd = 26 + (i % 2) * 14;
    const bldg = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      i % 3 === 0 ? navajoRed : i % 2 === 0 ? sandstoneLight : whiteMat
    );
    bldg.position.copy(pTown).add(new THREE.Vector3(Math.cos(angle) * dist, bh / 2, Math.sin(angle) * dist));
    group.add(bldg);
  }

  // 2. Red Hills Parkway & Snow Canyon Sculpted Navajo Sandstone Mesas
  const pRedHills = geo.toWorld(P.red_hills.lat, P.red_hills.lon, 0);
  for (let i = 0; i < 12; i++) {
    const r = 110 + (i % 4) * 55;
    const h = 48 + (i % 3) * 34;
    const mesa = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.68, r, h, 9),
      i % 3 === 0 ? basaltBlack : navajoRed
    );
    mesa.position.copy(pRedHills).add(new THREE.Vector3((i - 5.5) * 190, h * 0.45, -180 - (i % 3) * 140));
    group.add(mesa);
  }

  const pSnow = geo.toWorld(P.snow_canyon.lat, P.snow_canyon.lon, 0);
  for (let i = 0; i < 14; i++) {
    const r = 180 + (i % 4) * 90;
    const h = 110 + (i % 4) * 55;
    const cliff = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.62, r, h, 8),
      i % 4 === 0 ? basaltBlack : i % 2 === 0 ? navajoRed : sandstoneLight
    );
    const side = i % 2 === 0 ? -1 : 1;
    cliff.position.copy(pSnow).add(new THREE.Vector3(side * (280 + (i % 3) * 120), h * 0.45, (i - 7) * 240));
    group.add(cliff);
  }

  // 3. Sand Hollow Reservoir Turquoise Water Basin & 2022 Swim Turn Buoys
  const pSand = geo.toWorld(P.sand_hollow.lat, P.sand_hollow.lon, 2);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(680, 680, 3, 32),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.16, metalness: 0.65 })
  );
  water.position.copy(pSand).add(new THREE.Vector3(180, 1.5, -120));
  group.add(water);

  const buoyMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let b = 0; b < 9; b++) {
    const ang = (b / 9) * Math.PI * 1.4;
    const buoy = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 14, 12), buoyMat);
    buoy.position.copy(water.position).add(new THREE.Vector3(Math.cos(ang) * 260, 8, Math.sin(ang) * 190));
    group.add(buoy);
  }

  return { group };
}
