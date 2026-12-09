// Prueba en Chrome real (DIB-002): sombrear tocando adentro de un contorno con hueco, relleno sólido, crear bloque, insertar copias con el mouse y editar el bloque (todas las copias cambian).
// Sirve dist/index.html con un servidor propio. three.js sale de jsdelivr; con THREE_DIR=<carpeta de three.js> se usa una copia local.
// Uso: node tests/navegador-sombreado-bloques.test.mjs   (requiere Chrome o Chromium; CHROME_BIN para elegir el ejecutable)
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-sb-'));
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
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._bloque)').catch(() => false)) break }
  t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  await ev(`(()=>{for(const l of App.list())App.get(l.split(' ')[0]).vis=false;return 1})()`);
  const X = -60000, Y = -60000, add = (pts, extra = '') => ev(`App.add('Linea',{pts:'${pts}'${extra}})`);
  const O = await add(`${X},${Y}; ${X + 1000},${Y}; ${X + 1000},${Y + 1000}; ${X},${Y + 1000}`, ',closed:true'), H = await add(`${X + 300},${Y + 300}; ${X + 700},${Y + 300}; ${X + 700},${Y + 700}; ${X + 300},${Y + 700}`, ',closed:true');
  const G = await add(`${X + 2500},${Y - 1000}; ${X + 2500},${Y + 2000}`); // una guía para ver la zona de las copias
  await ev(`App.dibujar('line')`); await ev('App.cancelar()'); await ev(`App.accion('fit')`); await sleep(300); await ev(`(()=>{const b=[...document.querySelectorAll('.vb button')].find(x=>x.dataset.v==='zout');b&&b.click();return 1})()`); await sleep(600);
  const scr = (x, y) => ev(`(()=>{const c=document.getElementById('c').getBoundingClientRect(),q=App._iman.scr(${x},${y},0);return [q[0]+c.left,q[1]+c.top]})()`);
  const click = async q => { await mouse('mouseMoved', q[0], q[1]); await sleep(80); await mouse('mousePressed', q[0], q[1], 1); await mouse('mouseReleased', q[0], q[1], 0); await sleep(300) };
  const lastId = () => ev(`(()=>{const l=App.list();return l[l.length-1].split(' ')[0]})()`);
  // 1) sombrear tocando entre el borde y el hueco
  await ev(`App.accion('hatch2d')`); await click(await scr(X + 150, Y + 500)); const S = await lastId(), sp = await ev(`App.get('${S}').p`);
  t('tocar adentro crea un Sombreado del contorno con el cuadrado de adentro como hueco', sp.lin === O && sp.huecos === H, JSON.stringify(sp));
  const segs = await ev(`App._hatch.segs('${S}')`), inHole = segs.filter(s => { const mx = (s[0] + s[2]) / 2, my = (s[1] + s[3]) / 2; return mx > X + 310 && mx < X + 690 && my > Y + 310 && my < Y + 690 });
  t('el rayado no entra al hueco y no sale del contorno', segs.length > 10 && !inHole.length && segs.every(s => s.every((v, i) => i % 2 ? v >= Y - 1e-6 && v <= Y + 1000 + 1e-6 : v >= X - 1e-6 && v <= X + 1000 + 1e-6)), `${segs.length} rayas, ${inHole.length} en el hueco`);
  await key('Escape', 'Escape', 27); await sleep(150); await shot('sb-1-sombreado.png');
  await ev(`App.set('${S}','patron','solido')`); await sleep(300); const fills = await ev(`App._hatch.rellenos('${S}')`);
  t('relleno sólido con el hueco recortado', fills && fills.length === 1 && fills[0] === 1, JSON.stringify(fills)); await shot('sb-2-solido.png');
  await ev(`App.set('${S}','patron','diag')`); await sleep(200);
  // 2) crear bloque con el contorno, el hueco y el sombreado
  await ev(`App._sel(['${O}','${H}','${S}'])`); await ev(`App.accion('blockmake')`); await sleep(300);
  const I1 = await lastId(), i1 = await ev(`App.get('${I1}')`), Bk = i1.p.bloque;
  t('Crear bloque: queda una copia en el mismo lugar y el original se oculta', i1.type === 'Insert' && i1.p.px === X && i1.p.py === Y && !(await ev(`App.get('${O}').vis`)), JSON.stringify(i1.p));
  // 3) insertar con el mouse: el clic enganchado al extremo de la guía pone el punto base ahí
  await ev(`App._sel(['${I1}'])`); await ev(`App.accion('blockins')`); await click(await scr(X + 2500, Y - 1000)); await key('Escape', 'Escape', 27); await sleep(150);
  const I2 = await lastId(), i2 = await ev(`App.get('${I2}').p`);
  t('Insertar: la copia va donde se toca (enganchada al extremo de la guía)', i2.bloque === Bk && i2.px === X + 2500 && i2.py === Y - 1000, JSON.stringify(i2));
  const pk = async (x, y) => { const q = await scr(x + 2, y + 2); return ev(`App._ref3d.pick(${q[0]},${q[1]})`) };
  const c1 = await pk(X + 2500 + 1000, Y - 1000 + 1000); t('la copia se dibuja en su lugar (su esquina se engancha)', c1 && c1.snap === 'end' && c1.p[0] === X + 3500 && c1.p[1] === Y, JSON.stringify(c1));
  await ev(`App._sel([])`); await ev(`App.accion('fit')`); await sleep(500); await shot('sb-3-copias.png');
  // 4) editar el bloque: agrandar el contorno a 1500 cambia las dos copias
  await ev(`App._sel(['${I2}'])`); await ev(`App.accion('blockedit')`); t('Editar bloque muestra el contenido', await ev(`App.get('${O}').vis`) && (await ev('App._bloque.editando()')) === Bk);
  await ev(`App.set('${O}','pts','${X},${Y}; ${X + 1500},${Y}; ${X + 1500},${Y + 1000}; ${X},${Y + 1000}')`); await ev(`App.accion('blockedit')`); await sleep(300);
  await ev(`App.accion('fit')`); await sleep(500);
  const c2 = await pk(X + 2500 + 1500, Y - 1000 + 1000); t('al terminar, la segunda copia también se agranda', c2 && c2.snap === 'end' && c2.p[0] === X + 4000 && c2.p[1] === Y, JSON.stringify(c2));
  t('el contenido vuelve a ocultarse', !(await ev(`App.get('${O}').vis`)));
  await shot('sb-4-editado.png');
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (sombreado y bloques): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
