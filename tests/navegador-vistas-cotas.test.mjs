// Prueba en Chrome real (DOC-004): vistas frente/planta/lateral de una caja vaciada con aristas ocultas, corte rayado solo en las paredes, la vista sigue a la pieza, cota angular con tres clics y cota de diámetro tocando un círculo.
// Sirve dist/index.html con un servidor propio. three.js sale de jsdelivr; con THREE_DIR=<carpeta de three.js> se usa una copia local.
// Uso: node tests/navegador-vistas-cotas.test.mjs   (requiere Chrome o Chromium; CHROME_BIN para elegir el ejecutable)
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-vc-'));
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
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._vistas)').catch(() => false)) break }
  t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  await ev(`(()=>{for(const l of App.list())App.get(l.split(' ')[0]).vis=false;return 1})()`);
  const X = -60000, Y = -60000, segs = id => ev(`App._hatch.segs('${id}')`), err = id => ev(`(App.list().find(l=>l.startsWith('${id} '))||'').includes('ERROR')`);
  const B = await ev(`App.add('Box',{length:1000,width:600,height:400,px:${X},py:${Y},pz:0},'Caja')`), S = await ev(`App.add('Shell',{base:'${B}',t:50,abierta:'+z'},'Cajón')`);
  await ev(`App._sel(['${S}'])`); const V = await ev(`App._vistas.crear()`); await sleep(400);
  t('Vistas crea frente, planta y lateral sin errores', V.length === 3 && !(await err(V[0])) && !(await err(V[1])) && !(await err(V[2])), JSON.stringify(V));
  const vp = await ev(`App.get('${V[0]}').p`), fr = await segs(V[0]), xs = fr.flatMap(s => [s[0], s[2]]), ys = fr.flatMap(s => [s[1], s[3]]);
  t('el frente mide 1000 × 400 y está donde dice su ubicación', Math.abs(Math.min(...xs) - vp.px) < 1e-6 && Math.abs(Math.max(...xs) - vp.px - 1000) < 1e-6 && Math.abs(Math.min(...ys) - vp.py) < 1e-6 && Math.abs(Math.max(...ys) - vp.py - 400) < 1e-6, `${Math.min(...xs)}..${Math.max(...xs)} × ${Math.min(...ys)}..${Math.max(...ys)}`);
  const nHid = await ev(`(()=>{let n=0;for(const s of App._vc.lineas('${V[0]}'))if(s.lt==='trazos')n++;return n})()`);
  t('las paredes de adentro salen como ocultas (trazos)', nHid >= 4, nHid);
  // la vista sigue a la pieza: más espesor → las ocultas se corren
  const before = JSON.stringify(await segs(V[0])); await ev(`App.set('${S}','t',100)`); await sleep(400); t('cambiar el espesor rehace la vista', JSON.stringify(await segs(V[0])) !== before);
  await ev(`App.set('${S}','t',50)`); await sleep(300);
  // corte por el medio
  await ev(`App._sel(['${S}'])`); const K = await ev(`App._vistas.corte()`); await sleep(400); const kp = await ev(`App.get('${K}').p`);
  const hat = await ev(`App._vc.lineas('${K}').filter(s=>s.c==='#8aa0d6')`);
  const okHat = hat.length > 5 && hat.every(s => { const mx = (s.p[0] + s.p[2]) / 2 - kp.px, my = (s.p[1] + s.p[3]) / 2 - kp.py; return mx <= 50 + 1e-6 || mx >= 950 - 1e-6 || my <= 50 + 1e-6 });
  t('el corte raya solo las paredes y el fondo (50 de espesor)', okHat && !(await err(K)), `${hat.length} rayas`);
  await ev(`App.dibujar('line')`); await ev('App.cancelar()'); await ev(`App._sel([])`); await ev(`App.accion('fit')`); await sleep(600); await shot('vc-1-vistas.png');
  // cotas: líneas en V a 45° y un círculo
  await ev(`(()=>{for(const id of [${JSON.stringify(B)},${JSON.stringify(S)},...${JSON.stringify(V)},${JSON.stringify(K)}])App.get(id).vis=false;return 1})()`);
  const L1 = await ev(`App.add('Linea',{pts:'${X},${Y - 3000}; ${X + 1000},${Y - 3000}'})`), L2 = await ev(`App.add('Linea',{pts:'${X},${Y - 3000}; ${X + 1000},${Y - 2000}'})`), Ci = await ev(`App.add('Linea',{pts:'${X + 3500},${Y - 3000}; ${X + 2500},${Y - 3000}',closed:true,arc:'1; 1'})`);
  await ev(`App.accion('fit')`); await sleep(300); await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='zout');b&&b.click();return 1})()`); await sleep(500);
  const scr = (x, y) => ev(`(()=>{const c=document.getElementById('c').getBoundingClientRect(),q=App._iman.scr(${x},${y},0);return [q[0]+c.left,q[1]+c.top]})()`);
  const click = async q => { await mouse('mouseMoved', q[0], q[1]); await sleep(80); await mouse('mousePressed', q[0], q[1], 1); await mouse('mouseReleased', q[0], q[1], 0); await sleep(250) };
  const lastId = () => ev(`(()=>{const l=App.list();return l[l.length-1].split(' ')[0]})()`);
  await ev(`App.accion('dimang')`); for (const [x, y] of [[X, Y - 3000], [X + 1000, Y - 3000], [X + 1000, Y - 2000]]) await click(await scr(x + 3, y + 3)); await sleep(300);
  const Da = await lastId(), dap = await ev(`App.get('${Da}').p`);
  t('Cota angular con tres clics enganchados: 45°', (await ev(`App.get('${Da}').type`)) === 'DimAng' && dap.cx === X && dap.y2 === Y - 2000 && (await ev(`App._vc.grados('${Da}')`)) === 45, JSON.stringify(dap));
  await ev(`App.accion('dimdia')`); await click(await scr(X + 3000 + 500 * Math.SQRT1_2, Y - 3000 + 500 * Math.SQRT1_2)); await key('Escape', 'Escape', 27);
  const Dr = await lastId(), drp = await ev(`App.get('${Dr}').p`), txt = await ev(`App._vc.textos('${Dr}')`);
  t('Cota de diámetro tocando el círculo: Ø 1.000', (await ev(`App.get('${Dr}').type`)) === 'DimRad' && drp.lin === Ci && drp.diam === true && txt[0] === 'Ø 1.000', JSON.stringify(drp) + ' ' + JSON.stringify(txt));
  await ev(`App._sel([])`); await shot('vc-2-cotas.png');
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (vistas, cortes y cotas): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
