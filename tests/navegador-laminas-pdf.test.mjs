// Prueba en Chrome real (DOC-005): Lámina alrededor del dibujo con la escala normal que entra, rótulo, y PDF vectorial a escala (página A3 exacta, una línea de 5 m a 1:n mide 5000/n mm, textos con tilde, marco, pieza 3D vista en planta).
// Sirve dist/index.html con un servidor propio. three.js sale de jsdelivr; con THREE_DIR=<carpeta de three.js> se usa una copia local.
// Uso: node tests/navegador-laminas-pdf.test.mjs   (requiere Chrome o Chromium; CHROME_BIN para elegir el ejecutable)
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-lp-'));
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
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._lamina)').catch(() => false)) break }
  t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  await ev(`(()=>{for(const l of App.list())App.get(l.split(' ')[0]).vis=false;return 1})()`);
  const X = -60000, Y = -60000;
  await ev(`App.add('Linea',{pts:'${X},${Y}; ${X + 5000},${Y}; ${X + 5000},${Y + 4000}; ${X},${Y + 4000}',closed:true})`);
  await ev(`App.add('Texto',{s:'Depósito Ñandú',x:${X + 2500},y:${Y + 2000},h:300})`);
  await ev(`App.add('Box',{length:1000,width:1000,height:800,px:${X + 500},py:${Y + 500},pz:0},'Equipo')`);
  await ev(`App.add('Dim',{x1:${X},y1:${Y},x2:${X + 5000},y2:${Y},off:-800,h:250})`);
  await ev(`App.accion('lamina')`); await sleep(400); const L = await ev(`(()=>{const l=App.list();return l[l.length-1].split(' ')[0]})()`), lp = await ev(`App.get('${L}').p`);
  // el dibujo ocupa 5 m × 5,1 m con la cota de abajo: el área útil de A3 apaisada (390 × 227 mm) pide 1:25
  const n = +lp.escala;
  t('Lámina A3 a la escala normal que entra (5 × 5,1 m con la cota → 1:25)', (await ev(`App.get('${L}').type`)) === 'Sheet' && lp.formato === 'A3' && n === 25, JSON.stringify(lp));
  const R = await ev(`(()=>{const r=App._lamina.pdf('${L}');return {pdf:r.pdf,lineas:r.lineas,textos:r.textos}})()`), s = R.pdf;
  if (process.env.SHOTS) fs.writeFileSync(path.join(process.env.SHOTS, 'lamina.pdf'), Buffer.from(s, 'latin1'));
  t('PDF: página A3 exacta (1190,55 × 841,89 pt)', s.startsWith('%PDF-1.4') && s.includes('/MediaBox [0 0 1190.55 841.89]'));
  const PT = 72 / 25.4, want = 5000 / n * PT, segs = [...s.matchAll(/(-?[\d.]+) (-?[\d.]+) m (-?[\d.]+) (-?[\d.]+) l/g)].map(m => m.slice(1).map(Number));
  t('PDF: la línea de 5 m mide 5000/n mm de papel (a 1:25, 200 mm)', segs.some(q => Math.abs(q[1] - q[3]) < .02 && Math.abs(Math.abs(q[2] - q[0]) - want) < .03), want.toFixed(2));
  t('PDF: texto con tildes en latin1 y rótulo con la escala', s.includes('(Dep\xf3sito \xd1and\xfa) Tj') && s.includes(`(1:${n}) Tj`) && s.includes('(Futur@) Tj'));
  t('PDF: la pieza 3D sale en planta (su cuadrado de 1 m = 1000/n mm)', segs.filter(q => Math.abs(Math.hypot(q[2] - q[0], q[3] - q[1]) - 1000 / n * PT) < .03).length >= 4);
  t('PDF: cada objeto está donde dice la tabla xref', (() => { const x = +s.match(/startxref\n(\d+)/)[1], tab = s.slice(x).split('\n'), n = +tab[1].split(' ')[1]; for (let i = 1; i < n; i++) if (!s.startsWith(i + ' 0 obj', +tab[2 + i].slice(0, 10))) return false; return s.slice(x, x + 4) === 'xref' })());
  t('la escala se cambia en Propiedades y el PDF la sigue', await ev(`(()=>{App.set('${L}','escala','50');const r=App._lamina.pdf('${L}');return r.n===50&&r.pdf.includes('(1:50) Tj')})()`));
  await ev(`App.set('${L}','escala','${n}')`); await ev(`App.dibujar('line')`); await ev('App.cancelar()'); await ev(`App._sel([])`); await ev(`App.accion('fit')`); await sleep(500); await shot('lp-1-lamina.png');
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (láminas y PDF a escala): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
