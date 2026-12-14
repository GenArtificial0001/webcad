/* ======= importación / exportación ======= */
$('file').addEventListener('change',e=>{const L=[...e.target.files];e.target.value='';importFiles(L)});
['dragenter','dragover'].forEach(t=>cv.addEventListener(t,e=>{e.preventDefault();$('drop').classList.add('on')}));
['dragleave','drop'].forEach(t=>cv.addEventListener(t,e=>{e.preventDefault();$('drop').classList.remove('on')}));
cv.addEventListener('drop',e=>{importFiles([...e.dataTransfer.files])});
/* ===== Lectura en segundo plano (Worker) =====
   Conversor DWG → DXF: LibreDWG (GNU, GPL) compilado a WebAssembly. Igual que FreeCAD: DWG → conversor → DXF → importador DXF.
   Primero se descarga y prepara el conversor (paso aparte); recién después se abre el DWG. */
// 0.9.0: la versión con la que los planos del usuario abrían bien (v57 vuelve a ella después del corte de memoria en v56);
// trae también dwg_read_data y convert, que usa la recuperación de DWG dañados
const LDW='https://cdn.jsdelivr.net/npm/@mlightcad/libredwg-web@0.9.0/';
const WSRC=document.getElementById('core').textContent+`
const LDW='${LDW}';let lib=null;
async function convClass(){try{const m=await import(LDW+'lib/converter/converter.js');return typeof m.LibreDwgConverter==='function'?m.LibreDwgConverter:null}catch(e){return null}}
async function initLib(wasm){const m=await import(LDW+'dist/libredwg-web.js');if(wasm&&m.createModule&&typeof m.LibreDwg.createByWasmInstance==='function'){const inst=await m.createModule({wasmBinary:wasm});return await m.LibreDwg.createByWasmInstance(inst)}return await m.LibreDwg.create(LDW+'wasm')}
onmessage=async e=>{const d=e.data;let warn=0,recov=null;try{
 if(d.cmd==='init'){if(!lib){postMessage({stage:'Iniciando LibreDWG…'});lib=await initLib(d.wasm)}postMessage({ready:true});return}
 let u8=new Uint8Array(d.buf),dxf=null;
 if(d.kind==='dwg'){if(!lib)throw new Error('El conversor DWG no está cargado');postMessage({stage:'Convirtiendo DWG a DXF…'});
  let {out,code}=globalThis.Core.dwgToDxf(lib,u8);
  // error grave: LibreDWG igual leyó parte del archivo; se arma el DXF con lo que se pudo leer
  if(d.recTest&&out){out=null;code=code|2048}if(!out&&code>=128){const Conv=await convClass();const need=globalThis.Core.recoverCostMB(u8.length,!!Conv);if(!d.recForce&&d.recBudget&&need>d.recBudget)throw new Error('DWGREC_PESADO|'+code+'|'+need);postMessage({stage:'El DWG tiene errores ('+globalThis.Core.dwgErrText(code)+'). Recuperando lo que se pudo leer…'});const R=globalThis.Core.dwgRecover(lib,u8,Conv);if(R){out=R.out;recov={code,n:R.n,skip:R.skip,modo:R.modo}}}
  lib=null;u8=null;if(!out)throw new Error('LibreDWG no pudo convertir este archivo'+(code>0?' ('+globalThis.Core.dwgErrText(code)+'; código '+code+')':''));warn=code>0&&!recov?code:0;if(warn)postMessage({stage:'LibreDWG avisó: '+globalThis.Core.dwgErrText(code)+'. Se lee todo lo que pudo convertir…'});
  u8=typeof out==='string'?new TextEncoder().encode(out):(out.byteOffset===0&&out.buffer.byteLength===out.length?out:out.slice());out=null;dxf=u8;
  postMessage({stage:'DXF generado ('+(u8.length/1048576).toFixed(1)+' MB). Leyendo geometría…',size:u8.length})}
 const g=globalThis.Core.buildGeom(u8,n=>postMessage({stage:n<0?'Buscando contornos cerrados…':'Leyendo entidades: '+n.toLocaleString('es-AR')}));
 const tr=[...new Set([...g.lb,...g.fb].flatMap(b=>[b.pos.buffer,b.ei.buffer]))];const send=dxf&&dxf.length<200e6;
 try{postMessage({done:true,g,warn,recov,dxf:send?dxf:null},send?tr.concat([dxf.buffer]):tr)}catch(x){postMessage({done:true,g,warn,recov,dxf:null},tr)}
}catch(err){postMessage({error:String(err&&err.message||err)})}};`;
const mkWorker=()=>new Worker(URL.createObjectURL(new Blob([WSRC],{type:'text/javascript'})),{type:'module'});
const conv={state:'none',w:null,p:null,err:''};
function updConv(){const b=document.querySelector('.dd [data-a="conv"]');if(!b)return;const t={none:conv.once?'DWG listo':'Preparar DWG',loading:'Cargando…',ready:'DWG listo',error:'DWG error'}[conv.state];(b.querySelector('.ml')||b.lastChild).textContent=t;b.title={none:'Descargar el conversor DWG (LibreDWG, 7,8 MB)',loading:'Descargando el conversor DWG…',ready:'Conversor DWG listo: ya podés abrir archivos .dwg',error:'No se pudo cargar el conversor: '+conv.err}[conv.state];b.style.color=conv.state==='ready'?'#178a4c':conv.state==='error'?'var(--err)':''}
let wasmBytes=null,mainLib=null;
function convMsg(t){say(t);const e=$('convp');if(e)e.textContent=t}
const WCACHE='webcad-libredwg-'+LDW.split('@').pop().replace(/\W/g,'');
async function wasmCache(){try{return globalThis.caches?await caches.open(WCACHE):null}catch{return null}}
// al iniciar: si el conversor ya está guardado, un DWG se abre sin preguntar
(async()=>{try{const c=await wasmCache();if(c&&await c.match(LDW+'wasm/libredwg-web.wasm')){conv.cached=true;conv.once=true;updConv()}}catch{}})();
async function fetchWasm(){if(wasmBytes)return wasmBytes;const url=LDW+'wasm/libredwg-web.wasm',ctl=new AbortController();let last=Date.now(),got=0;
 try{const c=await wasmCache(),hit=c&&await c.match(url);if(hit){const b=new Uint8Array(await hit.arrayBuffer());if(b.length>100000){convMsg('Conversor guardado en este navegador: no hace falta descargarlo');wasmBytes=b;conv.fromCache=true;return b}}}catch{}
 const tick=setInterval(()=>{if(Date.now()-last>25000)ctl.abort()},1000);
 try{convMsg('Conectando con cdn.jsdelivr.net…');const r=await fetch(url,{signal:ctl.signal});if(!r.ok)throw new Error('el servidor respondió '+r.status);
  const total=7823819,rd=r.body.getReader(),ch=[];for(;;){const {done,value}=await rd.read();if(done)break;ch.push(value);got+=value.length;last=Date.now();convMsg(`Descargando conversor: ${fmt(Math.min(got,total)/1048576,1)} de ${fmt(total/1048576,1)} MB`)}
  const out=new Uint8Array(got);let o=0;for(const c of ch){out.set(c,o);o+=c.length}if(got<100000)throw new Error('la descarga llegó incompleta');wasmBytes=out;conv.fromCache=false;try{const c=await wasmCache();if(c)await c.put(url,new Response(out.slice(),{headers:{'content-type':'application/wasm'}}))}catch{}return out}
 catch(e){throw new Error(e.name==='AbortError'?`la descarga se detuvo en ${fmt(got/1048576,1)} MB (25 s sin datos). Puede que la red de tu empresa, un proxy o el antivirus bloquee cdn.jsdelivr.net`:`no se pudo descargar el conversor (${e.message}). Puede que la red de tu empresa bloquee cdn.jsdelivr.net`)}
 finally{clearInterval(tick)}}
const withTimeout=(p,ms,msg)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error(msg)),ms))]);
function initWorker(bytes){return new Promise((res,rej)=>{let w;try{w=mkWorker()}catch(e){return rej(e)}
 const t=setTimeout(()=>{w.terminate();rej(new Error('el conversor no respondió en 60 s'))},60000);
 w.onmessage=e=>{const d=e.data;if(d.stage){convMsg(d.stage);return}clearTimeout(t);if(d.ready)res(w);else{w.terminate();rej(new Error(d.error||'error al iniciar'))}};
 w.onerror=ev=>{ev.preventDefault();clearTimeout(t);w.terminate();rej(new Error(ev.message||'no se pudo iniciar el proceso del conversor'))};
 const c=bytes.slice();w.postMessage({cmd:'init',wasm:c},[c.buffer])})}
async function mainConvClass(){try{const m=await import(LDW+'lib/converter/converter.js');return typeof m.LibreDwgConverter==='function'?m.LibreDwgConverter:null}catch(e){return null}}
async function initMain(bytes){const m=await import(LDW+'dist/libredwg-web.js');if(m.createModule&&typeof m.LibreDwg.createByWasmInstance==='function')return m.LibreDwg.createByWasmInstance(await m.createModule({wasmBinary:bytes.slice()}));return m.LibreDwg.create(LDW+'wasm')}
function prepareDWG(){if(conv.state==='ready'||conv.state==='loading')return conv.p;conv.state='loading';updConv();
 conv.p=(async()=>{try{const bytes=await fetchWasm();convMsg('Descarga completa. Iniciando conversor…');
   try{conv.w=await initWorker(bytes);conv.mode='worker'}
   catch(e1){convMsg('Iniciando conversor en modo compatible…');mainLib=await withTimeout(initMain(bytes),60000,'el conversor no respondió en 60 s ('+e1.message+')');conv.mode='main'}
   conv.state='ready';conv.once=true;updConv();convMsg('Conversor DWG listo')}
  catch(e){conv.state='error';conv.err=e.message;updConv();convMsg('No se pudo preparar el conversor: '+e.message);throw e}})();
 conv.p.catch(()=>{});return conv.p}
// tipos que la recuperación no convierte (sombreados, imágenes…), para avisarlo
function dwgSkipTxt(sk){const e=Object.entries(sk||{});return e.length?' (sin convertir: '+e.map(([k,v])=>v+' '+k).join(', ')+')':''}
function runJob(w,kind,buf,extra){return new Promise((res,rej)=>{
 w.onmessage=e=>{const d=e.data;if(d.stage){say(d.stage);stage(d.stage);return}w.terminate();d.error?rej(new Error(d.error)):res(d)};
 w.onerror=ev=>{ev.preventDefault();w.terminate();rej(new Error(ev.message||`al navegador no le alcanzó la memoria para leer este archivo (${fmt(buf.byteLength/1048576,0)} MB). Si es un DXF exportado con un plano adentro, abrí mejor el DWG o el DXF original`))};
 w.postMessage(Object.assign({cmd:'convert',kind,buf},extra||{}),[buf])})}
let stageInfo=null;function stage(t,file){try{if(file)stageInfo={file,t:Date.now()};if(t===null){localStorage.removeItem('webcad-stage');stageInfo=null;return}if(stageInfo){stageInfo.stage=t;localStorage.setItem('webcad-stage',JSON.stringify(stageInfo))}}catch{}}
const RAW=new Map();
async function importFile(f){const ext=f.name.split('.').pop().toLowerCase();
 try{
  if(ext==='json'){const d=JSON.parse(await f.text());if(d.format==='webcad-lib'){const ids=new Set(LIB.map(x=>x.id));let n=0;for(const it of d.items||[])if(!ids.has(it.id)){LIB.push(it);n++}libSave();say(n+' elementos agregados a la biblioteca');return}if(d.format!=='webcad'||!Array.isArray(d.objects))throw new Error('No es un proyecto WebCAD');if(Array.isArray(d.lib)){const ids=new Set(LIB.map(x=>x.id));for(const it of d.lib)if(!ids.has(it.id))LIB.push(it);libSave()}await verAuto('antes de abrir');DXFC.clear();mut(()=>{doc.objects=d.objects;doc.blobs=d.blobs||{};doc.tags=d.tags||{};doc.layers=d.layers||null;sel=[]});unitsSet(d.units,true);view('iso');return}
  if(['step','stp','iges','igs','brep'].includes(ext))return await importCAD(f,ext);
  if(ext==='stl'){const u8=new Uint8Array(await f.arrayBuffer()),P=parseMesh(u8,f.name),blob='m'+Date.now().toString(36);MESHC.set(blob,P);if(f.size<6e6)doc.blobs[blob]=ext+':'+b64e(u8);
   add('Mesh',{blob,file:f.name,scale:1},f.name.replace(/\.(stl|obj)$/i,''));view('iso');say(`${f.name}: ${P.length.toLocaleString('es-AR')} triángulos`);return}
  if(ext==='wcplano'){const t0=performance.now();say(`Abriendo plano liviano ${f.name} (${fmt(f.size/1048576,1)} MB)…`);stage('leyendo el plano liviano',f.name);let u8=new Uint8Array(await f.arrayBuffer());if(u8[0]===0x1f&&u8[1]===0x8b){const {gunzipSync}=await import('three/addons/libs/fflate.module.js');u8=gunzipSync(u8)}return planPlace(f,ext,{g:C.unpackGeom(u8)},null,t0)}
  if((ext==='dwg'||ext==='dxf')&&!f._force&&liteGuard(f,ext))return;
  if(ext!=='dwg'&&ext!=='dxf')throw new Error('Formato no compatible (WebCAD abre DWG, DXF, STEP, IGES, STL, GLB/glTF, FBX, OBJ, DAE y KMZ de SketchUp, 3DS, 3MF, PLY, USDZ, Rhino 3DM, ZIP y proyectos .json)');
  const head=new Uint8Array(await f.slice(0,4000).arrayBuffer());
  if(ext==='dwg'){const v=C.dwgVersion(head);f._ver=v;if(!v.name)throw new Error('no parece un DWG válido');
   if(conv.state!=='ready'){if(conv.once){say('Preparando el conversor DWG…');await prepareDWG()}else{convDialog(f.name,v,f);return}}}
  else if(!/\n\s*0\s*\r?\n\s*SECTION/.test('\n'+String.fromCharCode(...head)))throw new Error('no parece un DXF de texto (los DXF binarios no son compatibles)');
  const mb=f.size/1048576,t0=performance.now();if(mb>600)throw new Error(`el archivo pesa ${fmt(mb,0)} MB y supera lo que el navegador puede leer. Si es un DXF exportado con un plano adentro, abrí el DWG o el DXF original`);say(`Abriendo ${f.name} (${fmt(mb,1)} MB)…`);stage('leyendo el archivo',f.name);
  const buf=await f.arrayBuffer();const small=ext==='dxf'&&f.size<4e6?new TextDecoder().decode(new Uint8Array(buf)):null;
  let r;
  if(ext==='dwg'){if(conv.mode==='main'){say('Convirtiendo DWG a DXF (la página puede quedar quieta unos segundos)…');await new Promise(r=>setTimeout(r,50));let {out,code}=C.dwgToDxf(mainLib,new Uint8Array(buf)),recov=null;if(!out&&code>=128){const Conv=await mainConvClass();const need=C.recoverCostMB(buf.byteLength,!!Conv);if(!f._recForce&&need>recBudgetMB())throw new Error('DWGREC_PESADO|'+code+'|'+need);say('El DWG tiene errores ('+C.dwgErrText(code)+'). Recuperando lo que se pudo leer…');await new Promise(r=>setTimeout(r,50));const R=C.dwgRecover(mainLib,new Uint8Array(buf),Conv);if(R){out=R.out;recov={code,n:R.n,skip:R.skip,modo:R.modo}}}if(!out)throw new Error('LibreDWG no pudo convertir este archivo'+(code>0?' ('+C.dwgErrText(code)+'; código '+code+')':''));out=typeof out==='string'?new TextEncoder().encode(out):out;say('Leyendo geometría…');await new Promise(r=>setTimeout(r,50));r={g:C.buildGeom(out),dxf:out,warn:code>0&&!recov?code:0,recov}}
   else{const w=conv.w;conv.w=null;conv.state='none';conv.p=null;updConv();r=await runJob(w,'dwg',buf,{recBudget:recBudgetMB(),recForce:!!f._recForce,recTest:!!App._dwgForzarRecuperacion})}}
  else{let w=null;try{w=mkWorker()}catch{}r=w?await runJob(w,'dxf',buf):{g:C.buildGeom(new Uint8Array(buf))}}
  planPlace(f,ext,r,small,t0)}
 catch(e){stage(null);const em=String(e&&e.message||e);if(ext==='dwg'&&/^DWGREC_PESADO\|/.test(em)){const [,c,need]=em.split('|');return recHeavyDialog(f,+c,+need)}if(ext==='dwg'){dwgDialog(f.name,f._ver||null,em)}say('No se pudo abrir '+f.name+': '+em)}}
// memoria para recuperar un DWG dañado: en el celular, lo de siempre; en la PC, hasta 3,2 GB (Chrome cierra la pestaña cerca de 4 GB)
function recBudgetMB(){if(App._dwgRecBudget)return App._dwgRecBudget;// para pruebas
 if(typeof isPhone==='function'&&isPhone())return phoneBudgetMB();const dm=+navigator.deviceMemory;return dm>0&&dm<8?Math.round(dm*1024*.4):3200}
function recHeavyDialog(f,code,need){say(`${f.name}: el DWG tiene errores y recuperarlo necesita mucha memoria`);
 modal(`<h2>${esc(f.name)} tiene errores</h2><p>LibreDWG marcó el archivo como dañado (${esc(C.dwgErrText(code))}; código ${code}). WebCAD puede recuperar lo que se pudo leer, pero con este tamaño (${fmt(f.size/1048576,1)} MB) hacen falta unos <b>${fmt(need/1024,1)} GB</b> de memoria y el navegador puede cerrar la página («Sin memoria»).</p><p><b>Lo más seguro:</b> abrilo en AutoCAD o en DWG TrueView (gratis, de Autodesk), usá <b>RECUPERAR</b> (<code>RECOVER</code>), guardalo y abrí ese archivo acá. También sirve ODA File Converter → DXF.</p>`,
  [['Intentar recuperar igual',()=>{f._recForce=true;setTimeout(()=>importFile(f),0)}],['Entendido']])}
// coloca un plano ya leído (de DWG, DXF o plano liviano) en el documento
function planPlace(f,ext,r,small,t0){
  stage('dibujando');const g=r.g,blob='b'+Date.now().toString(36);DXFC.set(blob,g);
  if(small)doc.blobs[blob]=small;else if(r.dxf&&r.dxf.length<4e6)doc.blobs[blob]=decodeDXF(r.dxf);
  RAW.set(blob,ext==='dxf'?f:(r.dxf||null));
  const u=C.UNITS[g.units]||C.UNITS[0];const DH=g.wc&&Array.isArray(g.wc.hidden)?{hidden:g.wc.hidden}:C.defaultHidden(g);if((g.zones||[]).length>1)log(`El plano tiene ${g.zones.length} zonas de dibujo separadas; se muestra la principal (${fmt(g.zones[0].frac*100,1)} % de las líneas). Las demás están en Propiedades → Zonas del dibujo.`,1);if(DH.ignored)log(`El archivo marcaba ${DH.n} capas como apagadas, con la mayor parte del dibujo: se muestran todas (Propiedades → Capas para apagarlas).`,1);add('DXF',{blob,file:g.wc&&g.wc.file||f.name,scale:g.wc&&+g.wc.scale>0?+g.wc.scale:u[1],hidden:JSON.stringify(DH.hidden)},(g.wc&&g.wc.file||f.name).replace(/\.(dxf|dwg|wcplano)$/i,''));setMode(true);view('fit');stage(null);setTimeout(()=>pickIndex(g),1500);
  say(`${f.name}: ${Object.values(g.stats).reduce((a,b)=>a+b,0).toLocaleString('es-AR')} entidades, ${g.nseg.toLocaleString('es-AR')} segmentos, ${g.texts.length.toLocaleString('es-AR')} textos, ${g.lnames.length} capas, ${u[0]}, ${fmt((performance.now()-t0)/1000,1)} s`+(g.trunc?' · recortado por memoria':'')+(r.warn?` · LibreDWG avisó: ${C.dwgErrText(r.warn)} (puede faltar algún objeto)`:'')+(r.recov?` · DWG con errores (${C.dwgErrText(r.recov.code)}): se recuperaron ${r.recov.n.toLocaleString('es-AR')} objetos${dwgSkipTxt(r.recov.skip)}`:''));
  if(r.recov){App._dwgRecuperado={n:r.recov.n,modo:r.recov.modo||''};console.info('WebCAD: DWG recuperado ('+(r.recov.modo||'')+')')}
  if(r.recov)log(`${f.name}: el DWG tiene errores graves (${C.dwgErrText(r.recov.code)}; código ${r.recov.code}). WebCAD recuperó ${r.recov.n} objetos del espacio modelo${dwgSkipTxt(r.recov.skip)}. Revisá que esté todo; si falta algo, abrilo en AutoCAD o DWG TrueView, usá RECUPERAR (RECOVER) y guardalo de nuevo, o convertilo con ODA File Converter.`,1);if(r.warn)log(`${f.name}: LibreDWG convirtió el DWG con avisos (${C.dwgErrText(r.warn)}; código ${r.warn}). Si falta algo, convertilo con ODA File Converter y abrí el DXF.`,1);
  if(g.trunc&&!g.lite)modal(`<h2>Plano muy grande</h2><p>${esc(f.name)} tiene más geometría de la que este navegador puede dibujar sin riesgo de quedarse sin memoria. Se dibujaron ${g.nseg.toLocaleString('es-AR')} segmentos, el máximo seguro para la memoria de este equipo.</p><p>Desde <b>Propiedades → Capas</b> podés apagar las capas que no necesites. Si falta una parte importante, avisame y lo revisamos.</p>`,[['Entendido']])
 if(g.lite&&g.trunc)log(`${f.name}: al leer el plano original en la PC ya se llegó al máximo de segmentos que dibuja WebCAD; lo que quedó afuera allá tampoco está acá.`,1);
 if(g.lite)log(`${f.name}: plano liviano exportado desde la PC. El trazo se simplificó de ${g.lite.seg.toLocaleString('es-AR')} a ${g.nseg.toLocaleString('es-AR')} segmentos uniendo tramos de menos de ${fmt(g.lite.eps,4)} unidades del dibujo; a la vista no cambia.`,1)}
function convDialog(name,v,f){const go=()=>{modal(`<h2>Conversor DWG listo</h2><p>Abriendo <b>${esc(name)}</b> (${esc(v.name)})…</p>`,[['Seguir trabajando']]);setTimeout(()=>{$('modal').classList.remove('on');if(f)importFile(f)},400)};
 if(conv.state==='loading'){modal(`<h2>Preparando el conversor DWG…</h2><p id="convp">Descargando LibreDWG…</p><p>Cuando esté listo, ${esc(name)} se abre solo.</p>`,[['Cerrar']]);prepareDWG().then(go,e=>dwgDialog(name,v,e.message));return}
 modal(`<h2>${esc(name)} es un DWG (${esc(v.name)})</h2><p>Para abrirlo, WebCAD primero necesita el conversor <b>LibreDWG</b>: el mismo tipo de conversor externo que usa FreeCAD, pero integrado. Se descarga <b>una sola vez</b> (7,8 MB) y queda guardado en este navegador.</p><p>Cuando termine, el archivo se abre solo: no hace falta volver a elegirlo.</p>`,
  [['Descargar y abrir',()=>{setTimeout(()=>{modal(`<h2>Preparando el conversor DWG…</h2><p id="convp">Conectando…</p><p>Cuando esté listo, ${esc(name)} se abre solo.</p>`,[['Seguir trabajando']]);prepareDWG().then(go,e=>dwgDialog(name,v,e.message))},0)}],['Cancelar']])}
function decodeDXF(u8){let t=new TextDecoder('utf-8').decode(u8);if((t.match(/\uFFFD/g)||[]).length>20)t=new TextDecoder('windows-1252').decode(u8);return t}
function dwgDialog(name,v,err){modal(`<h2>No se pudo abrir ${esc(name)}</h2>
 <p>El conversor integrado (LibreDWG) respondió: <code>${esc(err||'error desconocido')}</code>.${v&&v.name?` El archivo es de <b>${esc(v.name)}</b> (${esc(v.code)}).`:''} Puede ser que esta vista no permita descargar el conversor o que el archivo use objetos que LibreDWG todavía no soporta.</p>
 <p><b>Opciones gratuitas para convertir a DXF:</b></p>${/DWG inválido|valores fuera de rango|falta una sección|falta una página/.test(err||'')?'<p><b>El archivo parece dañado.</b> En AutoCAD o en DWG TrueView (gratis, de Autodesk) usá <b>RECUPERAR</b> (<code>RECOVER</code>), guardalo y volvé a abrirlo acá.</p>':''}<ul><li><b>ODA File Converter</b> (Windows, Mac, Linux): carpeta de entrada → salida “ACAD2018 DXF”.</li><li><b>LibreCAD</b> o <b>QCAD</b>: abrir el DWG → Guardar como → DXF.</li><li><b>LibreDWG</b> (línea de comandos): <code>dwg2dxf ${esc(name)}</code></li></ul><p>Después arrastrá el DXF a WebCAD.</p>`,[['Entendido']])}
let DLP=null;setTimeout(()=>{try{DLP=window.claude?window.claude.use('downloads'):null}catch{}},0);
async function offer(filename,data,what){if(data instanceof Blob)data=new Uint8Array(await data.arrayBuffer());if(data==null)return say('El contenido ya no está disponible: volvé a abrir el archivo');
 let dl=null;try{if(!DLP&&window.claude)DLP=window.claude.use('downloads');dl=DLP?await DLP:null}catch{}
 if(!dl&&(location.protocol==='file:'||window.top===window)){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);say(what+' descargado: '+filename);return}
 const ext=filename.split('.').pop();let fname=filename,payload=data;if(!['json','txt','svg','zip'].includes(ext)){fname=filename+'.zip';payload=C.zip([{name:filename,data}])}
 if(dl){try{await dl.save({filename:fname,data:payload});say(what+' guardado: '+fname);return}catch(e){if(e&&e.code==='declined'){say('Descarga cancelada');return}}}
 if(typeof data==='string'&&data.length<3e6){modal(`<h2>${esc(what)}</h2><p>Esta vista no permite descargar archivos. Copiá el contenido y guardalo como <code>${esc(filename)}</code>.</p><textarea id="mt" readonly></textarea>`,[['Copiar',async()=>{try{await navigator.clipboard.writeText(data);say('Copiado')}catch{$('mt').select()}return false}],['Cerrar']]);$('mt').value=data}
 else say('El archivo es demasiado grande para copiarlo; abrí esta página en un navegador de escritorio')}
