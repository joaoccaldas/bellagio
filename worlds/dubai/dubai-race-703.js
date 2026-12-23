/**
 * @file dubai-race-703.js
 * IRONMAN 70.3 Dubai (February 7, 2020) 3D Course & Venue Builder:
 * - 1.9 km Umm Suqeim Swim Lagoon (buoys, start pontoon, kayaks, swimmers)
 * - Umm Suqeim Park T1 / T2 Transition Racks & 2020 Finish Chute Arch
 * - 90 km D63 -> Al Qudra Desert Cycling Track, Solar Oasis & Barchan Dunes
 * - 21.1 km Jumeirah & Kite Beach Run Boardwalk -> Dubai Water Canal Bridge
 */

import * as THREE from 'three';
import { DUBAI_PLACES } from './dubai-asof-2020.js';

export function buildDubaiRace703(scene, geo) {
  const root = new THREE.Group();
  root.name = 'DUBAI_703_RACE_2020';
  scene.add(root);

  const animated = [];
  const pickTargets = [];

  const M = {
    ironRed: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.45,
      roughness: 0.4,
    }),
    ironBlack: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.3 }),
    buoyYellow: new THREE.MeshBasicMaterial({ color: 0xfacc15, toneMapped: false }),
    buoyOrange: new THREE.MeshBasicMaterial({ color: 0xf97316, toneMapped: false }),
    carpetBlue: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.25,
      roughness: 0.7,
    }),
    tentWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
    rackSilver: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 }),
    duneSand: new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.88, metalness: 0.04 }),
    solarBlue: new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.2,
      roughness: 0.2,
      metalness: 0.7,
    }),
    canalBridge: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xec4899,
      emissiveIntensity: 0.28,
      roughness: 0.3,
    }),
  };

  // Helper: create smooth 3D tube route across geographic waypoints
  function createCourseRibbon(waypoints, colorHex, radius = 9, clearance = 14) {
    const pts = [];
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const steps = 20;
      for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
        const u = s / steps;
        const lat = a[0] + (b[0] - a[0]) * u;
        const lon = a[1] + (b[1] - a[1]) * u;
        pts.push(geo.toWorld(lat, lon, clearance));
      }
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geom = new THREE.TubeGeometry(curve, 160, radius, 8, false);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(geom, mat);
    root.add(mesh);
    return { curve, mesh };
  }

  // =========================================================================
  // 1. 1.9 KM SWIM COURSE (UMM SUQEIM LAGOON NEXT TO BURJ AL ARAB)
  // =========================================================================
  {
    const swimPts = [
      [25.1452, 55.1912], // Beach start arch
      [25.1462, 55.1862], // Outer turn buoy 1 (facing Burj Al Arab)
      [25.1426, 55.1842], // Turn buoy 2 (right off Burj Al Arab North Terrace)
      [25.1415, 55.1878], // Turn buoy 3 (Jumeirah Beach Hotel channel)
      [25.1446, 55.191], // Swim exit ramp to T1
    ];
    const { curve: swimCurve } = createCourseRibbon(swimPts, 0x22d3ee, 5.5, 5);

    // 10 Inflatable Yellow & Orange Turn Buoys
    for (let b = 0; b < 10; b++) {
      const u = b / 10;
      const p = swimCurve.getPointAt(u);
      const buoy = new THREE.Mesh(
        new THREE.CylinderGeometry(5.5, 5.5, 14, 14),
        b % 3 === 0 ? M.buoyOrange : M.buoyYellow
      );
      buoy.position.copy(p).add(new THREE.Vector3(0, 5, 0));
      root.add(buoy);
      animated.push((t) => {
        buoy.position.y = p.y + 5 + Math.sin(t * 2.4 + b) * 1.2;
      });
    }
  }

  // =========================================================================
  // 2. UMM SUQEIM T1 / T2 TRANSITION VILLAGE & IRONMAN 70.3 FINISH ARCH
  // =========================================================================
  {
    const tPos = geo.toWorld(25.1465, 55.1932, 1);
    const vg = new THREE.Group();
    vg.position.copy(tPos);

    // Transition Blue T1 & Red Finish Chute Carpets
    const t1Carpet = new THREE.Mesh(new THREE.BoxGeometry(42, 1.4, 210), M.carpetBlue);
    t1Carpet.position.set(-28, 1, 0);
    const finishCarpet = new THREE.Mesh(new THREE.BoxGeometry(22, 1.6, 175), M.ironRed);
    finishCarpet.position.set(28, 1.1, 0);
    vg.add(t1Carpet, finishCarpet);

    // 14 Rows of Carbon Triathlon Bike Racks (2,500+ bikes racked on race eve)
    for (let r = -6; r <= 6; r++) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(34, 3.2, 2.2), M.rackSilver);
      rack.position.set(-28, 2.8, r * 14);
      vg.add(rack);
    }

    // IRONMAN 70.3 Dubai Iconic Red-and-Black Finish Arch
    for (const dx of [-14, 14]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(4.5, 28, 4.5), M.ironBlack);
      pillar.position.set(28 + dx, 14, -75);
      vg.add(pillar);
    }
    const archHeader = new THREE.Mesh(new THREE.BoxGeometry(34, 6.5, 5.2), M.ironRed);
    archHeader.position.set(28, 26, -75);
    vg.add(archHeader);

    // Athlete Expo Village White Pavilions
    for (let t = 0; t < 6; t++) {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(12, 11, 4), M.tentWhite);
      tent.position.set(62, 6, (t - 2.5) * 28);
      tent.rotation.y = Math.PI / 4;
      vg.add(tent);
    }
    root.add(vg);
  }

  // =========================================================================
  // 3. 90 KM BIKE COURSE (D63 -> SKI DUBAI -> AL QUDRA DESERT CYCLING OASIS)
  // =========================================================================
  {
    const bikePts = [
      [25.1465, 55.1932], // Umm Suqeim T1 Bike Mount Line
      [25.131, 55.1965], // Umm Suqeim St (D63) coastal exit
      [25.1181, 55.2006], // Mall of the Emirates / Ski Dubai overpass
      [25.092, 55.221], // Al Barsha South / Dubai Science Park
      [25.065, 55.245], // Arabian Ranches / Motor City corridor
      [25.038, 55.265], // Al Qudra Desert Cycling Oasis & 45 km Turnaround
    ];
    const { curve: bikeCurve } = createCourseRibbon(bikePts, 0xfbbf24, 8, 16);

    // Animated Aero Peloton Indicators along the 90 km D63 / Al Qudra Route
    for (let c = 0; c < 12; c++) {
      const rider = new THREE.Mesh(
        new THREE.SphereGeometry(14, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false })
      );
      root.add(rider);
      animated.push((t) => {
        const u = (t * 0.045 + c / 12) % 1;
        const p = bikeCurve.getPointAt(u);
        rider.position.copy(p).add(new THREE.Vector3(0, 6, 0));
      });
    }

    // Al Qudra Desert Barchan Sand Dunes & Solar Cycling Oasis at Turnaround
    const qPos = geo.toWorld(25.038, 55.265, 0);
    const qg = new THREE.Group();
    qg.position.copy(qPos);

    // Solar-Roofed Al Qudra Cycling Hub Pavilion & Roundabout Loop
    const loopRing = new THREE.Mesh(
      new THREE.TorusGeometry(95, 6, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    loopRing.rotation.x = Math.PI / 2;
    loopRing.position.y = 8;
    const solarRoof = new THREE.Mesh(new THREE.BoxGeometry(110, 4, 65), M.solarBlue);
    solarRoof.position.set(0, 22, 0);
    const hubBase = new THREE.Mesh(new THREE.BoxGeometry(75, 18, 42), M.tentWhite);
    hubBase.position.set(0, 9, 0);
    qg.add(loopRing, solarRoof, hubBase);

    // Sculpted Arabian Barchan Sand Dunes surrounding Al Qudra
    for (let d = 0; d < 18; d++) {
      const angle = (d / 18) * Math.PI * 2;
      const dist = 240 + (d % 3) * 180;
      const duneW = 95 + (d % 3) * 45;
      const duneH = 18 + (d % 4) * 7;
      const dune = new THREE.Mesh(
        new THREE.ConeGeometry(duneW, duneH, 16),
        M.duneSand
      );
      dune.scale.set(1.5, 1.0, 0.72);
      dune.position.set(Math.cos(angle) * dist, duneH * 0.45, Math.sin(angle) * dist);
      dune.rotation.y = angle * 0.5;
      qg.add(dune);
    }
    root.add(qg);
  }

  // =========================================================================
  // 4. 21.1 KM COASTAL RUN COURSE (KITE BEACH -> DUBAI WATER CANAL BRIDGE)
  // =========================================================================
  {
    const runPts = [
      [25.1465, 55.1932], // T2 Run Exit at Umm Suqeim Park
      [25.155, 55.1998], // Jumeirah 3 Beachfront Track
      [25.1653, 55.2081], // Kite Beach Boardwalk & Aid Station
      [25.1748, 55.2175], // Jumeirah 2 Coastal Promenade
      [25.1842, 55.2285], // Dubai Water Canal Twisted Bridge Turnaround
    ];
    createCourseRibbon(runPts, 0xf43f5e, 6.5, 12);

    // Dubai Water Canal Twisted Pedestrian Bridge (Opened Nov 2016)
    const cPos = geo.toWorld(25.1842, 55.2285, 0);
    const cg = new THREE.Group();
    cg.position.copy(cPos);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(190, 4.5, 18), M.canalBridge);
    deck.position.y = 18;
    deck.rotation.y = 0.65;
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(46, 3.8, 12, 32, Math.PI), M.canalBridge);
    archRing.position.y = 18;
    archRing.rotation.y = 0.65;
    cg.add(deck, archRing);
    root.add(cg);
  }

  // =========================================================================
  // 5. PLACE MARKER BEACONS (INTERACTIVE PICK TARGETS)
  // =========================================================================
  for (const [id, p] of Object.entries(DUBAI_PLACES)) {
    const wPos = geo.toWorld(p.lat, p.lon, 6);
    const color =
      p.kind === 'race-hub'
        ? 0xef4444
        : p.kind === 'race-course'
          ? 0x22d3ee
          : p.kind === 'asof-2020'
            ? 0xfacc15
            : 0xf59e0b;
    const h = id === 'burj_khalifa' ? 240 : id === 'al_qudra_dunes' ? 190 : 140;

    const mg = new THREE.Group();
    mg.position.copy(wPos);
    mg.userData = { placeId: id };

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(8, 8, h, 12),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, depthWrite: false })
    );
    beam.position.y = h / 2;
    beam.userData = { placeId: id };

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(48, 5.5, 10, 32),
      new THREE.MeshBasicMaterial({ color, toneMapped: false })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 5;
    ring.userData = { placeId: id };

    mg.add(beam, ring);
    root.add(mg);
    pickTargets.push(beam, ring);
  }

  return {
    root,
    pickTargets,
    update(dt, elapsed) {
      for (const fn of animated) fn(elapsed);
    },
  };
}
