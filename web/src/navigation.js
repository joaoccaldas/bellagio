/**
 * @file navigation.js
 * @governance ond.ai · Spatial Division · Bellagio & Strip Camera, Walk & Private Lift Controller
 * @purpose Handles smooth camera flight (flyTo / go), BVH floor/wall walk collision,
 *          and the Level 36 Private Lift ride (guarded by the Biometric Key).
 * @line_budget < 500 LOC (enforced by scripts/validate_governance.py)
 */

import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createNavigationController({
  camera,
  controls,
  canvas,
  S,
  W,
  floors,
  walls,
  getManifest,
  getDyn,
  getFountains,
  getVaultController,
  applyTime,
  showCaption,
}) {
  let tween = null;
  let liftTick = null;
  let doorTick = null;
  let actx = null;

  const walk = {
    yaw: 0,
    pitch: 0,
    vel: new THREE.Vector3(),
    keys: {},
    eye: 1.65,
    stick: { x: 0, y: 0 },
  };
  const ray = new THREE.Raycaster();
  ray.firstHitOnly = true;

  function flyTo(pos, target, dur = 2.4, done) {
    const p0 = camera.position.clone(), t0 = controls.target.clone();
    const p1 = pos.clone(), t1 = target.clone();
    const lift = Math.min(250, p0.distanceTo(p1) * 0.25);
    tween = {
      t: 0,
      dur,
      f: (k) => {
        const e = ease(k);
        camera.position.lerpVectors(p0, p1, e);
        camera.position.y += Math.sin(Math.PI * e) * lift;
        controls.target.lerpVectors(t0, t1, e);
        camera.lookAt(controls.target);
      },
      done,
    };
  }

  function flyP(pos, look, dur) {
    return new Promise((res) => flyTo(pos, look, dur, res));
  }

  function setMode(m, plant = true) {
    S.mode = m;
    controls.enabled = m === 'orbit';
    const btn = document.querySelector('#modeBtn');
    if (btn) btn.textContent = m === 'orbit' ? 'Walk' : 'Orbit';
    document.body.classList.toggle('walking', m === 'walk');
    if (m === 'walk' && plant) plantFeet(true);
  }

  function groundHit(x, y, z) {
    ray.set(new THREE.Vector3(x, y + 1.4, z), new THREE.Vector3(0, -1, 0));
    ray.far = 4000;
    const hits = ray.intersectObjects(floors, false);
    return hits.find((h) => h.point.y <= y + 0.3) || null;
  }

  function plantFeet(snap) {
    const hit = groundHit(camera.position.x, camera.position.y, camera.position.z);
    if (!hit) return false;
    const target = hit.point.y + walk.eye;
    if (snap || Math.abs(camera.position.y - target) > 4) camera.position.y = target;
    return true;
  }

  function wallBlocks(pos, dir, dist) {
    for (const hgt of [-1.05, -0.25]) {
      ray.set(new THREE.Vector3(pos.x, pos.y + hgt, pos.z), dir);
      ray.far = dist;
      const hit = ray.intersectObjects(walls, false)[0];
      if (!hit || hit.distance > dist) continue;
      const n = hit.face?.normal;
      if (n) {
        const up = Math.abs(n.clone().transformDirection(hit.object.matrixWorld).y);
        if (up > 0.65) continue;
      }
      return true;
    }
    return false;
  }

  function syncWalkFromCamera() {
    const d = new THREE.Vector3();
    camera.getWorldDirection(d);
    walk.yaw = Math.atan2(-d.x, -d.z);
    walk.pitch = Math.asin(clamp(d.y, -1, 1));
  }

  function stepWalk(dt) {
    const k = walk.keys;
    const f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + walk.stick.y;
    const r = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + walk.stick.x;
    const speed = (k.ShiftLeft ? 22 : 4.2) * dt;
    const fwd = new THREE.Vector3(-Math.sin(walk.yaw), 0, -Math.cos(walk.yaw));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const move = fwd.multiplyScalar(f).add(right.multiplyScalar(r));
    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(speed);
      const pos = camera.position;
      const dist = speed + 0.4;
      const tries = [move, new THREE.Vector3(move.x, 0, 0), new THREE.Vector3(0, 0, move.z)];
      for (const step of tries) {
        if (step.lengthSq() < 1e-6) continue;
        if (!wallBlocks(pos, step.clone().normalize(), dist)) {
          pos.add(step);
          break;
        }
      }
    }
    const vault = getVaultController();
    if (vault) vault.checkWalkLiftProximity(camera.position);

    const hit = groundHit(camera.position.x, camera.position.y, camera.position.z);
    const target = hit ? hit.point.y + walk.eye : camera.position.y;
    const gap = Math.abs(camera.position.y - target);
    camera.position.y = gap > 8 ? target : lerp(camera.position.y, target, 1 - Math.exp(-dt * 12));
    const look = new THREE.Vector3(
      -Math.sin(walk.yaw) * Math.cos(walk.pitch),
      Math.sin(walk.pitch),
      -Math.cos(walk.yaw) * Math.cos(walk.pitch)
    );
    camera.lookAt(camera.position.clone().add(look));
    controls.target.copy(camera.position).add(look.multiplyScalar(4));
  }

  function isPenthousePlace(place) {
    if (!place) return false;
    if (place.lift === 'up') return true;
    if ((place.group || '').toLowerCase().includes('penthouse')) return true;
    if (Array.isArray(place.pos) && place.pos[2] >= 95 && place.name !== 'The Strip from above') return true;
    return false;
  }

  function go(place, dur = 2.6) {
    if (S.busy || !place) return;
    const vault = getVaultController();
    if (isPenthousePlace(place) && vault) {
      vault.guardAccess(
        () => executeGo(place, dur),
        `Forbidden pass, you need a key — Unlock biometric key to enter ${place.name}.`
      );
      return;
    }
    executeGo(place, dur);
  }

  function executeGo(place, dur = 2.6) {
    document.body.dataset.place = place.name;
    const p = W(...place.pos), t = W(...place.look);
    setMode(place.walk ? 'walk' : 'orbit', false);
    if (place.walk) S.walkY = place.pos[2] - 1.65;
    flyTo(p, t, dur, () => {
      if (place.walk) {
        syncWalkFromCamera();
        plantFeet(true);
      }
    });
    S.tod = place.tod !== undefined ? place.tod : 0.5;
    applyTime();
    const fountains = getFountains();
    if (place.show && fountains) fountains.play(place.show);
    showCaption(place);
  }

  function slideDoors(doors, lvl, open) {
    return new Promise((res) => {
      const set = doors.filter((o) => o.userData.level === lvl);
      let t = 0;
      doorTick = (dt) => {
        t += dt;
        const k = ease(clamp(t / 1.3));
        for (const o of set) o.position.x = o.userData.rest.x + o.userData.side * (open ? k : 1 - k) * 0.9;
        if (t >= 1.3) {
          doorTick = null;
          res();
        }
      };
    });
  }

  function chime() {
    try {
      actx = actx || new AudioContext();
      for (const [f, d] of [[1318.5, 0], [1046.5, 0.18]]) {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0, actx.currentTime + d);
        g.gain.linearRampToValueAtTime(0.08, actx.currentTime + d + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d + 1.2);
        o.connect(g).connect(actx.destination);
        o.start(actx.currentTime + d);
        o.stop(actx.currentTime + d + 1.3);
      }
    } catch (_) {}
  }

  async function rideLift(up = true) {
    const dyn = getDyn(), manifest = getManifest(), vault = getVaultController();
    if (S.busy || !dyn?.lift || !manifest) return;
    if (up && vault) {
      vault.guardAccess(
        () => executeRideLift(true),
        'Forbidden pass, you need a key — Present your Touch ID Biometric Key to unlock the Level 36 Private Lift.'
      );
      return;
    }
    await executeRideLift(up);
  }

  async function executeRideLift(up = true) {
    const dyn = getDyn(), manifest = getManifest();
    if (S.busy || !dyn?.lift || !manifest) return;
    S.busy = true;
    setMode('walk');
    const L = manifest.lift, top = L.top;
    const cab = dyn.lift.find((o) => o.name.startsWith('DYN_lift_cab'));
    const doors = dyn.lift.filter((o) => o.name.includes('_door_'));
    const lvl = up ? 'g' : 'p', dest = up ? 'p' : 'g';
    const z0 = up ? 0 : top, z1 = up ? top : 0;
    const hall = W(L.x, L.y - 4.2, z0 + 1.65), inside = W(L.x, L.y + 0.2, z0 + 1.65);
    cab.position.y = cab.userData.rest.y + z0;
    await flyP(hall, W(L.x, L.y + 3, z0 + 1.6), 1.6);
    const ind = document.querySelector('#lift');
    ind.classList.add('on');
    ind.querySelector('b').textContent = up ? 'L' : '36';
    await slideDoors(doors, lvl, 1);
    chime();
    await flyP(inside, W(L.x, L.y - 5, z0 + 1.6), 1.4);
    await slideDoors(doors, lvl, 0);
    const dur = 12;
    await new Promise((res) => {
      let t = 0;
      liftTick = (dt) => {
        t += dt;
        const k = clamp(t / dur);
        const e = k < 0.1 ? (k / 0.1) ** 2 * 0.05 : k > 0.9 ? 1 - ((1 - k) / 0.1) ** 2 * 0.05 : 0.05 + ((k - 0.1) / 0.8) * 0.9;
        const z = lerp(z0, z1, e);
        cab.position.y = cab.userData.rest.y + z;
        camera.position.y = z + 1.65 + Math.sin(t * 13) * 0.002;
        const floor = Math.max(1, Math.round(z / (top / 35)) + (z > 1 ? 1 : 0));
        ind.querySelector('b').textContent = z < 1 ? 'L' : floor >= 36 ? '36' : String(floor);
        if (k >= 1) {
          liftTick = null;
          res();
        }
      };
    });
    chime();
    await slideDoors(doors, dest, 1);
    await flyP(W(L.x, L.y - 4.2, z1 + 1.65), W(L.x, L.y - 9, z1 + 1.7), 1.6);
    if (up) await flyP(W(L.x - 3.4, L.y - 3.6, z1 + 1.65), W(L.x - 5.5, L.y + 14, z1 + 2.0), 2.0);
    await slideDoors(doors, dest, 0);
    ind.classList.remove('on');
    S.walkY = z1;
    syncWalkFromCamera();
    S.busy = false;
    showCaption(
      up
        ? {
            name: 'The Penthouse · Level 36 (Biometric Key Verified)',
            note: 'Personal Memory Universe active: explore Lake Como Salon photos, Library flight/hotel dossiers & Glass Gallery Strava tracks.',
            evidence: 'A · biometric vault',
          }
        : { name: 'Lobby level', note: 'Back on the ground floor.' }
    );
  }

  // Input listeners
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (S.mode === 'walk') {
      drag = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (S.mode !== 'walk' || !drag) return;
    walk.yaw -= (e.clientX - drag.x) * 0.0035;
    walk.pitch = clamp(walk.pitch - (e.clientY - drag.y) * 0.0035, -1.35, 1.35);
    drag = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointerup', () => {
    drag = null;
  });

  return {
    walk,
    flyTo,
    go,
    setMode,
    syncWalkFromCamera,
    rideLift,
    update(dt) {
      if (tween) {
        tween.t += dt;
        const k = clamp(tween.t / tween.dur);
        tween.f(k);
        if (k >= 1) {
          const d = tween.done;
          tween = null;
          if (d) d();
        }
      }
      if (doorTick) doorTick(dt);
      if (liftTick) liftTick(dt);
      if (S.mode === 'walk' && !tween && !liftTick) stepWalk(dt);
      if (S.mode === 'orbit' && !tween) controls.update();
    },
  };
}
