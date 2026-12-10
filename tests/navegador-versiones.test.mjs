// Prueba en Chrome real (ARC-001): versiones en IndexedDB; guardar con nombre, automática solo si hubo cambios, antes de «Nuevo», restaurar (y Ctrl+Z), recuperar después de recargar la página, archivos grandes guardados una vez, borrar y el diálogo.
// Sirve dist/index.html con un servidor propio. three.js sale de jsdelivr; con THREE_DIR=<carpeta de three.js> se usa una copia local.
// Uso: node tests/navegador-versiones.test.mjs   (requiere Chrome o Chromium; CHROME_BIN para elegir el ejecutable)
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-ve-'));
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
  const ready = async () => { for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._versiones)').catch(() => false)) return } };
  await ready(); t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  const V = () => ev('App._versiones.lista()'), n = () => ev('App.list().length');
  await ev(`App.accion('new')`); await sleep(300); const A = await ev(`App.add('Box',{length:1000,width:500,height:300},'Mesa')`);
  const id1 = await ev(`App._versiones.guardar('Primera')`); let L = await V();
  t('guardar una versión con nombre', id1 > 0 && L[0].nombre === 'Primera' && L[0].n === 1, JSON.stringify(L[0]));
  const a0 = await ev('App._versiones.auto()'); t('la automática no se repite si no hubo cambios', a0 === null && (await V()).length === L.length);
  await ev(`App.add('Cylinder',{radius:200,height:800,px:2000},'Columna')`); const a1 = await ev('App._versiones.auto()'); L = await V();
  t('con cambios, la automática se guarda', a1 > 0 && L[0].motivo === 'auto' && L[0].n === 2, JSON.stringify(L[0]));
  await ev(`App.accion('new')`); await sleep(400); L = await V();
  t('«Nuevo» guarda antes lo que había', L.some(v => v.motivo === 'antes de nuevo' && v.n === 2) && (await n()) === 0, JSON.stringify(L.slice(0, 3)));
  // restaurar la primera
  await ev(`App._versiones.restaurar(${id1})`); await sleep(300);
  t('restaurar trae la versión «Primera» (1 objeto, la Mesa)', (await n()) === 1 && (await ev(`App.list()[0]`)).includes('Box') && (await ev(`App.get(App.list()[0].split(' ')[0]).label`)) === 'Mesa');
  await ev('App.undo()'); await sleep(200); t('Ctrl+Z después de restaurar vuelve a lo que había', (await n()) === 0);
  await ev('App.redo&&App.redo()'); await sleep(200);
  // recargar la página: las versiones siguen ahí y se pueden restaurar
  const before = (await V()).length; await ev('location.reload()').catch(() => { }); await sleep(800); await ready();
  L = await V(); t('después de recargar la página siguen las versiones', L.length === before && L.some(v => v.nombre === 'Primera'), L.length + ' / ' + before);
  const two = L.find(v => v.motivo === 'antes de nuevo'); await ev(`App._versiones.restaurar(${two.id})`); await sleep(300);
  t('y se restaura una de antes de recargar (Mesa y Columna)', (await n()) === 2 && (await ev(`App.list().join()`)).includes('Cylinder'));
  // automática y «Nuevo» seguidos, sin esperar: la de antes de «Nuevo» tiene que tener lo que había (no el documento vacío)
  await ev(`(()=>{App.add('Box',{length:5},'Taco');App._versiones.auto();App.accion('new');return 1})()`); await sleep(1200); L = await V();
  t('auto y «Nuevo» seguidos: la foto se saca en el momento', L[0].motivo === 'antes de nuevo' && L[0].n === 3 && L[1].n === 3, JSON.stringify(L.slice(0, 2).map(v => [v.motivo, v.n])));
  await ev(`App._versiones.restaurar(${L[0].id})`).catch(() => { }); await sleep(300);
  t('no se guardan versiones vacías', !(await V()).some(v => v.n === 0), JSON.stringify((await V()).map(v => v.n)));
  // borrar
  const c0 = (await V()).length; await ev(`App._versiones.borrar(${id1})`); t('borrar una versión', (await V()).length === c0 - 1 && !(await V()).some(v => v.id === id1));
  // el diálogo
  await ev(`App.accion('versiones')`); await sleep(400);
  t('el diálogo lista las versiones con Restaurar', await ev(`(()=>{const t=document.getElementById('vTab');return !!t&&t.querySelectorAll('[data-vr]').length===${c0 - 1}})()`));
  await ev(`(()=>{document.getElementById('vName').value='Desde el diálogo';document.getElementById('vNow').click();return 1})()`); await sleep(600);
  t('«Guardar versión» desde el diálogo', (await V())[0].nombre === 'Desde el diálogo' && (await ev(`document.getElementById('vTab').textContent.includes('Desde el diálogo')`)));
  await shot('ve-1-dialogo.png');
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (versiones): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
