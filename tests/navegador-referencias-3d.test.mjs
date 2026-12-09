// Prueba en Chrome real (CAD-012): referencias 3D (vértice, medio de arista, centro de cara), Mover esquina sobre esquina, punto base en altura, línea sobre una cara y Sketch sobre cara + Pad.
// Sirve dist/index.html con un servidor propio. three.js sale de jsdelivr; con THREE_DIR=<carpeta de three.js> se usa una copia local.
// Uso: node tests/navegador-referencias-3d.test.mjs   (requiere Chrome o Chromium; CHROME_BIN para elegir el ejecutable)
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-ref-'));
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
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._ref3d)').catch(() => false)) break }
  t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  const A = await ev(`App.add('Box',{length:1000,width:600,height:400,px:-60000,py:-60000,pz:0},'Mesa')`), B = await ev(`App.add('Box',{length:200,width:200,height:200,px:-58400,py:-60000,pz:0},'Taco')`);
  await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='iso');b&&b.click();return 1})()`); await sleep(300);
  await ev(`App._pp.mirar('${A}')`); await sleep(700);
  const scr = (x, y, z) => ev(`(()=>{const c=document.getElementById('c').getBoundingClientRect(),q=App._iman.scr(${x},${y},${z});return [q[0]+c.left,q[1]+c.top]})()`);
  // espera a que la cámara termine de moverse (Mirar anima la vista): dos lecturas iguales seguidas
  const settle = async () => { let prev = ''; for (let k = 0; k < 40; k++) { const q = JSON.stringify(await scr(0, 0, 0)); if (q === prev) return; prev = q; await sleep(150) } };
  await settle();
  const pick = (q, z) => ev(`App._ref3d.pick(${q[0]},${q[1]}${z != null ? ',' + z : ''})`);
  // un punto de pantalla 4 px hacia adentro de la pieza, para que el rayo la toque
  const near = async (P, Cn) => { const a = await scr(...P), c = await scr(...Cn), L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [a[0] + (c[0] - a[0]) / L * 4, a[1] + (c[1] - a[1]) / L * 4] };
  const onC = async q => q && await ev(`document.elementFromPoint(${q[0]},${q[1]})===document.getElementById('c')`);
  const click = async q => { await mouse('mouseMoved', q[0], q[1]); await sleep(60); await mouse('mousePressed', q[0], q[1], 1); await mouse('mouseReleased', q[0], q[1], 0); await sleep(200) };
  const same = (a, b) => a && b && a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
  // 1) referencias: vértice, medio de arista y centro de cara de la caja, con su altura
  const R = await ev(`(()=>{const k=App._ref3d.refs('${A}');return [k.v.length,k.m.length,k.f.length]})()`);
  t('la caja tiene 8 vértices, 12 medios de arista y 6 centros de cara', R.join() === '8,12,6', R.join());
  const AC = [-59500, -59700, 200], corners = [];
  for (const x of [-60000, -59000]) for (const y of [-60000, -59400]) corners.push([x, y, 400]);
  let vt = null; for (const c of corners) { const q = await near(c, [-59500, -59700, 400]), r = await pick(q); if (await onC(q) && r && r.snap === 'v3' && same([...r.p, r.z], c)) { vt = c; break } }
  t('cerca de una esquina de arriba engancha el vértice, con su altura (400)', !!vt, JSON.stringify(vt));
  const top = await pick(await scr(-59500, -59700, 400)); t('en el medio de la tapa engancha el centro de la cara', top && top.snap === 'c3' && same([...top.p, top.z], [-59500, -59700, 400]), JSON.stringify(top));
  const mid = await pick(await near([-59500, -60000, 400], AC)); t('cerca del medio de una arista engancha el punto medio', mid && mid.snap === 'm3' && Math.abs(mid.z - 400) < 1e-6, JSON.stringify(mid));
  await shot('ref-1-referencias.png');
  // 2) Mover: punto base en la esquina de abajo del taco, destino en la esquina de arriba de la mesa → el taco queda apoyado
  const Bc = [[-58400, -60000, 0], [-58200, -60000, 0], [-58400, -59800, 0], [-58200, -59800, 0]];
  let bb = null, bq = null; for (const c of Bc) { const q = await near(c, [-58300, -59900, 100]), r = await pick(q); if (await onC(q) && r && r.snap === 'v3' && same([...r.p, r.z], c)) { bb = c; bq = q; break } }
  t('la esquina de abajo del taco se engancha como punto base', !!bb, JSON.stringify(bb));
  await ev(`App._sel(['${B}'])`); await key('d'); await sleep(150); await click(bq);
  const vq = await near(vt, [-59500, -59700, 400]); await click(vq); await sleep(300);
  const pB = await ev(`(()=>{const p=App.get('${B}').p;return [p.px,p.py,p.pz]})()`), want = [vt[0] + (-58400 - bb[0]), vt[1] + (-60000 - bb[1]), 400];
  t('Mover esquina sobre esquina apoya el taco arriba de la mesa (pz 400)', same(pB, want), `${pB} (esperado ${want})`);
  await shot('ref-2-apoyado.png');
  // 3) Mover con punto base en altura: centro de la tapa del taco al centro de la tapa de la mesa
  const tB = [pB[0] + 100, pB[1] + 100, 600]; const qb = await scr(...tB), rb = await pick(qb);
  t('el centro de la tapa del taco tiene altura 600', rb && rb.snap === 'c3' && same([...rb.p, rb.z], tB), JSON.stringify(rb));
  await ev(`App._sel(['${B}'])`); await key('d'); await sleep(150); await click(qb); await click(await scr(-59500, -59700, 400)); await sleep(300);
  const pB2 = await ev(`(()=>{const p=App.get('${B}').p;return [p.px,p.py,p.pz]})()`);
  t('punto base en altura: el centro de la tapa del taco va al centro de la tapa de la mesa', same(pB2, [-59600, -59800, 200]), String(pB2));
  await ev('App.undo()'); await sleep(200); t('deshacer lo devuelve arriba de la mesa', same(await ev(`(()=>{const p=App.get('${B}').p;return [p.px,p.py,p.pz]})()`), pB));
  // 4) línea con altura (Dibujar pasa a la planta; la altura llega con el primer punto, como desde la barra o la API)
  await ev(`App._sel([])`); const n0 = await ev('App.list().length');
  await ev(`App.dibujar('line')`); await sleep(100); await ev('App.punto(-59500,-59700,400)'); await ev('App.punto(-59100,-59500)'); await key('Enter', 'Enter'); await sleep(300);
  const L = await ev(`(()=>{const l=App.list(),id=l[l.length-1].split(' ')[0],o=App.get(id);return {n:l.length,type:o.type,z:o.p.z,pts:o.p.pts}})()`);
  t('una línea cuyo primer punto tiene altura queda a esa altura', L.n === n0 + 1 && L.type === 'Linea' && L.z === 400 && L.pts === '-59500,-59700; -59100,-59500', JSON.stringify(L));
  await ev('App.undo()'); await sleep(150);
  await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='iso');b&&b.click();return 1})()`); await ev(`App._pp.mirar('${A}')`); await sleep(700); await settle();
  // 5) Sketch sobre cara: tocar la tapa crea un Sketch apoyado en ella y abre el editor
  await ev(`App.accion('skface')`); await sleep(100); t('el modo Sketch sobre cara se activa', await ev('App._skf.activo()'));
  await click(await scr(-59300, -59600, 400)); await sleep(500);
  const S = await ev(`(()=>{const l=App.list(),id=l[l.length-1].split(' ')[0],o=App.get(id);return {id,type:o.type,p:[o.p.px,o.p.py,o.p.pz,o.p.rx,o.p.ry,o.p.rz],ed:App._skf.editor(),on:App._skf.activo()}})()`);
  t('tocar la tapa crea un Sketch en su centro, a 400 de altura, y abre el editor', S.type === 'Sketch' && same(S.p.slice(0, 3), [-59500, -59700, 400]) && Math.abs(S.p[3]) < 1e-6 && Math.abs(S.p[4]) < 1e-6 && S.ed && !S.on, JSON.stringify(S));
  await shot('ref-3-sketch-editor.png'); await ev('App._skf.salirEditor()'); await sleep(200);
  // 6) Sketch en la cara +X y Pad: el sólido crece hacia afuera de esa cara
  const sx = await ev(`App._skf.enCara('${A}',[1,0,0])`), pd = await ev(`App.add('Pad',{sketch:'${sx}',length:150},'Saliente')`); await sleep(400);
  const pb = await ev(`App._ref3d.bbox('${pd}')`);
  t('Pad sobre la cara +X sale hacia afuera (x de 59000 a 58850)', pb && Math.abs(pb[0] + 59000) < 1e-6 && Math.abs(pb[3] + 58850) < 1e-6, JSON.stringify(pb));
  await shot('ref-4-pad-en-cara.png');
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (referencias 3D): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
