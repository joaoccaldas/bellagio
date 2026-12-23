/**
 * @file salvador-landmarks.js
 * @governance ond.ai · Spatial Division · Salvador & Bahia 1990s–2023 3D Architecture
 * @purpose Builds the 3D coastal & colonial architecture for Salvador da Bahia & Guarajuba:
 *          1. Farol da Barra (1698 Star Fortress, black-and-white lighthouse, rotating beam)
 *          2. Elevador Lacerda (72m Art Deco twin towers & upper bridge) + Mercado Modelo
 *          3. Pelourinho Baroque Colonial Sobrados & Igreja de São Francisco
 *          4. 1990s Rede Manchete CRT Locadora Shrine (Jaspion, Saint Seiya, DBZ)
 *          5. Casa das Ondas · Praia de Guarajuba (Villa, coconut palms & coral reef)
 * @line_budget < 500 LOC (enforced by scripts/validate_governance.py)
 */

function makeCrtTexture(THREE, title, subtitle, bgHex, accentHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 192);
  for (let y = 0; y < 192; y += 4) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, y, 256, 2);
  }
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 176);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 24px ui-monospace, monospace';
  ctx.fillText(title, 20, 86);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(subtitle, 20, 122);
  ctx.fillStyle = '#fde047';
  ctx.font = '600 12px ui-monospace, monospace';
  ctx.fillText('REDE MANCHETE · BAHIA 90s', 20, 158);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSalvador3DLandmarks(THREE, scene, geo, places) {
  const group = new THREE.Group();
  group.name = 'SALVADOR_BAHIA_3D_ARCHITECTURE';
  scene.add(group);
  const animated = [];

  // 1. Atlantic Ocean & Baía de Todos-os-Santos specular water plane
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x064e63,
    roughness: 0.16,
    metalness: 0.68,
  });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(140000, 140000), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -1.5;
  group.add(ocean);

  // 2. Coastal Bahia Headland & Pelourinho Bluff Relief
  const landMat = new THREE.MeshStandardMaterial({ color: 0x263c2a, roughness: 0.88 });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xdcc394, roughness: 0.82 });
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.9 });

  // Pelourinho / Elevador Lacerda Upper Bluff & Cidade Baixa Harbor
  const pLacerda = geo.toWorld(places.pelourinho.lat, places.pelourinho.lon, 0);
  const bluff = new THREE.Mesh(new THREE.BoxGeometry(1600, 72, 2200), cliffMat);
  bluff.position.copy(pLacerda).add(new THREE.Vector3(820, 36, 0));
  group.add(bluff);

  const harbor = new THREE.Mesh(new THREE.BoxGeometry(700, 6, 2200), sandMat);
  harbor.position.copy(pLacerda).add(new THREE.Vector3(-180, 3, 0));
  group.add(harbor);

  // Elevador Lacerda (72m Art Deco Twin Towers + Upper Cantilever Bridge)
  const artDecoMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.45 });
  const glassGlow = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const towerA = new THREE.Mesh(new THREE.BoxGeometry(24, 92, 24), artDecoMat);
  towerA.position.copy(pLacerda).add(new THREE.Vector3(0, 46, -18));
  const towerB = new THREE.Mesh(new THREE.BoxGeometry(22, 92, 22), artDecoMat);
  towerB.position.copy(pLacerda).add(new THREE.Vector3(0, 46, 18));
  const skyBridge = new THREE.Mesh(new THREE.BoxGeometry(110, 14, 58), artDecoMat);
  skyBridge.position.copy(pLacerda).add(new THREE.Vector3(38, 84, 0));
  const lacerdaStrip = new THREE.Mesh(new THREE.BoxGeometry(4, 82, 6), glassGlow);
  lacerdaStrip.position.copy(pLacerda).add(new THREE.Vector3(-12, 45, -18));
  group.add(towerA, towerB, skyBridge, lacerdaStrip);

  // Mercado Modelo Neoclassical Rotunda in Cidade Baixa
  const mercadoMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.6 });
  const mercado = new THREE.Mesh(new THREE.CylinderGeometry(68, 72, 26, 24), mercadoMat);
  mercado.position.copy(pLacerda).add(new THREE.Vector3(-180, 16, 160));
  group.add(mercado);

  // Pelourinho Colonial Sobrados (Pastel Facades on the Upper Bluff)
  const pastelColors = [0x38bdf8, 0xf472b6, 0xfacc15, 0x34d399, 0xfb923c, 0xa78bfa, 0xf87171];
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.8 });
  for (let i = 0; i < 28; i++) {
    const row = Math.floor(i / 7);
    const col = i % 7;
    const w = 36 + (i % 3) * 8;
    const h = 28 + (i % 4) * 9;
    const d = 44;
    const sMat = new THREE.MeshStandardMaterial({
      color: pastelColors[i % pastelColors.length],
      roughness: 0.65,
    });
    const sobrado = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), sMat);
    const sx = 120 + row * 95;
    const sz = -260 + col * 82;
    sobrado.position.copy(pLacerda).add(new THREE.Vector3(sx, 72 + h / 2, sz));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 12, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.copy(sobrado.position).add(new THREE.Vector3(0, h / 2 + 6, 0));
    group.add(sobrado, roof);
  }

  // Igreja e Convento de São Francisco (Baroque Twin Bell Towers)
  const churchMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.7 });
  const churchBase = new THREE.Mesh(new THREE.BoxGeometry(90, 48, 66), churchMat);
  churchBase.position.copy(pLacerda).add(new THREE.Vector3(310, 96, 20));
  group.add(churchBase);
  for (const dz of [-24, 24]) {
    const belfry = new THREE.Mesh(new THREE.BoxGeometry(22, 78, 22), churchMat);
    belfry.position.copy(pLacerda).add(new THREE.Vector3(270, 111, 20 + dz));
    const spire = new THREE.Mesh(new THREE.ConeGeometry(15, 24, 8), goldMat);
    spire.position.copy(belfry.position).add(new THREE.Vector3(0, 51, 0));
    group.add(belfry, spire);
  }

  // 3. 1990s Locadora & Rede Manchete CRT Nostalgia Shrine (Pelourinho Terrace)
  const crtSpecs = [
    ['JASPION · 1991', 'O Fantástico Jaspion · Tokusatsu', '#090d16', '#38bdf8'],
    ['SAINT SEIYA · 94', 'Os Cavaleiros do Zodíaco · Pegasus', '#13071e', '#f472b6'],
    ['DRAGON BALL Z', 'Goku Super Saiyajin · SBT / Cartoon', '#1c0d06', '#fb923c'],
  ];
  crtSpecs.forEach(([t, sub, bg, acc], idx) => {
    const crtBox = new THREE.Mesh(
      new THREE.BoxGeometry(34, 26, 24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    );
    crtBox.position.copy(pLacerda).add(new THREE.Vector3(105, 86, -90 + idx * 52));
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 20),
      new THREE.MeshBasicMaterial({ map: makeCrtTexture(THREE, t, sub, bg, acc) })
    );
    screen.position.copy(crtBox.position).add(new THREE.Vector3(-17.2, 0, 0));
    screen.rotation.y = -Math.PI / 2;
    group.add(crtBox, screen);
  });

  // 4. Farol da Barra & Forte de Santo Antônio da Barra (-13.0103, -38.5329)
  const pBarra = geo.toWorld(places.barra.lat, places.barra.lon, 0);
  const headland = new THREE.Mesh(new THREE.CylinderGeometry(420, 540, 14, 16), sandMat);
  headland.position.copy(pBarra).add(new THREE.Vector3(0, 7, 0));
  const fort = new THREE.Mesh(new THREE.CylinderGeometry(85, 96, 24, 8), cliffMat);
  fort.position.copy(pBarra).add(new THREE.Vector3(0, 24, 0));
  group.add(headland, fort);

  const darkBand = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 });
  for (let b = 0; b < 6; b++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(14 - b * 0.8, 15 - b * 0.8, 16, 18),
      b % 2 === 0 ? artDecoMat : darkBand
    );
    seg.position.copy(pBarra).add(new THREE.Vector3(0, 44 + b * 16, 0));
    group.add(seg);
  }
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(11, 11, 14, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  lantern.position.copy(pBarra).add(new THREE.Vector3(0, 142, 0));
  const beamCone = new THREE.Mesh(
    new THREE.ConeGeometry(160, 750, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beamCone.rotation.z = Math.PI / 2;
  beamCone.position.set(375, 0, 0);
  const beamPivot = new THREE.Group();
  beamPivot.position.copy(lantern.position);
  beamPivot.add(beamCone);
  group.add(lantern, beamPivot);
  animated.push((t) => {
    beamPivot.rotation.y = t * 0.85;
  });

  // 5. Orla de Salvador & Casa das Ondas · Praia de Guarajuba (-12.641, -38.057)
  const pOrla = geo.toWorld(places.orla_run.lat, places.orla_run.lon, 0);
  const orlaStrip = new THREE.Mesh(new THREE.BoxGeometry(6500, 8, 2200), landMat);
  orlaStrip.position.copy(pOrla).add(new THREE.Vector3(1800, 4, 0));
  group.add(orlaStrip);

  const pGuarajuba = geo.toWorld(places.guarajuba.lat, places.guarajuba.lon, 0);
  const beachStrip = new THREE.Mesh(new THREE.CylinderGeometry(1800, 2100, 10, 24), sandMat);
  beachStrip.position.copy(pGuarajuba).add(new THREE.Vector3(-260, 5, 0));
  const villa = new THREE.Mesh(new THREE.BoxGeometry(95, 28, 72), artDecoMat);
  villa.position.copy(pGuarajuba).add(new THREE.Vector3(-120, 24, 0));
  const villaRoof = new THREE.Mesh(new THREE.ConeGeometry(76, 18, 4), roofMat);
  villaRoof.rotation.y = Math.PI / 4;
  villaRoof.position.copy(villa.position).add(new THREE.Vector3(0, 23, 0));
  const reef = new THREE.Mesh(
    new THREE.TorusGeometry(420, 18, 10, 36, Math.PI * 1.15),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.48 })
  );
  reef.rotation.x = Math.PI / 2;
  reef.position.copy(pGuarajuba).add(new THREE.Vector3(240, 3, 0));
  group.add(beachStrip, villa, villaRoof, reef);

  return {
    group,
    update(dt, elapsed) {
      for (const fn of animated) fn(elapsed);
    },
  };
}
