// Prueba en Chrome real (CAD-007): imán de extremos al arrastrar, barra Unir / Solidificar, Unir, pinzamientos y Solidificar.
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-iman-'));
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
try {
  ws = new WebSocket(await connect());
  await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result) } else if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.args.map(a => a.value).join(' ')); else if (d.method === 'Runtime.exceptionThrown') logs.push('EXC ' + JSON.stringify(d.params.exceptionDetails).slice(0, 300)) };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://127.0.0.1:'+PORT+'/index.html' });
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version)').catch(() => false)) break }
  t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  const pre = await ev(`App.list().map(s=>s.split(' ')[0])`);
  const ids = await ev(`(()=>{const u=App.add('Linea',{pts:'0,0; 0,1000; 2000,1000; 2000,0'},'U'),b=App.add('Linea',{pts:'0,-300; 2000,-300'},'Base');App.select(b);return [u,b]})()`);
  // vista superior encuadrada en las dos líneas
  await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='top');b&&b.click();const f=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='fit');f&&f.click();return 1})()`);
  await sleep(1200);
  // posición en pantalla de un punto del modelo
  const scr = (x, y) => ev(`(()=>{const c=document.getElementById('c').getBoundingClientRect(),q=App._iman.scr?App._iman.scr(${x},${y},0):null;return q?[q[0]+c.left,q[1]+c.top]:null})()`);
  let A = await scr(1000, -300), B = await scr(1000, -8);
  t('proyección de puntos', !!A && !!B, JSON.stringify([A, B]));
  await shot('1-antes.png');
  // arrastrar la línea desde su mitad hasta casi tocar la U (le faltan 8 mm): el imán la pega
  await mouse('mouseMoved', A[0], A[1]); await mouse('mousePressed', A[0], A[1], 1);
  const steps = 12; for (let k = 1; k <= steps; k++) { await mouse('mouseMoved', A[0] + (B[0] - A[0]) * k / steps, A[1] + (B[1] - A[1]) * k / steps, 1); await sleep(30) }
  await sleep(150);
  const tip = await ev(`(()=>{const s=document.getElementById('dsnap');return s.hidden?'':s.textContent})()`);
  t('mientras arrastra muestra el imán', /Imán/.test(tip), tip);
  await shot('2-iman.png');
  await mouse('mouseReleased', B[0], B[1], 0); await sleep(400);
  const pts = await ev(`App.get('${ids[1]}').p.pts`);
  t('al soltar, la línea quedó exactamente en los extremos de la U', pts === '0,0; 2000,0', pts);
  const bar = await ev(`(()=>{const b=document.getElementById('jbar');return b&&b.style.display!=='none'?b.textContent:''})()`);
  t('aparece la barra Unir / Solidificar', /Unir/.test(bar) && /Solidificar/.test(bar), bar.replace(/\s+/g, ' '));
  await shot('3-barra.png');
  // Unir con el botón de la barra
  await ev(`document.querySelector('#jbar [data-j="unir"]').click()`); await sleep(300);
  const L = await ev(`App.list().filter(o=>(o.type||App.get(o.id||o)?.type)==='Linea').length`).catch(() => null);
  const one = await ev(`(()=>{const s=App._sel?App._sel():null;const id=(typeof s==='object'&&s&&s[0])||null;return id})()`).catch(() => null);
  const lines = await ev(`App.list().map(s=>App.get(s.split(' ')[0])).filter(o=>o&&o.type==='Linea'&&!${JSON.stringify(pre)}.includes(o.id)).map(o=>[o.id,o.p.closed,o.p.pts])`);
  t('Unir deja una sola línea cerrada', lines.length === 1 && lines[0][1] === true, JSON.stringify(lines));
  // pinzamiento: arrastrar el vértice (2000,1000) hasta (2600,1000) con orto
  await ev(`App.select('${lines[0][0]}')`); await sleep(300);
  const G = await scr(2000, 1000), H = await scr(2600, 1000);
  const grips = await ev(`document.querySelectorAll('#grips rect').length`);
  t('la línea seleccionada muestra pinzamientos en sus vértices', grips === 4, grips);
  await shot('4-pinzamientos.png');
  await mouse('mouseMoved', G[0], G[1]); await mouse('mousePressed', G[0], G[1], 1);
  for (let k = 1; k <= 10; k++) { await mouse('mouseMoved', G[0] + (H[0] - G[0]) * k / 10, G[1] + (H[1] - G[1]) * k / 10, 1); await sleep(30) }
  const tip2 = await ev(`document.getElementById('dtip').textContent`);
  await shot('5-estirando.png');
  await mouse('mouseReleased', H[0], H[1], 0); await sleep(400);
  const p2 = await ev(`App.get('${lines[0][0]}').p.pts`);
  const v = p2.split(';').map(s => s.trim().split(',').map(Number)), moved = v.find(q => Math.abs(q[1] - 1000) < 30 && q[0] > 2300);
  t('el pinzamiento alargó la línea con el mouse', !!moved, p2 + ' · medida en vivo: ' + tip2);
  // solidificar
  await ev(`App.solidificar(['${lines[0][0]}'],15)`); await sleep(800);
  const vol = await ev(`App.list().map(s=>App.get(s.split(' ')[0])).filter(o=>o&&o.type==='Volumen'&&!${JSON.stringify(pre)}.includes(o.id)).map(o=>[o.p.h,o.p.lin])`);
  t('Solidificar crea la placa unida a la línea', vol.length === 1 && vol[0][0] === 15, JSON.stringify(vol));
  await sleep(600); await shot('6-placa.png');
  // estirar: una línea 20 mm más corta que la U; al pegar un extremo, el otro se estira hasta el vértice que le falta
  const pre2 = await ev(`App.list().map(s=>s.split(' ')[0])`);
  const u2 = await ev(`(()=>{const u=App.add('Linea',{pts:'5000,0; 5000,1000; 7000,1000; 7000,0'},'U2'),c=App.add('Linea',{pts:'5000,-400; 6980,-400'},'Corta');App.select(c);return c})()`);
  await ev(`(()=>{for(const v of ['top','fit']){const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v===v);b&&b.click()}return 1})()`); await sleep(1200);
  const C1 = await scr(5990, -400), C2 = await scr(5990, -6);
  await mouse('mouseMoved', C1[0], C1[1]); await mouse('mousePressed', C1[0], C1[1], 1);
  for (let k = 1; k <= 12; k++) { await mouse('mouseMoved', C1[0] + (C2[0] - C1[0]) * k / 12, C1[1] + (C2[1] - C1[1]) * k / 12, 1); await sleep(30) }
  const tip3 = await ev(`(()=>{const s=document.getElementById('dsnap');return s.hidden?'':s.textContent})()`);
  await mouse('mouseReleased', C2[0], C2[1], 0); await sleep(400);
  const p3 = await ev(`App.get('${u2}').p.pts`);
  t('si al otro extremo le falta poco, se estira y cierra', p3 === '5000,0; 7000,0', p3 + ' · ' + tip3);
  const errs = logs.filter(l => /EXC|Error/.test(l));
  t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.message); bad++ }
finally { console.log(`Navegador (imán, unir, pinzamientos): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
