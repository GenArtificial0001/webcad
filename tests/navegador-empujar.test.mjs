// Prueba en Chrome real (CAD-008): Empujar / Tirar con el mouse (Q): arrastrar una cara, escribir la medida, levantar un contorno.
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-pp-'));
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
const key = async (k, code) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: code || ('Key' + k.toUpperCase()), text: k.length === 1 ? k : undefined, windowsVirtualKeyCode: k === 'Enter' ? 13 : k === 'Escape' ? 27 : k.toUpperCase().charCodeAt(0) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: code || ('Key' + k.toUpperCase()) }) };
const drag = async (A, B, n = 12) => { await mouse('mouseMoved', A[0], A[1]); await sleep(120); await mouse('mousePressed', A[0], A[1], 1); for (let k = 1; k <= n; k++) { await mouse('mouseMoved', A[0] + (B[0] - A[0]) * k / n, A[1] + (B[1] - A[1]) * k / n, 1); await sleep(40) } await sleep(150) };
try {
  ws = new WebSocket(await connect()); await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result) } else if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.args.map(a => a.value).join(' ')); else if (d.method === 'Runtime.exceptionThrown') logs.push('EXC ' + JSON.stringify(d.params.exceptionDetails).slice(0, 300)) };
  await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' });
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version)').catch(() => false)) break }
  t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  const pre = await ev(`App.list().map(s=>s.split(' ')[0])`);
  const bx = await ev(`App.add('Box',{length:1000,width:1000,height:500,px:-60000,py:-60000},'Caja')`);
  // cámara mirando la caja en diagonal
  await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='iso');b&&b.click();return 1})()`); await sleep(300);
  await ev(`App._pp.mirar&&App._pp.mirar('${bx}')`); await sleep(900);
  const scr = (x, y, z) => ev(`(()=>{const c=document.getElementById('c').getBoundingClientRect(),q=App._iman.scr(${x},${y},${z});return [q[0]+c.left,q[1]+c.top]})()`);
  await key('q'); await sleep(200);
  t('Q activa Empujar / Tirar', await ev('App._pp.activo()') === true);
  const top = await scr(-59500, -59500, 500); await mouse('mouseMoved', top[0], top[1]); await sleep(400);
  await shot('pp-1-cara.png');
  t('la cara de arriba se ilumina', await ev(`App._pp.resaltado()`) > 0, await ev(`App._pp.resaltado()`));
  await drag(top, [top[0], top[1] - 90]);
  const tip = await ev(`document.getElementById('dtip').textContent`); await shot('pp-2-tirando.png');
  await mouse('mouseReleased', top[0], top[1] - 90, 0); await sleep(500);
  const h = await ev(`App.get('${bx}').p.height`);
  t('arrastrar la cara de arriba sube el alto', h > 520, `alto ${h} · cartel: ${tip}`);
  // cara +X: clic, escribir 1500 y Enter
  const side = await scr(-59000, -59500, 250); await mouse('mouseMoved', side[0], side[1]); await sleep(300);
  await mouse('mousePressed', side[0], side[1], 1); await sleep(60); await mouse('mouseReleased', side[0], side[1], 0); await sleep(200);
  for (const c of '1500') await key(c, 'Digit' + c); await key('Enter', 'Enter'); await sleep(500);
  const L = await ev(`[App.get('${bx}').p.length,App.get('${bx}').p.px]`);
  t('clic en el costado, escribir 1500 y Enter fija el largo', L[0] === 1500 && L[1] === -60000, JSON.stringify(L));
  await ev(`App.undo()`); await sleep(200);
  t('deshacer vuelve un paso', await ev(`App.get('${bx}').p.length`) === 1000);
  // contorno cerrado: tirar desde adentro lo levanta
  const ln = await ev(`App.add('Linea',{pts:'-58800,-60000; -58300,-60000; -58300,-59500; -58800,-59500',closed:true},'Contorno')`); await sleep(400);
  await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='zout');b&&b.click();return 1})()`); await sleep(700);
  if (!(await ev('App._pp.activo()'))) await key('q');
  const ins = await scr(-58550, -59750, 0); await drag(ins, [ins[0], ins[1] - 70]); await mouse('mouseReleased', ins[0], ins[1] - 70, 0); await sleep(500);
  const vol = await ev(`App.list().map(s=>App.get(s.split(' ')[0])).filter(o=>o&&o.type==='Volumen'&&!${JSON.stringify(pre)}.includes(o.id)).map(o=>[o.p.lin,o.p.h])`);
  t('tirar desde adentro de un contorno crea un sólido', vol.length === 1 && vol[0][0] === ln && vol[0][1] > 0, JSON.stringify(vol));
  await shot('pp-3-resultado.png');
  await key('Escape', 'Escape'); await sleep(100);
  t('Esc sale del modo', await ev('App._pp.activo()') === false);
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (empujar / tirar): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
