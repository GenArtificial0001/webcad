/* ======= Empujar / Tirar (Q), como SketchUp y Fusion 360 =======
   Con el modo activo, la cara bajo el mouse se ilumina. Arrastrarla (o clic, mover y clic) cambia la medida que la controla:
   alto, largo, ancho, radio, longitud del Pad o un lado del contorno de un Volumen. Se puede escribir la medida exacta y Enter.
   Adentro de una línea cerrada, tirar crea un sólido (Volumen) unido a la línea. Esc cancela; Esc o Q de nuevo salen del modo. */
let PPH=null;
function ppStart(){if(PP)return;if(DRAW)drawFinish(false);if(XF)xfEnd&&xfEnd(false);PP={drag:null,hov:null};const b=$('bPP');if(b)b.classList.add('on');canvas.style.cursor='crosshair';
 say('Empujar / Tirar: arrastrá una cara para cambiar su medida, o tirá desde adentro de una línea cerrada. Podés escribir la medida y Enter. Esc o Q para salir')}
function ppStop(){if(!PP)return;if(PP.drag)ppCancel();PP=null;ppHL(null);const b=$('bPP');if(b)b.classList.remove('on');canvas.style.cursor='';$('dtip').hidden=true;controls.enabled=true}
function ppToggle(){PP?ppStop():ppStart()}
const r3v=v=>Math.round(v*1000)/1000;
// cara o contorno bajo el mouse
function ppHit(e){const {ray}=rayAt(e),hs=ray.intersectObjects(pickables(),false);
 for(const h of hs){const id=h.object.userData&&h.object.userData.id,o=id&&byId(id);if(!o||!h.face||isLocked(o)||TYPES[o.type].kind!=='solid')continue;
  let M=h.object.matrixWorld;if(h.object.isInstancedMesh&&h.instanceId!=null){const I=new THREE.Matrix4();h.object.getMatrixAt(h.instanceId,I);M=M.clone().multiply(I)}const n=h.face.normal.clone().transformDirection(M);return {id,o,n:[n.x,n.y,n.z],p:[h.point.x,h.point.y,h.point.z]}}
 // adentro de una línea cerrada: tirar crea un sólido
 for(const o of doc.objects){if(o.type!=='Linea'||!o.vis||isLocked(o))continue;const P=linePath(o.id);if(!P||!P.closed&&!(P.pts.length>3&&Math.hypot(P.pts[0][0]-P.pts[P.pts.length-1][0],P.pts[0][1]-P.pts[P.pts.length-1][1])<=JTOL))continue;
  const q=new THREE.Vector3();if(!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),-P.z),q))continue;if(ppInside(P.pts,q.x,q.y))return {id:o.id,o,n:[0,0,1],p:[q.x,q.y,P.z],line:true}}
 return null}
function ppInside(P,x,y){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
// qué cambia esa cara
function ppPlanFor(H){if(H.line)return {label:'Altura',line:true,f:d=>({h:d})};const o=H.o,r=RT[o.id];if(!r||!r.rp)return null;const p=r.rp,ex={};
 if(o.type==='Volumen'){const P=linePath(p.lin);if(!P)return null;ex.pts=P.pts;ex.z=P.z}
 if(o.type==='Pad'){try{const s=sketchOf(RT[p.sketch]),e=s.M.elements;ex.skN=[e[8],e[9],e[10]];ex.skO=[e[12],e[13],e[14]]}catch{return null}}
 const pl=C.ppPlan(o.type,p,H.n,H.p,ex);if(!pl)return null;
 // claves que son fórmulas no se tocan
 const keys=Object.keys(pl.f(1)).filter(k=>!k.startsWith('_')),fx=keys.filter(k=>typeof o.p[k]==='string'&&o.p[k].startsWith('='));if(fx.length)return {err:`${o.label}: ${fx.join(', ')} ${fx.length>1?'son fórmulas':'es una fórmula'}; cambiala en Propiedades`};
 return pl}
// resaltado de la cara (todas las caras coplanares del sólido) o del contorno
function ppHL(H){if(PPH){scene.remove(PPH);dispose(PPH);PPH=null}if(!H||!THREE)return;const P=[];
 if(H.line){const L=linePath(H.id);let t=[];try{t=THREE.ShapeUtils.triangulateShape(L.pts.map(q=>new THREE.Vector2(q[0],q[1])),[])}catch{}for(const tr of t)for(const k of tr)P.push(L.pts[k][0],L.pts[k][1],L.z+.5)}
 else{const r=RT[H.id];if(!r||!r.polys||C.isCompact(r.polys))return;const n=H.n,c=n[0]*H.p[0]+n[1]*H.p[1]+n[2]*H.p[2],b=C.bbox(r.polys),tol=Math.max(1e-3,Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])*1e-5);
  for(const p of r.polys){if(p.n[0]*n[0]+p.n[1]*n[1]+p.n[2]*n[2]<.999)continue;const a=p.v[0];if(Math.abs(n[0]*a[0]+n[1]*a[1]+n[2]*a[2]-c)>tol)continue;for(let i=1;i<p.v.length-1;i++)P.push(...a,...p.v[i],...p.v[i+1])}}
 if(!P.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
 PPH=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));PPH.renderOrder=5;PPH.userData.nopick=true;scene.add(PPH)}
// distancia a lo largo de la normal: punto más cercano entre el rayo del mouse y la recta de la normal; de frente, por el movimiento vertical
function ppDist(D,e){const {ray}=rayAt(e),O=ray.ray.origin,v=ray.ray.direction,n=new THREE.Vector3(...D.n),P0=new THREE.Vector3(...D.p),w0=P0.clone().sub(O),b=n.dot(v),den=1-b*b;
 const r=canvas.getBoundingClientRect(),dc=camera.position.distanceTo(P0),wpp=camera.isOrthographicCamera?(camera.top-camera.bottom)/(camera.zoom||1)/r.height:2*dc*Math.tan((camera.fov||40)*Math.PI/360)/r.height;
 let d=den<.03?(D.y0-e.clientY)*wpp:(b*v.dot(w0)-n.dot(w0))/den;const st=Math.pow(10,Math.floor(Math.log10(Math.max(wpp*2,1e-3))));return {d:Math.round(d/st)*st,wpp}}
// vista previa: aplica sin guardar en deshacer; al confirmar se restaura y se aplica dentro de mut (un solo paso de deshacer)
function ppSet(D,d,commit){const ch=D.plan.f(d),line=D.o.type==='Volumen'?byId(RT[D.o.id].rp.lin):null;
 const apply=()=>{for(const [k,v] of Object.entries(ch)){if(k==='_pts'&&line)line.p.pts=ptsStr(v);else if(k==='_z'&&line)line.p.z=r3v(v);else D.o.p[k]=typeof v==='number'?r3v(v):v}};
 ppRestore(D);if(commit){mut(apply)}else{apply();recompute()}}
function ppSave(D){const line=D.o.type==='Volumen'&&RT[D.o.id]?byId(RT[D.o.id].rp.lin):null;D.orig={p:{...D.o.p},lp:line?{...line.p}:null,line}}
function ppRestore(D){if(!D.orig)return;Object.assign(D.o.p,D.orig.p);if(D.orig.line)Object.assign(D.orig.line.p,D.orig.lp)}
function ppCancel(){const D=PP&&PP.drag;if(!D)return;PP.drag=null;if(!D.line){ppRestore(D);recompute()}else ppLineGhost(null);controls.enabled=true;$('dtip').hidden=true;say('Cambio cancelado')}
function ppTip(D,e){const tp=$('dtip'),r=canvas.getBoundingClientRect();tp.textContent=`${D.plan.label}: ${D.typed?D.typed+' (Enter)':fmt(D.base+D.d,D.base+D.d<10?1:0)+' mm'} · ${D.d>=0?'+':''}${fmt(D.d,Math.abs(D.d)<10?1:0)}`;tp.style.left=(e.clientX-r.left+16)+'px';tp.style.top=(e.clientY-r.top+16)+'px';tp.hidden=false}
function ppBase(D){if(D.line)return 0;const ch=D.plan.f(0),k=Object.keys(ch).find(k=>!k.startsWith('_')&&!/^p[xyz]$/.test(k));return k?+ch[k]:0}
// contorno que se levanta: un sólido fantasma hasta confirmar
function ppLineGhost(D){if(PPH&&!D){ppHL(null)}if(!D)return;const L=linePath(D.id);if(!L)return;const h=D.d;if(PPH){scene.remove(PPH);dispose(PPH);PPH=null}if(Math.abs(h)<1e-6)return;
 const pr=[];let t=[];try{t=THREE.ShapeUtils.triangulateShape(L.pts.map(q=>new THREE.Vector2(q[0],q[1])),[])}catch{}for(const z of [L.z,L.z+h])for(const tr of t)for(const k of tr)pr.push(L.pts[k][0],L.pts[k][1],z);
 for(let i=0;i<L.pts.length;i++){const a=L.pts[i],b=L.pts[(i+1)%L.pts.length];pr.push(a[0],a[1],L.z,b[0],b[1],L.z,b[0],b[1],L.z+h,a[0],a[1],L.z,b[0],b[1],L.z+h,a[0],a[1],L.z+h)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pr,3));PPH=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false}));PPH.userData.nopick=true;scene.add(PPH)}
function ppCommit(D,d){PP.drag=null;PP.hk='';controls.enabled=true;$('dtip').hidden=true;if(!isFinite(d)||Math.abs(d)<1e-9){if(!D.line){ppRestore(D);recompute()}else ppLineGhost(null);return say('Sin cambios')}
 if(D.line){ppLineGhost(null);const L=byId(D.id),T=TYPES.Volumen,p={};for(const x of T.P)p[x.k]=x.d;Object.assign(p,{lin:D.id,h:r3v(Math.abs(d)),pz:d<0?r3v(d):0,layer:L.p.layer||'0'});
  mut(()=>{const o={id:uniq('Volumen'),type:'Volumen',label:uniq('Volumen'),vis:true,p};doc.objects.push(o);L.vis=false;sel=[o.id]});say(`Sólido de ${fmt(Math.abs(d),0)} mm creado desde la línea (queda unido: si movés sus vértices, se actualiza)`);return}
 ppSet(D,d,true);say(`${D.plan.label}: ${fmt(D.base+d,D.base+d<10?1:0)} mm (${d>=0?'+':''}${fmt(d,Math.abs(d)<10?1:0)})`)}
let ppRaf=0,ppEv=null;
function ppMove(e){if(!PP)return;const D=PP.drag;
 if(!D){if(e.buttons)return;ppEv=e;if(ppRaf)return;ppRaf=requestAnimationFrame(()=>{ppRaf=0;if(!PP||PP.drag)return;const H=ppHit(ppEv);const k=H?H.id+'|'+H.n.map(v=>v.toFixed(3)).join()+(H.line?'L':''):'';if(k!==PP.hk){PP.hk=k;PP.hov=H;ppHL(H)}canvas.style.cursor=H?'pointer':'crosshair'});return}
 if(D.typed)return;const r=ppDist(D,e);if(!D.moved&&Math.hypot(e.clientX-D.x0,e.clientY-D.y0)>4)D.moved=true;if(!D.moved)return;if(r.d===D.d)return ppTip(D,e);D.d=r.d;ppEv=e;
 if(ppRaf)return;ppRaf=requestAnimationFrame(()=>{ppRaf=0;const D2=PP&&PP.drag;if(!D2)return;if(D2.line)ppLineGhost(D2);else ppSet(D2,D2.d,false);ppTip(D2,ppEv)})}
window.addEventListener('pointerdown',e=>{if(!PP||e.target!==canvas||e.button!==0||!e.isPrimary)return;const D=PP.drag;
 if(D){e.stopPropagation();e.preventDefault();ppCommit(D,D.d);return}// segundo clic: confirma
 const H=ppHit(e);if(!H)return;const pl=ppPlanFor(H);e.stopPropagation();e.preventDefault();
 if(!pl)return say(H.o?`${H.o.label}: esa cara no tiene una medida directa. Usá Escalar (E) o sus Propiedades`:'');if(pl.err)return say(pl.err);
 const D2={id:H.id,o:H.o,n:H.n,p:H.p,line:!!H.line,plan:pl,d:0,typed:'',x0:e.clientX,y0:e.clientY,moved:false,down:true};D2.base=ppBase(D2);if(!D2.line)ppSave(D2);PP.drag=D2;controls.enabled=false;ppHL(null);
 if(D2.line)say('Tirá hacia arriba para levantar el contorno · escribí la altura y Enter');ppTip(D2,e)},true);
window.addEventListener('pointermove',ppMove,true);
window.addEventListener('pointerup',e=>{const D=PP&&PP.drag;if(!D||!D.down)return;D.down=false;e.stopPropagation();if(D.moved)ppCommit(D,D.d);else say(`${D.plan.label}: mové el mouse y hacé clic, o escribí la medida y Enter`)},true);
document.addEventListener('keydown',e=>{if(!PP)return;const tg=e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]');if(tg)return;const D=PP.drag,k=e.key;
 if(k==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(D)ppCancel();else{ppStop();say('Empujar / Tirar desactivado')}return}
 if(!D){if(String(k).toLowerCase()==='q'&&!(e.ctrlKey||e.metaKey||e.altKey)){e.preventDefault();e.stopImmediatePropagation();ppStop();say('Empujar / Tirar desactivado')}return}
 if(/^[0-9.,\-]$/.test(k)){e.preventDefault();e.stopImmediatePropagation();D.typed+=k===','?'.':k;ppTip(D,{clientX:D.x0,clientY:D.y0});return}
 if(k==='Backspace'){e.preventDefault();e.stopImmediatePropagation();D.typed=D.typed.slice(0,-1);ppTip(D,{clientX:D.x0,clientY:D.y0});return}
 if(k==='Enter'){e.preventDefault();e.stopImmediatePropagation();if(D.typed){const v=parseFloat(D.typed);if(!isFinite(v))return say('Medida inválida');
   // se escribe la medida final (alto 30) en caras con medida; en un contorno, la altura del sólido
   ppCommit(D,D.line?v:v-D.base)}else ppCommit(D,D.d)}},true);
document.addEventListener('keydown',e=>{if(PP||DRAW||XF||XDRAG||GRIP||SK.o||$('modal').classList.contains('on'))return;const tg=e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]');if(tg)return;
 if(String(e.key).toLowerCase()==='q'&&!(e.ctrlKey||e.metaKey||e.altKey)){e.preventDefault();ppStart()}});
// Pad sin sketch, con un sólido o una línea cerrada seleccionados: es Empujar / Tirar
function padOrPull(){const sk=selOf('sketch')[0];if(sk)return false;const s=sel.map(byId).filter(Boolean);if(!s.length)return false;
 if(s.some(o=>TYPES[o.type].kind==='solid'||o.type==='Linea')){ppStart();say('Pad necesita un Sketch; para cambiar la altura de esta pieza usá Empujar / Tirar: arrastrá su cara de arriba (o escribí la medida y Enter)');return true}return false}

App.empujar=(id,cara,d)=>{// cara: 'arriba','abajo','x+','x-','y+','y-' en el mundo; para pruebas y la consola
 const o=byId(id),r=RT[id];if(!o||!r)throw new Error('No existe '+id);const N={arriba:[0,0,1],abajo:[0,0,-1],'x+':[1,0,0],'x-':[-1,0,0],'y+':[0,1,0],'y-':[0,-1,0]}[cara];if(!N)throw new Error('Cara: arriba, abajo, x+, x-, y+ o y-');
 if(o.type==='Linea'){const D={id,line:true,plan:{label:'Altura'},d},keep=PP;PP=keep||{drag:null};PP.drag=D;ppCommit(D,d);if(!keep)PP=null;return sel[0]}
 let b=C.bbox(r.polys);if(o.type==='Volumen'&&r.rp&&!(+r.rp.rx||+r.rp.ry||+r.rp.rz)){const P=linePath(r.rp.lin),X=P.pts.map(q=>q[0]+(+r.rp.px||0)),Y=P.pts.map(q=>q[1]+(+r.rp.py||0)),z=P.z+(+r.rp.pz||0);b=[Math.min(...X),Math.min(...Y),z,Math.max(...X),Math.max(...Y),z+(+r.rp.h)]}// sin depender de la malla
 const c=[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2],h=N.map((v,i)=>v>0?b[i+3]:v<0?b[i]:c[i]);const H={id,o,n:N,p:h},pl=ppPlanFor(H);if(!pl||pl.err)throw new Error(pl?pl.err:'Esa cara no tiene una medida directa');
 const D={...H,plan:pl,d:0,typed:''};D.base=ppBase(D);ppSave(D);const keep=PP;PP=keep||{drag:null};PP.drag=D;ppCommit(D,d);if(!keep)PP=null;return id};
App.accion=k=>act(k);// ejecuta un comando del menú por su clave, como un clic
App._pp={resaltado:()=>PPH?PPH.geometry.attributes.position.count:0,mirar:id=>look3D([id]),start:ppStart,stop:ppStop,activo:()=>!!PP,inside:ppInside};
