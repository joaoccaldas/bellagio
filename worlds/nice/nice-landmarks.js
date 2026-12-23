/**
 * @file nice-landmarks.js
 * @governance ond.ai · Spatial Division · Nice Côte d'Azur & Alpes-Maritimes 3D Landmarks
 * @purpose Builds the Baie des Anges Mediterranean water plane, Hôtel Negresco Belle Époque
 *          palace + pink dome, Promenade des Anglais white pergola & waterfront blocks,
 *          Place Masséna red-ochre arcades, Castle Hill (Colline du Château), and perched
 *          limestone village massing at Gourdon & Vence.
 * @line_budget < 500 LOC (enforced by scripts/validate_governance.py)
 */

export function buildNice3DLandmarks(THREE, scene, geo, P) {
  const group = new THREE.Group();
  group.name = 'NICE_RIVIERA_3D_LANDMARKS';
  scene.add(group);

  // 1. Baie des Anges Azure Mediterranean Sea Plane (hides southern DEM border & adds reflections)
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    roughness: 0.14,
    metalness: 0.72,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(160000, 90000), seaMat);
  sea.rotation.x = -Math.PI / 2;
  const pProm = geo.toWorld(P.promenade.lat, P.promenade.lon, 0);
  sea.position.set(pProm.x, 1.5, pProm.z + 44800);
  group.add(sea);

  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4EFE6, roughness: 0.58 });
  const ochreMat = new THREE.MeshStandardMaterial({ color: 0xc2593f, roughness: 0.68 });
  const pinkDomeMat = new THREE.MeshStandardMaterial({ color: 0xd9468f, roughness: 0.42 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.3, metalness: 0.75 });
  const blueChairMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 });

  // 2. Hôtel Negresco (1913 Belle Époque Palace + Pink Dome + Gold Finial)
  const pNeg = geo.toWorld(P.negresco.lat, P.negresco.lon, 4);
  const negBase = new THREE.Mesh(new THREE.BoxGeometry(115, 42, 68), creamMat);
  negBase.position.copy(pNeg).add(new THREE.Vector3(0, 21, -24));
  const negMansard = new THREE.Mesh(new THREE.BoxGeometry(110, 9, 64), slateMat);
  negMansard.position.copy(pNeg).add(new THREE.Vector3(0, 46.5, -24));
  const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(22, 23, 48, 24), creamMat);
  rotunda.position.copy(pNeg).add(new THREE.Vector3(0, 24, 14));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), pinkDomeMat);
  dome.position.copy(pNeg).add(new THREE.Vector3(0, 48, 14));
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.5, 14, 16), goldMat);
  lantern.position.copy(pNeg).add(new THREE.Vector3(0, 72, 14));
  group.add(negBase, negMansard, rotunda, dome, lantern);

  // 3. Promenade des Anglais Waterfront Haussmannian Blocks & White Pergola
  for (let i = -14; i <= 14; i++) {
    if (Math.abs(i) <= 1) continue;
    const bw = 54 + (Math.abs(i) % 3) * 14;
    const bh = 24 + (Math.abs(i) % 4) * 7;
    const bldg = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, 48),
      Math.abs(i) % 3 === 0 ? ochreMat : creamMat
    );
    bldg.position.copy(pNeg).add(new THREE.Vector3(i * 78, bh / 2, -42));
    group.add(bldg);
  }
  for (let i = -18; i <= 18; i++) {
    const perg = new THREE.Mesh(new THREE.BoxGeometry(28, 5, 8), creamMat);
    perg.position.copy(pProm).add(new THREE.Vector3(i * 42, 7, 18));
    const chair = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 4), blueChairMat);
    chair.position.copy(pProm).add(new THREE.Vector3(i * 42, 2.5, 28));
    group.add(perg, chair);
  }

  // 4. Place Masséna & Vieux Nice Ochre Arcades + Colline du Château (Castle Hill)
  const pMass = geo.toWorld(P.massena.lat, P.massena.lon, 4);
  for (let i = 0; i < 12; i++) {
    const row = Math.floor(i / 4);
    const col = i % 4;
    const arc = new THREE.Mesh(new THREE.BoxGeometry(46, 28, 38), ochreMat);
    arc.position.copy(pMass).add(new THREE.Vector3((col - 1.5) * 62, 14, -row * 56));
    group.add(arc);
  }
  const pPonch = geo.toWorld(P.ponchettes.lat, P.ponchettes.lon, 4);
  const castleHill = new THREE.Mesh(
    new THREE.ConeGeometry(220, 92, 12),
    new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.88 })
  );
  castleHill.position.copy(pPonch).add(new THREE.Vector3(240, 46, -90));
  group.add(castleHill);

  // 5. Gourdon & Vence Perched Limestone Villages in the Alpes-Maritimes
  for (const key of ['vence', 'gourdon', 'greolieres']) {
    if (!P[key]) continue;
    const pv = geo.toWorld(P[key].lat, P[key].lon, 6);
    for (let k = 0; k < 9; k++) {
      const house = new THREE.Mesh(
        new THREE.BoxGeometry(28, 18 + (k % 3) * 8, 26),
        k % 2 === 0 ? creamMat : ochreMat
      );
      house.position.copy(pv).add(new THREE.Vector3((k % 3 - 1) * 36, 12, (Math.floor(k / 3) - 1) * 36));
      group.add(house);
    }
  }

  return { group };
}
