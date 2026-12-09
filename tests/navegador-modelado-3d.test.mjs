// Prueba en Chrome real (CAD-013): redondear y achaflanar aristas tocándolas con el mouse, vaciar tocando la cara abierta, barrido de un Sketch por una Línea; volúmenes con three.js real.
// Sirve dist/index.html con un servidor propio. three.js sale de jsdelivr; con THREE_DIR=<carpeta de three.js> se usa una copia local.
// Uso: node tests/navegador-modelado-3d.test.mjs   (requiere Chrome o Chromium; CHROME_BIN para elegir el ejecutable)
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-mod-'));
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
const key = async (k, code, vk) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: code || ('Key' + k.toUpperCase()), text: k.length === 1 ? k : undefined, windowsVirtualKeyCode: vk || (k === 'Enter' ? 13 : k === 'Escape' ? 27 : k.toUpperCase().charCodeAt(0)) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: code || ('Key' + k.toUpperCase()), windowsVirtualKeyCode: vk }) };
const glide = async (A, B, btn, n = 12) => { for (let k = 1; k <= n; k++) { await mouse('mouseMoved', A[0] + (B[0] - A[0]) * k / n, A[1] + (B[1] - A[1]) * k / n, btn); await sleep(35) } await sleep(150) };
try {
  ws = new WebSocket(await connect()); await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result) } else if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.args.map(a => a.value).join(' ')); else if (d.method === 'Runtime.exceptionThrown') logs.push('EXC ' + JSON.stringify(d.params.exceptionDetails).slice(0, 300)) };
  await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' });
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._aristas)').catch(() => false)) break }
  t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  const A = await ev(`App.add('Box',{length:1000,width:600,height:400,px:-60000,py:-60000,pz:0},'Mesa')`), V = 1000 * 600 * 400;
  await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='iso');b&&b.click();return 1})()`); await sleep(300); await ev(`App._pp.mirar('${A}')`); await sleep(700);
  const scr = (x, y, z) => ev(`(()=>{const c=document.getElementById('c').getBoundingClientRect(),q=App._iman.scr(${x},${y},${z});return [q[0]+c.left,q[1]+c.top]})()`);
  // espera a que la cámara termine de moverse (Mirar anima la vista): dos lecturas iguales seguidas
  const settle = async () => { let prev = ''; for (let k = 0; k < 40; k++) { const q = JSON.stringify(await scr(0, 0, 0)); if (q === prev) return; prev = q; await sleep(150) } };
  await settle();
  const onC = async q => q && await ev(`document.elementFromPoint(${q[0]},${q[1]})===document.getElementById('c')`);
  const click = async q => { await mouse('mouseMoved', q[0], q[1]); await sleep(80); await mouse('mousePressed', q[0], q[1], 1); await mouse('mouseReleased', q[0], q[1], 0); await sleep(200) };
  const last = () => ev(`(()=>{const l=App.list();return l[l.length-1].split(' ')[0]})()`), vol = id => ev(`App._ref3d.volumen('${id}')`);
  // 1) Redondear: tocar dos aristas de la tapa (las que se ven), radio 50, Enter
  await ev(`App._sel(['${A}'])`); await ev(`App.accion('fillet3d')`); await sleep(150);
  const cands = [[-59500, -60000, 400], [-59000, -59700, 400], [-59500, -59400, 400], [-60000, -59700, 400]], got = [];
  for (const m of cands) { if (got.length === 2) break; const q = await scr(...m); if (!(await onC(q))) continue; await mouse('mouseMoved', q[0], q[1]); await sleep(120); const h = await ev('JSON.stringify(App._aristas.estado().hov)'); if (h === JSON.stringify(m)) { await click(q); got.push(m) } }
  const st = await ev('App._aristas.estado()'); t('el mouse ilumina la arista y el clic la elige (2 aristas)', got.length === 2 && st.n === 2, JSON.stringify(got));
  await shot('mod-1-aristas.png');
  await ev(`(()=>{const i=document.getElementById('edR');i.value='50';i.dispatchEvent(new Event('input',{bubbles:true}));i.focus();return 1})()`); await key('Enter', 'Enter'); await sleep(600);
  const F = await last(), fv = await vol(F), sect = 50 * 50 * (1 - Math.PI / 4);
  const lens = got.map(m => Math.abs(m[1] + 60000) < 1e-6 || Math.abs(m[1] + 59400) < 1e-6 ? 1000 : 600), want = V - sect * (lens[0] + lens[1]);
  t('Enter crea el Redondeo con radio 50 y quita el borde de las dos aristas', (await ev(`App.get('${F}').type`)) === 'Fillet3D' && Math.abs(fv - want) < Math.abs(V - want) * 0.06 + 1, `${fv?.toFixed(0)} (≈ ${want.toFixed(0)}) · error ${await ev(`App._ref3d.error('${F}')`)}`);
  t('la pieza base queda oculta y el redondeo es paramétrico', (await ev(`App.get('${A}').vis`)) === false && (await ev(`App.get('${F}').p.aristas`)).split(';').length === 2);
  await ev(`App.set('${F}','r',20)`).catch(() => ev(`(()=>{App.get('${F}').p.r=20;App.recompute&&App.recompute();return 1})()`)); await sleep(400);
  const fv2 = await vol(F); t('cambiar el radio a 20 rehace el redondeo', fv2 > fv && fv2 < V, `${fv2?.toFixed(0)}`);
  await shot('mod-2-redondeo.png');
  // 2) chaflán por la API y deshacer
  const Ch = await ev(`App.add('Chamfer3D',{base:'${A}',r:100,aristas:'-59500,-60000,400'})`); await sleep(300);
  t('chaflán de 100 en una arista de 1000: −5 000 000', Math.abs((await vol(Ch)) - (V - 5e6)) < 1, (await vol(Ch))?.toFixed(1));
  await ev('App.undo()'); await sleep(200);
  // 3) Vaciar: tocar la tapa deja la caja abierta arriba
  const A2 = await ev(`App.add('Box',{length:1000,width:600,height:400,px:-56000,py:-60000,pz:0},'Caja')`); await ev(`App._pp.mirar('${A2}')`); await sleep(700); await settle();
  await ev(`App._sel(['${A2}'])`); await ev(`App.accion('shell3d')`); await sleep(100); await click(await scr(-55500, -59700, 400)); await sleep(600);
  const S = await last(), sp = await ev(`App.get('${S}').p`), sv = await vol(S), t0 = sp.t, ins = (1000 - 2 * t0) * (600 - 2 * t0) * (400 - t0);
  t('tocar la tapa crea un Vaciado abierto arriba con paredes del espesor propuesto', (await ev(`App.get('${S}').type`)) === 'Shell' && sp.abierta === '+z' && Math.abs(sv - (V - ins)) < 1, `t ${t0} · ${sv?.toFixed(0)} vs ${(V - ins).toFixed(0)}`);
  await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='iso');b&&b.click();return 1})()`); await ev(`App._sel(['${S}'])`); await ev(`App._pp.mirar('${S}')`); await sleep(800); await settle(); await shot('mod-3-vaciado.png');
  await ev('App.undo()'); await sleep(200);
  // 4) Barrido: un Sketch rectangular de 40 × 40 por una L de 2000 + 1000
  const sk = await ev(`App.add('Sketch',{prof:'rect',a:40,b:40,cx:0,cy:0})`), ln = await ev(`App.add('Linea',{pts:'-50000,-50000; -48000,-50000; -48000,-49000',z:100})`);
  await ev(`App._sel(['${sk}','${ln}'])`); await ev(`App.accion('sweep3d')`); await sleep(500);
  const W = await last(), wv = await vol(W), wb = await ev(`App._ref3d.bbox('${W}')`);
  t('Barrido: Sketch + Línea da un caño de 40 × 40 a lo largo de 3000 (4 800 000)', (await ev(`App.get('${W}').type`)) === 'Sweep' && Math.abs(wv - 1600 * 3000) < 1600 * 3000 * 0.02, `${wv?.toFixed(0)} · bbox ${wb && wb.map(v => v.toFixed(0)).join(',')} · error ${await ev(`App._ref3d.error('${W}')`)}`);
  await ev(`App._pp.mirar('${W}')`); await sleep(600); await settle(); await shot('mod-4-barrido.png');
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (redondeo, vaciado, barrido): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
