// Prueba en Chrome real (CAD-014, CAD-015): unidades de trabajo; el panel Propiedades en la unidad elegida; con metros, lo escrito se toma en metros, el cursor muestra metros, la esquina del visor dice «m», y la unidad sigue después de recargar la página.
// Sirve dist/index.html con un servidor propio. three.js sale de jsdelivr; con THREE_DIR=<carpeta de three.js> se usa una copia local.
// Uso: node tests/navegador-unidades.test.mjs   (requiere Chrome o Chromium; CHROME_BIN para elegir el ejecutable)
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-un-'));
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
  const ready = async () => { for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._unidades)').catch(() => false)) return } };
  await ready(); t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  // el diálogo: elegir metros con 2 decimales
  await ev(`App.accion('unidades')`); await sleep(200); await ev(`(()=>{document.getElementById('unU').value='m';document.getElementById('unD').value='2';[...document.querySelectorAll('#mact button')].find(b=>/Aplicar/.test(b.textContent)).click();return 1})()`); await sleep(200);
  t('el diálogo cambia a metros con 2 decimales', JSON.stringify(await ev('App._unidades.estado()')) === '{"u":"m","dec":2}');
  t('la esquina del visor dice «m»', (await ev(`document.getElementById('axU').textContent`)) === 'm');
  await ev(`(()=>{for(const l of App.list())App.get(l.split(' ')[0]).vis=false;return 1})()`);
  await ev(`App.dibujar('line')`); await sleep(100);
  const typ = async s => { await ev(`(()=>{const i=document.getElementById('dIn');i.focus();i.value=${JSON.stringify(s)};return 1})()`); await key('Enter', 'Enter'); await sleep(120) };
  await typ('#-60,-60'); const c = await ev(`(()=>{const r=document.getElementById('c').getBoundingClientRect();return [r.left+r.width*.7,r.top+r.height*.5]})()`); await mouse('mouseMoved', c[0], c[1]); await sleep(200);
  const tip = await ev(`document.getElementById('dtip')?document.getElementById('dtip').textContent:''`);
  t('la medida junto al cursor está en metros', / m\b/.test(tip) && !/mm/.test(tip), tip);
  await typ('@2.5,0'); await typ('120cm'); await key('Enter', 'Enter'); await sleep(200);
  const L = await ev(`(()=>{const l=App.list();return App.get(l[l.length-1].split(' ')[0]).p.pts})()`);
  // «120cm» es un largo hacia el cursor: 1200 mm desde el punto anterior
  const P = L.split(';').map(q => q.split(',').map(Number)), d3 = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]);
  t('«#-60,-60», «@2.5,0» y «120cm» quedan en milímetros', P[0].join() === '-60000,-60000' && P[1].join() === '-57500,-60000' && Math.abs(d3 - 1200) < 0.2, L);
  // panel Propiedades en metros
  const Bx = await ev(`App.add('Box',{length:1000,width:500,height:300,px:-60000,py:-61000},'Caja m')`); await ev(`App._sel(['${Bx}'])`); await sleep(200);
  const fld = k => ev(`(()=>{const i=document.querySelector('#props [data-k="${k}"]');return i?{v:i.value,l:document.querySelector('label[for="'+i.id+'"]').textContent,len:i.dataset.len||''}:null})()`);
  const put = (k, v) => ev(`(()=>{const i=document.querySelector('#props [data-k="${k}"]');i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`);
  const fl = await fld('length'); t('Propiedades muestra el largo en metros (1000 mm → 1) con la unidad en la etiqueta', fl && fl.v === '1' && /\(m\)/.test(fl.l) && fl.len === '1', JSON.stringify(fl));
  await put('length', '2,5'); t('escribir 2,5 guarda 2500 mm', (await ev(`App.get('${Bx}').p.length`)) === 2500);
  await put('width', '30cm'); t('con unidad pegada: 30cm → 300 mm', (await ev(`App.get('${Bx}').p.width`)) === 300);
  await put('height', '=400'); t('las expresiones siguen en mm', (await ev(`App.get('${Bx}').p.height`)) === '=400');
  const rz = await fld('rz'); await put('rz', '45'); t('los ángulos no se convierten', rz && rz.len === '' && !/\(m\)/.test(rz.l) && (await ev(`App.get('${Bx}').p.rz`)) === 45, JSON.stringify(rz));
  await put('length', 'abc'); t('un valor inválido no cambia nada y vuelve a mostrarse en metros', (await ev(`App.get('${Bx}').p.length`)) === 2500 && (await fld('length')).v === '2,5');
  await ev('App.undo()'); await sleep(150); t('Ctrl+Z deshace el último cambio del panel', (await ev(`App.get('${Bx}').p.rz`)) === 0);
  await ev(`App._sel([])`);
  // persiste al recargar
  await sleep(1500); await ev('location.reload()').catch(() => { }); await sleep(800); await ready();
  t('después de recargar sigue en metros', JSON.stringify(await ev('App._unidades.estado()')) === '{"u":"m","dec":2}' && (await ev(`document.getElementById('axU').textContent`)) === 'm');
  await ev(`App.unidades('mm')`); t('vuelve a milímetros', (await ev('App._unidades.estado().u')) === 'mm');
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (unidades): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
