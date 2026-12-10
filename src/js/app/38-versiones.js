/* ======= Versiones guardadas (autoguardado en IndexedDB) =======
   Ctrl+Z vale mientras la página está abierta. Las versiones quedan en una base de datos del navegador
   (IndexedDB, con mucho más lugar que localStorage) y se pueden recuperar después de cerrar o recargar:
   - automáticas cada 3 minutos si hubo cambios, y al salir de la página o pasarla a segundo plano;
   - antes de Nuevo, Ejemplo, abrir un proyecto o restaurar otra versión (así nada se pierde);
   - a mano, con nombre («Guardar versión»).
   Se conservan las últimas 60 automáticas y todas las que tienen nombre. Los archivos grandes (planos DXF,
   modelos) se guardan una sola vez aunque aparezcan en muchas versiones. Viven en este navegador y este equipo. */
const VDB_NAME='webcad-versiones',VKEEP=60,VAUTO_MS=180000;let VDBP=null,VSIG=null;
function vdb(){if(VDBP)return VDBP;VDBP=new Promise((res,rej)=>{if(typeof indexedDB==='undefined')return rej(new Error('Este navegador no tiene IndexedDB'));const q=indexedDB.open(VDB_NAME,1);
 q.onupgradeneeded=()=>{const d=q.result;if(!d.objectStoreNames.contains('v')){const s=d.createObjectStore('v',{keyPath:'id',autoIncrement:true});s.createIndex('t','t')}if(!d.objectStoreNames.contains('b'))d.createObjectStore('b')};
 q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error||new Error('No se pudo abrir la base de versiones'))});VDBP.catch(()=>{VDBP=null});return VDBP}
const vreq=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
function vsig(){const s=JSON.stringify([doc.objects,doc.tags||{},doc.layers||null,UNI,Object.keys(doc.blobs||{}).sort()]);let h=2166136261;for(let i=0;i<s.length;i+=Math.max(1,s.length>>16))h=Math.imul(h^s.charCodeAt(i),16777619);return s.length+':'+(h>>>0)}
// la foto del documento se saca en el momento (sincrónica); guardarla en la base es lo que tarda
function verCapture(motivo,nombre,force){const sig=vsig();if(!force&&sig===VSIG)return null;if(!doc.objects.length)return null;// un documento vacío no hace falta guardarlo
 const keys=Object.keys(doc.blobs||{}),body=JSON.stringify({objects:doc.objects,tags:doc.tags||{},layers:doc.layers||null,units:UNI});
 return {sig,keys,bl:keys.map(k=>doc.blobs[k]),rec:{t:Date.now(),motivo,nombre:nombre||'',n:doc.objects.length,size:body.length,body,blobs:keys}}}
async function verStore(cap){if(!cap)return null;const d=await vdb(),tx=d.transaction(['v','b'],'readwrite'),V=tx.objectStore('v'),B=tx.objectStore('b');
 for(let i=0;i<cap.keys.length;i++){const have=await vreq(B.getKey(cap.keys[i]));if(have===undefined)B.put(cap.bl[i],cap.keys[i])}
 const id=await vreq(V.add(cap.rec));await new Promise((res,rej)=>{tx.oncomplete=res;tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error||new Error('Guardado cancelado'))});VSIG=cap.sig;verPrune().catch(()=>{});return id}
async function verSave(motivo,nombre,force){return verStore(verCapture(motivo,nombre,force))}
async function verList(){const d=await vdb(),all=await vreq(d.transaction('v').objectStore('v').getAll());return all.map(r=>({id:r.id,t:r.t,motivo:r.motivo,nombre:r.nombre,n:r.n,size:r.size})).sort((a,b)=>b.t-a.t||b.id-a.id)}
async function verPrune(){const L=await verList(),auto=L.filter(v=>v.motivo==='auto'&&!v.nombre),drop=auto.slice(VKEEP);if(!drop.length)return 0;const d=await vdb(),tx=d.transaction('v','readwrite');for(const v of drop)tx.objectStore('v').delete(v.id);await new Promise(r=>tx.oncomplete=r);return drop.length}
async function verGet(id){const d=await vdb(),tx=d.transaction(['v','b']),r=await vreq(tx.objectStore('v').get(id));if(!r)throw new Error('Esa versión ya no está');const body=JSON.parse(r.body),blobs={};for(const k of r.blobs||[]){const v=await vreq(tx.objectStore('b').get(k));if(v!==undefined)blobs[k]=v}return {r,body,blobs}}
async function verRestore(id){const {r,body,blobs}=await verGet(id);await verSave('antes de restaurar','',false).catch(()=>{});DXFC&&DXFC.clear&&DXFC.clear();
 mut(()=>{doc.objects=body.objects;doc.blobs=blobs;doc.tags=body.tags||{};doc.layers=body.layers||null;sel=[]});unitsSet(body.units,true);VSIG=vsig();
 say(`Versión del ${verFecha(r.t)} restaurada (${r.n} objeto${r.n===1?'':'s'}) · Ctrl+Z vuelve a lo que tenías`);return r.n}
async function verDelete(id){const d=await vdb(),tx=d.transaction('v','readwrite');tx.objectStore('v').delete(id);await new Promise(r=>tx.oncomplete=r);return true}
function verFecha(t){const d=new Date(t),p=n=>String(n).padStart(2,'0');return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`}
const VMOT={auto:'Automática',manual:'Guardada a mano','antes de restaurar':'Antes de restaurar','antes de nuevo':'Antes de «Nuevo»','antes de ejemplo':'Antes de «Ejemplo»','antes de abrir':'Antes de abrir un proyecto'};
// guardado de fondo: no se superponen dos guardados
// las de «antes de…» se guardan siempre (aunque el estado ya esté en otra versión), para que se reconozcan en la lista;
// la foto se saca ya, y se guarda en fila detrás de la anterior
let VQ=Promise.resolve(null);
function verAuto(motivo='auto'){const cap=verCapture(motivo,'',motivo!=='auto'&&doc.objects.length>0);if(!cap)return VQ.then(()=>null);if(motivo==='auto')VSIG=cap.sig;VQ=VQ.then(()=>verStore(cap)).catch(()=>null);return VQ}
async function verDialog(){let L;try{L=await verList()}catch(e){return say('Versiones no disponibles: '+e.message)}
 const kb=n=>n<1024?n+' B':n<1048576?fmt(n/1024,0)+' KB':fmt(n/1048576,1)+' MB';
 const rows=L.length?L.slice(0,80).map(v=>`<tr><td>${verFecha(v.t)}</td><td>${esc(v.nombre||VMOT[v.motivo]||v.motivo)}</td><td style="text-align:right">${v.n}</td><td style="text-align:right">${kb(v.size)}</td><td style="white-space:nowrap"><button type="button" class="btn" data-vr="${v.id}">Restaurar</button> <button type="button" class="btn" data-vd="${v.id}" aria-label="Borrar versión" style="background:transparent;color:inherit;border:1px solid var(--line)">Borrar</button></td></tr>`).join(''):'<tr><td colspan="5">Todavía no hay versiones guardadas.</td></tr>';
 modal(`<h2>Versiones guardadas</h2><p class="msg">Se guardan solas cada 3 minutos si hubo cambios y al salir de la página. Quedan en este navegador (IndexedDB). Restaurar no borra nada: lo que tenías queda como otra versión y Ctrl+Z lo trae de vuelta.</p>
 <div style="display:flex;gap:6px;margin:8px 0"><input id="vName" placeholder="Nombre (opcional)" style="flex:1"><button type="button" class="btn" id="vNow">Guardar versión</button></div>
 <div style="max-height:52vh;overflow:auto"><table id="vTab" style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr><th style="text-align:left">Fecha</th><th style="text-align:left">Versión</th><th>Objetos</th><th>Tamaño</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`,[['Cerrar']]);
 const mb=$('mbody');mb.onclick=async e=>{const t=e.target;if(t.id==='vNow'){await verSave('manual',$('vName').value.trim(),true);return verDialog()}
  if(t.dataset.vr){await verRestore(+t.dataset.vr);$('modal').classList.remove('on');return}if(t.dataset.vd){await verDelete(+t.dataset.vd);return verDialog()}}}
setInterval(()=>{verAuto()},VAUTO_MS);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')verAuto()});window.addEventListener('pagehide',()=>{verAuto()});
Object.assign(App,{_versiones:{guardar:(nombre)=>verSave('manual',nombre,true),auto:()=>verAuto(),lista:verList,restaurar:verRestore,borrar:verDelete,dialogo:verDialog,podar:verPrune,firma:vsig}});
