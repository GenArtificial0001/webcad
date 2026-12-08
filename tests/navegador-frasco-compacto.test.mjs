// PERF-001/PERF-003: fixture exacto, todas las piezas y dos matrices compactas en Chromium real.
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-frasco-'));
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
  const jar=fs.readFileSync(path.join(root,'tests/fixtures/frasco-entrenuts.json'),'utf8'),plan=JSON.parse(jar),before=await ev('App.list().length');
  const btn=txt=>'Array.from(document.querySelectorAll("#mact button")).find(b=>b.textContent.trim()==='+JSON.stringify(txt)+')';
  const startPaste=async()=>{
   await ev('App._ia.reset();App.accion("photo3d");true');
   if(!await waitFor('!!('+btn('Pegar respuesta')+')'))throw Error('No aparece Pegar respuesta');
   await ev(btn('Pegar respuesta')+'.click();true');
   await ev('document.getElementById("aip").value='+JSON.stringify(jar)+';'+btn('Revisar')+'.click();true');
   if(!await ev('!!document.getElementById("phcompact")'))throw Error('No aparece opción de matrices compactas: '+await ev('document.getElementById("pho")?.textContent'));
  };
  await startPaste();
  t('JSON completo conserva 68 comandos y opción compacta',plan.comandos.length===68);
  const launched=await ev('(()=>{window.__perfTicks=0;window.__perfGap=0;let last=performance.now();window.__perfTimer=setInterval(()=>{const now=performance.now();window.__perfGap=Math.max(window.__perfGap,now-last);last=now;window.__perfTicks++},20);document.getElementById("phcompact").click();return !document.getElementById("cadjob").hidden})()');
  t('comienza Worker desde diálogo real',launched);
  const time=Date.now();
  const complete=await waitFor('document.getElementById("cadjob").hidden',1000);
  const wall=Date.now()-time;
  const result=await ev('(()=>{clearInterval(window.__perfTimer);const ids=App.fotoA3D.piezas();return {ids,objects:ids.map(id=>App.get(id)),stats:ids.map(id=>App._ia.compactStats(id)),errors:App.list().filter(s=>s.includes(" ERROR: ")),report:App.fotoA3D.informe(),ticks:window.__perfTicks,gap:window.__perfGap,notice:document.getElementById("st").textContent}})()');
  t('68 objetos creados desde JSON exacto',complete&&result.ids.length===68&&await ev('App.list().length')===before+68,'tiempo '+wall+' ms · '+result.notice);
  if(result.ids.length!==68)throw Error('Importación incompleta: '+result.notice);
  t('sin errores geométricos',result.errors.length===0,JSON.stringify(result.errors));
  t('interfaz sigue procesando eventos durante cálculo',result.ticks>10,'ticks '+result.ticks+', mayor intervalo '+Math.round(result.gap)+' ms (incluye transferencia/render)');
  for(const [ref,count,sourcePolys,logical,components,projected] of [['distribucion_cristales_01',18,30360,546480,6,40],['distribucion_cristales_02',13,23848,310024,5,0]]){
   const i=plan.comandos.findIndex(c=>c.ref===ref),o=result.objects[i],s=result.stats[i];
   t(ref+' compacta exacta',o.p.count===count&&o.p.compacto===true&&s.compact&&s.sourcePolygons===sourcePolys&&s.polygons===logical&&s.proof.components===components&&s.proof.projected===projected,JSON.stringify(s));
   const src=plan.comandos.findIndex(c=>'@'+c.ref===plan.comandos[i].props.src);
   t(ref+' conserva resolución y volumen',result.objects[src].p.res===90&&Math.abs(s.volume-result.stats[src].volume*count)<1e-6);
  }
  const rib=plan.comandos.findIndex(c=>c.ref==='estrias_tapa');
  t('96 estrías de tapa',result.objects[rib].p.count===96&&result.stats[rib].polygons===6336);
  const sameDetails=plan.comandos.every((c,i)=>c.tipo!=='Organico'||result.objects[i].p.res===c.props.res&&JSON.stringify(JSON.parse(result.objects[i].p.elems))===JSON.stringify(c.props.elems));
  t('9 objetos orgánicos con esqueleto y resolución originales',sameDetails);
  t('informe geométrico del frasco',result.report?.medidasReales!=null,JSON.stringify(result.report?.medidasReales));
  await shot('frasco-completo.png');
  // La exportación plana pesada se detiene explícitamente y no deja un archivo incompleto.
  const blocked=await ev('App.accion("stl");document.getElementById("st").textContent');
  t('exportación plana pesada protegida',/matriz compacta requiere expansión/.test(blocked),blocked);
  // Seleccionar/editar una propiedad de matriz sin regenerar las demás mallas
  // de la reconstrucción. Reducir una copia mantiene separación para B.
  const bi=plan.comandos.findIndex(c=>c.ref==='distribucion_cristales_02'),id=JSON.stringify(result.ids[bi]);
  const edited=await ev('(()=>{App.set('+id+',"count",12);const s=App._ia.compactStats('+id+');App.undo();return [s?.proof?.copies,App._ia.compactStats('+id+')?.proof?.copies]})()');
  t('matriz compacta sigue paramétrica y editable',edited[0]===12&&edited[1]===13,JSON.stringify(edited));
  // Deshacer la importación completa, no sólo esconder el resultado.
  await ev('App.undo();true');
  t('deshacer restaura proyecto anterior',await ev('App.list().length')===before);
  // Segundo ciclo en tamaño de pantalla de móvil; no equivale a un teléfono físico.
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await send('Emulation.setCPUThrottlingRate',{rate:2});
  await startPaste();
  await ev('document.getElementById("phcompact").click();true');
  const mobileTime=Date.now(),mobileComplete=await waitFor('document.getElementById("cadjob").hidden',1000);
  const mobile=await ev('({count:App.fotoA3D.piezas().length,errors:App.list().filter(s=>s.includes(" ERROR: ")),notice:document.getElementById("st").textContent})');
  t('fixture completo en viewport móvil emulado',mobileComplete&&mobile.count===68&&mobile.errors.length===0,JSON.stringify(mobile)+' · '+(Date.now()-mobileTime)+' ms');
  await shot('frasco-movil.png');
  t('sin excepciones no controladas',!logs.length,logs.join(' | '));
} catch(e){console.log('ERROR',e.stack||e);bad++}
finally{console.log('Navegador frasco compacto: '+ok+' bien, '+bad+' mal');try{ws&&ws.close()}catch{}chrome.kill();srv.close();try{fs.rmSync(prof,{recursive:true,force:true})}catch{}process.exit(bad?1:0)}
