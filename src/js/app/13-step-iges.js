/* ======= STEP / IGES / BREP con OpenCASCADE (occt-import-js) ======= */
const OCC='https://cdn.jsdelivr.net/npm/occt-import-js@0.0.23/dist/';
const occ={state:'none',bytes:null};
const OSRC=`importScripts('${OCC}occt-import-js.js');let oc=null;
onmessage=async e=>{const d=e.data;try{if(d.cmd==='init'){oc=await occtimportjs({wasmBinary:d.wasm,locateFile:f=>'${OCC}'+f});postMessage({ready:true});return}
 const fn=d.ext==='brep'?'ReadBrepFile':(d.ext==='iges'||d.ext==='igs')?'ReadIgesFile':'ReadStepFile';postMessage({stage:'Leyendo con OpenCASCADE…'});
 const r=oc[fn](new Uint8Array(d.buf),{linearUnit:'millimeter',linearDeflectionType:'bounding_box_ratio',linearDeflection:0.001,angularDeflection:0.25});if(!r||!r.success)throw new Error('OpenCASCADE no pudo leer el archivo');
 const ms=r.meshes.map(m=>({name:m.name||'',color:m.color||null,pos:new Float32Array(m.attributes.position.array),idx:new Uint32Array(m.index.array)}));postMessage({done:true,meshes:ms},ms.flatMap(m=>[m.pos.buffer,m.idx.buffer]))}
 catch(err){postMessage({error:String(err&&err.message||err)})}};`;
async function fetchBin(url,total,what){const ctl=new AbortController();let last=Date.now(),got=0;const tick=setInterval(()=>{if(Date.now()-last>25000)ctl.abort()},1000);
 try{convMsg('Conectando con cdn.jsdelivr.net…');const r=await fetch(url,{signal:ctl.signal});if(!r.ok)throw new Error('el servidor respondió '+r.status);const rd=r.body.getReader(),ch=[];
  for(;;){const {done,value}=await rd.read();if(done)break;ch.push(value);got+=value.length;last=Date.now();convMsg(`Descargando ${what}: ${fmt(Math.min(got,total)/1048576,1)} de ${fmt(total/1048576,1)} MB`)}
  const out=new Uint8Array(got);let o=0;for(const c of ch){out.set(c,o);o+=c.length}return out}
 catch(e){throw new Error(e.name==='AbortError'?`la descarga se detuvo (25 s sin datos). Puede que la red de tu empresa bloquee cdn.jsdelivr.net`:`no se pudo descargar ${what} (${e.message})`)}finally{clearInterval(tick)}}
async function prepareOCC(){if(occ.state==='ready')return;occ.state='loading';try{if(!occ.bytes)occ.bytes=await fetchBin(OCC+'occt-import-js.wasm',7604031,'el lector STEP');convMsg('Lector STEP descargado');occ.state='ready'}catch(e){occ.state='none';throw e}}
function occWorker(){return new Promise((res,rej)=>{let w;try{w=new Worker(URL.createObjectURL(new Blob([OSRC],{type:'text/javascript'})))}catch(e){return rej(e)}const t=setTimeout(()=>{w.terminate();rej(new Error('el lector STEP no respondió en 60 s'))},60000);
 w.onmessage=e=>{if(e.data.ready){clearTimeout(t);res(w)}else if(e.data.error){clearTimeout(t);w.terminate();rej(new Error(e.data.error))}};w.onerror=ev=>{ev.preventDefault();clearTimeout(t);w.terminate();rej(new Error(ev.message||'no se pudo iniciar el lector STEP'))};
 const c=occ.bytes.slice();w.postMessage({cmd:'init',wasm:c},[c.buffer])})}
function stepDialog(f){const go=()=>{modal(`<h2>Preparando el lector STEP…</h2><p id="convp">Conectando…</p><p>Te aviso cuando esté listo.</p>`,[['Seguir trabajando']]);prepareOCC().then(()=>modal(`<h2>Lector STEP listo</h2><p>OpenCASCADE ya está cargado. Ahora sí podés abrir <b>${esc(f.name)}</b>.</p>`,[['Abrir archivo',()=>{$('file').click()}],['Más tarde']]),e=>modal(`<h2>No se pudo cargar el lector STEP</h2><p>${esc(e.message)}</p>`,[['Entendido']]))};
 modal(`<h2>${esc(f.name)} es un archivo ${esc(f.name.split('.').pop().toUpperCase())}</h2><p>Para leerlo, WebCAD necesita <b>OpenCASCADE</b>, el mismo núcleo geométrico que usa FreeCAD, compilado para el navegador (occt-import-js). Se descarga una sola vez por sesión (7,6 MB).</p>`,[['Descargar lector',()=>{setTimeout(go,0)}],['Cancelar']])}
function stlBytes(P){const n=P.reduce((a,p)=>a+p.v.length-2,0),b=new ArrayBuffer(84+n*50),dv=new DataView(b);dv.setUint32(80,n,true);let o=84;for(const p of P){const a=p.v[0];for(let i=1;i<p.v.length-1;i++){dv.setFloat32(o,p.n[0],true);dv.setFloat32(o+4,p.n[1],true);dv.setFloat32(o+8,p.n[2],true);[a,p.v[i],p.v[i+1]].forEach((v,k)=>{dv.setFloat32(o+12+k*12,v[0],true);dv.setFloat32(o+16+k*12,v[1],true);dv.setFloat32(o+20+k*12,v[2],true)});o+=50}}return new Uint8Array(b)}
async function importCAD(f,ext){if(occ.state!=='ready')return stepDialog(f);const t0=performance.now();say('Abriendo '+f.name+'…');stage('leyendo STEP',f.name);
 const w=await occWorker(),buf=await f.arrayBuffer();const r=await new Promise((res,rej)=>{w.onmessage=e=>{const d=e.data;if(d.stage){say(d.stage);return}w.terminate();d.error?rej(new Error(d.error)):res(d)};w.onerror=ev=>{ev.preventDefault();w.terminate();rej(new Error(ev.message||'falló la lectura'))};w.postMessage({cmd:'read',ext,buf},[buf])});
 const base=f.name.replace(/\.[^.]+$/,''),objs=[];let ntri=0;
 undo.push(snap());redo.length=0;
 r.meshes.forEach((m,i)=>{const P=[];for(let k=0;k<m.idx.length;k+=3){const v=j=>[m.pos[m.idx[j]*3],m.pos[m.idx[j]*3+1],m.pos[m.idx[j]*3+2]];const p2=C.mkPoly([v(k),v(k+1),v(k+2)]);if(p2)P.push(p2)}if(!P.length)return;ntri+=P.length;
  const blob='s'+Date.now().toString(36)+i;MESHC.set(blob,P);const sb=stlBytes(P);if(sb.length<3e6)doc.blobs[blob]='stl:'+b64e(sb);
  const col=m.color?'#'+m.color.map(c=>Math.round((c>1?c/255:c)*255).toString(16).padStart(2,'0')).join(''):'#cfd4dc';const T=TYPES.Mesh,p2={};for(const d of T.P)p2[d.k]=d.d;Object.assign(p2,{blob,file:f.name,scale:1,color:col});
  const o={id:uniq('Part'),type:'Mesh',label:(m.name||base+' '+(i+1)).slice(0,60),vis:true,p:p2};doc.objects.push(o);objs.push(o.id)});
 stage(null);sel=objs.slice(-1);recompute();view('iso');say(`${f.name}: ${objs.length} piezas, ${ntri.toLocaleString('es-AR')} triángulos, ${fmt((performance.now()-t0)/1000,1)} s`)}

