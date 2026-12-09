// Prueba en Chrome real (CAD-011): manipulador 3D (W) con el mouse — flecha Z para subir, anillo para girar — y Girar con eje X por teclado.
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-gz-'));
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
const glide = async (A, B, btn, n = 14) => { for (let k = 1; k <= n; k++) { await mouse('mouseMoved', A[0] + (B[0] - A[0]) * k / n, A[1] + (B[1] - A[1]) * k / n, btn); await sleep(35) } await sleep(150) };
try {
  ws = new WebSocket(await connect()); await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result) } else if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.args.map(a => a.value).join(' ')); else if (d.method === 'Runtime.exceptionThrown') logs.push('EXC ' + JSON.stringify(d.params.exceptionDetails).slice(0, 300)) };
  await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' });
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._gz)').catch(() => false)) break }
  t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  const bx = await ev(`App.add('Box',{length:1000,width:1000,height:1000,px:-60000,py:-60000,pz:0},'Caja')`);
  await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='iso');b&&b.click();return 1})()`); await sleep(300);
  await ev(`App._pp.mirar('${bx}')`); await sleep(600); await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='zout');b&&b.click();return 1})()`); await sleep(700);
  const scr = (x, y, z) => ev(`(()=>{const c=document.getElementById('c').getBoundingClientRect(),q=App._iman.scr(${x},${y},${z});return [q[0]+c.left,q[1]+c.top]})()`);
  const P = () => ev(`(()=>{const p=App.get('${bx}').p;return [p.px,p.py,p.pz,p.rx,p.ry,p.rz]})()`);
  await ev(`App._sel(['${bx}'])`); await sleep(100); await key('w'); for (let k = 0; k < 30 && !(await ev('App._gz.activo()')); k++) await sleep(100);
  t('W abre el manipulador (flechas)', await ev('App._gz.activo()') === true && await ev('App._gz.modo()') === 'translate');
  const c = await ev('App._gz.centro()'), C = await scr(c[0], c[1], c[2]), U = await scr(c[0], c[1], c[2] + 1000);
  // buscar con el mouse la flecha azul (Z): recorrer desde el centro hacia arriba en pantalla
  let zAt = null; for (let k = 6; k <= 140 && !zAt; k += 3) { const f = k / Math.hypot(U[0] - C[0], U[1] - C[1]), q = [C[0] + (U[0] - C[0]) * f, C[1] + (U[1] - C[1]) * f]; await mouse('mouseMoved', q[0], q[1]); await sleep(25); if (await ev('App._gz.eje()') === 'Z') zAt = q }
  t('pasando el mouse por la flecha azul se marca el eje Z', !!zAt, zAt ? JSON.stringify(zAt.map(Math.round)) : 'no la encontró');
  await shot('gz-1-flechas.png');
  if (zAt) { await mouse('mousePressed', zAt[0], zAt[1], 1); await glide(zAt, [zAt[0], zAt[1] - 90], 1); const tip = await ev(`document.getElementById('dtip').textContent`); await mouse('mouseReleased', zAt[0], zAt[1] - 90, 0); await sleep(400);
    const p = await P(); t('arrastrar la flecha Z sube la caja sin correrla en planta', p[2] > 50 && p[0] === -60000 && p[1] === -60000, `pz ${p[2]} · cartel «${tip}»`) }
  await ev('App.undo()'); await sleep(200); t('deshacer vuelve un paso', (await P())[2] === 0);
  // anillos: W otra vez
  await sleep(400); { const cc = await ev('App._gz.centro()'); t('al deshacer, el manipulador vuelve a la pieza', Math.abs(cc[2] - 500) < 1, JSON.stringify(cc.map(v => Math.round(v)))) }
  await key('w'); await sleep(200); t('W de nuevo pasa a girar (anillos)', await ev('App._gz.modo()') === 'rotate' && await ev(`document.querySelector('#gzbar [data-g=rotate]').getAttribute('aria-pressed')`) === 'true');
  const c2 = await ev('App._gz.centro()'), C2 = await scr(c2[0], c2[1], c2[2]); let ring = null, ax = null;
  for (let r = 20; r <= 160 && !ring; r += 6) for (let a = 0; a < 360 && !ring; a += 12) { const q = [C2[0] + r * Math.cos(a * Math.PI / 180), C2[1] + r * Math.sin(a * Math.PI / 180)]; await mouse('mouseMoved', q[0], q[1]); await sleep(8); const e = await ev('App._gz.eje()'); if (e === 'X' || e === 'Y' || e === 'Z') { ring = q; ax = e } }
  t('pasando el mouse por un anillo se marca su eje', !!ring, ax || 'no encontró anillo');
  await shot('gz-2-anillos.png');
  if (ring) { const dir = [-(ring[1] - C2[1]), ring[0] - C2[0]], L = Math.hypot(...dir); await mouse('mousePressed', ring[0], ring[1], 1); await glide(ring, [ring[0] + dir[0] / L * 80, ring[1] + dir[1] / L * 80], 1); const tip = await ev(`document.getElementById('dtip').textContent`); await mouse('mouseReleased', ring[0] + dir[0] / L * 80, ring[1] + dir[1] / L * 80, 0); await sleep(400);
    const p = await P(), k = { X: 3, Y: 4, Z: 5 }[ax]; t(`arrastrar el anillo ${ax} gira la caja sobre ese eje`, Math.abs(p[k]) > 1, `[px,py,pz,rx,ry,rz] ${JSON.stringify(p)} · cartel «${tip}»`); await shot('gz-3-girada.png') }
  await key('Escape', 'Escape', 27); await sleep(150); t('Esc cierra el manipulador', await ev('App._gz.activo()') === false);
  // Girar por teclado con eje X
  await ev('App.undo()'); await ev(`App._sel(['${bx}'])`); await key('g'); await sleep(120); await key('x'); await sleep(120); for (const ch of '90') await key(ch, 'Digit' + ch); await key('Enter', 'Enter'); await sleep(400);
  const p3 = await P(); t('G + X + 90 + Enter pone la caja de costado sobre su centro', p3[3] === 90 && Math.abs(p3[2]) < 1e-6, JSON.stringify(p3));
  // cuentas exactas con three.js real (la prueba de interfaz usa un three.js simulado)
  const b2 = await ev(`App.add('Box',{length:100,width:100,height:100,px:0,py:0,pz:0},'Caja exacta')`);
  await ev(`App.transformar('${b2}',{op:'rotate',angle:90,axis:'x',base:[50,50],bz:50})`); const q1 = await ev(`(()=>{const p=App.get('${b2}').p;return [p.px,p.py,p.pz,p.rx,p.ry,p.rz]})()`);
  t('90° sobre X por el centro: de costado en el mismo lugar', JSON.stringify(q1) === '[0,100,0,90,0,0]', JSON.stringify(q1));
  await ev(`App.transformar('${b2}',{op:'rotate',angle:-90,axis:'x',base:[50,50],bz:50})`); const q2 = await ev(`(()=>{const p=App.get('${b2}').p;return [p.px,p.py,p.pz,p.rx,p.ry,p.rz]})()`);
  t('y -90° la deja como estaba', JSON.stringify(q2) === '[0,0,0,0,0,0]', JSON.stringify(q2));
  const ln = await ev(`App.add('Linea',{pts:'0,0; 100,0; 100,100; 0,100',closed:true},'Contorno')`), vo = await ev(`App.add('Volumen',{lin:'${ln}',h:20},'Placa')`);
  await ev(`App.transformar('${vo}',{op:'rotate',angle:90,axis:'y',base:[50,50],bz:10})`); const q3 = await ev(`[App.get('${vo}').p.ry,App.get('${ln}').p.pts]`);
  t('una placa se para (90° en Y) y su contorno queda igual', q3[0] === 90 && q3[1] === '0,0; 100,0; 100,100; 0,100', JSON.stringify(q3));
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (manipulador 3D y girar en X/Y): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
