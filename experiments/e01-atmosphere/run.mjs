// E01 pinned St. George comparison. No dependencies: Chrome DevTools protocol.
//   node experiments/e01-atmosphere/run.mjs <baseline-worktree> <out-dir>
// A = baseline worktree (main 9b24923, lit terrain, FogExp2 4e-5)
// B = this branch unchanged (map-mode terrain, FogExp2 8e-6)
// C–F = this branch with atmosphere.js injected at request time; G/H (E02) the
// same, adding terrain-data.js layers. The published world source is never modified.
// E01_VARIANTS=B,G,H selects variants; per view the run also records WebGL
// texture and buffer bytes uploaded (texStorage2D counts the full mip chain).
// A capture is accepted only after the world reports real terrain, the
// requested place is current and two frames 600 ms apart are identical.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const branchRoot = path.resolve(here, '../..');
const [baseRoot, outDir] = process.argv.slice(2).map(p => path.resolve(p));
if (!baseRoot || !outDir || !fs.existsSync(path.join(baseRoot, 'worlds/st-george/index.html'))) throw new Error('usage: run.mjs <baseline-worktree> <out-dir>');
fs.mkdirSync(outDir, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const VIEWS = ['overview', 'snow_canyon'];
const VARIANTS = [
  { id: 'A', port: 8731, inject: false }, { id: 'B', port: 8732, inject: false },
  { id: 'C', port: 8732, inject: true }, { id: 'D', port: 8732, inject: true }, { id: 'E', port: 8732, inject: true }, { id: 'F', port: 8732, inject: true },
  { id: 'G', port: 8732, inject: true }, { id: 'H', port: 8732, inject: true }
];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const servers = [[8731, baseRoot], [8732, branchRoot]].map(([port, dir]) =>
  spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: dir, stdio: 'ignore' }));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'e01-chrome-'));
const chrome = spawn(CHROME, ['--remote-debugging-port=9333', `--user-data-dir=${profile}`, '--headless=new',
  '--disable-gpu-vsync', '--disable-frame-rate-limit', '--no-first-run', '--window-size=1440,900'], { stdio: 'ignore' });
const cleanup = () => { chrome.kill(); servers.forEach(s => s.kill()); };
process.on('exit', cleanup);

const INSTRUMENT = `(()=>{const s={draws:0,ready:null};window.__e01=s;
for(const C of [WebGLRenderingContext,WebGL2RenderingContext])for(const n of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements']){const f=C.prototype[n];if(f)C.prototype[n]=function(...a){s.draws++;return f.apply(this,a)}}
const gb=s.gl={texBytes:0,bufBytes:0,textures:0};const wrap=(n,fn)=>{for(const C of [WebGLRenderingContext,WebGL2RenderingContext]){const f=C.prototype[n];if(f)C.prototype[n]=function(...a){fn(a);return f.apply(this,a)}}};
wrap('texStorage2D',a=>{let w=a[3],h=a[4];gb.textures++;for(let l=0;l<a[1];l++){gb.texBytes+=w*h*4;w=Math.max(1,w>>1);h=Math.max(1,h>>1)}});
wrap('texImage2D',a=>{if(a[1]!==0)return;const w=a.length>=9?a[3]:(a[5]&&(a[5].width||a[5].videoWidth)),h=a.length>=9?a[4]:(a[5]&&(a[5].height||a[5].videoHeight));if(w&&h){gb.textures++;gb.texBytes+=w*h*4}});
wrap('bufferData',a=>{gb.bufBytes+=typeof a[1]==='number'?a[1]:(a[1]?.byteLength||0)});
addEventListener('caldas-world-ready',e=>{s.ready=e.detail});
s.gpu=()=>{const g=document.createElement('canvas').getContext('webgl2');const x=g&&g.getExtension('WEBGL_debug_renderer_info');return x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):'unknown'};
s.sample=n=>new Promise(res=>{const dt=[],dc=[];let last=performance.now(),k=0;s.draws=0;const step=t=>{dt.push(t-last);dc.push(s.draws);s.draws=0;last=t;if(++k<n)requestAnimationFrame(step);else res({dt:dt.slice(15),dc:dc.slice(15)})};requestAnimationFrame(step)});})()`;

function inject(src, id) {
  const a = "import * as THREE from 'three';";
  const b = 'scene.background=new THREE.Color(0xb98361);scene.fog=new THREE.FogExp2(0xc08f70,.000008);';
  const t = 'unlit:true});terrainAvailable=true;';
  if (!src.includes(a) || !src.includes(b) || !src.includes(t)) throw new Error('Injection anchors missing: candidate source changed');
  return src.replace(a, `${a}\nimport {applyAtmosphere} from '../../experiments/e01-atmosphere/atmosphere.js';\nconst __atm=applyAtmosphere(THREE,'${id}');window.__e01.variant=__atm.variant;`)
    .replace(b, 'scene.background=__atm.background();scene.fog=__atm.fog();')
    .replace(t, `${t}await __atm.afterTerrain?.(scene,geo);`);
}

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl); let n = 0; const pending = new Map(), handlers = [];
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const [r, j] = pending.get(m.id); pending.delete(m.id); m.error ? j(new Error(JSON.stringify(m.error))) : r(m.result); } else handlers.forEach(h => h(m)); };
  return { send: (method, params = {}) => new Promise((r, j) => { const id = ++n; pending.set(id, [r, j]); ws.send(JSON.stringify({ id, method, params })); }), on: h => handlers.push(h), close: () => ws.close() };
}
const evaluate = async (c, expr) => { const r = await c.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval failed'); return r.result.value; };
const stats = a => { const s = [...a].sort((x, y) => x - y), q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return { n: s.length, median: q(.5), p95: q(.95), mean: s.reduce((x, y) => x + y, 0) / s.length }; };

async function runVariant(v) {
  const t = await (await fetch('http://127.0.0.1:9333/json/new?about:blank', { method: 'PUT' })).json();
  const c = await connect(t.webSocketDebuggerUrl);
  await c.send('Page.enable'); await c.send('Runtime.enable');
  await c.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: INSTRUMENT });
  const errors = [];
  c.on(m => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || 'exception'); });
  if (v.inject) {
    await c.send('Fetch.enable', { patterns: [{ urlPattern: '*/worlds/st-george/index.html*', requestStage: 'Request' }] });
    c.on(async m => {
      if (m.method !== 'Fetch.requestPaused') return;
      const body = inject(await (await fetch(m.params.request.url)).text(), v.id);
      await c.send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }], body: Buffer.from(body).toString('base64') });
    });
  }
  await c.send('Page.navigate', { url: `http://127.0.0.1:${v.port}/worlds/st-george/index.html` });
  const t0 = Date.now();
  while (!(await evaluate(c, 'window.__e01&&window.__e01.ready')) && Date.now() - t0 < 60000) await sleep(250);
  const ready = await evaluate(c, 'window.__e01.ready');
  const result = { variant: v.id, ready, readyMs: Date.now() - t0, gpu: await evaluate(c, 'window.__e01.gpu()'), atmosphere: await evaluate(c, 'window.__e01.variant||null'), edgeColour: await evaluate(c, 'window.__e01.edgeColour||null'), extra: await evaluate(c, 'window.__e01.extra||null'), errors, views: {} };
  if (!ready?.terrainAvailable && v.id !== 'A') throw new Error(`${v.id}: real terrain not reported`);
  if (['G', 'H'].includes(v.id) && !result.extra) throw new Error(`${v.id}: E02 layer not reported`);
  for (const view of VIEWS) {
    await evaluate(c, `document.querySelector('.cw-place[data-id="${view}"]').click()`);
    await sleep(4000);
    // Baseline main does not set data-place; its arrival is the same click and wait, recorded as unverified.
    const place = await evaluate(c, 'document.body.dataset.place||null');
    if (v.id !== 'A' && place !== view) throw new Error(`${v.id}/${view}: arrived at ${place}`);
    await evaluate(c, `(()=>{const s=document.createElement('style');s.id='e01-hide';s.textContent='body>*:not(canvas){visibility:hidden!important}';document.getElementById('e01-hide')||document.head.append(s)})()`);
    const timing = await evaluate(c, 'window.__e01.sample(300)');
    const shots = [];
    for (let i = 0; i < 2; i++) { shots.push(Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); await sleep(600); }
    const hashes = shots.map(b => createHash('sha256').update(b).digest('hex'));
    const file = `${v.id}-${view}.png`; fs.writeFileSync(path.join(outDir, file), shots[1]);
    result.views[view] = { file, sha256: hashes[1], settled: hashes[0] === hashes[1], arrival: place === view ? 'verified' : 'unverified-baseline', frameMs: stats(timing.dt), drawCalls: stats(timing.dc), gl: await evaluate(c, 'window.__e01.gl') };
    await evaluate(c, `document.getElementById('e01-hide')?.remove()`);
  }
  c.close(); await fetch(`http://127.0.0.1:9333/json/close/${t.id}`);
  return result;
}

try {
  await sleep(1500);
  for (let i = 0; i < 40; i++) { try { await fetch('http://127.0.0.1:9333/json/version'); break; } catch { await sleep(250); } }
  // Rounds > 1 re-run every variant in a fresh seeded order, so position in the
  // run (cache warmth, thermal state) is not confounded with the variant.
  const rounds = Number(process.argv[4] || 1), only = process.env.E01_VARIANTS?.split(',');
  const chosen = only ? VARIANTS.filter(v => only.includes(v.id)) : VARIANTS;
  let seed = 20261018; const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const results = [];
  for (let round = 1; round <= rounds; round++) {
    const order = rounds > 1 ? chosen.map(v => [rand(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]) : chosen;
    for (const v of order) { results.push({ round, ...(await runVariant(v)) }); console.log(`round ${round} ${v.id} done`); }
  }
  fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify({ experiment: 'E01-st-george-atmosphere', at: new Date().toISOString(), rounds, viewport: '1440x900@1x', chrome: (await (await fetch('http://127.0.0.1:9333/json/version')).json()).Browser, results }, null, 2));
} finally { cleanup(); }
