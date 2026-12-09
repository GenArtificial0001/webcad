// PERF-004: suculenta exacta, 10 matrices de elipsoides en Chromium real.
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-suculenta-'));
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
try {
  ws=new WebSocket(await connect());await new Promise(r=>ws.onopen=r);
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend.has(d.id)){const p=pend.get(d.id);pend.delete(d.id);d.error?p.rej(new Error(d.error.message)):p.res(d.result)}else if(d.method==='Runtime.exceptionThrown')logs.push('EXC '+JSON.stringify(d.params.exceptionDetails).slice(0,400))};
  await send('Runtime.enable');await send('Page.enable');await send('Page.navigate',{url:'http://127.0.0.1:'+PORT+'/index.html'});
  const waitFor=async(expr,max=120)=>{for(let i=0;i<max;i++){if(await ev(expr).catch(()=>false))return true;await sleep(100)}return false};
  if(!await waitFor('!!window.App'))throw Error('WebCAD no inició');
  const raw=fs.readFileSync(path.join(root,'tests/fixtures/suculenta.json'),'utf8'),plan=JSON.parse(raw),before=await ev('App.list().length');
  const btn=txt=>'Array.from(document.querySelectorAll("#mact button")).find(b=>b.textContent.trim()==='+JSON.stringify(txt)+')';
  await ev('App._ia.reset();App.accion("photo3d");true');
  if(!await waitFor('!!('+btn('Pegar respuesta')+')'))throw Error('No aparece Pegar respuesta');
  await ev(btn('Pegar respuesta')+'.click();true');
  await ev('document.getElementById("aip").value='+JSON.stringify(raw)+';'+btn('Revisar')+'.click();true');
  t('JSON v2 revisado',await ev('!!document.getElementById("phok")'));
  await ev('document.getElementById("phok").click();true');
  t('Worker iniciado',await ev('!document.getElementById("cadjob").hidden'));
  const time=Date.now(),complete=await waitFor('document.getElementById("cadjob").hidden',1000);
  const result=await ev('(()=>{const ids=App.fotoA3D.piezas();return {ids,objects:ids.map(id=>App.get(id)),stats:ids.map(id=>App._ia.compactStats(id)),errors:App.list().filter(s=>s.includes(" ERROR: ")),report:App.fotoA3D.informe(),notice:document.getElementById("st").textContent}})()');
  t('88 comandos originales importados',complete&&result.ids.length===88&&await ev('App.list().length')===before+88,'tiempo '+(Date.now()-time)+' ms · '+result.notice);
  if(result.ids.length!==88)throw Error('Importación incompleta: '+result.notice);
  t('sin errores geométricos',!result.errors.length,JSON.stringify(result.errors));
  const polar=plan.comandos.map((c,i)=>({c,i})).filter(x=>x.c.tipo==='Polar');
  let copies=0;
  for(const {c,i} of polar){const s=result.stats[i],p=result.objects[i].p;copies+=p.count;t(c.ref+' compacta exacta',p.compacto===true&&p.count===c.props.count&&s?.compact&&s.proof.copies===p.count&&s.proof.minGap>0);}
  t('334 protuberancias originales',copies===334,copies);
  t('21 hojas independientes y editables',result.objects.filter(o=>o.type==='Pad').length===21);
  // Los ángulos provistos por la IA no coinciden con las puntas declaradas.
  // Registrar las medidas reales sin afirmar fidelidad visual del JSON.
  console.log('Informe real de dimensiones:',JSON.stringify(result.report?.medidasReales));
  await shot('suculenta-original.png');
  await ev('App.undo();true');
  t('deshacer restaura documento previo',await ev('App.list().length')===before);
  t('sin excepciones no controladas',!logs.length,logs.join(' | '));
} catch(e){console.log('ERROR',e.stack||e);bad++}
finally{console.log('Navegador suculenta compacta: '+ok+' bien, '+bad+' mal');try{ws&&ws.close()}catch{}chrome.kill();srv.close();try{fs.rmSync(prof,{recursive:true,force:true})}catch{}process.exit(bad?1:0)}
