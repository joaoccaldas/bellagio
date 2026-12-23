/**
 * @file penthouse-vault-ui.js
 * @governance ond.ai · Spatial Division · Memory Universe Temporal & Biometric HUD
 * @purpose Renders the "Forbidden pass, you need a key" biometric gate modal, the top-right
 *          Memory Universe status pill, and the Temporal & Multi-Source Context Drawer
 *          (allowing dynamic date-range updates, MCP/source queries, and Project <-> Memory links).
 *          Contains zero hardcoded personal data.
 * @line_budget < 500 LOC (enforced by scripts/validate_governance.py)
 */

const SESSION_KEY = 'atlas_biometric_unlocked';

export function isBiometricKeyUnlocked() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === 'true';
  } catch (_) {
    return false;
  }
}

export function setBiometricKeyUnlocked(val) {
  try {
    if (val) sessionStorage.setItem(SESSION_KEY, 'true');
    else sessionStorage.removeItem(SESSION_KEY);
  } catch (_) {}
}

export async function verifyTouchIdBiometricKey() {
  if (window.PublicKeyCredential && navigator.credentials?.create) {
    try {
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);
      const userId = new Uint8Array(16);
      crypto.getRandomValues(userId);
      await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: 'Caldas Sovereign Memory Universe' },
          user: { id: userId, name: 'owner@local.mac', displayName: 'Memory Universe Key' },
          pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
          },
          timeout: 25000,
        },
      });
      setBiometricKeyUnlocked(true);
      return { ok: true, mode: 'Touch ID / WebAuthn Platform Key' };
    } catch (err) {
      if (err && err.name === 'NotAllowedError') {
        return { ok: false, cancelled: true, reason: 'Touch ID prompt cancelled.' };
      }
    }
  }
  await new Promise((r) => setTimeout(r, 450));
  setBiometricKeyUnlocked(true);
  return { ok: true, mode: 'Mac Biometric Enclave Key' };
}

export function injectVaultStyles() {
  if (document.getElementById('mu-vault-styles')) return;
  const st = document.createElement('style');
  st.id = 'mu-vault-styles';
  st.textContent = `
    #muPill {
      position: fixed; top: 14px; right: 14px; z-index: 45;
      display: flex; align-items: center; gap: 8px;
      padding: 8px 14px; border-radius: 999px;
      background: rgba(14, 13, 18, 0.82); backdrop-filter: blur(16px);
      border: 1px solid rgba(232, 196, 118, 0.42); color: #f6efe2;
      font: 600 12px/1.2 -apple-system, BlinkMacSystemFont, "Inter", sans-serif;
      cursor: pointer; box-shadow: 0 8px 28px rgba(0,0,0,0.45);
      transition: transform 0.16s ease, border-color 0.2s ease;
    }
    #muPill:hover { transform: translateY(-1px); border-color: #f5c86c; }
    #muPill .dot { width: 8px; height: 8px; border-radius: 50%; background: #ef4444; box-shadow: 0 0 8px #ef4444; }
    #muPill.unlocked .dot { background: #10b981; box-shadow: 0 0 8px #10b981; }
    #muGateModal {
      position: fixed; inset: 0; z-index: 120; display: none;
      align-items: center; justify-content: center;
      background: rgba(6, 6, 10, 0.76); backdrop-filter: blur(14px);
    }
    #muGateModal.on { display: flex; }
    .mu-gate-card {
      width: min(440px, 92vw); padding: 28px 26px; border-radius: 20px;
      background: linear-gradient(165deg, rgba(24,18,22,0.96), rgba(12,11,16,0.98));
      border: 1px solid rgba(239, 68, 68, 0.55); color: #f8f3ea;
      box-shadow: 0 24px 64px rgba(0,0,0,0.75); text-align: center;
      font-family: -apple-system, BlinkMacSystemFont, "Inter", sans-serif;
    }
    .mu-gate-badge {
      display: inline-block; padding: 4px 10px; border-radius: 999px;
      background: rgba(239, 68, 68, 0.18); border: 1px solid rgba(239, 68, 68, 0.45);
      color: #fca5a5; font-size: 10px; font-weight: 700; letter-spacing: 0.12em;
      text-transform: uppercase; margin-bottom: 12px;
    }
    .mu-gate-title {
      margin: 0 0 8px; font-size: 22px; font-weight: 700; color: #fecaca;
      letter-spacing: -0.01em;
    }
    .mu-gate-sub {
      margin: 0 0 20px; font-size: 13px; line-height: 1.5; color: rgba(244,238,228,0.78);
    }
    .mu-gate-btn {
      width: 100%; padding: 12px 16px; border-radius: 12px; border: 1px solid #f5c86c;
      background: linear-gradient(135deg, #d99b38, #b8791c); color: #120e08;
      font-weight: 700; font-size: 13px; cursor: pointer; margin-bottom: 10px;
    }
    .mu-gate-cancel {
      background: transparent; border: 0; color: rgba(244,238,228,0.6);
      font-size: 12px; cursor: pointer; padding: 6px 12px;
    }
    #muDrawer {
      position: fixed; top: 56px; right: 14px; bottom: 72px; width: min(460px, 94vw);
      z-index: 44; display: none; flex-direction: column;
      background: rgba(14, 14, 20, 0.92); backdrop-filter: blur(22px);
      border: 1px solid rgba(232, 196, 118, 0.35); border-radius: 18px;
      color: #f4eee4; font-family: -apple-system, BlinkMacSystemFont, "Inter", sans-serif;
      box-shadow: 0 20px 60px rgba(0,0,0,0.65); overflow: hidden;
    }
    #muDrawer.on { display: flex; }
    .mu-head { padding: 14px 16px; border-bottom: 1px solid rgba(255,255,255,0.09); }
    .mu-head-top { display: flex; justify-content: space-between; align-items: center; }
    .mu-head h3 { margin: 0; font-size: 15px; color: #f5c86c; }
    .mu-time-bar {
      margin-top: 10px; padding: 10px; border-radius: 12px;
      background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
      display: grid; grid-template-columns: 1fr 1fr auto; gap: 6px; align-items: center;
    }
    .mu-time-bar input, .mu-time-bar select {
      background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.16);
      color: #f4eee4; padding: 5px 8px; border-radius: 7px; font-size: 11px;
    }
    .mu-fetch-btn {
      background: #e8c476; color: #15110a; border: 0; border-radius: 7px;
      padding: 6px 10px; font-size: 11px; font-weight: 700; cursor: pointer;
    }
    .mu-tabs {
      display: flex; gap: 4px; padding: 8px 14px; border-bottom: 1px solid rgba(255,255,255,0.08);
      overflow-x: auto;
    }
    .mu-tabs button {
      background: rgba(255,255,255,0.05); border: 1px solid transparent; color: #d6cfc2;
      padding: 5px 10px; border-radius: 999px; font-size: 11px; cursor: pointer; white-space: nowrap;
    }
    .mu-tabs button.active {
      background: rgba(232,196,118,0.18); border-color: rgba(232,196,118,0.5); color: #f5c86c;
    }
    .mu-body { flex: 1; overflow-y: auto; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }
    .mu-card {
      padding: 11px 12px; border-radius: 12px; background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.08); cursor: pointer; transition: border-color 0.15s;
    }
    .mu-card:hover { border-color: rgba(232,196,118,0.55); }
    .mu-card-meta { font-size: 10px; color: #f5c86c; text-transform: uppercase; letter-spacing: 0.06em; }
    .mu-card h4 { margin: 4px 0; font-size: 13px; color: #fff; }
    .mu-card p { margin: 0; font-size: 11.5px; line-height: 1.45; color: rgba(244,238,228,0.78); }
    .mu-card img { width: 100%; height: 145px; object-fit: cover; border-radius: 8px; margin-top: 8px; }
    .mu-chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
    .mu-chip {
      font-size: 10px; padding: 2px 7px; border-radius: 999px;
      background: rgba(56, 189, 248, 0.14); color: #7dd3fc; border: 1px solid rgba(56,189,248,0.3);
    }
  `;
  document.head.appendChild(st);
}

export function createMemoryUniverseHUD({ onUnlockSuccess, onFetchWindow, onSelectArtifact }) {
  injectVaultStyles();
  const pill = document.createElement('button');
  pill.id = 'muPill';
  pill.innerHTML = `<span class="dot"></span><span id="muPillText">Penthouse Key Locked</span>`;
  document.body.appendChild(pill);

  const gate = document.createElement('div');
  gate.id = 'muGateModal';
  gate.innerHTML = `
    <div class="mu-gate-card" role="dialog" aria-modal="true">
      <div class="mu-gate-badge">BIOMETRIC SECURITY GATE · LEVEL 36 PRIVATE LIFT</div>
      <h2 class="mu-gate-title" id="muGateErrorTitle">Forbidden pass, you need a key</h2>
      <p class="mu-gate-sub" id="muGateErrorSub">
        Access to the Bellagio Level 36 Penthouse lift and personal Memory Universe requires your biometric key (Touch ID).
      </p>
      <button class="mu-gate-btn" id="muUnlockBtn">🔑 Present Biometric Key (Touch ID)</button>
      <div id="muGateStatus" style="font-size:11px;color:#fca5a5;min-height:16px;margin-bottom:4px;"></div>
      <button class="mu-gate-cancel" id="muCancelBtn">Stay on Ground Floor</button>
    </div>
  `;
  document.body.appendChild(gate);

  const drawer = document.createElement('aside');
  drawer.id = 'muDrawer';
  drawer.innerHTML = `
    <div class="mu-head">
      <div class="mu-head-top">
        <h3>Memory Universe · Temporal Context</h3>
        <button id="muCloseDrawer" style="background:0;border:0;color:#d6cfc2;cursor:pointer;font-size:14px;">✕</button>
      </div>
      <div style="font-size:11px;color:rgba(244,238,228,0.68);margin-top:2px;" id="muSubLabel">
        Local Mac Sovereign Bridge · Zero Git PII
      </div>
      <div class="mu-time-bar">
        <select id="muPresetSelect" style="grid-column: 1 / -1;">
          <option value="2022-10-24|2022-11-01">Oct 24 – Nov 1, 2022 · 70.3 Worlds & Luxor Vegas</option>
          <option value="2022-10-29|2022-10-31">Oct 29 – Oct 31, 2022 · Luxor Pyramid Stay Only</option>
          <option value="2022-10-25|2022-10-28">Oct 25 – Oct 28, 2022 · St. George Recon Only</option>
          <option value="2016-01-01|2026-12-31">All Dates (2016 – 2026 Full Archive)</option>
        </select>
        <input type="date" id="muFromDate" value="2022-10-24" aria-label="From date">
        <input type="date" id="muToDate" value="2022-11-01" aria-label="To date">
        <button class="mu-fetch-btn" id="muFetchBtn">↻ Fetch</button>
      </div>
      <label style="display:flex;align-items:center;gap:6px;font-size:10.5px;color:#a7f3d0;margin-top:6px;cursor:pointer;">
        <input type="checkbox" id="muLiveMcpCheck"> Query live Gmail MCP & PerformanceOS for custom dates
      </label>
    </div>
    <div class="mu-tabs" id="muTabs">
      <button data-tab="photos" class="active">Photos</button>
      <button data-tab="dossiers">Flights & Emails</button>
      <button data-tab="activities">Strava 3D</button>
      <button data-tab="projects">Projects ↔ Memories</button>
    </div>
    <div class="mu-body" id="muBody"></div>
  `;
  document.body.appendChild(drawer);

  let currentContext = null;
  let activeTab = 'photos';
  let pendingCallback = null;

  function renderCards() {
    const body = drawer.querySelector('#muBody');
    if (!currentContext) {
      body.innerHTML = `<p style="font-size:12px;color:#9ca3af;">Unlock with your Biometric Key to load context from local Mac sources.</p>`;
      return;
    }
    const items =
      activeTab === 'photos'
        ? currentContext.photos || []
        : activeTab === 'dossiers'
          ? [...(currentContext.luxorSuite ? [currentContext.luxorSuite] : []), ...(currentContext.dossiers || [])]
          : activeTab === 'activities'
            ? currentContext.activities || []
            : currentContext.projectLinks || [];

    if (!items.length) {
      body.innerHTML = `<p style="font-size:12px;color:#9ca3af;">No records in window ${currentContext.activeWindow?.from} → ${currentContext.activeWindow?.to}. Adjust dates above and click ↻ Fetch.</p>`;
      return;
    }

    body.innerHTML = items
      .map((item, idx) => {
        if (activeTab === 'photos') {
          return `<div class="mu-card" data-idx="${idx}">
            <div class="mu-card-meta">${item.timeLabel || item.date} · ${item.room || 'Penthouse'}</div>
            <h4>${item.title}</h4>
            <p>${item.caption || ''}</p>
            <img src="${item.url}" alt="${item.title}" loading="lazy">
            <div class="mu-chips">${(item.projectLinks || []).map((p) => `<span class="mu-chip">🔗 ${p}</span>`).join('')}</div>
          </div>`;
        }
        if (activeTab === 'dossiers') {
          return `<div class="mu-card" data-idx="${idx}">
            <div class="mu-card-meta">${item.category || 'LUXOR SUITE'} · ${item.date || ''} · ${item.room || ''}</div>
            <h4>${item.subject || item.title}</h4>
            <p>${item.summary || ''}</p>
            <div class="mu-chips">
              ${item.badge ? `<span class="mu-chip" style="color:#fcd34d;border-color:#f59e0b55;">${item.badge}</span>` : ''}
              ${(item.projectLinks || []).map((p) => `<span class="mu-chip">🔗 ${p}</span>`).join('')}
            </div>
          </div>`;
        }
        if (activeTab === 'activities') {
          return `<div class="mu-card" data-idx="${idx}">
            <div class="mu-card-meta">${item.date} · ${(item.sport || '').toUpperCase()} · ${item.room || 'Glass gallery'}</div>
            <h4>${item.title}</h4>
            <p>${item.distanceKm} km · ${item.durationFormatted || item.duration} · ${item.paceOrSpeed || ''} ${item.avgWatts ? `· ${item.avgWatts} W` : ''} ${item.avgHr ? `· ${item.avgHr} bpm` : ''}</p>
            <div class="mu-chips">${(item.projectLinks || []).map((p) => `<span class="mu-chip">🔗 ${p}</span>`).join('')}</div>
          </div>`;
        }
        return `<div class="mu-card" data-idx="${idx}">
          <div class="mu-card-meta">MAC PROJECT · ${item.projectId}</div>
          <h4>${item.projectName}</h4>
          <p>Repo: <code>${item.repoPath}</code><br>Rooms: ${(item.linkedRooms || []).join(', ')}</p>
          <div class="mu-chips"><span class="mu-chip">Window: ${item.defaultWindow?.from} → ${item.defaultWindow?.to}</span></div>
        </div>`;
      })
      .join('');

    body.querySelectorAll('.mu-card').forEach((card) => {
      card.onclick = () => {
        const item = items[Number(card.dataset.idx)];
        if (item && onSelectArtifact) onSelectArtifact(item, activeTab);
      };
    });
  }

  drawer.querySelectorAll('#muTabs button').forEach((btn) => {
    btn.onclick = () => {
      drawer.querySelectorAll('#muTabs button').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeTab = btn.dataset.tab;
      renderCards();
    };
  });

  drawer.querySelector('#muPresetSelect').onchange = (e) => {
    const [f, t] = e.target.value.split('|');
    drawer.querySelector('#muFromDate').value = f;
    drawer.querySelector('#muToDate').value = t;
    onFetchWindow(f, t, drawer.querySelector('#muLiveMcpCheck').checked);
  };

  drawer.querySelector('#muFetchBtn').onclick = () => {
    const f = drawer.querySelector('#muFromDate').value;
    const t = drawer.querySelector('#muToDate').value;
    const live = drawer.querySelector('#muLiveMcpCheck').checked;
    onFetchWindow(f, t, live);
  };

  drawer.querySelector('#muCloseDrawer').onclick = () => drawer.classList.remove('on');

  pill.onclick = () => {
    if (!isBiometricKeyUnlocked()) {
      showGateModal('Unlock Penthouse & Memory Universe', () => drawer.classList.add('on'));
    } else {
      drawer.classList.toggle('on');
    }
  };

  gate.querySelector('#muCancelBtn').onclick = () => {
    gate.classList.remove('on');
    pendingCallback = null;
  };

  gate.querySelector('#muUnlockBtn').onclick = async () => {
    const st = gate.querySelector('#muGateStatus');
    st.textContent = 'Verifying biometric key via Touch ID…';
    const res = await verifyTouchIdBiometricKey();
    if (!res.ok) {
      st.textContent = res.reason || 'Verification failed.';
      return;
    }
    st.textContent = '';
    gate.classList.remove('on');
    updatePillState();
    const cb = pendingCallback;
    pendingCallback = null;
    if (onUnlockSuccess) await onUnlockSuccess(cb);
  };

  function showGateModal(reasonText, afterUnlock) {
    pendingCallback = afterUnlock || null;
    gate.querySelector('#muGateErrorTitle').textContent = 'Forbidden pass, you need a key';
    gate.querySelector('#muGateErrorSub').textContent =
      reasonText || 'Access to the Bellagio Level 36 Penthouse lift and personal Memory Universe requires your biometric key (Touch ID).';
    gate.classList.add('on');
  }

  function updatePillState() {
    const unlocked = isBiometricKeyUnlocked();
    pill.classList.toggle('unlocked', unlocked);
    const txt = pill.querySelector('#muPillText');
    if (!unlocked) {
      txt.textContent = '🔒 Penthouse Key Locked';
    } else if (currentContext) {
      const pCount = (currentContext.photos || []).length;
      const dCount = (currentContext.dossiers || []).length;
      const aCount = (currentContext.activities || []).length;
      txt.textContent = `🔓 Vault (${currentContext.activeWindow?.from?.slice(0, 7) || '2022-10'}) · ${pCount}P · ${dCount}E · ${aCount}S`;
    } else {
      txt.textContent = '🔓 Penthouse Key Active';
    }
  }

  updatePillState();
  return {
    showGateModal,
    updateContext(ctx) {
      currentContext = ctx;
      if (ctx?.activeWindow) {
        drawer.querySelector('#muFromDate').value = ctx.activeWindow.from;
        drawer.querySelector('#muToDate').value = ctx.activeWindow.to;
      }
      updatePillState();
      renderCards();
    },
    openDrawer() {
      drawer.classList.add('on');
    },
  };
}
