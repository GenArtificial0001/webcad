/* ======= Redondeo y chaflán de aristas, vaciado y barrido (como Fillet, Chamfer, Shell y Sweep de Fusion 360 / FreeCAD) =======
   Redondear (F) / Achaflanar: la arista más cercana al mouse se ilumina; clic la agrega o la quita; se escribe el radio
   (o la distancia) y Enter o Listo. Vaciar: tocar la cara que queda abierta (Enter: cerrado). Barrido: Sketch + Línea.
   Todo queda paramétrico: las aristas se guardan por su punto medio y la operación se rehace si cambia la pieza base. */
let ED=null,EDG=null;
const r3e=v=>Math.round(v*1000)/1000;
function edBar(){let b=$('edbar');if(!b||!b.isConnected){b=document.createElement('div');b.id='edbar';b.setAttribute('role','toolbar');
  b.style.cssText='position:absolute;left:50%;bottom:18px;transform:translateX(-50%);z-index:6;display:flex;gap:6px;align-items:center;background:#141a2b;color:#fff;border:1px solid #3a4a78;border-radius:12px;padding:6px 8px;box-shadow:0 6px 20px rgba(0,0,0,.35);font:500 13px Inter,sans-serif';cv.appendChild(b);
  b.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-e]');if(!t)return;t.dataset.e==='ok'?edFinish():edStop(true)});
  b.addEventListener('input',e=>{if(ED&&e.target.id==='edR'){ED.r=e.target.value;ED.touched=true}});
  b.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();edFinish()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();edStop(true)}})}
 return b}
function edBarShow(){const b=edBar(),D=ED;if(!D){b.style.display='none';return}const v=D.r;b.style.display='flex';
 b.innerHTML=`<b style="margin-right:4px">${D.kind==='chamfer'?'Chaflán':'Redondeo'}</b><span id="edN" style="opacity:.85">${D.E.length} arista${D.E.length===1?'':'s'}</span><label style="display:flex;gap:4px;align-items:center">${D.kind==='chamfer'?'Distancia':'Radio'} <input id="edR" inputmode="decimal" aria-label="Medida" style="width:64px;color:#111;background:#fff;border:1px solid #3a4a78;border-radius:6px;padding:3px 6px;font:500 13px Inter,sans-serif" value="${esc(String(v))}"></label><button type="button" class="btn" data-e="ok">Listo</button><button type="button" class="btn" style="background:transparent;border:1px solid #3a4a78;color:#cfd6ea" data-e="no">Cancelar</button>`}
function edStart(kind){if(!THREE)return say('El motor 3D no está disponible');if(DRAW)drawFinish(false);if(XF)xfEnd(false);if(PP)ppStop();if(GZ)gzStop(true);if(SKF)skfStop();shStop();edStop();
 if(is2D)setMode(false);const s=selOf('solid')[0];ED={kind,id:s?s.id:null,E:[],hov:null,r:s?edDefault(s.id):5};canvas.style.cursor='crosshair';edBarShow();
 say(`${kind==='chamfer'?'Achaflanar':'Redondear'}: tocá las aristas (se iluminan), escribí ${kind==='chamfer'?'la distancia':'el radio'} y Enter · Esc cancela`)}
function edDefault(id){const r=RT[id];if(!r||!r.polys)return 5;const b=C.bbox(r.polys),m=Math.min(b[3]-b[0],b[4]-b[1],b[5]-b[2]),v=m*.1,p=Math.pow(10,Math.floor(Math.log10(v||1)));return Math.max(p,Math.round(v/p)*p)}
function edStop(cancel){if(!ED)return;ED=null;edDraw();edBarShow();canvas.style.cursor='';if(cancel)say('Cancelado')}
function edCands(id){const r=RT[id];return r&&r.polys?snap3Cands(r.polys):null}
// arista más cercana al mouse, en píxeles
function edNear(e){const rc=canvas.getBoundingClientRect(),mx=e.clientX-rc.left,my=e.clientY-rc.top;let id=ED.id;if(!id||!ED.E.length){const H=ppHit(e);if(H&&!H.line)id=H.id}if(!id)return null;
 const K=edCands(id);if(!K)return null;const V=new THREE.Vector3();let best=null;
 for(const ed of K.e){if(ed.f.length!==2)continue;const a=toScr(V.set(...ed.a),rc),b=toScr(V.set(...ed.b),rc),dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy,t=L2?Math.max(0,Math.min(1,((mx-a[0])*dx+(my-a[1])*dy)/L2)):0,d=Math.hypot(a[0]+dx*t-mx,a[1]+dy*t-my);
  if(d<=10&&(!best||d<best.d))best={d,id,a:ed.a,b:ed.b,m:ed.a.map((v,k)=>r3e((v+ed.b[k])/2))}}
 return best}
function edDraw(){if(EDG){scene.remove(EDG);EDG.traverse(o=>o.geometry&&o.geometry.dispose());EDG=null}if(!ED||!THREE)return;EDG=new THREE.Group();
 const line=(L,c)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(L.flatMap(e=>[...e.a,...e.b]),3));const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:c,depthTest:false,transparent:true,linewidth:3}));l.renderOrder=30;EDG.add(l)};
 if(ED.E.length)line(ED.E,0xff8c1a);if(ED.hov&&!ED.E.some(x=>x.m.join()===ED.hov.m.join()))line([ED.hov],0xffd23f);scene.add(EDG);render()}
function edToggle(h){const D=ED;if(D.id&&h.id!==D.id&&D.E.length)return say('Elegí aristas de una sola pieza');D.id=h.id;if(!D.E.length&&!D.touched)D.r=edDefault(h.id);
 const k=D.E.findIndex(x=>x.m.join()===h.m.join());k>=0?D.E.splice(k,1):D.E.push(h);edBarShow();edDraw()}
function edFinish(){const D=ED;if(!D)return null;if(!D.E.length){say('Tocá al menos una arista');return null}const v=parseFloat(String(D.r).replace(',','.'));if(!(v>0)){say((D.kind==='chamfer'?'La distancia':'El radio')+' tiene que ser mayor que 0');return null}
 const T=D.kind==='chamfer'?'Chamfer3D':'Fillet3D',id=D.id,o=add(T,{base:id,r:v,aristas:D.E.map(x=>x.m.join(',')).join('; ')},null,[id]);edStop();const r=RT[o.id];
 if(r&&r.error)say('No se pudo: '+r.error);else say(`${D.kind==='chamfer'?'Chaflán':'Redondeo'} de ${fmt(v,0)} mm en ${D.E.length} arista${D.E.length===1?'':'s'} · se edita en Propiedades`);return o.id}
canvas.addEventListener('pointermove',e=>{if(!ED)return;const h=edNear(e);const k=h&&h.m.join();if(k!==(ED.hov&&ED.hov.m.join())){ED.hov=h;edDraw()}},true);
canvas.addEventListener('pointerdown',e=>{if(!ED||e.button!==0)return;const h=edNear(e);if(!h)return;e.preventDefault();e.stopPropagation();edToggle(h)},true);
// ---- vaciado: tocar la cara abierta ----
let SHM=null;
function shStart(){if(!THREE)return say('El motor 3D no está disponible');if(DRAW)drawFinish(false);if(XF)xfEnd(false);if(PP)ppStop();if(GZ)gzStop(true);if(SKF)skfStop();if(ED)edStop();if(is2D)setMode(false);
 SHM={id:(selOf('solid')[0]||{}).id||null};canvas.style.cursor='crosshair';say('Vaciar: tocá la cara que queda abierta · Enter para dejarla cerrada · Esc cancela')}
function shStop(){if(!SHM)return;SHM=null;ppHL(null);canvas.style.cursor=''}
function shMake(id,ab){const r=RT[id],b=r&&r.polys?C.bbox(r.polys):null,m=b?Math.min(b[3]-b[0],b[4]-b[1],b[5]-b[2]):20,t0=m*.08,p=Math.pow(10,Math.floor(Math.log10(t0||1))),t=Math.max(p,Math.round(t0/p)*p);
 const o=add('Shell',{base:id,t,abierta:ab},null,[id]);const rr=RT[o.id];if(rr&&rr.error)say('No se pudo vaciar: '+rr.error);else say(`Vaciado con paredes de ${fmt(t,0)} mm${ab?', abierto en '+ab.toUpperCase():', cerrado'} · el espesor se cambia en Propiedades`);return o.id}
function shAxis(n){let best=null;for(const [k,d] of Object.entries(SHELL_DIR)){const v=d[0]*n[0]+d[1]*n[1]+d[2]*n[2];if(!best||v>best.v)best={k,v}}return best.k}
canvas.addEventListener('pointermove',e=>{if(!SHM)return;const H=ppHit(e);ppHL(H&&!H.line&&(!SHM.id||H.id===SHM.id)?H:null)},true);
canvas.addEventListener('pointerdown',e=>{if(!SHM||e.button!==0)return;const H=ppHit(e);if(!H||H.line||(SHM.id&&H.id!==SHM.id))return say('Tocá una cara de '+(SHM.id?'la pieza elegida':'una pieza'));e.preventDefault();e.stopPropagation();shStop();shMake(H.id,shAxis(H.n))},true);
window.addEventListener('keydown',e=>{const tg=e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]');
 if(SHM){if(e.key==='Escape'){shStop();say('Vaciado cancelado')}else if(e.key==='Enter'&&!tg){if(!SHM.id)return say('Primero elegí una pieza, o tocá la cara que queda abierta');const id=SHM.id;shStop();shMake(id,'')}return}
 if(ED&&!tg){if(e.key==='Escape')edStop(true);else if(e.key==='Enter')edFinish()}});
// ---- barrido ----
function sweepCmd(){const s=selOf('sketch')[0],l=sel.map(byId).find(o=>o&&o.type==='Linea');if(!s||!l)return say('Seleccioná un Sketch (el perfil) y una Línea (el recorrido) y volvé a elegir Barrido');
 const o=add('Sweep',{sketch:s.id,path:l.id},null,[s.id]);const r=RT[o.id];if(r&&r.error)say('No se pudo: '+r.error);else say('Barrido creado: el perfil recorre la línea · se edita en Propiedades');return o.id}
Object.assign(App,{_aristas:{abrir:edStart,cerrar:()=>edStop(true),estado:()=>ED&&{kind:ED.kind,id:ED.id,n:ED.E.length,hov:ED.hov&&ED.hov.m},terminar:edFinish,radio:v=>{if(ED){ED.r=v;ED.touched=true;edBarShow()}},
 // para pruebas: elegir una arista por su punto medio
 tocar:m=>{const K=edCands(ED.id),e=K&&K.e.find(x=>x.a.every((v,k)=>Math.abs((v+x.b[k])/2-m[k])<1e-6));if(!e)return false;edToggle({id:ED.id,a:e.a,b:e.b,m:m.map(r3e)});return true}},
 _vaciar:{abrir:shStart,activo:()=>!!SHM,crear:shMake},barrido:sweepCmd});
