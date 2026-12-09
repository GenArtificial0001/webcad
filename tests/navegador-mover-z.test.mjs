// Prueba en Chrome real (CAD-010): mover en altura (Z) con el mouse y el teclado: comando Mover + tecla Z, altura escrita, arrastre + Z, Re Pág y botón «Eje Z».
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-z-'));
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
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._xf)').catch(() => false)) break }
  t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  const bx = await ev(`App.add('Box',{length:1000,width:1000,height:500,px:-60000,py:-60000,pz:0},'Caja')`);
  await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='iso');b&&b.click();return 1})()`); await sleep(300);
  await ev(`App._pp.mirar('${bx}')`); await sleep(600); await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='zout');b&&b.click();return 1})()`); await sleep(700);
  const scr = (x, y, z) => ev(`(()=>{const c=document.getElementById('c').getBoundingClientRect(),q=App._iman.scr(${x},${y},${z});return [q[0]+c.left,q[1]+c.top]})()`);
  const pz = () => ev(`App.get('${bx}').p.pz`);
  // 1) comando Mover: punto base, tecla Z, subir el mouse y tocar
  await ev(`App._sel(['${bx}'])`); await key('d'); await sleep(150);
  const B = await scr(-60000, -60000, 0); await mouse('mouseMoved', B[0], B[1]); await mouse('mousePressed', B[0], B[1], 1); await mouse('mouseReleased', B[0], B[1], 0); await sleep(200);
  const zbtn = await ev(`!document.getElementById('dZ').hidden`);
  await key('z'); await sleep(150); t('con el punto base, Z activa el eje Z (y aparece el botón «Eje Z»)', (await ev('App._xf.estado()'))?.z === true && zbtn, JSON.stringify(await ev('App._xf.estado()')));
  await glide(B, [B[0] + 3, B[1] - 110], 0);
  const tip = await ev(`document.getElementById('dtip').textContent`); await shot('z-1-subiendo.png');
  await mouse('mousePressed', B[0] + 3, B[1] - 110, 1); await mouse('mouseReleased', B[0] + 3, B[1] - 110, 0); await sleep(400);
  const z1 = await pz(), p1 = await ev(`[App.get('${bx}').p.px,App.get('${bx}').p.py]`);
  t('subir el mouse y tocar mueve la caja hacia arriba, sin correrla en planta, con la altura en el cartel', z1 > 50 && p1[0] === -60000 && p1[1] === -60000 && /^Z \+/.test(tip), `pz ${z1} · cartel «${tip}»`);
  // 2) altura escrita
  await ev(`App._sel(['${bx}'])`); await key('d'); await sleep(120); await mouse('mousePressed', B[0], B[1], 1); await mouse('mouseReleased', B[0], B[1], 0); await sleep(150); await key('z'); await sleep(100);
  for (const c of '500') await key(c, 'Digit' + c); await key('Enter', 'Enter'); await sleep(400);
  const z2 = await pz(); t('Mover + Z + 500 + Enter sube exactamente 500 mm', Math.abs(z2 - z1 - 500) < 1e-6, `pz ${z1} → ${z2}`);
  // 3) arrastrar la caja con el mouse y apretar Z en medio del arrastre
  await ev(`App._sel(['${bx}'])`); await sleep(150); const C = await scr(-59500, -59500, z2 + 500);
  await mouse('mouseMoved', C[0], C[1]); await sleep(100); await mouse('mousePressed', C[0], C[1], 1); await glide(C, [C[0] + 8, C[1] + 8], 1, 4);
  await key('z'); await sleep(100); await glide([C[0] + 8, C[1] + 8], [C[0] + 8, C[1] - 90], 1);
  const tip3 = await ev(`document.getElementById('dtip').textContent`); await mouse('mouseReleased', C[0] + 8, C[1] - 90, 0); await sleep(400);
  const z3 = await pz(); t('arrastrando con el mouse, Z cambia a mover en altura', z3 > z2 + 30, `pz ${z2} → ${z3} · cartel «${tip3}»`);
  // 4) Re Pág
  await ev(`App._sel(['${bx}'])`); const st = await ev('App._xf.nudgeStep()'); await key('PageUp', 'PageUp', 33); await sleep(300);
  const z4 = await pz(); t('Re Pág sube un paso', Math.abs(z4 - z3 - st) < 1e-6, `paso ${st} · pz ${z3} → ${z4}`);
  await ev('App.undo()'); await sleep(200); t('deshacer vuelve un paso', Math.abs((await pz()) - z3) < 1e-6);
  await shot('z-2-final.png');
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (mover en Z): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
