// Prueba en Chrome real (DIB-001): círculo con el mouse, referencia al centro, Recortar, Alargar, Desfase y Empalme tocando las líneas en la vista 2D.
// Sirve dist/index.html con un servidor propio. three.js sale de jsdelivr; con THREE_DIR=<carpeta de three.js> se usa una copia local.
// Uso: node tests/navegador-dibujo-2d.test.mjs   (requiere Chrome o Chromium; CHROME_BIN para elegir el ejecutable)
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-d2-'));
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
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._e2)').catch(() => false)) break }
  t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  await ev(`(()=>{for(const l of App.list())App.get(l.split(' ')[0]).vis=false;return 1})()`); // solo las líneas de la prueba en pantalla
  const X = -60000, Y = -60000, add = (pts, extra = '') => ev(`App.add('Linea',{pts:'${pts}'${extra}})`);
  const L1 = await add(`${X},${Y}; ${X + 1000},${Y}`), L2 = await add(`${X + 500},${Y - 500}; ${X + 500},${Y + 500}`), L3 = await add(`${X},${Y + 300}; ${X + 300},${Y + 300}`), L4 = await add(`${X},${Y - 2000}; ${X + 1000},${Y - 2000}; ${X + 1000},${Y - 1000}`);
  await ev(`App.dibujar('line')`); await ev('App.cancelar()'); await sleep(300); // Dibujar pasa a la vista 2D
  await ev(`App.accion('fit')`); await sleep(300); await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='zout');b&&b.click();return 1})()`); await sleep(600); // que nada quede debajo de las barras
  const scr = (x, y) => ev(`(()=>{const c=document.getElementById('c').getBoundingClientRect(),q=App._iman.scr(${x},${y},0);return [q[0]+c.left,q[1]+c.top]})()`);
  const click = async q => { await mouse('mouseMoved', q[0], q[1]); await sleep(80); await mouse('mousePressed', q[0], q[1], 1); await mouse('mouseReleased', q[0], q[1], 0); await sleep(250) };
  const P = id => ev(`App.get('${id}').p`), lastId = () => ev(`(()=>{const l=App.list();return l[l.length-1].split(' ')[0]})()`);
  await ev(`App._sel([])`);
  // 1) círculo con el mouse
  await ev(`App.dibujar('circle')`); await sleep(100); await click(await scr(X + 200, Y - 600)); await click(await scr(X + 350, Y - 600)); await sleep(300);
  const ci = await P(await lastId()); const cp = ci.pts.split(';').map(s => s.split(',').map(Number)), r = Math.hypot(cp[0][0] - cp[1][0], cp[0][1] - cp[1][1]) / 2;
  t('Círculo: centro y un punto del borde crean una línea cerrada con dos medias vueltas', ci.closed && ci.arc === '1; 1' && Math.abs(r - 150) < 15, `${ci.pts} · ${ci.arc} · r ${r.toFixed(1)}`);
  await shot('d2-1-circulo.png');
  // 2) referencia al centro del círculo
  const cc = [(cp[0][0] + cp[1][0]) / 2, (cp[0][1] + cp[1][1]) / 2], qc = await scr(cc[0] + 3, cc[1] + 3), pk = await ev(`App._ref3d.pick(${qc[0]},${qc[1]})`);
  t('el cursor cerca del centro engancha «Centro»', pk && pk.snap === 'cen' && Math.abs(pk.p[0] - cc[0]) < 1e-6 && Math.abs(pk.p[1] - cc[1]) < 1e-6, JSON.stringify(pk));
  // 3) recortar: el pedazo derecho de L1 (cortado por L2)
  await ev(`App.accion('trim2d')`); await click(await scr(X + 800, Y)); const p1 = await P(L1);
  t('Recortar: tocar el pedazo derecho deja la línea hasta el cruce', p1.pts === `${X},${Y}; ${X + 500},${Y}`, p1.pts);
  // 4) alargar L3 hasta L2
  await ev(`App.accion('extend2d')`); await click(await scr(X + 290, Y + 300)); const p3 = await P(L3);
  t('Alargar: el extremo llega hasta la línea de enfrente', p3.pts === `${X},${Y + 300}; ${X + 500},${Y + 300}`, p3.pts);
  // 5) desfase de L1 a 100 hacia arriba
  await ev(`App._sel([])`); await ev(`App.accion('offset2d')`); await ev(`App._e2.medida('offset',100)`); const n0 = await ev('App.list().length');
  await click(await scr(X + 250, Y)); await click(await scr(X + 250, Y + 60)); const off = await P(await lastId());
  t('Desfase: tocar la línea y el lado crea la copia a 100', (await ev('App.list().length')) === n0 + 1 && off.pts === `${X},${Y + 100}; ${X + 500},${Y + 100}`, off.pts);
  // 6) empalme de 200 en la esquina de L4
  await ev(`App.accion('fillet2d')`); await ev(`App._e2.medida('fillet',200)`); await click(await scr(X + 990, Y - 1990)); const p4 = await P(L4);
  t('Empalme: la esquina queda redondeada con radio 200 (tangentes a 200 de la esquina)', p4.pts === `${X},${Y - 2000}; ${X + 800},${Y - 2000}; ${X + 1000},${Y - 1800}; ${X + 1000},${Y - 1000}` && /^0; 0\.414/.test(p4.arc), `${p4.pts} · ${p4.arc}`);
  await ev('App.undo()'); await sleep(200); t('deshacer devuelve la esquina', (await P(L4)).pts === `${X},${Y - 2000}; ${X + 1000},${Y - 2000}; ${X + 1000},${Y - 1000}`);
  await ev('App.redo&&App.redo()'); await sleep(200); await key('Escape', 'Escape', 27); await sleep(200);
  await ev(`App._sel([])`); await ev(`App.accion('fit')`); await sleep(500); await shot('d2-2-modificado.png');
  t('Esc sale del modo', (await ev('App._e2.estado()')) === null);
  // todo lo de esta parte a la vista antes de tocar (lejos de las barras)
  const H1 = await ev(`App.add('Linea',{pts:'${X + 4000},${Y - 3000}; ${X + 4800},${Y - 3000}'})`), V1 = await ev(`App.add('Linea',{pts:'${X + 5000},${Y - 3500}; ${X + 5000},${Y - 2000}'})`), Lc = await ev(`App.add('Linea',{pts:'${X + 6000},${Y - 3000}; ${X + 7000},${Y - 3000}; ${X + 7000},${Y - 2000}'})`);
  await ev(`App._sel([])`); await ev(`App.accion('fit')`); await sleep(400); await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='zout');b&&b.click();return 1})()`); await sleep(500); await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='zout');b&&b.click();return 1})()`); await sleep(500);
  // elipse con tres clics: 16 arcos que siguen la elipse (error menor al 0,5 %)
  await ev(`App.dibujar('ellipse')`); for (const [x, y] of [[X + 2000, Y - 3000], [X + 2600, Y - 3000], [X + 2000, Y - 2700]]) await click(await scr(x, y)); await sleep(200);
  const el = await P(await lastId()), EP = el.pts.split(';').map(q => q.split(',').map(Number)), EB = el.arc.split(';').map(Number);
  const arcPt = (a, b, bu, t) => { const c = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...c), th = 4 * Math.atan(bu), r = L * (1 + bu * bu) / (4 * Math.abs(bu)), k = (1 - bu * bu) / (4 * bu), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], o = [m[0] - c[1] * k, m[1] + c[0] * k], a0 = Math.atan2(a[1] - o[1], a[0] - o[0]); return [o[0] + r * Math.cos(a0 + th * t), o[1] + r * Math.sin(a0 + th * t)] };
  // la elipse dibujada (los clics caen en píxeles enteros): centro, semiejes y giro desde sus vértices 0 y 4
  const ec = [EP.reduce((u, q) => u + q[0], 0) / 16, EP.reduce((u, q) => u + q[1], 0) / 16], ea = Math.hypot(EP[0][0] - ec[0], EP[0][1] - ec[1]), eb = Math.hypot(EP[4][0] - ec[0], EP[4][1] - ec[1]), er = Math.atan2(EP[0][1] - ec[1], EP[0][0] - ec[0]);
  let worst = 0; for (let i = 0; i < EP.length; i++) for (const tt of [.25, .5, .75]) { const q = arcPt(EP[i], EP[(i + 1) % EP.length], EB[i], tt), dx = q[0] - ec[0], dy = q[1] - ec[1], u = dx * Math.cos(er) + dy * Math.sin(er), v = -dx * Math.sin(er) + dy * Math.cos(er), e = Math.abs((u / ea) ** 2 + (v / eb) ** 2 - 1); worst = Math.max(worst, e) }
  t('Elipse con tres clics (≈ 1200 × 600), como 16 arcos que la siguen', el.closed && EP.length === 16 && Math.abs(ea - 600) < 20 && Math.abs(eb - 300) < 20 && worst < 0.005, `a ${ea.toFixed(1)} b ${eb.toFixed(1)} error ${worst.toExponential(2)}`);
  // empalme entre dos líneas que no se tocan
  await ev(`App.accion('fillet2d')`); await ev(`App._e2.medida('fillet',200)`); const n1 = await ev('App.list().length');
  await click(await scr(X + 4300, Y - 3000)); await click(await scr(X + 5000, Y - 2300)); await sleep(200);
  const h1 = await P(H1), v1 = await P(V1), arc = await P(await lastId());
  t('Empalme entre dos líneas: una se alarga, la otra se recorta y aparece el arco de 200', h1.pts === `${X + 4000},${Y - 3000}; ${X + 4800},${Y - 3000}` && v1.pts === `${X + 5000},${Y - 2800}; ${X + 5000},${Y - 2000}` && (await ev('App.list().length')) === n1 + 1 && arc.pts === `${X + 4800},${Y - 3000}; ${X + 5000},${Y - 2800}` && /^0\.414/.test(arc.arc), `${h1.pts} | ${v1.pts} | ${arc.pts} ${arc.arc}`);
  // chaflán en una esquina
  await ev(`App.accion('chamfer2d')`); await ev(`App._e2.medida('chamfer',150)`); await click(await scr(X + 6995, Y - 2995));
  t('Chaflán de 150 en la esquina', (await P(Lc)).pts === `${X + 6000},${Y - 3000}; ${X + 6850},${Y - 3000}; ${X + 7000},${Y - 2850}; ${X + 7000},${Y - 2000}`, (await P(Lc)).pts);
  await key('Escape', 'Escape', 27); await ev(`App._sel([])`); await shot('d2-3-elipse-empalme.png');
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (dibujo 2D y modificar): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
