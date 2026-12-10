/* ======= Modificar en 2D, como AutoCAD: Desfase, Recortar, Alargar y Empalme =======
   Trabajan sobre las líneas de WebCAD (polilíneas con tramos rectos y arcos). Quedan activos hasta Esc,
   para hacer varios seguidos. Los bordes que cortan o limitan son todas las demás líneas y dibujos visibles
   (no los planos importados, que pueden tener millones de trazos). */
let E2=null,E2G=null;
// modos que eligen con un clic (Sketch sobre cara, aristas, vaciado, modificar 2D): la selección y el arrastre no compiten con ellos
function pickModes(){return !!(E2||ED||SHM||SKF||HT||BI||DA)}
const E2N={offset:'Desfase',trim:'Recortar',extend:'Alargar',fillet:'Empalme',chamfer:'Chaflán'};let E2D={offset:100,fillet:100,chamfer:100};
function e2Bar(){let b=$('e2bar');if(!b||!b.isConnected){b=document.createElement('div');b.id='e2bar';b.setAttribute('role','toolbar');
  b.style.cssText='position:absolute;left:50%;bottom:18px;transform:translateX(-50%);z-index:6;display:flex;gap:6px;align-items:center;background:#141a2b;color:#fff;border:1px solid #3a4a78;border-radius:12px;padding:6px 8px;box-shadow:0 6px 20px rgba(0,0,0,.35);font:500 13px Inter,sans-serif';cv.appendChild(b);
  b.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-e2]');if(t)e2Stop(true)});
  b.addEventListener('input',e=>{if(E2&&e.target.id==='e2V'){const v=parseFloat(String(e.target.value).replace(',','.'));if(v>=0)E2D[E2.op]=v}});
  b.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();e2Stop(true)}else if(e.key==='Enter'){e.preventDefault();e.target.blur&&e.target.blur()}})}
 return b}
function e2BarShow(){const b=e2Bar(),D=E2;if(!D){b.style.display='none';return}b.style.display='flex';const lab=D.op==='offset'||D.op==='chamfer'?'Distancia':D.op==='fillet'?'Radio':'';
 b.innerHTML=`<b style="margin-right:4px">${E2N[D.op]}</b>${lab?`<label style="display:flex;gap:4px;align-items:center">${lab} <input id="e2V" inputmode="decimal" aria-label="${lab}" style="width:72px;color:#111;background:#fff;border:1px solid #3a4a78;border-radius:6px;padding:3px 6px;font:500 13px Inter,sans-serif" value="${esc(String(E2D[D.op]))}"></label>`:''}<span id="e2T" style="opacity:.85;max-width:340px">${esc(e2Tip())}</span><button type="button" class="btn" data-e2="fin">Listo</button>`}
function e2Tip(){const D=E2;if(!D)return '';return D.op==='offset'?(D.id?'Tocá de qué lado va la copia':'Tocá la línea a copiar'):D.op==='trim'?'Tocá el pedazo que sobra':D.op==='extend'?'Tocá cerca del extremo a alargar':D.op==='chamfer'?(D.first?'Tocá la segunda línea':'Tocá una esquina, o una línea y después la otra'):(D.first?'Tocá la segunda línea':'Tocá una esquina, o una línea y después la otra')}
function e2Start(op){if(!THREE)return say('El motor 3D no está disponible');if(DRAW)drawFinish(false);if(XF)xfEnd(false);if(PP)ppStop();if(GZ)gzStop(true);if(ED)edStop();if(SHM)shStop();if(SKF)skfStop();e2Stop();if(!is2D)setMode(true);
 const s=sel.map(byId).find(o=>o&&o.type==='Linea'&&!isLocked(o));E2={op,id:op==='offset'&&s?s.id:null,hov:null,first:null};canvas.style.cursor='crosshair';e2BarShow();e2Draw();
 say(`${E2N[op]}: ${e2Tip().toLowerCase()} · Esc termina`)}
function e2Stop(msg){if(!E2)return;E2=null;e2Draw();e2BarShow();canvas.style.cursor='';if(msg)say('Listo')}
const e2Num=b=>b.map(bnum).join('; ');
function e2Path(o){const P=linePath(o.id);return P?{P:P.pts.map(q=>q.slice()),B:(P.bul||[]).slice(),closed:P.closed,z:P.z}:null}
// la línea más cercana al cursor (en píxeles) y la posición sobre ella
function e2Pick(e,only){const {ray,px}=rayAt(e),h=new THREE.Vector3();if(!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),0),h))return null;const x=[h.x,h.y],tol=px*10;let best=null;
 for(const o of doc.objects){if(o.type!=='Linea'||!o.vis||isLocked(o)||(only&&o.id!==only))continue;const LO=LAY(o.p.layer);if(LO&&LO.vis===false)continue;const W=e2Path(o);if(!W)continue;const q=C.nearestOnPath(W.P,W.B,W.closed,x);if(q&&q.d<=tol&&(!best||q.d<best.q.d))best={o,W,q}}
 return best?Object.assign(best,{x,px}):{x,px}}
// bordes: segmentos de todo lo visible menos la línea `skip`
function e2Cutters(skip){const S=[];for(const o of doc.objects){if(o.id===skip||!o.vis)continue;const r=RT[o.id];if(!r||r.error||r.dxf||!r.ann)continue;const LO=LAY(o.p.layer);if(LO&&LO.vis===false)continue;const L=objSegs(r).L;for(let i=0;i<L.length;i+=4)S.push([L[i],L[i+1],L[i+2],L[i+3]])}return S}
function e2Set(o,R){o.p.pts=ptsStr(R.P);o.p.closed=!!R.closed;o.p.arc=R.B.some(Boolean)?e2Num(R.B):''}
function e2New(o,R){const pr={pts:ptsStr(R.P),closed:!!R.closed,layer:o.p.layer,z:o.p.z||0};if(R.B.some(Boolean))pr.arc=e2Num(R.B);return add('Linea',pr)}
function e2Draw(){if(E2G){scene.remove(E2G);E2G.traverse(o=>o.geometry&&o.geometry.dispose());E2G=null}if(!E2||!THREE)return;const ids=[E2.id,E2.first&&E2.first.o.id,E2.hov].filter(Boolean);if(!ids.length)return render();E2G=new THREE.Group();
 for(const id of ids){const o=byId(id),W=o&&e2Path(o);if(!W)continue;const T=C.bulgeTess(W.P,W.B,W.closed);if(W.closed)T.push(T[0]);const g=new THREE.BufferGeometry().setFromPoints(T.map(q=>new THREE.Vector3(q[0],q[1],(W.z||0)+.5)));
  const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:id===E2.id||(E2.first&&id===E2.first.o.id)?0xff8c1a:0xffd23f,depthTest:false,transparent:true}));l.renderOrder=30;E2G.add(l)}scene.add(E2G);render()}
function e2Click(e){const D=E2,H=e2Pick(e,D.op==='offset'&&D.id?D.id:null);
 if(D.op==='offset'){
  if(!D.id){if(!H||!H.o)return say('Tocá una línea');D.id=H.o.id;e2BarShow();e2Draw();return say('Desfase: tocá de qué lado va la copia')}
  const o=byId(D.id),W=o&&e2Path(o);if(!W){D.id=null;return}const q=C.nearestOnPath(W.P,W.B,W.closed,H.x),dir=C.segDir(W.P,W.B,W.closed,q.k,q.t),nl=[-dir[1],dir[0]],side=Math.sign((H.x[0]-q.pt[0])*nl[0]+(H.x[1]-q.pt[1])*nl[1])||1,d=E2D.offset;
  if(!(d>0))return say('La distancia tiene que ser mayor que 0');let R;try{R=C.offsetPath(W.P,W.B,W.closed,side*d)}catch(err){return say(err.message)}
  let n;mut(()=>{n=e2New(o,R)});D.id=null;e2BarShow();e2Draw();return say(`Copia a ${fmtL(d)} · tocá otra línea, o Esc`)}
 if(!H||!H.o)return say('Tocá una línea');const o=H.o,W=H.W;
 if(D.op==='trim'){const parts=C.trimPath(W.P,W.B,W.closed,{k:H.q.k,t:H.q.t},e2Cutters(o.id));if(!parts)return say('Nada corta esa línea ahí: no hay qué recortar');
  mut(()=>{if(!parts.length){doc.objects.splice(doc.objects.indexOf(o),1);sel=sel.filter(x=>x!==o.id)}else{e2Set(o,parts[0]);for(const p of parts.slice(1))e2New(o,p)}});return say(parts.length?'Recortado':'La línea quedó sin pedazos y se borró')}
 if(D.op==='extend'){if(W.closed)return say('Una línea cerrada no tiene extremos');const n=W.P.length-1,end=Math.hypot(H.x[0]-W.P[n][0],H.x[1]-W.P[n][1])<Math.hypot(H.x[0]-W.P[0][0],H.x[1]-W.P[0][1])?1:0;let R;
  try{R=C.extendPath(W.P,W.B,end,e2Cutters(o.id))}catch(err){return say(err.message)}if(!R)return say('No hay ningún borde adelante de ese extremo');mut(()=>e2Set(o,R));return say(`Alargada ${fmtL(R.d)} hasta el borde`)}
 if(D.op==='fillet'||D.op==='chamfer'){const cham=D.op==='chamfer',r=cham?E2D.chamfer:E2D.fillet;if(!(r>=0)||(cham&&!(r>0)))return say((cham?'La distancia':'El radio')+' tiene que ser mayor que 0');
  // una esquina de la misma línea (cerca del vértice) o dos líneas distintas, una después de la otra
  if(!D.first){let bi=-1,bd=Infinity;W.P.forEach((p,i)=>{if(!W.closed&&(i===0||i===W.P.length-1))return;const d=Math.hypot(p[0]-H.x[0],p[1]-H.x[1]);if(d<bd){bd=d;bi=i}});
   if(bi>=0&&bd<=H.px*14){if(!(r>0))return say('El radio tiene que ser mayor que 0');let R;try{R=cham?C.chamferCorner(W.P,W.B,W.closed,bi,r):C.filletCorner(W.P,W.B,W.closed,bi,r)}catch(err){return say(err.message)}mut(()=>e2Set(o,R));return say(cham?`Esquina achaflanada a ${fmtL(r)}`:`Esquina redondeada con radio ${fmtL(r)}`)}
   if(W.closed)return say('Tocá cerca de una esquina');D.first={o,k:H.q.k,at:H.x};e2BarShow();e2Draw();return say(`${E2N[D.op]}: tocá la segunda línea`)}
  const F=D.first;D.first=null;e2BarShow();if(F.o.id===o.id){e2Draw();return say('Tocá otra línea')}const WA=e2Path(F.o);if(!WA)return;let R;
  try{R=C.joinCorner({P:WA.P,B:WA.B,k:F.k,at:F.at},{P:W.P,B:W.B,k:H.q.k,at:H.x},r,cham?'chamfer':'fillet')}catch(err){e2Draw();return say(err.message)}
  mut(()=>{e2Set(F.o,R.A);e2Set(o,R.B);if(R.join)e2New(o,R.join)});e2Draw();return say(r>0?(cham?`Chaflán de ${fmtL(r)} entre las dos líneas`:`Empalme de radio ${fmtL(r)} entre las dos líneas`):'Las dos líneas quedan unidas en el cruce')}}
canvas.addEventListener('pointermove',e=>{if(!E2)return;const H=e2Pick(e,E2.op==='offset'&&E2.id?E2.id:null),id=H&&H.o?H.o.id:null;if(id!==E2.hov){E2.hov=id;e2Draw()}},true);
canvas.addEventListener('pointerdown',e=>{if(!E2||e.button!==0)return;e.preventDefault();e.stopPropagation();e2Click(e)},true);
window.addEventListener('keydown',e=>{if(!E2)return;const tg=e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]');if(e.key==='Escape'&&!tg){e.preventDefault();e2Stop(true)}},true);
Object.assign(App,{_e2:{abrir:e2Start,cerrar:()=>e2Stop(),estado:()=>E2&&{op:E2.op,id:E2.id,hov:E2.hov},medida:(op,v)=>{E2D[op]=+v;if(E2)e2BarShow();return E2D[op]},
 // para pruebas: el mismo clic con coordenadas de pantalla
 clic:(x,y)=>{if(!E2)return false;e2Click({clientX:x,clientY:y});return true}}});
