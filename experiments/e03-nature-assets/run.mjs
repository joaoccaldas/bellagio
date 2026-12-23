// E03 nature assets: pinned comparisons in the E01 harness method. No dependencies: Chrome DevTools protocol.
//   node experiments/e03-nature-assets/run.mjs <batch-dir> <variants-dir> <three-dir> <studio-web-dir> <out-dir> [rounds]
// Suites (E03_SUITES=grove,paving,water): standalone grove/paving pages and the
// published Nice world with water.js injected at request time (world source unchanged).
// A capture is accepted only after the page reports ready, the requested view is
// current, and two frames 600 ms apart are identical. Rounds > 1 interleave every
// variant in a fresh seeded order. Per view: frame times, draw calls and triangles
// per frame (instrumented WebGL), texture/buffer bytes uploaded.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, '../..');
const [batchDir, variantsDir, threeDir, studioWeb, outDir] = process.argv.slice(2, 7).map(p => path.resolve(p));
if (!outDir || !fs.existsSync(path.join(batchDir, 'batch-receipt.json')) || !fs.existsSync(path.join(threeDir, 'build/three.module.js')))
  throw new Error('usage: run.mjs <batch-dir> <variants-dir> <three-dir> <studio-web-dir> <out-dir> [rounds]');
fs.mkdirSync(outDir, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 8752, DEBUG = 9343;
const SUITES = {
  grove: { url: v => `/experiments/e03-nature-assets/grove.html?v=${v}`, variants: ['T0', 'T1', 'T2', 'T3'], views: ['park', 'eye'] },
  paving: { url: v => `/experiments/e03-nature-assets/paving.html?v=${v}`, variants: ['P0', 'P1', 'P2', 'P3'], views: ['stand', 'oblique'] },
  water: { url: () => '/worlds/nice/index.html', variants: ['B', 'W0', 'W1', 'W2', 'W3'], views: ['overview', 'ponchettes'], world: true },
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png' };
// One origin, read-only mounts: module scripts need same-origin (or CORS) loading.
const MOUNTS = [['/glb/', batchDir], ['/variants/', variantsDir], ['/three/', threeDir], ['/studio-web/', studioWeb], ['/', root]];
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const [prefix, dir] = MOUNTS.find(([p]) => url.startsWith(p));
  const file = path.resolve(dir, '.' + url.slice(prefix.length - 1));
  if (!file.startsWith(dir + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'e03-chrome-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, '--headless=new',
  '--disable-gpu-vsync', '--disable-frame-rate-limit', '--no-first-run', '--window-size=1440,900'], { stdio: 'ignore' });
const cleanup = () => { chrome.kill(); server.close(); };
process.on('exit', cleanup);

const INSTRUMENT = `(()=>{const s=window.__e03=window.__e03||{};s.draws=0;s.tris=0;
const T=4;for(const C of [WebGLRenderingContext,WebGL2RenderingContext]){
 const w=(n,f)=>{const o=C.prototype[n];if(o)C.prototype[n]=function(...a){s.draws++;s.tris+=f(a);return o.apply(this,a)}};
 w('drawArrays',a=>a[0]===T?a[2]/3:0);w('drawElements',a=>a[0]===T?a[1]/3:0);
 w('drawArraysInstanced',a=>a[0]===T?a[2]/3*a[3]:0);w('drawElementsInstanced',a=>a[0]===T?a[1]/3*a[4]:0);w('drawRangeElements',a=>a[0]===T?a[3]/3:0)}
const gb=s.gl={texBytes:0,bufBytes:0,textures:0};const wrap=(n,fn)=>{for(const C of [WebGLRenderingContext,WebGL2RenderingContext]){const f=C.prototype[n];if(f)C.prototype[n]=function(...a){fn(a);return f.apply(this,a)}}};
wrap('texStorage2D',a=>{let w=a[3],h=a[4];gb.textures++;for(let l=0;l<a[1];l++){gb.texBytes+=w*h*4;w=Math.max(1,w>>1);h=Math.max(1,h>>1)}});
wrap('texImage2D',a=>{if(a[1]!==0)return;const w=a.length>=9?a[3]:(a[5]&&(a[5].width||a[5].videoWidth)),h=a.length>=9?a[4]:(a[5]&&(a[5].height||a[5].videoHeight));if(w&&h){gb.textures++;gb.texBytes+=w*h*4}});
wrap('bufferData',a=>{gb.bufBytes+=typeof a[1]==='number'?a[1]:(a[1]?.byteLength||0)});
addEventListener('caldas-world-ready',e=>{s.worldReady=e.detail});
s.gpu=()=>{const g=document.createElement('canvas').getContext('webgl2');const x=g&&g.getExtension('WEBGL_debug_renderer_info');return x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):'unknown'};
s.sample=n=>new Promise(res=>{const dt=[],dc=[],tr=[];let last=performance.now(),k=0;s.draws=0;s.tris=0;const step=t=>{dt.push(t-last);dc.push(s.draws);tr.push(s.tris);s.draws=0;s.tris=0;last=t;if(++k<n)requestAnimationFrame(step);else res({dt:dt.slice(15),dc:dc.slice(15),tr:tr.slice(15)})};requestAnimationFrame(step)});})()`;

function inject(src, variant) {
  const a = "import * as THREE from 'three';", t = 'unlit:true});terrainAvailable=true;';
  if (!src.includes(a) || !src.includes(t)) throw new Error('Injection anchors missing: Nice source changed');
  return src.replace(a, `${a}\nimport {addWater} from '/experiments/e03-nature-assets/water.js';`)
    .replace(t, `${t}window.__e03renderer=renderer;window.__e03.waterInfo=await addWater(THREE,scene,geo,'${variant}');`);
}

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl); let n = 0; const pending = new Map(), handlers = [];
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const [r, j] = pending.get(m.id); pending.delete(m.id); m.error ? j(new Error(JSON.stringify(m.error))) : r(m.result); } else handlers.forEach(h => h(m)); };
  return { send: (method, params = {}) => new Promise((r, j) => { const id = ++n; pending.set(id, [r, j]); ws.send(JSON.stringify({ id, method, params })); }), on: h => handlers.push(h), close: () => ws.close() };
}
const evaluate = async (c, expr) => { const r = await c.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval failed'); return r.result.value; };
const stats = a => { const s = [...a].sort((x, y) => x - y), q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return { n: s.length, median: q(.5), p95: q(.95), mean: s.reduce((x, y) => x + y, 0) / s.length }; };

async function runVariant(suiteId, v) {
  const suite = SUITES[suiteId];
  const t = await (await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: 'PUT' })).json();
  const c = await connect(t.webSocketDebuggerUrl);
  await c.send('Page.enable'); await c.send('Runtime.enable');
  await c.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: INSTRUMENT });
  const errors = [];
  c.on(m => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || 'exception'); });
  if (suite.world && v !== 'B') {
    await c.send('Fetch.enable', { patterns: [{ urlPattern: '*/worlds/nice/index.html*', requestStage: 'Request' }] });
    c.on(async m => {
      if (m.method !== 'Fetch.requestPaused') return;
      const body = inject(await (await fetch(m.params.request.url)).text(), v);
      await c.send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }], body: Buffer.from(body).toString('base64') });
    });
  }
  await c.send('Page.navigate', { url: `http://127.0.0.1:${PORT}${suite.url(v)}` });
  const t0 = Date.now(), readyExpr = suite.world ? 'window.__e03&&window.__e03.worldReady' : 'window.__e03&&window.__e03.ready';
  while (!(await evaluate(c, readyExpr)) && Date.now() - t0 < 90000) await sleep(250);
  const ready = await evaluate(c, readyExpr);
  if (!ready) throw new Error(`${suiteId}/${v}: page not ready ${errors.join(' | ')}`);
  if (suite.world && !ready.terrainAvailable) throw new Error(`${v}: real terrain not reported`);
  const waterInfo = await evaluate(c, 'window.__e03.waterInfo||null');
  if (suite.world && v !== 'B' && waterInfo?.variant !== v) throw new Error(`${v}: water layer not reported`);
  const result = { suite: suiteId, variant: v, ready, readyMs: Date.now() - t0, gpu: await evaluate(c, 'window.__e03.gpu()'), waterInfo, errors, views: {} };
  for (const view of suite.views) {
    let arrived;
    if (suite.world) {
      await evaluate(c, `document.querySelector('.cw-place[data-id="${view}"]').click()`);
      await sleep(4000);
      arrived = await evaluate(c, 'document.body.dataset.place||null');
      await evaluate(c, `(()=>{const s=document.createElement('style');s.id='e03-hide';s.textContent='body>*:not(canvas){visibility:hidden!important}';document.getElementById('e03-hide')||document.head.append(s)})()`);
    } else {
      result.views[view] = { lod: await evaluate(c, `window.__e03.setView('${view}')`) };
      await sleep(800);
      arrived = await evaluate(c, 'document.body.dataset.view||null');
    }
    if (arrived !== view) throw new Error(`${suiteId}/${v}/${view}: arrived at ${arrived}`);
    const timing = await evaluate(c, 'window.__e03.sample(300)');
    const shots = [];
    for (let i = 0; i < 2; i++) { shots.push(Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); await sleep(600); }
    const hashes = shots.map(b => createHash('sha256').update(b).digest('hex'));
    const file = `${suiteId}-${v}-${view}.png`; fs.writeFileSync(path.join(outDir, file), shots[1]);
    result.views[view] = { ...result.views[view], file, sha256: hashes[1], settled: hashes[0] === hashes[1], arrival: 'verified',
      frameMs: stats(timing.dt), drawCalls: stats(timing.dc), triangles: stats(timing.tr), gl: await evaluate(c, 'window.__e03.gl'),
      info: suite.world ? null : await evaluate(c, 'window.__e03.info()') };
    if (!result.views[view].settled) throw new Error(`${suiteId}/${v}/${view}: frames did not settle`);
    await evaluate(c, `document.getElementById('e03-hide')?.remove()`);
  }
  c.close(); await fetch(`http://127.0.0.1:${DEBUG}/json/close/${t.id}`);
  return result;
}

const hashFile = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
try {
  await sleep(1500);
  for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${DEBUG}/json/version`); break; } catch { await sleep(250); } }
  const rounds = Number(process.argv[7] || 1), chosen = (process.env.E03_SUITES || 'grove,paving,water').split(',');
  const jobs = chosen.flatMap(s => SUITES[s].variants.map(v => [s, v]));
  let seed = 20261018; const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const results = [];
  for (let round = 1; round <= rounds; round++) {
    const order = rounds > 1 ? jobs.map(j => [rand(), j]).sort((a, b) => a[0] - b[0]).map(x => x[1]) : jobs;
    for (const [s, v] of order) { results.push({ round, ...(await runVariant(s, v)) }); console.log(`round ${round} ${s}/${v} done`); }
  }
  const inputs = Object.fromEntries([...fs.readdirSync(batchDir).filter(f => f.endsWith('.glb')).map(f => [`glb/${f}`, hashFile(path.join(batchDir, f))]),
    ...fs.readdirSync(variantsDir).filter(f => f.endsWith('.glb')).map(f => [`variants/${f}`, hashFile(path.join(variantsDir, f))]),
    ...['grove.html', 'paving.html', 'water.js', 'run.mjs'].map(f => [f, hashFile(path.join(here, f))]), ['worlds/nice/index.html', hashFile(path.join(root, 'worlds/nice/index.html'))]]);
  fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify({ experiment: 'E03-nature-assets', at: new Date().toISOString(), rounds, viewport: '1440x900@1x',
    chrome: (await (await fetch(`http://127.0.0.1:${DEBUG}/json/version`)).json()).Browser, three: JSON.parse(fs.readFileSync(path.join(threeDir, 'package.json'))).version, inputs, results }, null, 2));
} finally { cleanup(); }
