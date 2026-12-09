// Prueba en Chrome real simulando un iPhone (PERF-005): un DWG pesado avisa en lugar de romper la página y el plano liviano (.wcplano) se abre.
// Archivos sintéticos por defecto; con DWG=<ruta> y WCPLANO=<ruta> usa archivos reales (por ejemplo, el plano de 50 MB del usuario).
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-cel-'));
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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-cel-f-'));
// DWG pesado: cabecera de AutoCAD 2018 y 50 MB de relleno (no hace falta convertirlo: tiene que avisar antes)
let DWG = process.env.DWG; if (!DWG) { DWG = path.join(tmp, 'plano-pesado.dwg'); const b = Buffer.alloc(50.7 * 1048576); b.write('AC1032', 0); fs.writeFileSync(DWG, b) }
// plano liviano sintético armado con el núcleo de WebCAD (el mismo código que usa la PC al exportar)
let WCP = process.env.WCPLANO; if (!WCP) { new Function(page.split('<script id="core">')[1].split('</script>')[0])(); const C = globalThis.Core;
  let dxf = '0\nSECTION\n2\nENTITIES\n'; for (let i = 0; i < 400; i++) dxf += `0\nLINE\n8\nCapa${i % 7}\n10\n${i * 10}\n20\n0\n30\n0\n11\n${i * 10}\n21\n${500 + (i % 13) * 20}\n31\n0\n`; for (let i = 0; i < 60; i++) dxf += `0\nCIRCLE\n8\nEquipos\n10\n${i * 70}\n20\n800\n30\n0\n40\n${10 + i}\n`; dxf += '0\nENDSEC\n0\nEOF\n';
  const g = C.buildGeom(new TextEncoder().encode(dxf)); WCP = path.join(tmp, 'obra.wcplano'); fs.writeFileSync(WCP, C.packGeom({ ...g, wc: { file: 'obra.dwg', scale: 1, hidden: [] } })) }
try {
  ws = new WebSocket(await connect()); await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result) } else if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.args.map(a => a.value).join(' ')); else if (d.method === 'Runtime.exceptionThrown') logs.push('EXC ' + JSON.stringify(d.params.exceptionDetails).slice(0, 300)) };
  await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable');
  await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' });
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' });
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._liviano)').catch(() => false)) break }
  t('WebCAD arranca como iPhone', await ev('App._liviano.celular()') === true, await ev('App.version()') + ' · ' + await ev('navigator.userAgent.slice(13,40)'));
  const n0 = await ev('App.list().length');
  const pick = async f => { const doc = await send('DOM.getDocument', { depth: 1 }), q = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#file' }); await send('DOM.setFileInputFiles', { files: [f], nodeId: q.nodeId }) };
  const t0 = Date.now(); await pick(DWG);
  let msg = ''; for (let k = 0; k < 80 && !msg; k++) { await sleep(150); msg = await ev(`(()=>{const m=document.getElementById('modal');return m&&m.classList.contains('on')?m.textContent:''})()`) }
  t('un DWG pesado avisa en vez de cerrar la página', /demasiado pesado para el celular/.test(msg) && /Plano liviano para el celular/.test(msg), `${path.basename(DWG)} · ${((Date.now() - t0) / 1000).toFixed(1)} s · ${msg.replace(/\s+/g, ' ').slice(0, 170)}…`);
  await shot('cel-1-aviso.png');
  t('con un plano que necesita mucho más que la memoria del celular no ofrece «Intentar igual» (la página se cerraría siempre)', !/Intentar igual/.test(msg) && await ev('App._liviano.permiteIntentar()') === false);
  t('no intentó convertir ni agregó nada', await ev('App.list().length') === n0 && await ev(`App._liviano.ultimoAviso()`) === path.basename(DWG));
  await ev(`[...document.querySelectorAll('#modal button')].find(b=>/Entendido/.test(b.textContent)).click()`);
  // un DWG apenas por encima del presupuesto sí permite intentar
  { const bud = await ev('App._liviano.presupuesto()'), mb = (bud * 1.2 - 150) / 48, mid = path.join(tmp, 'mediano.dwg'); const b = Buffer.alloc(Math.round(mb * 1048576)); b.write('AC1032', 0); fs.writeFileSync(mid, b); await pick(mid); let m2 = ''; for (let k = 0; k < 60 && !m2; k++) { await sleep(150); m2 = await ev(`(()=>{const m=document.getElementById('modal');return m&&m.classList.contains('on')?m.textContent:''})()`) }
    t('con un plano apenas más grande que el presupuesto sí deja intentar', /Intentar igual/.test(m2) && await ev('App._liviano.permiteIntentar()') === true, `${mb.toFixed(1)} MB con presupuesto de ${bud} MB`); await ev(`[...document.querySelectorAll('#modal button')].find(b=>/Entendido/.test(b.textContent)).click()`); await sleep(200) } await sleep(200);
  const t1 = Date.now(); await pick(WCP);
  let n1 = n0; for (let k = 0; k < 200 && n1 === n0; k++) { await sleep(200); n1 = await ev('App.list().length') }
  await sleep(1200); const st = await ev(`document.getElementById('st')?document.getElementById('st').textContent:''`);
  const o = await ev(`(()=>{const id=App.list()[App.list().length-1].split(' ')[0],o=App.get(id);return [o.type,o.p.file]})()`);
  t('el plano liviano se abre en el celular', n1 === n0 + 1 && o[0] === 'DXF', `${path.basename(WCP)} (${(fs.statSync(WCP).size / 1048576).toFixed(1)} MB) · ${((Date.now() - t1) / 1000).toFixed(1)} s · ${JSON.stringify(o)} · ${st.slice(0, 160)}`);
  await shot('cel-2-plano.png');
  // Acerca de en la pantalla del celular: se abre tocando la versión
  await ev(`[...document.querySelectorAll('#modal button')].forEach(b=>{if(/Entendido|Cerrar/.test(b.textContent))b.click()})`); await sleep(200);
  await ev(`document.getElementById('ver').click()`); await sleep(300); const ab = await ev(`(()=>{const m=document.getElementById('modal');return m&&m.classList.contains('on')?m.textContent:''})()`);
  t('tocar la versión abre «Acerca de» con la marca y las licencias', /Futur@/.test(ab) && /LibreDWG/.test(ab) && /FreeCAD/.test(ab) && !/®/.test(ab), ab.replace(/\s+/g, ' ').slice(0, 90)); await shot('cel-3-acerca.png');
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador como iPhone (plano pesado y liviano): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }); fs.rmSync(tmp, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
