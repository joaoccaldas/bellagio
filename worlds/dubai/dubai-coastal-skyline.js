/**
 * @file dubai-coastal-skyline.js
 * Western & Corridor 3D Architectural Builders for Dubai (February 2020):
 * - Palm Jumeirah, Atlantis The Palm (2008) & Atlantis The Royal (Feb 2020 Cranes)
 * - Dubai Marina Supertall Canyon (Cayan 90° Helix, Princess Tower 413 m)
 * - Ain Dubai on Bluewaters Island (Feb 2020 250 m Rim & Temporary Spoke Cables)
 * - Mall of the Emirates (Ski Dubai 85 m Slope) & Sheikh Zayed Road (E11) Corridor
 * Strictly < 500 lines of code.
 */

import * as THREE from 'three';

export function buildDubaiCoastalSkyline(root, geo, M, addTowerCrane) {
  // =========================================================================
  // 6. PALM JUMEIRAH, ATLANTIS THE PALM & ATLANTIS THE ROYAL (FEB 2020 CRANES)
  // =========================================================================
  {
    const pPos = geo.toWorld(25.1304, 55.1171, 0);
    const g = new THREE.Group();
    g.position.copy(pPos);
    g.userData = { placeId: 'palm_atlantis' };

    const towerW = new THREE.Mesh(new THREE.BoxGeometry(68, 98, 36), M.coralPink);
    towerW.position.set(-72, 49, 0);
    const towerE = new THREE.Mesh(new THREE.BoxGeometry(68, 98, 36), M.coralPink);
    towerE.position.set(72, 49, 0);
    const bridgeSpan = new THREE.Mesh(new THREE.BoxGeometry(82, 34, 32), M.coralPink);
    bridgeSpan.position.set(0, 78, 0);
    for (const sx of [-112, -72, 0, 72, 112]) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(10, 28, 8), M.goldClad);
      spire.position.set(sx, 110, 0);
      g.add(spire);
    }
    g.add(towerW, towerE, bridgeSpan);
    root.add(g);

    // Atlantis The Royal (Feb 2020: stepped bare concrete sky-court blocks + 3 tower cranes)
    const arPos = geo.toWorld(25.138, 55.1275, 0);
    const ar = new THREE.Group();
    ar.position.copy(arPos);
    for (let b = -2; b <= 2; b++) {
      const bh = 135 - Math.abs(b) * 22;
      const blk = new THREE.Mesh(new THREE.BoxGeometry(52, bh, 28), M.concrete2020);
      blk.position.set(b * 62, bh / 2, 0);
      ar.add(blk);
    }
    addTowerCrane(ar, -110, 0, 28, 145, 65, 0.3);
    addTowerCrane(ar, 0, 0, -28, 165, 70, 1.9);
    addTowerCrane(ar, 110, 0, 28, 140, 62, -1.2);
    root.add(ar);
  }

  // =========================================================================
  // 7. DUBAI MARINA (CAYAN 90° HELIX, PRINCESS 413 m) & AIN DUBAI (2020 RIM)
  // =========================================================================
  {
    const cayanPos = geo.toWorld(25.0869, 55.145, 0);
    const cg = new THREE.Group();
    cg.position.copy(cayanPos);
    cg.userData = { placeId: 'marina_ain_2020' };

    for (let f = 0; f < 28; f++) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(44, 11, 28), M.glassSilver);
      plate.position.y = f * 10.9 + 5.5;
      plate.rotation.y = (f / 27) * (Math.PI / 2);
      cg.add(plate);
    }

    const supertalls = [
      [110, -80, 46, 413, M.glassBlue, true],
      [210, 40, 44, 392, M.glassSilver, false],
      [160, 160, 46, 425, M.goldClad, false],
      [-120, 110, 42, 352, M.glassBlue, false],
      [-210, -140, 40, 335, M.glassSilver, false],
    ];
    for (const [mx, mz, mw, mh, mat, dome] of supertalls) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(mw, mh, mw), mat);
      t.position.set(mx, mh / 2, mz);
      cg.add(t);
      if (dome) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(mw * 0.48, 16, 12), M.goldClad);
        d.position.set(mx, mh + 6, mz);
        cg.add(d);
      }
    }
    root.add(cg);

    // Ain Dubai (Bluewaters Island — Feb 2020: 250 m white A-frame legs + rim + spoke cables)
    const ainPos = geo.toWorld(25.0796, 55.1225, 0);
    const ag = new THREE.Group();
    ag.position.copy(ainPos);
    const hubY = 132;
    const wheelR = 112;
    for (const lx of [-48, 48]) {
      for (const lz of [-36, 36]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.5, 148, 10), M.steelWhite);
        leg.position.set(lx * 0.5, hubY / 2, lz * 0.5);
        leg.rotation.z = (lx / 48) * 0.32;
        leg.rotation.x = (-lz / 36) * 0.24;
        ag.add(leg);
      }
    }
    const rim = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 4.2, 14, 48), M.steelWhite);
    rim.position.y = hubY;
    ag.add(rim);
    for (let s = 0; s < 24; s++) {
      const sa = (s / 24) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, wheelR, 6), M.steelWhite);
      spoke.position.set((Math.cos(sa) * wheelR) / 2, hubY + (Math.sin(sa) * wheelR) / 2, 0);
      spoke.rotation.z = sa - Math.PI / 2;
      ag.add(spoke);
    }
    addTowerCrane(ag, -145, 0, 20, 265, 75, 0.5);
    root.add(ag);
  }

  // =========================================================================
  // 8. MALL OF THE EMIRATES & SKI DUBAI (D63 Bike Exit) + SHEIKH ZAYED CORRIDOR
  // =========================================================================
  {
    const skiPos = geo.toWorld(25.1181, 55.2006, 0);
    const sg = new THREE.Group();
    sg.position.copy(skiPos);
    sg.userData = { placeId: 'ski_dubai_d63' };

    const mallBase = new THREE.Mesh(new THREE.BoxGeometry(360, 28, 220), M.sandstone);
    mallBase.position.y = 14;
    const skiSlope = new THREE.Mesh(new THREE.BoxGeometry(320, 32, 68), M.steelWhite);
    skiSlope.position.set(0, 56, -40);
    skiSlope.rotation.z = 0.22;
    const skiPylon = new THREE.Mesh(new THREE.CylinderGeometry(8, 12, 85, 10), M.glassBlue);
    skiPylon.position.set(-110, 42.5, -40);
    sg.add(mallBase, skiSlope, skiPylon);
    root.add(sg);

    // Sheikh Zayed Road (E11) Skyscraper Corridor between Trade Centre & Business Bay
    for (let i = 0; i < 28; i++) {
      const u = i / 27;
      const lat = 25.185 + u * 0.042 + (i % 2 === 0 ? 0.0014 : -0.0014);
      const lon = 55.255 + u * 0.032 + (i % 2 === 0 ? -0.0018 : 0.0018);
      const pos = geo.toWorld(lat, lon, 0);
      const h = 110 + ((i * 53) % 190);
      const twr = new THREE.Mesh(
        new THREE.BoxGeometry(36, h, 36),
        i % 3 === 0 ? M.goldClad : i % 2 === 0 ? M.glassBlue : M.glassSilver
      );
      twr.position.copy(pos);
      twr.position.y += h / 2;
      root.add(twr);
    }
  }
}
