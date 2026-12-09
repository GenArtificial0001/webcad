// Prueba en Chrome real (VIS-001): corte en vivo; con el plano a media altura se ve la tapa de corte (color) en el centro de la caja, invertido no, y quitarlo devuelve la vista; el modelo no cambia.
// Sirve dist/index.html con un servidor propio. three.js sale de jsdelivr; con THREE_DIR=<carpeta de three.js> se usa una copia local.
// Uso: node tests/navegador-corte-vivo.test.mjs   (requiere Chrome o Chromium; CHROME_BIN para elegir el ejecutable)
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-cv-'));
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
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._corte)').catch(() => false)) break }
  t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  await ev(`(()=>{for(const l of App.list())App.get(l.split(' ')[0]).vis=false;return 1})()`);
  const X = -60000, Y = -60000, A = await ev(`App.add('Box',{length:1000,width:1000,height:1000,px:${X},py:${Y},pz:0},'Cubo')`), V0 = await ev(`App._ref3d.volumen('${A}')`);
  await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='iso');b&&b.click();return 1})()`); await sleep(300); await ev(`App._pp.mirar('${A}')`); await sleep(700);
  const scr = (x, y, z) => ev(`App._iman.scr(${x},${y},${z})`);
  const settle = async () => { let prev = ''; for (let k = 0; k < 40; k++) { const q = JSON.stringify(await scr(0, 0, 0)); if (q === prev) return; prev = q; await sleep(150) } }; await settle();
  // un punto del plano de corte lejos de las aristas de adentro (que se ven a través del corte)
  const c = await scr(X + 650, Y + 350, 500), red = p => p[0] > 150 && p[1] < 130 && p[2] < 130;
  const p0 = await ev(`App._corte.pixel(${c[0]},${c[1]})`); t('sin corte, en el centro se ve la caja (no el color de corte)', !red(p0), JSON.stringify(p0));
  await ev(`App.accion('corte3d')`); await sleep(300); const st = await ev('App._corte.estado()');
  t('Corte en vivo arranca en Z a media altura con un plano de recorte', st && st.ax === 'z' && Math.abs(st.pos - 500) < 1e-6 && st.planos === 1, JSON.stringify(st));
  const p1 = await ev(`App._corte.pixel(${c[0]},${c[1]})`); t('con el corte se ve la cara cortada llena (color de corte)', red(p1), JSON.stringify(p1));
  await shot('cv-1-corte.png');
  await ev('App._corte.invertir()'); const p2 = await ev(`App._corte.pixel(${c[0]},${c[1]})`); t('invertido queda la mitad de arriba y tapa ese punto', !red(p2), JSON.stringify(p2));
  await ev('App._corte.invertir()'); await ev('App._corte.mover(200)'); const c2 = await scr(X + 650, Y + 350, 200), p3 = await ev(`App._corte.pixel(${c2[0]},${c2[1]})`);
  t('moverlo a 200 corta más abajo', red(p3) && (await ev('App._corte.estado()')).pos === 200, JSON.stringify(p3));
  t('la barra muestra los ejes y la posición', await ev(`(()=>{const b=document.getElementById('secbar');return !!b&&b.style.display!=='none'&&b.querySelectorAll('[data-s]').length===5&&document.getElementById('secV').value==='200'})()`));
  await ev(`(()=>{document.querySelector('#secbar [data-s="x"]').click();return 1})()`); t('el botón X cambia el eje', (await ev('App._corte.estado()')).ax === 'x');
  t('el modelo no cambia (mismo volumen, sin pasos de deshacer)', (await ev(`App._ref3d.volumen('${A}')`)) === V0);
  await ev(`App.accion('corte3d')`); await sleep(200); t('el mismo comando lo quita', (await ev('App._corte.estado()')) === null && (await ev(`App._corte.pixel(${c[0]},${c[1]})`)).join() === p0.join());
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (corte en vivo): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
