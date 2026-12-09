/* ======= Sombreado y bloques propios (HATCH, BLOCK, INSERT y BEDIT de AutoCAD) =======
   Sombrear: tocar adentro de una línea cerrada; las líneas cerradas que están adentro quedan como huecos.
   El sombreado sigue a su contorno: si el contorno cambia, se rehace.
   Crear bloque: lo seleccionado (líneas, textos, cotas, sombreados) pasa a ser la definición, se oculta y queda
   una copia insertada en su lugar. Insertar: cada clic pone otra copia. Editar bloque: muestra el contenido
   para cambiarlo; al terminar, todas las copias se actualizan. */
let HT=null,BI=null,BE=null;
function htStart(){if(DRAW)drawFinish(false);if(XF)xfEnd(false);if(E2)e2Stop();if(ED)edStop();if(SHM)shStop();if(SKF)skfStop();biStop();if(!is2D)setMode(true);HT={};canvas.style.cursor='crosshair';say('Sombrear: tocá adentro de una línea cerrada · Esc termina')}
function htStop(){if(!HT)return;HT=null;canvas.style.cursor=''}
function htLoops(){const out=[];for(const o of doc.objects){if(o.type!=='Linea'||!o.vis)continue;const LO=LAY(o.p.layer);if(LO&&LO.vis===false)continue;const r=RT[o.id];if(!r||r.error||!r.path||!r.path.closed)continue;const L=lineaOf(r).pts;out.push({id:o.id,L,a:Math.abs(C.loopArea(L))})}return out}
// contorno más chico que contiene x y sus huecos directos
function htFind(x){const all=htLoops(),cont=all.filter(c=>C.inLoop(x,c.L)).sort((a,b)=>a.a-b.a),B=cont[0];if(!B)return null;
 const inside=all.filter(c=>c.id!==B.id&&c.a<B.a&&c.L.every(q=>C.inLoop(q,B.L))&&!C.inLoop(x,c.L)),holes=inside.filter(c=>!inside.some(d=>d!==c&&d.a>c.a&&c.L.every(q=>C.inLoop(q,d.L))));return {B,holes}}
let HTPAT='diag';
function htMake(x){const F=htFind(x);if(!F)return say('Ahí no hay ninguna línea cerrada alrededor');const sp=Math.sqrt(F.B.a)/25,p=Math.pow(10,Math.floor(Math.log10(sp||1))),esc=Math.max(p,Math.round(sp/p)*p),L=byId(F.B.id);
 const o=add('Hatch',{lin:F.B.id,huecos:F.holes.map(h=>h.id).join(', '),patron:HTPAT,esc,layer:L?L.p.layer:CURLAY});const r=RT[o.id];
 if(r&&r.error)say('No se pudo sombrear: '+r.error);else say(`Sombreado${F.holes.length?' con '+F.holes.length+' hueco'+(F.holes.length>1?'s':''):''} · patrón y separación en Propiedades · tocá otro contorno o Esc`);return o.id}
function e2Pt(e){const {ray}=rayAt(e),h=new THREE.Vector3();return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),0),h)?[h.x,h.y]:null}
// ---- bloques ----
const BLOCKABLE=new Set(['Linea','Texto','Dim','Hatch','Insert','Zona']);
function blkMake(){const S=sel.map(byId).filter(o=>o&&BLOCKABLE.has(o.type)&&RT[o.id]&&!RT[o.id].error);if(!S.length)return say('Seleccioná líneas, textos, cotas o sombreados y volvé a elegir Crear bloque');
 let x0=Infinity,y0=Infinity;for(const o of S){const r=o.type==='Hatch'&&RT[o.p.lin]&&RT[o.p.lin].path?RT[o.p.lin]:RT[o.id];if(r.path){for(const q of lineaOf(r).pts){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1])}continue}const L=objSegs(r).L;for(let i=0;i<L.length;i+=2){x0=Math.min(x0,L[i]);y0=Math.min(y0,L[i+1])}}if(!isFinite(x0)){x0=0;y0=0}
 const ids=S.map(o=>o.id),nm=blkName();let B,I;mut(()=>{B=add('Block',{nombre:nm,bx:+fmtN(x0),by:+fmtN(y0),miembros:ids.join(', ')},nm,ids);I=add('Insert',{bloque:B.id,px:+fmtN(x0),py:+fmtN(y0),layer:CURLAY},nm+' 1')});
 const r=RT[B.id];if(r&&r.error)say('No se pudo crear el bloque: '+r.error);else say(`Bloque «${nm}» con ${ids.length} elemento${ids.length>1?'s':''} · Insertar bloque pone más copias; Editar bloque cambia todas`);return {bloque:B.id,inserto:I.id}}
function blkName(){const used=new Set(doc.objects.filter(o=>o.type==='Block').map(o=>o.p.nombre));let i=1;while(used.has('Bloque '+i))i++;return 'Bloque '+i}
function blkOfSel(){for(const id of sel){const o=byId(id);if(!o)continue;if(o.type==='Block')return o;if(o.type==='Insert')return byId(o.p.bloque)}return null}
function biStart(){const B=blkOfSel();if(!B)return say('Seleccioná un bloque (o una copia) y volvé a elegir Insertar bloque');if(DRAW)drawFinish(false);if(XF)xfEnd(false);htStop();BI={id:B.id};canvas.style.cursor='crosshair';say(`Insertar «${B.p.nombre}»: tocá dónde va cada copia (con referencias) · Esc termina`)}
function biStop(){if(!BI)return;BI=null;canvas.style.cursor=''}
function biPlace(p,z){const B=byId(BI.id);if(!B)return biStop();const n=doc.objects.filter(o=>o.type==='Insert'&&o.p.bloque===B.id).length+1;let I;mut(()=>{I=add('Insert',{bloque:B.id,px:+fmtN(p[0]),py:+fmtN(p[1]),pz:+fmtN(z||0),layer:CURLAY},B.p.nombre+' '+n)});say(`Copia ${n} de «${B.p.nombre}» · tocá otro lugar o Esc`);return I.id}
function beToggle(){if(BE){const B=byId(BE.id);mut(()=>{for(const id of BE.ids){const o=byId(id);if(o)o.vis=false}sel=sel.filter(id=>!BE.ids.includes(id))});const n=doc.objects.filter(o=>o.type==='Insert'&&o.p.bloque===BE.id).length;BE=null;return say(`Bloque «${B?B.p.nombre:''}» guardado: ${n} copia${n===1?'':'s'} actualizada${n===1?'':'s'}`)}
 const B=blkOfSel();if(!B)return say('Seleccioná una copia del bloque y volvé a elegir Editar bloque');const ids=String(B.p.miembros||'').split(/[,;\s]+/).filter(Boolean).filter(id=>byId(id));BE={id:B.id,ids};
 mut(()=>{for(const id of ids)byId(id).vis=true;sel=ids.slice()});say(`Editando «${B.p.nombre}»: cambiá su contenido (está seleccionado) y volvé a elegir Editar bloque para terminar`)}
canvas.addEventListener('pointerdown',e=>{if((!HT&&!BI)||e.button!==0)return;e.preventDefault();e.stopPropagation();
 if(HT){const x=e2Pt(e);if(x)htMake(x);return}const r=pickPt(e,{});if(r)biPlace(r.p,r.z)},true);
window.addEventListener('keydown',e=>{if(e.key!=='Escape'||(!HT&&!BI))return;const tg=e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]');if(tg)return;e.preventDefault();htStop();biStop();say('Listo')},true);
Object.assign(App,{_hatch:{segs:id=>RT[id]&&RT[id].ann?RT[id].ann.L.map(l=>[l.p[0],l.p[1],l.p[3],l.p[4]]):null,rellenos:id=>RT[id]&&RT[id].ann?RT[id].ann.F.map(f=>(f.H||[]).length):null,abrir:htStart,cerrar:htStop,activo:()=>!!HT,en:(x,y)=>htMake([+x,+y]),patron:v=>(HTPAT=v)},
 _bloque:{crear:blkMake,insertar:biStart,poner:(x,y)=>BI?biPlace([+x,+y],0):null,cerrar:biStop,editar:beToggle,editando:()=>BE&&BE.id}});
