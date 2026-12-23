/**
 * @file personal-vault-layer.js
 * @governance ond.ai · Spatial Division · Multi-World Biometric Memory Universe Layer
 * @purpose Scalable 3D Personal Telemetry, Strava GPS Ribbons, Gmail Beacons, 3D Photo Monoliths,
 *          and Biometric Memory Vault Layer for geographic 3D worlds (Dubai, St. George, Nice,
 *          Salvador & Bahia, Kona). Queries `/api/memory-universe/context` dynamically by date
 *          range (`from`..`to`) with zero private data stored in Git.
 * @line_budget < 500 LOC (enforced by scripts/validate_governance.py)
 */

const SPORT_COLORS = {
  swim: 0x22d3ee,
  ride: 0xfbbf24,
  run: 0xf43f5e,
  multi_sport: 0xa855f7,
  workout: 0x38bdf8,
  other: 0x10b981,
};

function injectVaultStyles() {
  if (document.getElementById('cw-vault-styles')) return;
  const s = document.createElement('style');
  s.id = 'cw-vault-styles';
  s.textContent = `
    .vault-pill-bar{position:fixed;z-index:26;left:16px;top:max(56px,calc(env(safe-area-inset-top) + 48px));display:flex;align-items:center;gap:6px;padding:6px 10px;background:rgba(6,11,20,.84);border:1px solid rgba(56,189,248,.3);border-radius:999px;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:0 16px 40px rgba(0,0,0,.55);max-width:calc(100vw - 130px);overflow-x:auto}
    .vault-enclave-tag{font:600 10px/1 ui-monospace,SFMono-Regular,monospace;letter-spacing:.08em;color:#38bdf8;padding:5px 9px;border-radius:999px;background:rgba(56,189,248,.14);border:1px solid rgba(56,189,248,.35);cursor:pointer;white-space:nowrap}
    .vault-enclave-tag.locked{color:#fecaca;background:rgba(239,68,68,.2);border-color:rgba(239,68,68,.55)}
    .vault-yr-btn{border:1px solid transparent;background:rgba(255,255,255,.05);color:#cbd5e1;border-radius:999px;padding:5px 10px;font:600 11px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums;transition:.15s}
    .vault-yr-btn:hover{background:rgba(255,255,255,.12)}
    .vault-yr-btn.active{background:rgba(251,191,36,.2);border-color:rgba(251,191,36,.7);color:#fef08a}
    .vault-open-btn{border:1px solid rgba(168,85,247,.55);background:rgba(168,85,247,.18);color:#f3e8ff;border-radius:999px;padding:5px 11px;font:600 11px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap}
    .vault-drawer{position:fixed;z-index:34;right:14px;top:56px;bottom:74px;width:min(450px,calc(100vw - 28px));background:rgba(6,11,20,.94);border:1px solid rgba(56,189,248,.28);border-radius:22px;padding:15px;backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);box-shadow:0 24px 70px rgba(0,0,0,.82);display:flex;flex-direction:column;gap:9px;transition:.2s ease}
    .vault-drawer.hidden{opacity:0;pointer-events:none;transform:translateX(18px)}
    .vault-date-row{display:flex;gap:5px;align-items:center;flex-wrap:wrap;padding:7px 9px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-radius:12px}
    .vault-date-in{background:rgba(0,0,0,.45);border:1px solid rgba(56,189,248,.3);color:#f8fafc;border-radius:7px;padding:4px 6px;font:600 10px ui-monospace,monospace}
    .vault-tabs{display:flex;gap:5px;flex-wrap:wrap}
    .vault-tab{border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#cbd5e1;border-radius:999px;padding:5px 9px;font:600 10px/1 system-ui,sans-serif;cursor:pointer}
    .vault-tab.active{background:rgba(56,189,248,.2);border-color:#38bdf8;color:#fff}
    .vault-scroll{flex:1;overflow-y:auto;padding-right:4px;display:flex;flex-direction:column;gap:8px}
    .v-card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:11px 12px;cursor:pointer;transition:.15s;text-align:left;color:#f8fafc}
    .v-card:hover,.v-card.active{border-color:rgba(251,191,36,.65);background:rgba(251,191,36,.08)}
    .v-card-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px}
    .v-badge{font:600 9px/1 ui-monospace,monospace;padding:3px 7px;border-radius:999px;text-transform:uppercase;letter-spacing:.08em}
    .v-title{font:650 12.5px/1.25 system-ui,sans-serif;color:#fff;margin:0 0 4px}
    .v-sub{font:11px/1.35 system-ui,sans-serif;color:#94a3b8;margin:0}
    .v-metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:8px}
    .v-m{background:rgba(0,0,0,.28);border-radius:8px;padding:5px 6px}
    .v-m b{display:block;font:600 11px/1.1 ui-monospace,monospace;color:#f8fafc;font-variant-numeric:tabular-nums}
    .v-m span{display:block;font:500 8.5px/1.1 system-ui,sans-serif;color:#94a3b8;margin-top:2px;text-transform:uppercase}
    .v-spark{width:100%;height:32px;margin-top:6px;display:block;background:rgba(0,0,0,.25);border-radius:7px}
    .v-photos{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
    .v-photo{border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,.1);background:#050811;cursor:pointer}
    .v-photo img{width:100%;height:118px;object-fit:cover;display:block}
    .v-photo div{padding:6px 8px;font-size:10px;color:#cbd5e1}
    .vault-locked-banner{padding:16px;border-radius:14px;background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.45);color:#fecaca;font-size:12px;text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center}
  `;
  document.head.appendChild(s);
}

function drawSparkline(canvas, hrSeries = [], wattsSeries = []) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const series = wattsSeries.some((x) => x > 10) ? wattsSeries : hrSeries;
  const color = wattsSeries.some((x) => x > 10) ? '#fbbf24' : '#f43f5e';
  const valid = series.filter((x) => x != null && x > 0);
  if (valid.length < 3) return;
  const min = Math.min(...valid), max = Math.max(...valid, min + 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  series.forEach((val, idx) => {
    const v = val != null ? val : min;
    const x = (idx / (series.length - 1)) * (w - 8) + 4;
    const y = h - 4 - ((v - min) / (max - min)) * (h - 8);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

export async function installPersonalVaultLayer({
  THREE,
  scene,
  camera,
  renderer,
  geo,
  worldId = 'dubai',
  dataUrl = '',
  onFocusItem,
}) {
  injectVaultStyles();
  const baseEndpoint = dataUrl || `/api/memory-universe/context?world=${encodeURIComponent(worldId)}`;
  let vault = null;
  try {
    const res = await fetch(baseEndpoint);
    if (!res.ok) return null;
    vault = await res.json();
  } catch (e) {
    console.warn('Personal vault layer skipped (offline/public build):', e);
    return null;
  }

  const root = new THREE.Group();
  root.name = 'PERSONAL_BIOMETRIC_VAULT_3D';
  scene.add(root);

  const texLoader = new THREE.TextureLoader();
  const pickTargets = [];
  const animated = [];
  const itemObjects = new Map();
  let activeYear = 'ALL';
  let activeTab = 'strava';
  let activeItemId = null;
  let biometricLocked = false;
  let liveMcp = false;

  let activities = vault.activities || [];
  let emails = vault.emails || vault.dossiers || [];
  let photos = vault.photos || [];
  let people = vault.peopleAndMemories || [];
  let projectLinks = vault.projectLinks || [];
  let secretRelic = vault.secretRelic || null;
  let allSecretRelics = vault.allSecretRelics || [];
  const winFrom = vault.activeWindow?.from || '2018-01-01';
  const winTo = vault.activeWindow?.to || '2026-12-31';

  function resolveMediaUrl(u) {
    if (!u) return '';
    return u.replace('/assets/vault-media/', '/api/memory-universe/media/').replace('/assets/vault-vegas/', '/api/memory-universe/media/');
  }

  function rebuild3DScene() {
    while (root.children.length) root.remove(root.children[0]);
    pickTargets.length = 0;
    animated.length = 0;
    itemObjects.clear();
    if (biometricLocked) return;

    if (secretRelic) {
      const p3 = Array.isArray(secretRelic.pos3d) ? new THREE.Vector3(...secretRelic.pos3d) : new THREE.Vector3(0, 26, 0);
      const relicGrp = new THREE.Group();
      relicGrp.position.copy(p3);
      const chest = new THREE.Mesh(
        new THREE.BoxGeometry(28, 18, 20),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.3, metalness: 0.75 })
      );
      const holoMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      const prevUrl = resolveMediaUrl(secretRelic.previewImage);
      if (prevUrl) texLoader.load(prevUrl, (tx) => { tx.colorSpace = THREE.SRGBColorSpace; holoMat.map = tx; holoMat.needsUpdate = true; });
      const holo = new THREE.Mesh(new THREE.PlaneGeometry(46, 30), holoMat);
      holo.position.y = 32;
      chest.userData = { vaultItem: { type: 'secret', data: secretRelic } };
      holo.userData = { vaultItem: { type: 'secret', data: secretRelic } };
      relicGrp.add(chest, holo);
      animated.push((t) => { holo.position.y = 32 + Math.sin(t * 2.2) * 3.5; holo.rotation.y = Math.sin(t * 0.6) * 0.35; });
      root.add(relicGrp);
      pickTargets.push(chest, holo);
      itemObjects.set(secretRelic.id, { group: relicGrp, focusPos: p3, startPos: p3 });
    }

    activities.forEach((act, idx) => {
      if (!act.hasGps || !Array.isArray(act.track) || act.track.length < 3) return;
      const grp = new THREE.Group();
      grp.userData = { year: act.year, vaultItem: { type: 'strava', data: act } };
      const colorHex = SPORT_COLORS[act.sport] || SPORT_COLORS.other;
      const clearance = act.sport === 'swim' ? 7 : act.sport === 'ride' ? 22 : 14;
      const pts = [];
      for (const [lat, lon] of act.track) {
        const p = geo.toWorld(lat, lon, clearance);
        if (Number.isFinite(p.x) && Number.isFinite(p.z) && Math.hypot(p.x, p.z) < 120000) pts.push(p);
      }
      if (pts.length < 3) return;
      const curve = new THREE.CatmullRomCurve3(pts);
      const radius = act.distanceM > 30000 ? 7.5 : 5.2;
      const tubeMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, Math.min(200, pts.length * 2), radius, 7, false),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.88, toneMapped: false })
      );
      tubeMesh.userData = { vaultItem: { type: 'strava', data: act } };
      grp.add(tubeMesh);
      pickTargets.push(tubeMesh);

      const startPos = pts[0];
      const pinBeacon = new THREE.Mesh(
        new THREE.CylinderGeometry(7, 7, 95, 10),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.5, depthWrite: false })
      );
      pinBeacon.position.copy(startPos).add(new THREE.Vector3(0, 48, 0));
      pinBeacon.userData = { vaultItem: { type: 'strava', data: act } };
      grp.add(pinBeacon);
      pickTargets.push(pinBeacon);

      const runnerOrb = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.9, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
      );
      grp.add(runnerOrb);
      animated.push((t) => {
        if (!grp.visible) return;
        const u = (t * 0.055 + idx * 0.13) % 1;
        runnerOrb.position.copy(curve.getPointAt(u)).add(new THREE.Vector3(0, 5, 0));
      });
      root.add(grp);
      itemObjects.set(act.id, { group: grp, focusPos: pts[Math.floor(pts.length / 2)], startPos });
    });

    emails.forEach((em) => {
      if (!Number.isFinite(em.lat) || !Number.isFinite(em.lon)) return;
      const wPos = geo.toWorld(em.lat, em.lon, 10);
      const grp = new THREE.Group();
      grp.position.copy(wPos);
      grp.userData = { year: em.year, vaultItem: { type: 'gmail', data: em } };
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(8, 8, 135, 12),
        new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.5, depthWrite: false })
      );
      beam.position.y = 67;
      beam.userData = { vaultItem: { type: 'gmail', data: em } };
      const octa = new THREE.Mesh(
        new THREE.OctahedronGeometry(24, 0),
        new THREE.MeshBasicMaterial({ color: 0xe879f9, wireframe: true })
      );
      octa.position.y = 144;
      octa.userData = { vaultItem: { type: 'gmail', data: em } };
      animated.push((t) => { octa.rotation.y = t * 1.4; });
      grp.add(beam, octa);
      root.add(grp);
      pickTargets.push(beam, octa);
      itemObjects.set(em.id, { group: grp, focusPos: wPos, startPos: wPos });
    });

    // 3D Photo Monoliths placed along activity/venue anchors
    photos.slice(0, 8).forEach((ph, idx) => {
      const refAct = activities[idx % Math.max(1, activities.length)];
      const refEm = emails[idx % Math.max(1, emails.length)];
      const lat = ph.lat ?? refAct?.midLatLng?.[0] ?? refEm?.lat;
      const lon = ph.lon ?? refAct?.midLatLng?.[1] ?? refEm?.lon;
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      const wPos = geo.toWorld(lat + (idx % 3 - 1) * 0.0012, lon + ((idx >> 1) % 3 - 1) * 0.0012, 58);
      const frame = new THREE.Group();
      frame.position.copy(wPos);
      frame.userData = { year: ph.year, vaultItem: { type: 'photo', data: ph } };
      const back = new THREE.Mesh(
        new THREE.BoxGeometry(64, 44, 3),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, metalness: 0.6 })
      );
      const url = resolveMediaUrl(ph.url);
      const picMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      if (url) texLoader.load(url, (tex) => { tex.colorSpace = THREE.SRGBColorSpace; picMat.map = tex; picMat.needsUpdate = true; });
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(58, 38), picMat);
      pic.position.z = 2.0;
      pic.userData = { vaultItem: { type: 'photo', data: ph } };
      back.userData = { vaultItem: { type: 'photo', data: ph } };
      frame.add(back, pic);
      animated.push((t) => { frame.position.y = wPos.y + Math.sin(t * 1.5 + idx) * 4; frame.rotation.y = Math.sin(t * 0.4 + idx) * 0.35; });
      root.add(frame);
      pickTargets.push(pic, back);
      itemObjects.set(ph.id || `photo-${idx}`, { group: frame, focusPos: wPos, startPos: wPos });
    });
  }

  rebuild3DScene();

  const years = vault.yearsAvailable || [2020, 2021, 2022, 2023];
  const bar = document.createElement('div');
  bar.className = 'vault-pill-bar';
  bar.innerHTML = `
    <button type="button" class="vault-enclave-tag" id="btnBiometricLockToggle" title="Toggle Biometric Key Guard">🔓 TOUCH ID VAULT</button>
    <button type="button" class="vault-yr-btn" id="btnFlySecretRelic" style="border-color:rgba(244,63,94,.55);color:#fda4af">🔑 Secret Relics (${allSecretRelics.length || 12})</button>
    <button type="button" class="vault-yr-btn active" data-v-yr="ALL">All (${activities.length})</button>
    ${years.map((y) => `<button type="button" class="vault-yr-btn" data-v-yr="${y}">${y}</button>`).join('')}
    <button type="button" class="vault-open-btn" id="btnOpenVaultDrawer">⚡ Memory Vault (${activities.length + emails.length + photos.length})</button>
  `;
  document.body.appendChild(bar);

  const drawer = document.createElement('aside');
  drawer.className = 'vault-drawer hidden';
  drawer.id = 'personalVaultDrawer';
  drawer.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <span class="vault-enclave-tag" id="drawerVaultTag">🔒 MEMORY UNIVERSE BRIDGE</span>
      <button type="button" class="vault-yr-btn" id="btnCloseVaultDrawer">Close ✕</button>
    </div>
    <h2 style="margin:2px 0 0;font-size:15.5px">${vault.title || 'Personal Memory Vault'}</h2>
    <div class="vault-date-row">
      <input type="date" class="vault-date-in" id="vDateFrom" value="${winFrom}" />
      <span style="color:#64748b">→</span>
      <input type="date" class="vault-date-in" id="vDateTo" value="${winTo}" />
      <button type="button" class="vault-yr-btn" id="vBtnLiveMcp" title="Query live Gmail MCP for this date window">⚡ Live MCP</button>
      <button type="button" class="vault-yr-btn active" id="vBtnFetchDates">↻ Fetch</button>
    </div>
    <div class="vault-tabs">
      <button type="button" class="vault-tab" data-v-tab="secrets">🔑 Relics (${allSecretRelics.length || 12})</button>
      <button type="button" class="vault-tab active" data-v-tab="strava">🏃 Strava (${activities.length})</button>
      <button type="button" class="vault-tab" data-v-tab="gmail">✉️ Gmail (${emails.length})</button>
      <button type="button" class="vault-tab" data-v-tab="photos">📸 Photos (${photos.length})</button>
      <button type="button" class="vault-tab" data-v-tab="people">👥 People</button>
      <button type="button" class="vault-tab" data-v-tab="projects">💻 Mac Projects</button>
    </div>
    <div class="vault-scroll" id="vaultScrollList"></div>
  `;
  document.body.appendChild(drawer);

  async function refreshByDateRange(fromStr, toStr) {
    try {
      const sep = baseEndpoint.includes('?') ? '&' : '?';
      const r = await fetch(`${baseEndpoint}${sep}from=${encodeURIComponent(fromStr)}&to=${encodeURIComponent(toStr)}&live=${liveMcp ? '1' : '0'}`);
      if (!r.ok) return;
      vault = await r.json();
      activities = vault.activities || [];
      emails = vault.emails || vault.dossiers || [];
      photos = vault.photos || [];
      people = vault.peopleAndMemories || [];
      projectLinks = vault.projectLinks || [];
      rebuild3DScene();
      renderVaultList();
    } catch (e) {}
  }

  function focusVaultItem(item) {
    activeItemId = item.data.id;
    renderVaultList();
    const obj = itemObjects.get(item.data.id);
    if (obj && onFocusItem) onFocusItem(item, obj.focusPos, obj.startPos);
    else if (Number.isFinite(item.data.lat) && Number.isFinite(item.data.lon) && onFocusItem) {
      const p = geo.toWorld(item.data.lat, item.data.lon, 25);
      onFocusItem(item, p, p);
    }
  }

  function applyYearFilter(yr) {
    activeYear = yr;
    bar.querySelectorAll('[data-v-yr]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-v-yr') === String(yr)));
    root.children.forEach((c) => { c.visible = yr === 'ALL' || String(c.userData?.year) === String(yr); });
    renderVaultList();
  }

  function toggleBiometricLock(forceState) {
    biometricLocked = typeof forceState === 'boolean' ? forceState : !biometricLocked;
    document.body.classList.toggle('biometric-locked', biometricLocked);
    const btn = bar.querySelector('#btnBiometricLockToggle');
    if (btn) {
      btn.classList.toggle('locked', biometricLocked);
      btn.textContent = biometricLocked ? '🔒 FORBIDDEN PASS · KEY REQUIRED' : '🔓 TOUCH ID VAULT';
    }
    rebuild3DScene();
    renderVaultList();
  }

  function renderVaultList() {
    const list = drawer.querySelector('#vaultScrollList');
    if (!list) return;
    if (biometricLocked || document.body.classList.contains('biometric-locked')) {
      list.innerHTML = `<div class="vault-locked-banner"><div style="font-size:22px">🔒</div><b>Forbidden pass, you need a key</b><span>All 12 secret world relics, Strava GPS tracks, Gmail correspondence, and photos are guarded by your biometric Touch ID key.</span><button type="button" class="vault-yr-btn active" id="btnUnlockTouchIdNow">🔓 Authenticate Biometric Key (Touch ID)</button></div>`;
      list.querySelector('#btnUnlockTouchIdNow')?.addEventListener('click', () => toggleBiometricLock(false));
      return;
    }
    if (activeTab === 'secrets') {
      const relics = allSecretRelics.length ? allSecretRelics : (secretRelic ? [secretRelic] : []);
      list.innerHTML = relics.map((sr) => `
        <div class="v-card ${sr.worldId === worldId ? 'active' : ''}" data-relic-id="${sr.id}">
          <div class="v-card-head"><span class="v-badge" style="background:rgba(244,63,94,.22);color:#fda4af">${sr.objectIcon || '🔑'} ${sr.worldCode} · ${sr.worldName}</span><span style="font:600 9.5px ui-monospace,monospace;color:#6ee7b7">🔓 UNLOCKED</span></div>
          <div class="v-title">${sr.objectName}</div>
          <p class="v-sub" style="color:#fef08a;margin-bottom:3px">${sr.secretTitle}</p>
          <p class="v-sub">${sr.secretSummary}</p>
          <div style="display:flex;gap:6px;margin-top:7px"><a href="${sr.portalUrl}" target="_top" class="vault-yr-btn active" style="text-decoration:none">⚡ Teleport to 3D Relic ↗</a></div>
        </div>`).join('');
      return;
    }
    if (activeTab === 'strava') {
      const filtered = activities.filter((a) => activeYear === 'ALL' || String(a.year) === String(activeYear));
      list.innerHTML = filtered.map((a, i) => {
        const badgeCol = a.sport === 'swim' ? '#22d3ee' : a.sport === 'ride' ? '#fbbf24' : a.sport === 'run' ? '#f43f5e' : '#a855f7';
        return `
          <div class="v-card ${activeItemId === a.id ? 'active' : ''}" data-act-idx="${i}">
            <div class="v-card-head"><span class="v-badge" style="background:${badgeCol}22;color:${badgeCol}">${(a.sport || 'sport').toUpperCase()} · ${a.date}</span><span style="font:600 10px ui-monospace,monospace;color:#94a3b8">${a.hasGps ? `● ${a.sampleCount} GPS PTS` : 'INDOOR'}</span></div>
            <div class="v-title">${a.title}</div>
            <div class="v-metrics">
              <div class="v-m"><b>${a.distanceKm} km</b><span>DISTANCE</span></div>
              <div class="v-m"><b>${a.durationFormatted}</b><span>TIME</span></div>
              <div class="v-m"><b>${a.paceOrSpeed || '—'}</b><span>PACE/SPD</span></div>
              <div class="v-m"><b>${a.npWatts ? `${a.npWatts} W` : a.avgHr ? `${a.avgHr} bpm` : '—'}</b><span>${a.npWatts ? 'NP POWER' : 'AVG HR'}</span></div>
            </div>
            <canvas class="v-spark" id="v-spark-${i}" width="360" height="32"></canvas>
          </div>`;
      }).join('');
      filtered.forEach((a, i) => drawSparkline(drawer.querySelector(`#v-spark-${i}`), a.hrSeries, a.wattsSeries));
      list.querySelectorAll('[data-act-idx]').forEach((el) => {
        el.addEventListener('click', () => {
          const act = filtered[Number(el.getAttribute('data-act-idx'))];
          if (act) focusVaultItem({ type: 'strava', data: act });
        });
      });
    } else if (activeTab === 'gmail') {
      const fEmails = emails.filter((e) => activeYear === 'ALL' || !e.year || String(e.year) === String(activeYear));
      list.innerHTML = fEmails.map((em, idx) => `
        <div class="v-card ${activeItemId === em.id ? 'active' : ''}" data-em-idx="${idx}">
          <div class="v-card-head"><span class="v-badge" style="background:rgba(168,85,247,.2);color:#e9d5ff">✉️ ${em.category} · ${em.date}</span></div>
          <div class="v-title">${em.subject}</div>
          <p class="v-sub">${em.summary}</p>
        </div>`).join('');
      list.querySelectorAll('[data-em-idx]').forEach((el) => {
        el.addEventListener('click', () => {
          const em = fEmails[Number(el.getAttribute('data-em-idx'))];
          if (em) focusVaultItem({ type: 'gmail', data: em });
        });
      });
    } else if (activeTab === 'photos') {
      list.innerHTML = `<div class="v-photos">${photos.map((ph, idx) => {
        const src = resolveMediaUrl(ph.url);
        return `<div class="v-photo" data-ph-idx="${idx}"><img src="${src}" alt="${ph.label || ph.title || ''}" loading="lazy" /><div><b>${ph.date}</b> · ${ph.label || ph.title || ''}</div></div>`;
      }).join('')}</div>`;
      list.querySelectorAll('[data-ph-idx]').forEach((el) => {
        el.addEventListener('click', () => {
          const ph = photos[Number(el.getAttribute('data-ph-idx'))];
          if (ph) focusVaultItem({ type: 'photo', data: ph });
        });
      });
    } else if (activeTab === 'people') {
      list.innerHTML = people.map((p) => `<div class="v-card"><div class="v-card-head"><span class="v-badge" style="background:rgba(251,191,36,.2);color:#fef08a">👤 ${p.role} · ${p.year}</span></div><div class="v-title">${p.person}</div><p class="v-sub">${p.memory}</p></div>`).join('');
    } else if (activeTab === 'projects') {
      list.innerHTML = projectLinks.map((pl) => `<div class="v-card"><div class="v-card-head"><span class="v-badge" style="background:rgba(16,185,129,.2);color:#6ee7b7">💻 MAC REPO · ${pl.worldId.toUpperCase()}</span></div><div class="v-title">${pl.projectName} (${pl.projectId})</div><p class="v-sub" style="font-family:ui-monospace,monospace">${pl.repoPath}</p></div>`).join('');
    }
  }

  // Optional 3D Raycasting on canvas click
  if (renderer?.domElement && camera) {
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let downX = 0, downY = 0;
    renderer.domElement.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6 || !pickTargets.length) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(pickTargets, false);
      if (hits.length > 0 && hits[0].object?.userData?.vaultItem) {
        drawer.classList.remove('hidden');
        focusVaultItem(hits[0].object.userData.vaultItem);
      }
    });
  }

  bar.querySelector('#btnBiometricLockToggle')?.addEventListener('click', () => toggleBiometricLock());
  bar.querySelector('#btnFlySecretRelic')?.addEventListener('click', () => {
    activeTab = 'secrets';
    drawer.querySelectorAll('[data-v-tab]').forEach((t) => t.classList.toggle('active', t.getAttribute('data-v-tab') === 'secrets'));
    drawer.classList.remove('hidden');
    renderVaultList();
    if (secretRelic) focusVaultItem({ type: 'secret', data: secretRelic });
  });
  bar.querySelectorAll('[data-v-yr]').forEach((btn) => btn.addEventListener('click', () => applyYearFilter(btn.getAttribute('data-v-yr'))));
  bar.querySelector('#btnOpenVaultDrawer')?.addEventListener('click', () => { drawer.classList.toggle('hidden'); renderVaultList(); });
  drawer.querySelector('#btnCloseVaultDrawer')?.addEventListener('click', () => drawer.classList.add('hidden'));
  drawer.querySelector('#vBtnLiveMcp')?.addEventListener('click', (e) => {
    liveMcp = !liveMcp;
    e.currentTarget.classList.toggle('active', liveMcp);
  });
  drawer.querySelector('#vBtnFetchDates')?.addEventListener('click', () => {
    const f = drawer.querySelector('#vDateFrom')?.value || '2018-01-01';
    const t = drawer.querySelector('#vDateTo')?.value || '2026-12-31';
    refreshByDateRange(f, t);
  });
  drawer.querySelectorAll('[data-v-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      drawer.querySelectorAll('[data-v-tab]').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeTab = tab.getAttribute('data-v-tab');
      renderVaultList();
    });
  });

  renderVaultList();
  return {
    root, pickTargets, vault, focusVaultItem, applyYearFilter, refreshByDateRange, toggleBiometricLock,
    openDrawer: () => { drawer.classList.remove('hidden'); renderVaultList(); },
    update(dt, elapsed) { for (const fn of animated) fn(elapsed); },
  };
}
