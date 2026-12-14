// Prueba en Chrome real (CAD-009): abrir un DWG real cuando el conversor no está descargado.
// Se elige el archivo una sola vez: «Descargar y abrir» baja LibreDWG y el mismo archivo se abre solo.
// Al recargar la página el conversor sigue guardado en el navegador: el DWG se abre sin preguntar y sin volver a descargarlo.
// LibreDWG sale de jsdelivr; con LIBREDWG_DIR=<carpeta con libredwg-web.js y libredwg-web.wasm> se sirve una copia local.
// Sirve dist/index.html con un servidor propio. three.js sale de jsdelivr; con THREE_DIR=<carpeta de three.js> se usa una copia local.
// Uso: node tests/navegador-iman.test.mjs   (requiere Chrome o Chromium; CHROME_BIN para elegir el ejecutable)
import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import http from 'http';
import path from 'path';
import os from 'os';
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..'), TD = process.env.THREE_DIR;
let page = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
if (TD) page = page.replace(/"three":"[^"]*","three\/addons\/":"[^"]*"/, '"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"');
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(page) }
  if (TD && u.startsWith('/three/')) { const f = path.join(TD, u.slice(7)); if (f.startsWith(TD) && fs.existsSync(f)) { r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); return r.end(fs.readFileSync(f)) } }
  r.writeHead(404); r.end() }).listen(0);
const PORT = await new Promise(r => srv.on('listening', () => r(srv.address().port)));
const bin = [process.env.CHROME_BIN, 'google-chrome', 'chromium', 'chromium-browser', 'google-chrome-stable'].filter(Boolean).find(p => spawnSync(p, ['--version'], { encoding: 'utf8' }).status === 0);
if (!bin) { console.log('Instalá Chrome o Chromium, o definí CHROME_BIN'); process.exit(1) }
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-dwg-'));
const chrome = spawn(bin, ['--headless=new', '--no-sandbox', '--remote-debugging-port=' + DBG, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1400,900', '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });
const SHOTS = process.env.SHOTS || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pend = new Map(), logs = [];
async function connect() { for (let k = 0; k < 40; k++) { try { const L = await (await fetch('http://127.0.0.1:'+DBG+'/json')).json(); const p = L.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl } catch { } await sleep(250) } throw new Error('sin Chrome') }
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })) });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value };
const mouse = (type, x, y, buttons = 0) => send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });
const shot = async f => { const r = await send('Page.captureScreenshot', { format: 'png' }); if (SHOTS) fs.writeFileSync(path.join(SHOTS, f), Buffer.from(r.data, 'base64')) };
let ok = 0, bad = 0; const t = (n, c, i = '') => { console.log((c ? '✓ ' : '✗ ') + n + (i !== '' ? '  ' + i : '')); c ? ok++ : bad++ };
const DWG = path.join(root, 'tests/fixtures/libredwg-sample_2018.dwg'), LD = process.env.LIBREDWG_DIR; let wasmHits = 0, libHits = 0;
if (!fs.existsSync(DWG) || fs.readFileSync(DWG).subarray(0, 6).toString() !== 'AC1032') { console.log('Falta el DWG de prueba o no es AutoCAD 2018: ' + DWG); process.exit(1) }
// con LIBREDWG_LIB=<carpeta con lib/ (libredwg-web compilado) y wasm/> se sirve la librería completa (con convert), como la de jsdelivr
const LL = process.env.LIBREDWG_LIB, SHIM_LIB = `export * from 'https://cdn.jsdelivr.net/__ldwlib/lib/index.js';`;
const SHIM = `import createModule from 'https://cdn.jsdelivr.net/__local_libredwg/libredwg-web.js';export {createModule};export const LibreDwg={async createByWasmInstance(inst){return {wasmInstance:inst}},async create(){throw new Error('create no disponible en la copia local')}};`;
try {
  ws = new WebSocket(await connect()); await new Promise(r => ws.onopen = r);
  ws.onmessage = async m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); return }
    if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.args.map(a => a.value).join(' ')); else if (d.method === 'Runtime.exceptionThrown') logs.push('EXC ' + JSON.stringify(d.params.exceptionDetails).slice(0, 300));
    else if (d.method === 'Fetch.requestPaused') { const u = d.params.request.url; let body = null, type = 'text/javascript';
      if (/libredwg-web\.wasm$/.test(u)) { wasmHits++; if (LD) { body = fs.readFileSync(path.join(LD, 'libredwg-web.wasm')); type = 'application/wasm' } }
      else if (LL && /__ldwlib\//.test(u)) body = fs.readFileSync(path.join(LL, u.split('__ldwlib/')[1]));
      // la clase de conversión (recuperar objeto por objeto) sale de lib/ del mismo paquete
      else if (LL && /@mlightcad\/libredwg-web@[^/]+\/lib\//.test(u)) { libHits++; body = fs.readFileSync(path.join(LL, 'lib', u.split(/\/lib\//)[1].split('?')[0])) }
      else if (LD && /\/dist\/libredwg-web\.js$/.test(u)) body = Buffer.from(LL ? SHIM_LIB : SHIM); else if (LD && /__local_libredwg\/libredwg-web\.js$/.test(u)) body = fs.readFileSync(path.join(LD, 'libredwg-web.js'));
      if (body) send('Fetch.fulfillRequest', { requestId: d.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: type }, { name: 'Access-Control-Allow-Origin', value: '*' }], body: body.toString('base64') }).catch(() => { });
      else send('Fetch.continueRequest', { requestId: d.params.requestId }).catch(() => { }) } };
  await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable');
  await send('Fetch.enable', { patterns: [{ urlPattern: '*cdn.jsdelivr.net/npm/@mlightcad/*' }, { urlPattern: '*cdn.jsdelivr.net/__local_libredwg/*' }, { urlPattern: '*cdn.jsdelivr.net/__ldwlib/*' }] });
  const load = async () => { await send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' }); for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._dwg)').catch(() => false)) break } await sleep(500) };
  const pick = async f => { const doc = await send('DOM.getDocument', { depth: 1 }), q = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#file' }); await send('DOM.setFileInputFiles', { files: [f], nodeId: q.nodeId }) };
  const modalText = () => ev(`(()=>{const m=document.getElementById('modal');return m&&m.classList.contains('on')?m.textContent:''})()`);
  const dxfCount = () => ev(`App.list().filter(s=>/\\(DXF\\)/.test(s)).length`);
  await load(); t('WebCAD arranca', !!(await ev('App.version()')), await ev('App.version()') + ' · conversor ' + JSON.stringify(await ev('App._dwg.estado()')));
  const d0 = await dxfCount(); await pick(DWG);
  let m = ''; for (let k = 0; k < 40 && !/es un DWG/.test(m); k++) { await sleep(150); m = await modalText() }
  t('sin conversor: explica y ofrece «Descargar y abrir»', /Descargar y abrir/.test(m) && /una sola vez/.test(m), m.replace(/\s+/g, ' ').slice(0, 120));
  await ev(`[...document.querySelectorAll('#modal button')].find(b=>/Descargar y abrir/.test(b.textContent)).click()`);
  let d1 = d0; for (let k = 0; k < 200 && d1 === d0; k++) { await sleep(250); d1 = await dxfCount() }
  const st1 = await ev(`document.getElementById('st').textContent`), e1 = await ev('App._dwg.estado()');
  t('el mismo archivo se abre solo después de descargar (sin elegirlo otra vez)', d1 === d0 + 1, st1.slice(0, 140));
  t('la primera vez el conversor se descargó', wasmHits === 1 && e1.fromCache === false, `descargas ${wasmHits} · ${JSON.stringify(e1)}`);
  await shot('dwg-1-abierto.png');
  await load(); const e2 = await ev('App._dwg.estado()');
  t('al recargar, el conversor sigue guardado en el navegador', e2.cached === true && e2.once === true, JSON.stringify(e2));
  const d2 = await dxfCount(); await pick(DWG); let d3 = d2, m2 = ''; for (let k = 0; k < 200 && d3 === d2; k++) { await sleep(250); d3 = await dxfCount(); const mm = await modalText(); if (mm) m2 = mm }
  const e3 = await ev('App._dwg.estado()');
  t('la segunda vez abre directo, sin preguntar ni descargar', d3 === d2 + 1 && !/es un DWG/.test(m2) && wasmHits === 1 && e3.fromCache === true, `descargas ${wasmHits} · ${JSON.stringify(e3)} · ${(await ev(`document.getElementById('st').textContent`)).slice(0, 120)}`);
  // un DWG dañado (LibreDWG da error grave, como el 2112 de un plano real): se recupera lo que se pudo leer
  const BAD = path.join(root, 'tests/fixtures/libredwg-sample_2018-danado.dwg');
  if (!LD || LL) {
    // con poca memoria disponible no se arriesga: explica y ofrece intentarlo igual
    await ev('App._dwgRecBudget=1'); const d40 = await dxfCount(); await pick(BAD); let mh = ''; for (let k = 0; k < 120 && !/tiene errores/.test(mh); k++) { await sleep(250); mh = await modalText() }
    t('un DWG dañado que no entra en la memoria: aviso con RECUPERAR, sin cerrar la página', /tiene errores/.test(mh) && /RECUPERAR/.test(mh) && /Intentar recuperar igual/.test(mh) && (await dxfCount()) === d40, mh.replace(/\s+/g, ' ').slice(0, 160));
    await ev(`[...document.querySelectorAll('#modal button')].find(b=>/Intentar recuperar igual/.test(b.textContent)).click()`); await ev('App._dwgRecBudget=0');
    let d41 = d40; for (let k = 0; k < 200 && d41 === d40; k++) { await sleep(250); d41 = await dxfCount() }
    t('«Intentar recuperar igual» lo abre', d41 === d40 + 1, (await ev(`document.getElementById('st').textContent`)).slice(0, 160));
    const d4 = await dxfCount(); await pick(BAD); let d5 = d4, st = ''; for (let k = 0; k < 200 && d5 === d4; k++) { await sleep(250); d5 = await dxfCount(); st = await ev(`document.getElementById('st').textContent`) }
    const lg = await ev(`(document.getElementById('log')||{}).textContent||''`);
    t('un DWG con error grave se abre igual con lo que LibreDWG pudo leer (6 objetos)', d5 === d4 + 1 && /se recuperaron 6 objetos/.test(st), st.slice(0, 200));
    const rec = await ev('App._dwgRecuperado||null');
    t('la recuperación va objeto por objeto (sin armar la base entera en memoria)', rec && rec.modo === 'objeto por objeto', JSON.stringify(rec) + (LL ? ' · lib/ servida ' + libHits + ' veces' : ''));
    t('el aviso dice que el DWG tiene errores y cómo repararlo', /RECUPERAR|RECOVER/.test(lg) || /recuper/.test(st), lg.slice(-200));
    await shot('dwg-2-recuperado.png') } else console.log('(sin LIBREDWG_LIB la copia local no tiene convert: la recuperación se prueba en el CI con jsdelivr)');
  const errs = logs.filter(l => /EXC|Error/.test(l) && !/Open dwg file with error code/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (DWG: descargar una vez y abrir solo): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
