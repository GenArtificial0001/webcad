// Prueba en Chrome real (DIB-004): exportar DXF con círculos, arcos y polilíneas con arcos como tales, y bloques como BLOCK + INSERT; se vuelve a leer y abrir en WebCAD.
// Sirve dist/index.html con un servidor propio. three.js sale de jsdelivr; con THREE_DIR=<carpeta de three.js> se usa una copia local.
// Uso: node tests/navegador-dxf-export.test.mjs   (requiere Chrome o Chromium; CHROME_BIN para elegir el ejecutable)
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-dx-'));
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
  for (let k = 0; k < 60; k++) { await sleep(250); if (await ev('!!(window.App&&App.version&&App._dxfTexto)').catch(() => false)) break }
  t('WebCAD arranca en Chrome', !!(await ev('App.version()')), await ev('App.version()'));
  await ev(`App.accion('new')`); await sleep(300);
  await ev(`(()=>{App.dibujar('circle');App.punto(1000,1000);App.punto(1300,1000);App.dibujar('arc');App.punto(2000,0);App.punto(2300,300);App.punto(2600,0);
   App.dibujar('line');App.punto(0,0);App.punto(500,0);App.arcoTangente();App.punto(500,500);App.arcoTangente();App.punto(0,500);App.terminar();return 1})()`);
  const sq = await ev(`App.add('Linea',{pts:'4000,0; 4200,0; 4200,100; 4000,100',closed:true})`), tx = await ev(`App.add('Texto',{s:'B1',x:4100,y:50,h:30})`);
  await ev(`App._sel(['${sq}','${tx}'])`); const bk = await ev('App._bloque.crear()'); await ev(`App._sel(['${bk.inserto}'])`); await ev('App._bloque.insertar()'); await ev('App._bloque.poner(6000,0)'); await ev('App._bloque.cerrar()');
  const dxf = await ev('App._dxfTexto()'); if (process.env.SHOTS) fs.writeFileSync(path.join(process.env.SHOTS, 'export.dxf'), dxf);
  const cnt = k => (dxf.match(new RegExp('\\n' + k + '\\n', 'g')) || []).length;
  t('el DXF tiene CIRCLE, ARC, POLYLINE con combas, un BLOCK y dos INSERT', cnt('CIRCLE') === 1 && cnt('ARC') === 1 && cnt('POLYLINE') >= 1 && /\n42\n1\n/.test(dxf) && cnt('BLOCK') === 1 && cnt('INSERT') === 2, ['CIRCLE', 'ARC', 'POLYLINE', 'BLOCK', 'INSERT'].map(k => k + ' ' + cnt(k)).join(' · '));
  t('los bloques tienen su contenido (polilínea y texto) y el punto base en el origen', /BLOCK\n8\n0\n2\nBloque 1\n70\n0\n10\n0\n20\n0/.test(dxf) && /\nTEXT\n8\n0\n62\n256\n10\n100\n20\n50\n/.test(dxf.replace(/\nTEXT\n8\n[^\n]*\n62\n[^\n]*\n/g, '\nTEXT\n8\n0\n62\n256\n')), '');
  const R = await ev(`(()=>{const g=Core.buildGeom(App._dxfTexto());const o=g.off||[0,0,0],P=[];for(const b of g.lb)for(let i=0;i<b.pos.length;i+=3)P.push([b.pos[i]+o[0],b.pos[i+1]+o[1]]);
   const circ=P.filter(p=>p[0]>650&&p[0]<1350&&p[1]>650&&p[1]<1350);return {stats:g.stats,ins:g.inserts&&g.inserts.length,circ:circ.length,cOk:circ.every(p=>Math.abs(Math.hypot(p[0]-1000,p[1]-1000)-300)<0.05),copia:P.some(p=>Math.abs(p[0]-6200)<0.05&&Math.abs(p[1]-100)<0.05)}})()`);
  t('el mismo lector de WebCAD lo vuelve a leer: el círculo es redondo y la segunda copia está en su lugar', R.cOk && R.circ > 20 && R.copia, JSON.stringify(R));
  const errs = logs.filter(l => /EXC|Error/.test(l)); t('sin errores en la consola', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { console.log('ERROR', e.stack || e.message); bad++ }
finally { console.log(`Navegador (DXF con arcos y bloques): ${ok} bien, ${bad} mal`); try { ws && ws.close() } catch { } chrome.kill(); srv.close(); try { fs.rmSync(prof, { recursive: true, force: true }) } catch { } process.exit(bad ? 1 : 0) }
