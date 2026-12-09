/* ===== Dibujo con el mouse: Línea y Rectángulo (Draft Wire/Rectangle de FreeCAD, LINE/RECTANG de AutoCAD) =====
   Clic en cada punto; referencias a objetos (extremo, punto medio, intersección, perpendicular);
   modo orto (F8 o Shift); entrada exacta por teclado: 6000 · @dx,dy · x,y · #x,y · largo<ángulo. */
let DLAST=null,ORTHO=false,OSNAP=true,CURLAY='0',DMOVE=null;
const DG=THREE?new THREE.Group():null;if(DG)scene.add(DG);
const SNAPN={v3:'Vértice',m3:'Punto medio de arista',c3:'Centro de cara',f3:'Sobre la cara',end:'Extremo',own:'Punto dibujado',int:'Intersección',mid:'Punto medio',per:'Perpendicular'};
const SNAPK={end:0,own:0,int:1,mid:2,per:3};
const SNAPSVG={v3:'<rect x="2" y="2" width="12" height="12"/>',m3:'<path d="M8 2L14.5 14H1.5z"/>',c3:'<circle cx="8" cy="8" r="6"/><path d="M8 5v6M5 8h6"/>',f3:'<path d="M2 5l6-3 6 3v6l-6 3-6-3z"/>',end:'<rect x="2" y="2" width="12" height="12"/>',own:'<rect x="2" y="2" width="12" height="12"/>',mid:'<path d="M8 2L14.5 14H1.5z"/>',int:'<path d="M2 2l12 12M14 2L2 14"/>',per:'<path d="M2 14h12M7 14V2M2 9h5"/>'};
const r1=v=>Math.round(v*10)/10,num=v=>String(r1(v)),angDeg=(dx,dy)=>{let a=Math.atan2(dy,dx)*180/Math.PI;if(a<0)a+=360;return a};
const orthoPt=(a,p)=>Math.abs(p[0]-a[0])>=Math.abs(p[1]-a[1])?[p[0],a[1]]:[a[0],p[1]];

/* --- geometría pura de las referencias (probada por el arnés) --- */
function segD(x,y,ax,ay,bx,by){const vx=bx-ax,vy=by-ay,L2=vx*vx+vy*vy,u=L2>0?Math.max(0,Math.min(1,((x-ax)*vx+(y-ay)*vy)/L2)):0;return Math.hypot(ax+vx*u-x,ay+vy*u-y)}
function segX(a,b){const d1x=a[2]-a[0],d1y=a[3]-a[1],d2x=b[2]-b[0],d2y=b[3]-b[1],den=d1x*d2y-d1y*d2x;if(Math.abs(den)<1e-12)return null;
 const ex=b[0]-a[0],ey=b[1]-a[1],t=(ex*d2y-ey*d2x)/den,u=(ex*d1y-ey*d1x)/den,e=1e-9;if(t<-e||t>1+e||u<-e||u>1+e)return null;return [a[0]+d1x*t,a[1]+d1y*t]}
// segs: [x1,y1,x2,y2,admiteMedio]; pts: [x,y,tipo]; last: punto anterior (para perpendicular)
function snapPick(x,y,tol,segs,pts,last){let best=null;const take=(px,py,t)=>{const d=Math.hypot(px-x,py-y);if(d>tol)return;const sc=d+SNAPK[t]*tol*.25;if(!best||sc<best.sc)best={p:[px,py],t,sc,d}};
 for(const q of pts)take(q[0],q[1],q[2]||'end');
 for(const s of segs){take(s[0],s[1],'end');take(s[2],s[3],'end');if(s[4])take((s[0]+s[2])/2,(s[1]+s[3])/2,'mid');
  if(last){const vx=s[2]-s[0],vy=s[3]-s[1],L2=vx*vx+vy*vy;if(L2>1e-12){const u=((last[0]-s[0])*vx+(last[1]-s[1])*vy)/L2;if(u>=0&&u<=1){const fx=s[0]+vx*u,fy=s[1]+vy*u;if(Math.hypot(fx-last[0],fy-last[1])>1e-6)take(fx,fy,'per')}}}}
 const n=Math.min(segs.length,60);for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const p=segX(segs[i],segs[j]);if(p)take(p[0],p[1],'int')}
 return best}

/* --- segmentos cercanos al cursor: objetos de WebCAD y planos importados --- */
const WSEG=new WeakMap();
function objSegs(r){let w=WSEG.get(r);if(w)return w;const L=[],V=[];
 if(r.ann){const M=r.annM||r.M||new THREE.Matrix4(),v=new THREE.Vector3();for(const l of r.ann.L){v.set(l.p[0],l.p[1],0).applyMatrix4(M);const x1=v.x,y1=v.y;v.set(l.p[3],l.p[4],0).applyMatrix4(M);L.push(x1,y1,v.x,v.y)}}
 if(r.polys&&r.polys.length<20000){const seen=new Set();for(const p of r.polys)for(const q of p.v){const k=Math.round(q[0]*10)+','+Math.round(q[1]*10);if(!seen.has(k)){seen.add(k);V.push(q[0],q[1])}}}
 w={L:new Float64Array(L),V:new Float64Array(V)};WSEG.set(r,w);return w}
function dxfSegs(o,r,x,y,tol,out){const g=r.dxf,I=pickIndex(g);if(!I)return;const inv=r._inv||(r._inv=r.M.clone().invert()),v=new THREE.Vector3(x,y,0).applyMatrix4(inv),
  sc=new THREE.Vector3().setFromMatrixScale(r.M).x||1,lt=tol/sc,lx=v.x,ly=v.y;
 if(lx<g.bb[0]-lt||lx>g.bb[3]+lt||ly<g.bb[1]-lt||ly>g.bb[4]+lt)return;const H=hidSet(o),w=new THREE.Vector3(),seen=new Set();
 const test=rf=>{if(seen.has(rf)||out.length>=400)return;seen.add(rf);const bi=I.bOf(rf),b=g.lb[bi];if(H.has(g.lnames[b.l].n))return;const k=rf-I.off[bi],p=b.pos,i=k*6;
  if(segD(lx,ly,p[i],p[i+1],p[i+3],p[i+4])>lt)return;const en=g.ents[b.ei[k]],straight=!!en&&/^(LINE|LWPOLYLINE|POLYLINE|SOLID|TRACE|3DFACE)$/.test(en.t);
  w.set(p[i],p[i+1],p[i+2]).applyMatrix4(r.M);const x1=w.x,y1=w.y;w.set(p[i+3],p[i+4],p[i+5]).applyMatrix4(r.M);out.push([x1,y1,w.x,w.y,straight])};
 const [a0,a1]=I.cell(lx-lt,ly-lt),[c0,c1]=I.cell(lx+lt,ly+lt);for(let yy=a1;yy<=c1;yy++)for(let xx=a0;xx<=c0;xx++){const c=yy*I.nx+xx;for(let j=I.cnt[c];j<I.cnt[c+1];j++)test(I.refs[j])}for(const rf of I.longs)test(rf)}
function segsNear(x,y,tol,segs,pts,skip){for(const o of doc.objects){const r=RT[o.id];if(!o.vis||!r||r.error||(skip&&skip.has(o.id)))continue;const LO=LAY(o.p.layer);if(LO&&LO.vis===false)continue;
  if(r.dxf){dxfSegs(o,r,x,y,tol,segs);continue}const w=objSegs(r),L=w.L,V=w.V;
  for(let i=0;i<L.length;i+=4)if(segD(x,y,L[i],L[i+1],L[i+2],L[i+3])<=tol)segs.push([L[i],L[i+1],L[i+2],L[i+3],true]);
  for(let i=0;i<V.length;i+=2)if(Math.abs(V[i]-x)<=tol&&Math.abs(V[i+1]-y)<=tol)pts.push([V[i],V[i+1],'end'])}}

/* --- punto bajo el cursor, con referencias y orto --- */
// referencias en 3D: con la vista 3D, sobre una pieza se engancha a vértices, medios de arista y centros de cara (o al punto de la cara)
const SNAP3=new WeakMap();
function snap3Cands(polys){let c=SNAP3.get(polys);if(c===undefined){c=C.snapCands(polys);SNAP3.set(polys,c)}return c}
function snap3D(e,ray,skip){const hs=ray.intersectObjects(pickables(),false);
 for(const h of hs){const id=h.object.userData&&h.object.userData.id,o=id&&byId(id);if(!o||(skip&&skip.has(id))||!h.face||TYPES[o.type].kind!=='solid')continue;const r=RT[id];if(!r||!r.polys)continue;
  const rc=canvas.getBoundingClientRect(),V=new THREE.Vector3(),mx=e.clientX-rc.left,my=e.clientY-rc.top,K=snap3Cands(r.polys);let best=null;
  if(K)for(const [list,t,pen] of [[K.v,'v3',0],[K.m,'m3',3],[K.f.map(f=>f.c),'c3',5]])for(const q of list){const s=toScr(V.set(q[0],q[1],q[2]),rc),d=Math.hypot(s[0]-mx,s[1]-my);if(d<=12&&(!best||d+pen<best.d))best={d:d+pen,q,t}}
  if(best)return {p:[best.q[0],best.q[1]],z:best.q[2],snap:best.t,id};
  return {p:[h.point.x,h.point.y],z:h.point.z,snap:'f3',id}}
 return null}
function pickPt(e,o={}){const {ray,px}=rayAt(e),hit=new THREE.Vector3();
 // con una altura fija (segundo punto de una línea sobre una cara) solo valen las referencias exactas; tocar la cara cae al plano de esa altura
 if(!is2D&&OSNAP&&!o.no3d){const s=snap3D(e,ray,o.skip);if(s&&!(o.z!=null&&s.snap==='f3')){s.px=px;return s}}
 const pz=+o.z||0;if(!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),-pz),hit))return null;
 const tol=px*10,last=o.last||null;let p=[hit.x,hit.y],snap=null;
 if(OSNAP){const segs=[],pts=[];segsNear(hit.x,hit.y,tol,segs,pts,o.skip);const own=o.own||[];for(let i=0;i<own.length;i++){const q=own[i];pts.push([q[0],q[1],'own']);if(i)segs.push([own[i-1][0],own[i-1][1],q[0],q[1],true])}
  const s=snapPick(hit.x,hit.y,tol,segs,pts,o.perp?last:null);if(s){p=s.p;snap=s.t}}
 if(!snap&&last&&o.ortho)p=orthoPt(last,p);return {p,snap,px}}
function drawResolve(e){const D=DRAW,last=D.pts[D.pts.length-1];return pickPt(e,{last,own:D.pts,perp:D.kind==='line',ortho:D.kind==='line'&&ORTHO!==!!e.shiftKey,z:D.pts.length?D.z:null})}

/* --- vista previa, marca de referencia y medida junto al cursor --- */
function drawPreview(){if(!DG)return;for(const c of [...DG.children]){DG.remove(c);dispose(c)}const D=DRAW;if(!D)return;let P=D.pts.slice();if(D.cur)P.push(D.cur);
 if(D.kind==='rect'&&D.pts.length===1&&D.cur){const a=D.pts[0],b=D.cur;P=[a,[b[0],a[1]],b,[a[0],b[1]],a]}
 if(P.length>=2){const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(P.map(q=>new THREE.Vector3(q[0],q[1],D.z||0))),new THREE.LineBasicMaterial({color:0xffd23f,depthTest:false,transparent:true}));l.renderOrder=20;DG.add(l)}
 if(D.pts.length){const d=new THREE.Points(new THREE.BufferGeometry().setFromPoints(D.pts.map(q=>new THREE.Vector3(q[0],q[1],D.z||0))),new THREE.PointsMaterial({color:0xffd23f,size:6,sizeAttenuation:false,depthTest:false,transparent:true}));d.renderOrder=20;DG.add(d)}}
function drawMarks(){const D=DRAW,sn=$('dsnap'),tp=$('dtip');if(!D||!D.cur){sn.hidden=true;tp.hidden=true;return}const r=canvas.getBoundingClientRect(),q=toScr(new THREE.Vector3(D.cur[0],D.cur[1],0),r);
 if(D.snap){sn.innerHTML=`<svg viewBox="0 0 16 16">${SNAPSVG[D.snap]}</svg><span>${SNAPN[D.snap]}</span>`;sn.style.left=q[0]+'px';sn.style.top=q[1]+'px';sn.hidden=false}else sn.hidden=true;
 const last=D.pts[D.pts.length-1];let t;if(!last)t=`X ${fmt(D.cur[0],0)} · Y ${fmt(D.cur[1],0)}`;else if(D.kind==='rect')t=`${fmt(Math.abs(D.cur[0]-last[0]),0)} × ${fmt(Math.abs(D.cur[1]-last[1]),0)} mm`;
 else{const dx=D.cur[0]-last[0],dy=D.cur[1]-last[1];t=`${fmt(Math.hypot(dx,dy),0)} mm · ${fmt(angDeg(dx,dy),1)}°`}
 tp.textContent=t;tp.style.left=(q[0]+16)+'px';tp.style.top=(q[1]+16)+'px';tp.hidden=false}
{const prev=updHook;updHook=()=>{prev();if(DRAW&&DRAW.cur)drawMarks();if(XF&&XF.cur)xfMarks();xfBoxUpd()}}

/* --- ciclo de la herramienta --- */
function drawHint(){const D=DRAW;if(!D)return;const n=D.pts.length;
 say(D.kind==='rect'?(n?'Tocá la esquina opuesta o escribí ancho,alto (por ejemplo 6000,4000) y Enter. Esc cancela.':'Rectángulo: tocá la primera esquina o escribí x,y y Enter.')
  :(n?'Siguiente punto: tocá, o escribí un largo (6000), @dx,dy o largo<ángulo y Enter. Enter vacío termina · C cierra · Esc sale.':'Línea: tocá el punto inicial o escribí x,y y Enter.'));drawBtns()}
function drawBtns(){$('dOrto').classList.toggle('on',ORTHO);$('dSnap').classList.toggle('on',OSNAP);{const z=$('dZ');if(z){z.hidden=!(XF&&['move','copy','paste'].includes(XF.op));z.classList.toggle('on',!!(XF&&XF.z))}const ax=$('dAx');if(ax){ax.hidden=!(XF&&XF.op==='rotate');ax.textContent='Eje '+((XF&&XF.ax)||'z').toUpperCase();ax.classList.toggle('on',!!(XF&&XF.ax&&XF.ax!=='z'))}}if(XF){$('dClose').hidden=true;$('dUndo').hidden=true;$('dLay').hidden=true;return}$('dUndo').hidden=false;$('dLay').hidden=false;const D=DRAW;$('dClose').hidden=!D||D.kind!=='line';$('dClose').disabled=!D||D.pts.length<3;$('dUndo').disabled=!D||!D.pts.length}
function drawStart(kind){if(!THREE)return say('El motor 3D no está disponible');if(XF)xfEnd();xfBoxClose();if(DRAW)drawFinish(false);if(measuring)setMeasure(false);if(!is2D)setMode(true);
 const L=layers();if(!LAY(CURLAY))CURLAY=L[0]?L[0].n:'0';DRAW={kind,pts:[],cur:null,snap:null};DLAST=kind;
 $('dbar').hidden=false;$('dTit').textContent=kind==='rect'?'Rectángulo':'Línea';$('dOk').textContent='Terminar';$('dOk').hidden=false;$('dIn').placeholder='Largo, @dx,dy o x,y';$('dLay').innerHTML=L.map(x=>`<option${x.n===CURLAY?' selected':''}>${esc(x.n)}</option>`).join('');$('dIn').value='';
 canvas.style.cursor='crosshair';$('htip').hidden=true;HOV=null;setEntHL('hov',null);drawHint()}
function drawStop(){DRAW=null;drawPreview();$('dbar').hidden=true;$('dsnap').hidden=true;$('dtip').hidden=true;canvas.style.cursor=''}
function drawAdd(p,z){const D=DRAW;if(!D)return;if(!D.pts.length)D.z=z!=null?r1(z):0;p=[r1(p[0]),r1(p[1])];const last=D.pts[D.pts.length-1];if(last&&Math.hypot(p[0]-last[0],p[1]-last[1])<1e-6)return;D.pts.push(p);
 if(D.kind==='rect'&&D.pts.length===2)return drawFinish(false);drawPreview();drawHint()}
function drawUndo(){const D=DRAW;if(!D)return;if(!D.pts.length)return say('No hay puntos para deshacer');D.pts.pop();drawPreview();drawHint()}
function drawClick(e){const r=drawResolve(e);if(!r)return say('Tocá sobre el plano');DRAW.cur=r.p;DRAW.snap=r.snap;drawAdd(r.p,r.z)}
function drawFinish(close){const D=DRAW;if(!D)return null;const P=D.pts;drawStop();
 if(D.kind==='rect'){if(P.length<2){say('Rectángulo cancelado');return null}const [a,b]=P;if(Math.abs(b[0]-a[0])<1e-6||Math.abs(b[1]-a[1])<1e-6){say('El rectángulo no puede tener ancho o alto cero');return null}
  const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),y0=Math.min(a[1],b[1]),y1=Math.max(a[1],b[1]);return drawMake([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],true,'Rectángulo',uniq('Rectangulo'),D.z)}
 if(P.length<2){say('Línea cancelada');return null}return drawMake(P,!!close&&P.length>=3,close&&P.length>=3?'Contorno cerrado':'Línea',undefined,D.z)}
function drawMake(P,closed,what,label,z){const pr={pts:P.map(q=>num(q[0])+','+num(q[1])).join('; '),closed,layer:CURLAY};if(z)pr.z=z;const o=add('Linea',pr,label);say(`${what} creada en la capa ${CURLAY}${z?' a '+fmt(z,0)+' mm de altura':''} · Enter para dibujar otra`);return o}
// entrada por teclado: 6000 (largo hacia el cursor) · @dx,dy (relativo) · #x,y (absoluto) · x,y (absoluto el primero, relativo los siguientes) · largo<ángulo
// coordenada escrita: devuelve un punto o un texto de error. last = punto anterior, cur = cursor (dirección para un largo solo)
function parsePt(s,last,cur,lenOk=true){const N='(-?\\d+(?:\\.\\d+)?)';let m;
 if((m=s.match(new RegExp('^([@#]?)'+N+'<'+N+'$')))){const d=+m[2],a=+m[3]*Math.PI/180,base=(m[1]==='#'||!last)?[0,0]:last;return [base[0]+d*Math.cos(a),base[1]+d*Math.sin(a)]}
 if((m=s.match(new RegExp('^([@#]?)'+N+'[,;]'+N+'$')))){const x=+m[2],y=+m[3],rel=m[1]==='@'||(m[1]!=='#'&&!!last);if(rel&&!last)return 'Primero marcá el punto inicial';return rel?[last[0]+x,last[1]+y]:[x,y]}
 if((m=s.match(new RegExp('^'+N+'$')))){if(!last)return 'Primero marcá el punto inicial; después escribí el largo';if(!lenOk)return null;let dir=cur?[cur[0]-last[0],cur[1]-last[1]]:[1,0];const L=Math.hypot(dir[0],dir[1]);dir=L<1e-9?[1,0]:[dir[0]/L,dir[1]/L];return [last[0]+dir[0]*+m[1],last[1]+dir[1]*+m[1]]}
 return `No entendí "${s}". Ejemplos: 6000 · @6000,0 · 6000<90 · #0,0 (decimales con punto)`}
function drawInput(s){const D=DRAW;if(!D)return false;s=String(s||'').trim().replace(/\s+/g,'');if(!s)return false;
 if(/^c$/i.test(s)){drawFinish(true);return true}if(/^u$/i.test(s)){drawUndo();return true}
 const last=D.pts[D.pts.length-1];let p=null;
 if(D.kind==='rect'&&last&&/^-?\d+(\.\d+)?$/.test(s)){say('En el rectángulo escribí ancho,alto (por ejemplo 6000,4000)');return false}
 p=parsePt(s,last,D.cur);if(typeof p==='string'){say(p);return false}
 drawAdd(p);return true}
function drawToggle(k){if(k==='orto'){ORTHO=!ORTHO;say(ORTHO?'Orto activado: solo horizontal y vertical (F8)':'Orto desactivado')}else{OSNAP=!OSNAP;say(OSNAP?'Referencias activadas: extremo, punto medio, intersección y perpendicular (F3)':'Referencias desactivadas')}drawBtns()}

/* --- eventos --- */
if(THREE){canvas.addEventListener('pointermove',e=>{if(XF&&!e.buttons)return xfMoveQ(e);if(!DRAW||e.buttons)return;DMOVE=e;if(DRAW.raf)return;DRAW.raf=requestAnimationFrame(()=>{if(!DRAW)return;DRAW.raf=0;const r=drawResolve(DMOVE);if(!r)return;DRAW.cur=r.p;DRAW.snap=r.snap;drawPreview();drawMarks()})});
 canvas.addEventListener('pointerleave',()=>{if(DRAW||XF){$('dsnap').hidden=true;$('dtip').hidden=true}});
 canvas.addEventListener('dblclick',()=>{if(DRAW&&DRAW.kind==='line'&&DRAW.pts.length>=2)drawFinish(false)})}
$('dbar').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;const k=b.dataset.d;if(XF)return xfBar(k);if(!DRAW)return;
 if(k==='orto'||k==='snap')drawToggle(k);else if(k==='undo')drawUndo();else if(k==='close')drawFinish(true);else if(k==='ok')drawFinish(false);else if(k==='x'){drawStop();say('Dibujo cancelado')}});
$('dLay').addEventListener('change',e=>{CURLAY=e.target.value;say('Capa actual: '+CURLAY)});
$('dIn').addEventListener('keydown',e=>{const t=e.target;if(XF)return xfInKey(e);if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(t.value.trim()){if(drawInput(t.value))t.value=''}else drawFinish(false);if(!DRAW)t.blur()}
 else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(t.value)t.value='';else{t.blur();drawFinish(false)}}else if(e.key==='Backspace'&&!t.value){e.preventDefault();drawUndo()}});
document.addEventListener('keydown',e=>{const tg=e.target&&e.target.closest&&e.target.closest('input,textarea,select,button,[contenteditable]');
 if(XF||XDRAG)return xfKey(e,tg);
 if(!DRAW){if(e.key==='Enter'&&!tg&&DLAST&&!SK.o&&!$('modal').classList.contains('on')){e.preventDefault();drawStart(DLAST)}return}
 if(tg)return;const k=e.key,lk=String(k).toLowerCase(),mod=e.ctrlKey||e.metaKey;let done=true;
 if(/^[0-9.,@#<\-]$/.test(k)&&!mod){const i=$('dIn');i.value+=k;i.focus()}
 else if(k==='Enter'||k===' '||k==='Escape')drawFinish(false);
 else if(k==='Backspace'||(mod&&lk==='z')||(lk==='u'&&!mod))drawUndo();
 else if(lk==='c'&&!mod)drawFinish(true);
 else if(k==='F8'||(lk==='o'&&!mod))drawToggle('orto');else if(k==='F3')drawToggle('snap');else done=false;
 if(done){e.preventDefault();e.stopImmediatePropagation&&e.stopImmediatePropagation();e.stopPropagation&&e.stopPropagation()}},true);
Object.assign(App,{dibujar:k=>{drawStart(k==='rect'||k==='rectangulo'?'rect':'line');return !!DRAW},punto:(x,y,z)=>{const h=z==null?undefined:+z;if(XF){XF.cur=null;xfPoint([+x,+y],{z:h});return true}if(!DRAW)return false;DRAW.cur=null;drawAdd([+x,+y],h);return true},
 entrada:s=>XF?xfInput(s):drawInput(s),terminar:(cerrar)=>{const o=drawFinish(!!cerrar);return o?o.id:null},cancelar:()=>{if(DRAW)drawStop()},orto:on=>{ORTHO=on==null?!ORTHO:!!on;drawBtns();return ORTHO},
 _referencia:(x,y,tol,segs,pts,last)=>snapPick(x,y,tol,segs,pts||[],last||null)});

/* ===== Convertir en 3D: Muro o Volumen unidos a la línea (como Arch Wall / Part Extrude de FreeCAD sobre un Wire) ===== */
function make3D(ls,{k='wall',t=200,h=3000,align='center',hide=true}={}){const type=k==='vol'?'Volumen':'Wall',T=TYPES[type],made=[];
 const use=ls.filter(o=>o&&o.type==='Linea'&&(type==='Wall'||String(o.p.pts||'').split(/[;\n]/).filter(x=>x.trim()).length>=3));if(!use.length)return made;
 mut(()=>{for(const L of use){const p={};for(const d of T.P)p[d.k]=d.d;Object.assign(p,type==='Wall'?{lin:L.id,t:+t,h:+h,align}:{lin:L.id,h:+h,layer:L.p.layer||'0'});
  const o={id:uniq(type),type,label:uniq(type==='Wall'?'Muro':'Volumen'),vis:true,p};doc.objects.push(o);made.push(o.id);if(hide)L.vis=false}sel=made.slice()});
 log('App.convertir3D('+JSON.stringify(use.map(o=>o.id))+','+JSON.stringify({k,t:+t,h:+h,align,hide})+')');return made}
function look3D(ids){if(!THREE)return;const b=new THREE.Box3(),v=new THREE.Vector3();for(const id of ids){const r=RT[id];if(r&&r.polys){const bb=C.bbox(r.polys);b.expandByPoint(v.set(bb[0],bb[1],bb[2]));b.expandByPoint(v.set(bb[3],bb[4],bb[5]))}}if(b.isEmpty())return;
 if(is2D)setMode(false);const c=b.getCenter(new THREE.Vector3()),s=Math.max(...b.getSize(new THREE.Vector3()).toArray(),1),dir=new THREE.Vector3(1,-1,.8).normalize(),d=s*.9/Math.tan(camera.fov*D2R/2);animTo({target:c,pos:c.clone().addScaledVector(dir,d),dur:800})}
function to3D(){if(DRAW)drawFinish(false);const ls=sel.map(byId).filter(o=>o&&o.type==='Linea');
 if(!ls.length)return say('Seleccioná una o más líneas (tocá la línea o elegila en el árbol) y volvé a elegir Convertir en 3D');
 const n=ls.length,closed=ls.every(o=>o.p.closed);
 modal(`<h2>Convertir en 3D</h2><p>${n===1?'1 línea seleccionada':n+' líneas seleccionadas'}. El 3D queda unido a la línea: si después cambiás sus puntos, se actualiza solo.</p>
<div class="props" style="padding:0"><div class="row"><label for="c3k">Convertir en</label><select id="c3k"><option value="wall"${closed?'':' selected'}>Muro: sigue el trazo</option><option value="vol"${closed?' selected':''}>Volumen: rellena el contorno (losa, base, nave)</option></select></div>
<div class="row" id="c3tr"><label for="c3t">Espesor (mm)</label><input id="c3t" type="number" inputmode="decimal" value="200" min="1"></div>
<div class="row"><label for="c3h">Altura (mm)</label><input id="c3h" type="number" inputmode="decimal" value="3000" min="1"></div>
<div class="row" id="c3ar"><label for="c3a">Lado del muro</label><select id="c3a"><option value="center">Centrado en la línea</option><option value="left">A la izquierda del trazo</option><option value="right">A la derecha del trazo</option></select></div>
<div class="row"><label for="c3o">Ocultar la línea</label><input id="c3o" type="checkbox" checked></div></div>
<p class="msg" id="c3m"></p>`,[['Cancelar'],['Convertir',()=>{const k=$('c3k').value,t=+$('c3t').value,h=+$('c3h').value,m=$('c3m');
  if(!(h>0)){m.textContent='La altura tiene que ser mayor que cero';return false}if(k==='wall'&&!(t>0)){m.textContent='El espesor tiene que ser mayor que cero';return false}
  const made=make3D(ls,{k,t,h,align:$('c3a').value,hide:$('c3o').checked});if(!made.length){m.textContent='Para un volumen la línea tiene que tener al menos 3 puntos';return false}
  const bad=made.filter(id=>RT[id]&&RT[id].error),skip=n-made.length;
  say(`${made.length===1?(k==='vol'?'Volumen creado':'Muro creado'):made.length+(k==='vol'?' volúmenes creados':' muros creados')}${skip?` · ${skip} línea(s) sin contorno omitida(s)`:''}${bad.length?' · revisá los marcados con error en el árbol':''} · cambiá la línea y el 3D la sigue`);look3D(made)}]]);
 const upd=()=>{const w=$('c3k').value==='wall';$('c3tr').hidden=!w;$('c3ar').hidden=!w};$('c3k').onchange=upd;upd()}
Object.assign(App,{_rt:id=>RT[id],convertir3D:(ids,o)=>make3D((Array.isArray(ids)?ids:[ids]).map(byId),o||{})});
