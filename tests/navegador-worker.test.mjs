// PERF-002: Worker real, transacción, progreso y cancelación.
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
const DBG = 9300 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'webcad-worker-'));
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
  ws = new WebSocket(await connect());await new Promise(r=>ws.onopen=r);
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend.has(d.id)){const p=pend.get(d.id);pend.delete(d.id);d.error?p.rej(new Error(d.error.message)):p.res(d.result)}else if(d.method==='Runtime.exceptionThrown')logs.push('EXC '+JSON.stringify(d.params.exceptionDetails).slice(0,400))};
  await send('Runtime.enable');await send('Page.enable');await send('Page.navigate',{url:'http://127.0.0.1:'+PORT+'/index.html'});
  for(let k=0;k<80;k++){await sleep(250);if(await ev('!!window.App').catch(()=>false))break}
  t('WebCAD disponible',!!await ev('App.version()'));
  const plan={schema_version:2,proyecto:{nombre:'Worker',categoria:'producto',representacion:'3D',origen:'fotografia',unidades:'mm'},objeto:{nombre:'Worker'},comandos:[
   {accion:'crear',ref:'p',tipo:'Sketch',props:{plane:'XY',prof:'rect',a:20,b:10}},
   {accion:'crear',ref:'s',tipo:'Pad',props:{sketch:'@p',length:5}},
   {accion:'crear',ref:'o',tipo:'Organico',props:{elems:[{t:'esfera',c:[40,0,10],r:4}],res:32,suave:.5}},
   {accion:'crear',ref:'r',tipo:'Rotulo',props:{texto:'Prueba',h:3,px:1,py:-6,pz:2}}
  ]};
  const raw=JSON.stringify(plan),before=await ev('App.list().length');
  const result=await ev('(async()=>{const p='+raw+';const before=JSON.stringify(p),progress=[];let ticks=0;const timer=setInterval(()=>ticks++,5);try{const ids=await App.fotoA3D.aplicarAsync(p,v=>progress.push(v.done));return {ids,ticks,progress,unchanged:before===JSON.stringify(p),props:ids.map(id=>App.get(id).p),report:App.fotoA3D.informe()}}finally{clearInterval(timer)}})()');
  t('Worker crea todas las piezas y conserva el JSON',result.ids.length===4&&result.unchanged,JSON.stringify(result.ids));
  t('progreso medido por pieza',result.progress.includes(4)&&result.progress.includes(0),JSON.stringify(result.progress));
  t('hilo de interfaz continúa ejecutando eventos',result.ticks>0,result.ticks);
  t('geometría y propiedades editables',result.props[1].length===5&&result.props[2].res===32&&result.report.medidasReales!=null);
  t('documento se amplía una sola vez',await ev('App.list().length')===before+4);
  const now=await ev('JSON.stringify(App.list())');
  const cancel=await ev('(async()=>{const p=App.fotoA3D.aplicarAsync('+raw+').then(()=>false,e=>/cancelada/.test(e.message));App.fotoA3D.cancelar();return await p})()');
  t('cancelación sin cambios',cancel&&await ev('JSON.stringify(App.list())')===now);
  const invalid=JSON.parse(raw);invalid.comandos[1].props.length=-5;
  const fail=await ev('App.fotoA3D.aplicarAsync('+JSON.stringify(invalid)+').then(()=>false,e=>!!e.message)');
  t('error geométrico conserva documento',fail&&await ev('JSON.stringify(App.list())')===now);
  const jar=fs.readFileSync(path.join(root,'tests/fixtures/frasco-entrenuts.json'),'utf8');
  const blocked=await ev('App.fotoA3D.aplicarAsync('+jar+').then(()=>false,e=>/Modelo complejo/.test(e.message))');
  t('frasco original protegido sin modificar el proyecto',blocked&&await ev('JSON.stringify(App.list())')===now);
  const edit=await ev('(async()=>{let changed=false;try{await App.fotoA3D.aplicarAsync('+raw+',v=>{if(!changed&&v.done===0){changed=true;App.add("Box",{length:3},"Edición durante Worker")}});return false}catch(e){return /documento cambió/.test(e.message)}})()');
  t('edición concurrente no se sobrescribe',edit&&await ev('App.list().length')===before+5);
  // Editar y deshacer debe conservar el vínculo al perfil (no malla plana).
  const edited=await ev('(()=>{const id='+JSON.stringify(result.ids[1])+';App.set(id,"length",7);const v=App.volume(id);App.undo();return [v,App.volume(id),App.get(id).p.length]})()');
  t('edición paramétrica y deshacer tras Worker',Math.abs(edited[0]-1400)<1e-5&&Math.abs(edited[1]-1000)<1e-5&&edited[2]===5,JSON.stringify(edited));
  const btn=(txt)=>'Array.from(document.querySelectorAll("#mact button")).find(b=>b.textContent.trim()==='+JSON.stringify(txt)+')';
  const waitFor=async expr=>{for(let i=0;i<100;i++){if(await ev(expr).catch(()=>false))return true;await sleep(100)}return false};
  const startPaste=async content=>{
   await ev('App._ia.reset();App.accion("photo3d");true');
   if(!await waitFor('!!('+btn('Pegar respuesta')+')'))throw Error('No aparece Pegar respuesta');
   await ev(btn('Pegar respuesta')+'.click();true');
   await ev('document.getElementById("aip").value='+JSON.stringify(content)+';'+btn('Revisar')+'.click();true');
  };
  const beforeUI=await ev('App.list().length');await startPaste(raw);
  t('Revisar prepara propuesta en diálogo real',await ev('!!document.getElementById("phok")'));
  const visible=await ev('document.getElementById("phok").click();!document.getElementById("cadjob").hidden');
  t('Crear en 3D abre barra de progreso real',visible);
  t('importación por botones termina',await waitFor('App.list().length==='+String(beforeUI+4)+'&&document.getElementById("cadjob").hidden'));
  await ev('App.undo();true');
  t('deshacer elimina importación en un paso',await ev('App.list().length')===beforeUI);
  await startPaste(raw);
  const cancelled=await ev('document.getElementById("phok").click();document.getElementById("cadjobcancel").click();true');
  t('botón Cancelar preserva documento',cancelled&&await waitFor('document.getElementById("cadjob").hidden&&App.list().length==='+String(beforeUI)));
  await startPaste(jar);
  t('JSON válido pesado: aviso de presupuesto sin iniciar cálculo',await ev('!document.getElementById("phok")&&/No se inició la construcción: Modelo complejo/.test(document.getElementById("pho").textContent)&&document.getElementById("cadjob").hidden&&App.list().length==='+String(beforeUI)));
  t('sin excepciones no controladas',!logs.length,logs.join(' | '));
} catch(e){console.log('ERROR',e.stack||e);bad++}
finally{console.log('Navegador Worker: '+ok+' bien, '+bad+' mal');try{ws&&ws.close()}catch{}chrome.kill();srv.close();try{fs.rmSync(prof,{recursive:true,force:true})}catch{}process.exit(bad?1:0)}
