// Measures how long the page takes to load in the Chrome of this computer. Needs Node 22 or newer and Chrome, nothing else:
// node scripts/measure.mjs [--runs 3] [--mbit 50] [--out folder] [--wait 45] [--cold 1] [address ...]
// An address is what follows the # ("start" for the bare link, "ehw", "rain" ...). With > in front the subject is opened from the finished start page.
// --cold 1: every surface program is new to the graphics card, as on a first visit; otherwise the system may still know them from an earlier run.
// It serves ehw/site itself, opens an empty profile each time and prints, in milliseconds from the start of the navigation: first (the loading
// note is gone), done (everything of the start page is built), blocked (time during which the page could not react), and where the time went.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const SITE = process.env.SITE || join(dirname(fileURLToPath(import.meta.url)), '../ehw/site'), args = process.argv.slice(2), opt = { runs: 3, mbit: 50, out: '', wait: 45, cold: 0, size: '1600x900' }, list = [];
while (args.length) { const a = args.shift(); if (a.startsWith('--')) opt[a.slice(2)] = args.shift(); else list.push(a); }
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(existsSync);
const TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html', webp: 'image/webp', jpg: 'image/jpeg', json: 'application/json' }, packed = new Map(), pause = ms => new Promise(r => setTimeout(r, ms));
const server = createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; f = join(SITE, f); if (!f.startsWith(SITE) || !existsSync(f)) { r.writeHead(404); return r.end(); }
  const e = f.split('.').pop(), text = /^(js|css|html|json)$/.test(e); if (!packed.has(f)) packed.set(f, text ? gzipSync(readFileSync(f)) : readFileSync(f));
  r.writeHead(200, { 'content-type': TYPE[e] || 'application/octet-stream', 'cache-control': 'max-age=600', ...text && { 'content-encoding': 'gzip' } }); r.end(packed.get(f));
}).listen(0, '127.0.0.1'); await new Promise(r => server.once('listening', r)); const ROOT = `http://127.0.0.1:${server.address().port}/`;

// What runs in the page: notes when things are there
const PROBE = `window.M={long:[]};new PerformanceObserver(l=>{for(const e of l.getEntries())M.long.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true});
const T=k=>{M[k]??=Math.round(performance.now())};const I=setInterval(async()=>{if(!window.thale)return;const w=document.getElementById('wait');if(w?.hidden)T('first');const m=await import('/world.js');if(!m.busy())T('built');if(m.complete()){T('done')}},50);`;

const COLD = `const S=WebGL2RenderingContext.prototype.shaderSource,N=()=>(Math.random()*1e-7).toExponential(6);WebGL2RenderingContext.prototype.shaderSource=function(o,s){const e=s.lastIndexOf('}'),v=s.includes('pc_fragColor')?'gl_FragColor':'gl_Position';return S.call(this,o,s.slice(0,e)+(v==='gl_FragColor'||s.includes('gl_Position')?v+'.r+='+N()+'*'+v+'.g;':'')+'}')};`;

async function browser() {
  const dir = mkdtempSync(join(tmpdir(), 'thale-')), [w, h] = opt.size.split('x');
  const p = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, `--window-size=${w},${h}`, '--no-first-run', '--no-default-browser-check', ...process.platform === 'linux' ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [], 'about:blank'], { stdio: 'ignore' });
  const note = join(dir, 'DevToolsActivePort'); for (let i = 0; i < 200 && !existsSync(note); i++) await pause(100); await pause(200);
  const port = readFileSync(note, 'utf8').split('\n')[0], tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  let id = 0; const open = new Map(), on = {}; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const [ok, no] = open.get(m.id); open.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } else on[m.method]?.(m.params); };
  const send = (method, params = {}) => new Promise((ok, no) => { open.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); });
  const ask = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  return { send, ask, on, async close() { const gone = new Promise(r => p.once('exit', r)); await send('Browser.close').catch(() => {}); await Promise.race([gone, pause(3000)]); p.kill(); await pause(200); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } };
}
// Time of a CPU profile by function and by file: self, and with everything called from there
function share(p) {
  const by = new Map(p.nodes.map(n => [n.id, n])), self = new Map(), fn = {}, file = {}; p.samples.forEach((s, i) => self.set(s, (self.get(s) || 0) + (p.timeDeltas[i + 1] || 0) / 1000));
  const name = n => { const c = n.callFrame; return `${c.functionName || '(anonymous)'} ${c.url.replace(ROOT, '')}:${c.lineNumber + 1}:${c.columnNumber + 1}`; };
  const walk = (n, over) => { const k = name(n), f = n.callFrame.url.replace(ROOT, '') || n.callFrame.functionName, t = self.get(n.id) || 0; let all = t; const again = over.has(k); over.add(k); for (const c of n.children || []) all += walk(by.get(c), over); if (!again) over.delete(k); const o = fn[k] ||= { self: 0, total: 0 }; o.self += t; if (!again) o.total += all; file[f] = (file[f] || 0) + t; return all; };
  walk(p.nodes[0], new Set()); const top = (o, v) => Object.entries(o).filter(([k]) => !/^\((idle|root)\)/.test(k)).sort((a, b) => v(b[1]) - v(a[1]));
  return { self: top(fn, o => o.self).slice(0, 40).map(([k, o]) => [k, Math.round(o.self)]), total: top(fn, o => o.total).slice(0, 70).map(([k, o]) => [k, Math.round(o.total)]), file: top(file, x => x).slice(0, 30).map(([k, t]) => [k, Math.round(t)]) };
}
async function once(address, profile) {
  const b = await browser(), got = new Map(), errors = []; let bytes = 0;
  try {
    for (const d of ['Page', 'Runtime', 'Network']) await b.send(d + '.enable');
    b.on['Network.responseReceived'] = e => got.set(e.requestId, { url: e.response.url.replace(ROOT, ''), at: e.timestamp }); b.on['Network.loadingFinished'] = e => { const g = got.get(e.requestId); if (g) { g.bytes = e.encodedDataLength; bytes += e.encodedDataLength; } }; b.on['Runtime.exceptionThrown'] = e => errors.push(e.exceptionDetails.exception?.description || e.exceptionDetails.text);
    if (+opt.mbit) await b.send('Network.emulateNetworkConditions', { offline: false, latency: 25, downloadThroughput: opt.mbit * 125000, uploadThroughput: 1250000 });
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE + (+opt.cold ? COLD : '') }); if (profile) { await b.send('Profiler.enable'); await b.send('Profiler.setSamplingInterval', { interval: 1000 }); }
    const inner = address[0] === '>', h = address.replace(/^>/, ''), until = async f => { for (const end = Date.now() + opt.wait * 1000; Date.now() < end; await pause(250)) if (await b.ask(f).catch(() => false)) return true; return false; };
    if (profile && !inner) await b.send('Profiler.start');
    await b.send('Page.navigate', { url: ROOT + (inner || h === 'start' ? '' : '#' + h) }); await until('!!M.done'); let r, before = bytes;
    if (inner) {
      await pause(4000); before = bytes; if (profile) await b.send('Profiler.start');
      r = await b.ask(`(async()=>{M.long=[];const t=performance.now();await thale.open(${JSON.stringify(h)},0);while(!document.getElementById('wait').hidden)await new Promise(r=>setTimeout(r,10));const first=performance.now()-t;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const gl=document.querySelector('#stage canvas').getContext('webgl2');gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));return{first:Math.round(first),drawn:Math.round(performance.now()-t)}})()`);
      await pause(3000); r.long = await b.ask('M.long'); r.bytes = bytes - before;
    } else { await pause(2000); r = await b.ask('M'); r.bytes = bytes; }
    if (profile) { r.share = share((await b.send('Profiler.stop')).profile); r.files = [...got.values()].filter(g => g.bytes).sort((x, y) => y.bytes - x.bytes).slice(0, 25).map(g => [g.url.slice(-60), g.bytes]); }
    r.blocked = r.long.reduce((s, [, d]) => s + d - 50, 0); r.worst = Math.max(0, ...r.long.map(l => l[1])); if (errors.length) r.errors = errors;
    r.fps = await b.ask(`new Promise(r=>{let n=0,w=0,l=performance.now();const s=l,f=t=>{n++;w=Math.max(w,t-l);l=t;thale.W.dirty=true;t-s<3000?requestAnimationFrame(f):r([Math.round(n/(t-s)*1000),Math.round(w)])};requestAnimationFrame(f)})`);
    r.gpu = await b.ask(`(()=>{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)})()`);
    if (opt.out) { const s = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }).catch(() => null); if (s) writeFileSync(join(opt.out, address.replace(/\W/g, '_') + '.jpg'), Buffer.from(s.data, 'base64')); }
    return r;
  } finally { await b.close(); }
}
if (opt.out) mkdirSync(opt.out, { recursive: true });
const all = {}, mid = a => a.toSorted((x, y) => x - y)[a.length >> 1]; let gpu;
for (const a of list.length ? list : ['start', '>ehw', '>rain']) {
  const runs = []; for (let i = 0; i < +opt.runs; i++) runs.push(await once(a, false)); const detail = await once(a, true), m = k => mid(runs.map(r => r[k] ?? NaN)); all[a] = { runs, detail };
  if (!gpu) console.log('graphics:', gpu = detail.gpu, '| network:', opt.mbit, 'Mbit/s');
  console.log(a.padEnd(16), 'first', m('first'), a[0] === '>' ? `drawn ${m('drawn')}` : `built ${m('built')} done ${m('done')}`, 'blocked', m('blocked'), 'worst', m('worst'), 'MB', (m('bytes') / 1e6).toFixed(1), 'pictures/s', mid(runs.map(r => r.fps[0])), ...runs.flatMap(r => r.errors || []));
}
if (opt.out) writeFileSync(join(opt.out, 'measure.json'), JSON.stringify(all)); server.close(); process.exit();
