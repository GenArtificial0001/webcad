/* ===== Transformar: mover, copiar, girar y escalar =====
   Como AutoCAD en español: D desplaza, C copia, G gira, E escala, con punto base, referencias, Orto y medidas por teclado.
   Como Photoshop: arrastrar lo seleccionado (Alt o Ctrl al soltar copia, Shift va recto); T abre la caja con manijas
   (las esquinas amplían, Alt desde el centro; la manija de arriba gira, Shift de a 15°); las flechas empujan.
   Como FreeCAD (Draft Move/Rotate/Scale): lo que depende de un objeto lo acompaña (muro sobre su línea, Pad sobre su Sketch). */
let XBOX=null,CLIP=null,XG=null,XMV=null;
const XNAME={move:'Mover',copy:'Copiar',rotate:'Girar',scale:'Escalar',paste:'Pegar'};
const r3=v=>Math.round(v*1000)/1000,nstr=v=>String(r3(v)),normA=a=>{a=((a%360)+360)%360;return a>180?a-360:a};

/* --- la transformación del plano: p → b + s·R(a)·(p − b) + d   (a en grados, antihorario) --- */
// ax: eje de giro ('z' vertical, 'x' o 'y' horizontales); bz: altura del eje cuando es horizontal
function xfOf(b,a=0,s=1,d=[0,0],ax='z',bz=0){return {b:[+b[0]||0,+b[1]||0],a:+a||0,s:+s||1,d:[+d[0]||0,+d[1]||0],dz:+d[2]||0,ax:ax==='x'||ax==='y'?ax:'z',bz:+bz||0}}
const xfHz=X=>X.ax&&X.ax!=='z'&&Math.abs(X.a)>1e-9;// giro sobre un eje horizontal
function xfPt(X,p){const c=Math.cos(X.a*D2R),sn=Math.sin(X.a*D2R),x=p[0]-X.b[0],y=p[1]-X.b[1];return [X.b[0]+X.s*(c*x-sn*y)+X.d[0],X.b[1]+X.s*(sn*x+c*y)+X.d[1]]}
function xfVec(X,v){const c=Math.cos(X.a*D2R),sn=Math.sin(X.a*D2R);return [X.s*(c*v[0]-sn*v[1]),X.s*(sn*v[0]+c*v[1])]}
function xfM4(X){const hz=xfHz(X),bz=hz||X.s!==1?X.bz||0:0,R=X.ax==='x'?new THREE.Matrix4().makeRotationX(X.a*D2R):X.ax==='y'?new THREE.Matrix4().makeRotationY(X.a*D2R):new THREE.Matrix4().makeRotationZ(X.a*D2R);
 return new THREE.Matrix4().makeTranslation(X.b[0]+X.d[0],X.b[1]+X.d[1],bz+(X.dz||0)).multiply(R).multiply(new THREE.Matrix4().makeScale(X.s,X.s,X.s)).multiply(new THREE.Matrix4().makeTranslation(-X.b[0],-X.b[1],-bz))}
const xfNone=X=>Math.abs(X.a)<1e-9&&Math.abs(X.s-1)<1e-12&&Math.abs(X.d[0])<1e-9&&Math.abs(X.d[1])<1e-9&&Math.abs(X.dz||0)<1e-9;

/* --- qué se transforma: la selección y lo que la genera; qué se ve afectado: además lo que depende de eso --- */
const refsOf=o=>TYPES[o.type]?TYPES[o.type].P.filter(d=>d.t==='ref'&&o.p[d.k]).map(d=>o.p[d.k]):[];
function xfSet(ids){const S=new Set(),walk=(id,top)=>{if(S.has(id))return;const o=byId(id);if(!o||(!top&&o.type==='DXF'))return;S.add(id);for(const r of refsOf(o))walk(r,false)};for(const id of ids)walk(id,true);return S}
function xfAffected(S){const A=new Set(S);let ch=true;while(ch){ch=false;for(const o of doc.objects)if(!A.has(o.id)&&refsOf(o).some(r=>A.has(r))){A.add(o.id);ch=true}}return A}

/* --- cómo cambia cada tipo de objeto --- */
const XLEN={Box:['length','width','height'],Cylinder:['radius','height'],Sphere:['radius'],Cone:['r1','r2','height'],Torus:['R','r'],Mesh:['scale'],Lib:['scale'],DXF:['scale'],
 Equipo:['w','d','h','clear'],Wall:['t','h'],Volumen:['h'],Grid:['ext','bub'],Columns:['w','d','h'],Opening:['at','width','height','sill'],Dim:['off','h','z'],Texto:['h','z'],Zona:['h','z'],Linea:['z'],
 Pad:['length'],Pocket:['depth'],Sketch:['a','b','cx','cy','fil','cha'],Rotulo:['h','curva'],Organico:['suave'],Ellipsoid:['a','b','c'],Array:['dz'],Polar:['cz']};
const isExpr=v=>typeof v==='string'&&v.trim().startsWith('=');
const PLANO2D=new Set(['Linea','Zona','Texto','Dim','Array','Polar','Mirror','Grid','Columns','Opening']);
function xfObj(o,X,W,expl){const p=o.p,T=TYPES[o.type];if(!T)return;const lbl=o.label||o.id,expr=ks=>{const e=ks.filter(k=>isExpr(p[k]));if(e.length)W.add(`${lbl}: ${e.join(', ')} ${e.length>1?'son fórmulas':'es una fórmula'} y no se cambió`);return e.length>0};
 // giro sobre un eje horizontal: las piezas con ubicación giran en 3D; lo que es del plano (líneas, textos, cotas, matrices) solo gira alrededor de Z
 if(xfHz(X)){if(PLANO2D.has(o.type)||!T.P.some(d=>d.k==='px')){if(expl)W.add(`${lbl}: es del plano y solo gira alrededor del eje Z`);return}
  const PK=['px','py','pz','rx','ry','rz'];if(expr(PK))return;const M=xfM4(X).multiply(placeM(p)),pos=new THREE.Vector3(),q=new THREE.Quaternion(),s3=new THREE.Vector3();M.decompose(pos,q,s3);const e=new THREE.Euler().setFromQuaternion(q,'ZYX');
  p.px=r3(pos.x);p.py=r3(pos.y);p.pz=r3(pos.z);p.rx=r3(e.x/D2R);p.ry=r3(e.y/D2R);p.rz=r3(e.z/D2R);return}
 const num=(k,f)=>{if(expr([k])||p[k]===''||p[k]==null)return;p[k]=r3(f(+p[k]))},sc=t=>parsePts(t).map(q=>q.map(v=>nstr(v*X.s)).join(',')).join('; ');
 if(X.s!==1){for(const k of XLEN[o.type]||[])num(k,v=>v*X.s);
  if(o.type==='Grid')for(const k of ['sx','sy'])p[k]=String(p[k]||'').replace(/(\d+(?:\.\d+)?)(\s*\*\s*\d+)?/g,(m,a,b)=>nstr(+a*X.s)+(b||''));
  if(o.type==='Wall'&&!p.lin&&!p.src)p.pts=sc(p.pts);
  if(o.type==='Sketch'){if(p.prof==='pts')p.pts=sc(p.pts);else if(p.prof==='draw'||p.prof==='dxf')W.add(`${lbl}: un sketch ${p.prof==='draw'?'con restricciones':'de contorno DXF'} no cambia de tamaño (sí se mueve y gira)`)}}
 if(T.P.some(d=>d.k==='px')){const PK=['px','py','pz','rx','ry','rz'];if(!expr(PK)){
  if((o.type==='Wall'&&(p.lin||p.src))||o.type==='Volumen'){ // su forma sale de la línea: la ubicación es un ajuste relativo
   if(PK.some(k=>+p[k])){const XM=xfM4(X),M=XM.clone().multiply(placeM(p)).multiply(XM.clone().invert()),pos=new THREE.Vector3(),q=new THREE.Quaternion(),s3=new THREE.Vector3();M.decompose(pos,q,s3);const e=new THREE.Euler().setFromQuaternion(q,'ZYX');
    p.px=r3(pos.x);p.py=r3(pos.y);p.pz=r3(pos.z);p.rx=r3(e.x/D2R);p.ry=r3(e.y/D2R);p.rz=r3(e.z/D2R)}}
  else{const q=xfPt(X,[+p.px||0,+p.py||0]),bz=X.bz||0;p.px=r3(q[0]);p.py=r3(q[1]);p.pz=r3(((+p.pz||0)-bz)*X.s+bz+(X.dz||0));if(X.a)p.rz=r3(normA((+p.rz||0)+X.a))}}}
 if(o.type==='Linea'||o.type==='Zona'){try{p.pts=parsePts(p.pts).map(q=>xfPt(X,q).map(nstr).join(',')).join('; ')}catch(e){W.add(`${lbl}: puntos inválidos`)}}
 // altura: las piezas del plano (línea, zona, texto, cota) tienen su propia Z
 if(X.dz&&['Linea','Zona','Texto','Dim'].includes(o.type))num('z',v=>v+X.dz);
 if(o.type==='Dim'&&!expr(['x1','y1','x2','y2'])){const a=xfPt(X,[+p.x1,+p.y1]),b=xfPt(X,[+p.x2,+p.y2]);p.x1=r3(a[0]);p.y1=r3(a[1]);p.x2=r3(b[0]);p.y2=r3(b[1])}
 if(o.type==='Texto'&&!expr(['x','y'])){const a=xfPt(X,[+p.x,+p.y]);p.x=r3(a[0]);p.y=r3(a[1]);if(X.a&&!expr(['rot']))p.rot=r3(normA((+p.rot||0)+X.a))}
 if(o.type==='Array'&&!expr(['dx','dy'])){const v=xfVec(X,[+p.dx||0,+p.dy||0]);p.dx=r3(v[0]);p.dy=r3(v[1])}
 if(o.type==='Polar'&&!expr(['cx','cy'])){const c=xfPt(X,[+p.cx||0,+p.cy||0]);p.cx=r3(c[0]);p.cy=r3(c[1]);if(X.a&&p.axis!=='z')W.add(`${lbl}: la matriz polar con eje ${String(p.axis).toUpperCase()} no acompaña el giro`)}
 if(o.type==='Mirror'&&!expr(['off'])){const off=+p.off||0;if(p.plane==='XY')p.off=r3(off*X.s+(X.dz||0));
  else if(Math.abs(X.a-Math.round(X.a/90)*90)>1e-6)W.add(`${lbl}: la simetría solo acompaña giros de a 90°`);
  else{const q=xfPt(X,p.plane==='YZ'?[off,X.b[1]]:[X.b[0],off]);if(((Math.round(X.a)%180)+180)%180===90)p.plane=p.plane==='YZ'?'XZ':'YZ';p.off=r3(p.plane==='YZ'?q[0]:q[1])}}}
function xfLabel(l){const base=String(l||'Objeto').replace(/ \(\d+\)$/,''),has=new Set(doc.objects.map(o=>o.label));let n=2;while(has.has(`${base} (${n})`))n++;return `${base} (${n})`}
// aplica la transformación; con copy duplica antes lo necesario (y lo une entre sí). Un solo paso de Deshacer.
function xfApply(ids,X,copy){const W=new Set();ids=ids.filter(id=>byId(id));
 if(copy&&ids.some(id=>byId(id).type==='DXF')){W.add('Los planos importados no se copian (importalo de nuevo)');ids=ids.filter(id=>byId(id).type!=='DXF')}
 if(!ids.length||xfNone(X))return {ids:[],W};const S=xfSet(ids);let out=ids.slice();const lk=[...S].map(byId).filter(isLocked);if(lk.length){W.add(`${lk.map(o=>o.label).join(', ')} ${lk.length>1?'están bloqueados':'está bloqueado'}: desbloquealo (B o el candado del árbol) para transformarlo`);return {ids:[],W}}
 mut(()=>{let T=doc.objects.filter(o=>S.has(o.id));
  if(copy){const map=new Map(),cl=[];for(const o of T){const c=JSON.parse(JSON.stringify(o));c.id=uniq(o.type);map.set(o.id,c.id);c.label=xfLabel(o.label);
    for(const d of TYPES[o.type].P)if(d.t==='ref'&&c.p[d.k]&&map.has(c.p[d.k]))c.p[d.k]=map.get(c.p[d.k]);doc.objects.push(c);cl.push(c)}T=cl;out=ids.map(id=>map.get(id))}
  const EX=new Set(ids);for(const o of T)xfObj(o,X,W,copy||EX.has(o.id));sel=out.slice()});
 log(`App.transformar(${JSON.stringify(ids)},${JSON.stringify({b:X.b,a:X.a,s:X.s,d:X.dz?[...X.d,X.dz]:X.d,...(xfHz(X)?{axis:X.ax,bz:X.bz}:{}),copy:!!copy})})`);return {ids:out,W}}
function xfReport(op,res,X,F){if(!res.ids.length){say([...res.W].join(' · ')||'No hay nada que cambiar');return}const n=res.ids.length,ob=n>1?` ${n} objetos`:'',dz=X.dz||0,h=Math.hypot(X.d[0],X.d[1]),dist=dz?(h>1e-9?`${fmtL(h)} en planta y ${dz>0?'+':''}${fmtL(dz)} en Z`:`${dz>0?'+':''}${fmtL(dz)} en Z`):fmtL(h);
 let t=op==='rotate'?`Girado${ob} ${fmt(X.a,1)}°${xfHz(X)?' alrededor del eje '+X.ax.toUpperCase():''}`:op==='scale'?`Escalado${ob} × ${fmt(X.s,3)}`:(op==='copy'||op==='paste')?`${n>1?n+' objetos copiados':'Copia creada'} a ${dist}`:`Movido${ob} ${dist}`;
 const dep=F&&F.A?F.A.size-F.S.size:0;if(dep>0&&op!=='copy'&&op!=='paste')t+=` · también se acomodó lo que depende (${dep})`;if(F&&F.op==='copy')t+=' · tocá otro destino para otra copia, o Enter para terminar';
 if(res.W.size)t+=' · '+[...res.W].join(' · ');say(t)}

/* --- vista previa: mueve lo afectado (o un fantasma si es copia) sin recalcular nada --- */
function xid(c){if(c.userData._xid!==undefined)return c.userData._xid;let id=null;c.traverse(x=>{if(!id&&x.userData&&x.userData.id)id=x.userData.id});return c.userData._xid=id}
function xfShow(A,X,copy){if(!THREE)return;const M=X?xfM4(X):null;
 for(const c of group.children){const id=xid(c);if(!id||!A.has(id))continue;
  if(M&&!copy){if(!c.userData._m0){if(c.matrixAutoUpdate)c.updateMatrix();c.userData._m0=c.matrix.clone();c.userData._mau=c.matrixAutoUpdate;c.matrixAutoUpdate=false}c.matrix.multiplyMatrices(M,c.userData._m0);c.matrixWorldNeedsUpdate=true}
  else if(c.userData._m0){c.matrix.copy(c.userData._m0);c.matrixAutoUpdate=c.userData._mau;delete c.userData._m0;c.matrixWorldNeedsUpdate=true}}
 if(M&&copy){if(!XG){XG=new THREE.Group();for(const c of group.children){const id=xid(c);if(!id||!A.has(id))continue;if(c.matrixAutoUpdate)c.updateMatrix();const m0=c.matrix.clone(),g=c.clone();g.traverse(x=>{x.userData={nopick:true}});g.userData._m0=m0;g.matrixAutoUpdate=false;XG.add(g)}scene.add(XG)}
  for(const g of XG.children){g.matrix.multiplyMatrices(M,g.userData._m0);g.matrixWorldNeedsUpdate=true}}
 else if(XG){scene.remove(XG);XG=null}}
function xfBounds(A){scene.updateMatrixWorld();const b=new THREE.Box3();for(const c of group.children){const id=xid(c);if(id&&A.has(id))b.expandByObject(c)}return b.isEmpty()?null:b}
function xfGuide(){if(!DG)return;for(const c of [...DG.children]){DG.remove(c);dispose(c)}const F=XF;if(!F||!F.base||!F.cur||F.op==='paste')return;
 const P=F.op==='scale'&&F.ref?[F.ref,F.base,F.cur]:[F.base,F.cur],l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(P.map(q=>new THREE.Vector3(q[0],q[1],0))),new THREE.LineBasicMaterial({color:0xffd23f,depthTest:false,transparent:true}));l.renderOrder=20;DG.add(l)}

/* --- comandos con punto base (AutoCAD) --- */
function xfStart(op){if(!THREE)return say('El motor 3D no está disponible');if(DRAW)drawFinish(false);if(measuring)setMeasure(false);xfEnd(true);xfBoxClose();
 const ids=sel.filter(id=>byId(id)),verb={move:'mover',copy:'copiar',rotate:'girar',scale:'escalar'}[op];
 if(!ids.length)return say(`${XNAME[op]}: primero seleccioná lo que querés ${verb} (clic; Ctrl+clic suma varios) y volvé a elegir ${XNAME[op]}`);
 if(op==='copy'&&ids.every(id=>byId(id).type==='DXF'))return say('Los planos importados no se copian: importalo de nuevo si necesitás otro');xfBegin(op,ids,null)}
function xfBegin(op,ids,base){const S=xfSet(ids);XF={op,ids,base,ref:null,cur:null,snap:null,n:0,S,A:xfAffected(S),X:null};
 $('dbar').hidden=false;$('dTit').textContent=XNAME[op];$('dIn').value='';$('dOk').hidden=op!=='copy';$('dOk').textContent='Terminar';drawBtns();canvas.style.cursor='crosshair';$('htip').hidden=true;xfHint()}
function xfEnd(quiet){if(!XF)return;const F=XF;XF=null;xfShow(F.A,null);xfGuide();$('dbar').hidden=true;$('dsnap').hidden=true;$('dtip').hidden=true;canvas.style.cursor='';if(!quiet)say(F.n?'Listo':XNAME[F.op]+' cancelado')}
const xfFinish=()=>xfEnd(false);
function xfHint(){const F=XF;if(!F)return;const o=F.op;let t;
 if(o==='paste')t='Pegar: tocá dónde va (la esquina inferior izquierda de lo copiado sigue al cursor), o escribí x,y. Esc cancela.';
 else if(!F.base)t=o==='rotate'?'Girar: tocá el centro de giro (o escribí x,y y Enter).':o==='scale'?'Escalar: tocá el punto fijo, el que no se mueve al ampliar (o escribí x,y).':`${XNAME[o]}: tocá el punto base, por ejemplo una esquina (o escribí x,y).`;
 else if(o==='move'||o==='copy')t=F.z?`Eje Z: subí o bajá el mouse y tocá, o escribí la altura (500, -200) y Enter. Z vuelve a la planta · Esc cancela.`:`Tocá el destino, o escribí la distancia (6000), @dx,dy, @dx,dy,dz o largo<ángulo y Enter. Z: mover en altura · Shift: recto${o==='copy'?' · Enter termina':''} · Esc cancela.`;
 else if(o==='rotate')t=F.ax&&F.ax!=='z'?`Girando sobre el eje ${F.ax.toUpperCase()}: mové el mouse a los costados o escribí el ángulo (90, -45) y Enter. X, Y o Z cambian el eje · Shift: de a 15° · Esc cancela.`:'Mové el mouse o escribí el ángulo en grados (90, -45) y Enter. X o Y: girar sobre un eje horizontal (poner de costado) · Shift: de a 15° · Esc cancela.';
 else t=F.ref?'Mové el mouse: la distancia al punto fijo da el tamaño. Tocá para aplicar o escribí el factor.':'Escribí el factor (2 = el doble, 0.5 = la mitad, 150%) y Enter, o tocá un punto de referencia y después el nuevo tamaño.';
 say(t);$('dIn').placeholder=o==='paste'?'x,y':!F.base?'x,y':o==='rotate'?`Ángulo (°) · eje ${(F.ax||'z').toUpperCase()}`:o==='scale'?'Factor (2, 0.5)':F.z?'Altura en Z (500, -200)':'Distancia, @dx,dy o @dx,dy,dz'}
function xfFrom(p,shift,z){const F=XF,b=F&&F.base;if(!b||!p)return null;
 if(F.op==='rotate'){if(F.ax&&F.ax!=='z'){// eje horizontal: el ángulo sale del movimiento horizontal del mouse desde que se eligió el eje (medio grado por píxel)
   const e=XMV;if(!e)return null;if(F.ax0==null)F.ax0=e.clientX;let a=(e.clientX-F.ax0)*.5;if(shift)a=Math.round(a/15)*15;else if(ORTHO)a=Math.round(a/90)*90;else a=Math.round(a);return xfOf(b,normA(a),1,[0,0],F.ax,F.bz)}
  if(Math.hypot(p[0]-b[0],p[1]-b[1])<1e-9)return null;let a=angDeg(p[0]-b[0],p[1]-b[1]);if(shift)a=Math.round(a/15)*15;else if(ORTHO)a=Math.round(a/90)*90;return xfOf(b,normA(a))}
 if(F.op==='scale'){if(!F.ref)return null;const d0=Math.hypot(F.ref[0]-b[0],F.ref[1]-b[1]),d1=Math.hypot(p[0]-b[0],p[1]-b[1]);if(d0<1e-9||d1<1e-9)return null;return xfOf(b,0,d1/d0,[0,0],'z',F.basez||0)}
 // con referencias 3D, el destino enganchado a una pieza también da la altura (esquina sobre esquina)
 return xfOf(b,0,1,[p[0]-b[0],p[1]-b[1],z!=null?z-(F.basez||0):(F.dzKeep||0)])}
function xfResolve(e){const F=XF,mv=F.base&&['move','copy','paste'].includes(F.op);return pickPt(e,{last:F.base,ortho:mv&&ORTHO!==!!e.shiftKey,skip:F.base&&F.op!=='scale'?F.A:null})}
// mover en altura: distancia a lo largo de la vertical del punto de referencia (rayo del mouse contra esa vertical); de frente, por el movimiento vertical en pantalla
function zDist(Z,e){const {ray}=rayAt(e),O=ray.ray.origin,v=ray.ray.direction,P0=new THREE.Vector3(Z.r[0],Z.r[1],Z.r[2]||0),w0=P0.clone().sub(O),b=v.z,den=1-b*b,r=canvas.getBoundingClientRect();
 const dc=camera.position.distanceTo(P0),wpp=camera.isOrthographicCamera?(camera.top-camera.bottom)/(camera.zoom||1)/(r.height||1):2*dc*Math.tan((camera.fov||40)*Math.PI/360)/(r.height||1);
 const t=den<.03?-(e.clientY)*wpp:(b*v.dot(w0)-w0.z)/den;if(Z.t0==null)Z.t0=t;const st=Math.pow(10,Math.floor(Math.log10(Math.max(wpp*2,1e-3))));return Math.round((t-Z.t0)/st)*st}
function zToggle(S,X,ev){if(S.z){S.dzKeep=(S.X&&S.X.dz)||S.dzKeep||0;S.z=null;return false}const d=X?X.d:[0,0];S.z={dxy:d.slice(),keep:(X&&X.dz)||S.dzKeep||0,r:[S.base[0]+d[0],S.base[1]+d[1],0],t0:null};if(ev)zDist(S.z,ev);return true}
function zX(S,e){const Z=S.z;return xfOf(S.base,0,1,[Z.dxy[0],Z.dxy[1],Z.keep+zDist(Z,e)])}
function zTip(S,X,e,copy){const tp=$('dtip'),sn=$('dsnap'),r=canvas.getBoundingClientRect();sn.hidden=true;tp.textContent=`${copy?'Copia · ':''}Z ${X.dz>=0?'+':''}${fmtL(X.dz)}`;tp.style.left=(e.clientX-r.left+16)+'px';tp.style.top=(e.clientY-r.top+16)+'px';tp.hidden=false}
function xfAxis(ax){const F=XF;if(!F||F.op!=='rotate')return;ax=ax||({z:'x',x:'y',y:'z'})[F.ax||'z'];F.ax=ax;F.ax0=null;
 if(ax!=='z'){const B=xfBounds(F.A);F.bz=F.basez!=null?F.basez:B?(B.min.z+B.max.z)/2:0;if(!F.base&&B)F.base=[(B.min.x+B.max.x)/2,(B.min.y+B.max.y)/2]}
 F.X=null;xfShow(F.A,null);drawBtns();xfHint();say(ax==='z'?'Girar alrededor del eje Z (vertical)':`Girar alrededor del eje ${ax.toUpperCase()}: el eje pasa por el centro de lo seleccionado. Mové el mouse a los costados o escribí el ángulo`)}
function xfZ(){const F=XF;if(F&&F.op==='rotate')return xfAxis('z');if(!F||!['move','copy','paste'].includes(F.op))return;if(!F.base)return say('Primero tocá el punto base; después Z para moverlo en altura');const on=zToggle(F,F.X,XMV);F.mag=null;drawBtns();xfHint();if(on)say('Eje Z: subí o bajá el mouse y tocá, o escribí la altura (500, -200) y Enter. Z vuelve a la planta')}
function xfMoveQ(e){XMV=e;if(XF.z&&XF.base){if(XF.raf)return;XF.raf=requestAnimationFrame(()=>{if(!XF||!XF.z)return;XF.raf=0;const ev=XMV;XF.X=zX(XF,ev);XF.cur=[XF.base[0]+XF.X.d[0],XF.base[1]+XF.X.d[1]];xfShow(XF.A,XF.X,XF.op==='copy'||XF.op==='paste');xfGuide();zTip(XF,XF.X,ev,XF.op!=='move')});return}
 if(XF.raf)return;XF.raf=requestAnimationFrame(()=>{if(!XF)return;XF.raf=0;const ev=XMV,r=xfResolve(ev);if(!r)return;XF.cur=r.p;XF.curz=r.z;XF.snap=r.snap;XF.X=xfFrom(r.p,ev.shiftKey,r.z);XF.mag=XF.base&&XF.X&&['move','copy','paste'].includes(XF.op)?magnet(XF.ids,XF.A,XF.X):null;if(XF.mag)XF.X=XF.mag.X;
 xfShow(XF.A,XF.X,XF.op==='copy'||XF.op==='paste');xfGuide();xfMarks()})}
function xfMarks(){const F=XF,sn=$('dsnap'),tp=$('dtip');if(F&&F.z&&F.X&&XMV)return zTip(F,F.X,XMV,F.op!=='move');if(!F||!F.cur){sn.hidden=true;tp.hidden=true;return}if(F.mag&&magMark(F.mag,F.op!=='move'))return;const r=canvas.getBoundingClientRect(),q=toScr(new THREE.Vector3(F.cur[0],F.cur[1],F.curz||0),r);
 if(F.snap){sn.innerHTML=`<svg viewBox="0 0 16 16">${SNAPSVG[F.snap]}</svg><span>${SNAPN[F.snap]}</span>`;sn.style.left=q[0]+'px';sn.style.top=q[1]+'px';sn.hidden=false}else sn.hidden=true;
 const X=F.X,t=!F.base?`X ${fmt(F.cur[0],0)} · Y ${fmt(F.cur[1],0)}`:!X?(F.op==='scale'?'Tocá la referencia':''):F.op==='rotate'?`${xfHz(X)?'Eje '+X.ax.toUpperCase()+' · ':''}${fmt(X.a,1)}°`:F.op==='scale'?`× ${fmt(X.s,3)}`:`${fmtL(Math.hypot(X.d[0],X.d[1]))} · ${fmt(angDeg(X.d[0],X.d[1]),1)}°`;
 tp.textContent=t;tp.hidden=!t;tp.style.left=(q[0]+16)+'px';tp.style.top=(q[1]+16)+'px'}
function xfClick(e){if(XF.z&&XF.base){const X=zX(XF,e);return xfCommit(X)}const r=xfResolve(e);if(!r)return say('Tocá sobre el plano');if(XF.base&&XF.mag&&XF.X&&['move','copy','paste'].includes(XF.op))return xfCommit(XF.X);XF.cur=r.p;XF.curz=r.z;xfPoint(r.p,{shift:e.shiftKey,z:r.z})}
function xfPoint(p,{shift,z}={}){const F=XF;if(!F)return;
 if(!F.base){F.base=p;F.basez=z!=null?z:null;xfHint();return}
 if(F.op==='scale'&&!F.ref){if(Math.hypot(p[0]-F.base[0],p[1]-F.base[1])<1e-6)return say('La referencia tiene que estar lejos del punto fijo');F.ref=p;xfHint();return}
 const X=xfFrom(p,shift,z);if(X)xfCommit(X)}
function xfCommit(X){const F=XF;if(!F)return;if(xfNone(X))return say('No hay nada que cambiar: el destino coincide con el punto base');const copy=F.op==='copy'||F.op==='paste';
 xfShow(F.A,null);const MG=F.mag&&F.mag.X===X?F.mag:null;F.mag=null;const res=xfApply(F.ids,X,copy);if(res.ids.length)F.n++;xfReport(F.op,res,X,F);if(['move','copy','paste'].includes(F.op))joinAfter(res,MG,copy,F.ids);
 if(F.op==='copy'&&res.ids.length){F.X=null;if(F.z){F.z.t0=null}xfGuide();return}xfEnd(true)}  // Copiar sigue desde el mismo punto base, como en AutoCAD
function xfInput(s){const F=XF;if(!F)return false;s=String(s||'').trim().replace(/\s+/g,'').replace(/°$/,'');if(!s)return false;
 if(!F.base){const p=parsePt(s.replace(/^@/,'#'),null,null);if(typeof p==='string'){say(p);return false}xfPoint(p);return true}
 if(F.op==='rotate'){if(!/^-?\d+(\.\d+)?$/.test(s)){say('Escribí el ángulo en grados, por ejemplo 90 o -45');return false}xfCommit(xfOf(F.base,normA(+s),1,[0,0],F.ax||'z',F.bz||0));return true}
 if(F.op==='scale'){const m=s.match(/^(\d+(?:\.\d+)?)(%)?$/);if(!m||!(+m[1]>0)){say('Escribí un factor mayor que cero: 2, 0.5 o 150%');return false}xfCommit(xfOf(F.base,0,m[2]?+m[1]/100:+m[1]));return true}
 const m3=s.match(/^@(-?\d+(?:\.\d+)?)(mm|cm|m|in)?,(-?\d+(?:\.\d+)?)(mm|cm|m|in)?,(-?\d+(?:\.\d+)?)(mm|cm|m|in)?$/);if(m3){xfCommit(xfOf(F.base,0,1,[toMM(m3[1],m3[2]),toMM(m3[3],m3[4]),toMM(m3[5],m3[6])]));return true}
 if(F.z){const mz=s.match(/^(-?\d+(?:\.\d+)?)(mm|cm|m|in)?$/);if(!mz){say(`En el eje Z escribí la altura (en ${UNI.u}): 500 sube, -200 baja`);return false}xfCommit(xfOf(F.base,0,1,[F.z.dxy[0],F.z.dxy[1],F.z.keep+toMM(mz[1],mz[2])]));return true}
 const p=parsePt(s,F.base,F.cur);if(typeof p==='string'){say(p);return false}xfCommit(xfOf(F.base,0,1,[p[0]-F.base[0],p[1]-F.base[1],F.dzKeep||0]));return true}
function xfBar(k){if(k==='ax')return xfAxis();if(k==='z')return xfZ();if(k==='orto'||k==='snap')return drawToggle(k);if(k==='ok'||k==='x')xfEnd()}
function xfInKey(e){const t=e.target;if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(t.value.trim()){if(xfInput(t.value))t.value=''}else xfFinish();if(!XF)t.blur()}
 else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(t.value)t.value='';else{t.blur();xfEnd()}}}
function xfKey(e,tg){const stop=()=>{e.preventDefault();e.stopImmediatePropagation&&e.stopImmediatePropagation();e.stopPropagation&&e.stopPropagation()};
 if(XDRAG){if(e.key==='Escape'){xfDragCancel();stop()}else if(String(e.key).toLowerCase()==='z'&&!(e.ctrlKey||e.metaKey)&&XDRAG.on){const D=XDRAG;zToggle(D,D.X,XMV);D.mag=null;say(D.z?'Eje Z: subí o bajá el mouse y soltá. Z vuelve a la planta':'Planta: mové en X e Y');stop()}return}if(tg)return;const k=e.key,lk=String(k).toLowerCase(),mod=e.ctrlKey||e.metaKey;
 if(/^[0-9.,@#<\-%]$/.test(k)&&!mod){const i=$('dIn');i.value+=k;i.focus()}else if(k==='Enter'||k===' ')xfFinish();else if(k==='Escape')xfEnd();
 else if(lk==='z'&&!mod&&!e.altKey)xfZ();else if((lk==='x'||lk==='y')&&!mod&&!e.altKey&&XF&&XF.op==='rotate')xfAxis(lk);else if(k==='F8'||(lk==='o'&&!mod))drawToggle('orto');else if(k==='F3')drawToggle('snap');else if(k!=='Backspace'&&k!=='Delete')return;stop()}

/* --- portapapeles (Ctrl+C / Ctrl+V) --- */
function xfClip(){const ids=sel.filter(id=>{const o=byId(id);return o&&o.type!=='DXF'});if(!ids.length)return say('Los planos importados no se copian al portapapeles');const b=xfBounds(xfAffected(xfSet(ids)));
 CLIP={ids,base:b?[b.min.x,b.min.y]:[0,0]};say(`Copiado: ${ids.length===1?'1 objeto':ids.length+' objetos'} · Ctrl+V para pegar donde toques`)}
function xfPaste(){if(!CLIP)return say('El portapapeles de WebCAD está vacío: seleccioná algo y Ctrl+C');const ids=CLIP.ids.filter(id=>byId(id));if(!ids.length)return say('Lo copiado ya no existe');
 if(DRAW)drawFinish(false);xfEnd(true);xfBoxClose();xfBegin('paste',ids,CLIP.base.slice())}

/* --- arrastrar lo seleccionado (Photoshop): Alt o Ctrl al soltar copia, Shift recto, Esc cancela --- */
function hitSel(e){const {ray}=rayAt(e),h=ray.intersectObjects(pickables(),false).find(h=>h.object.userData.id&&sel.includes(h.object.userData.id)&&!isLocked(byId(h.object.userData.id)));return h?h.object.userData.id:null}
function xfDragCancel(){const D=XDRAG;XDRAG=null;controls.enabled=true;canvas.style.cursor='';$('dsnap').hidden=true;$('dtip').hidden=true;if(D&&D.on){xfShow(D.A,null);say('Movimiento cancelado')}}
if(THREE){
 window.addEventListener('pointerdown',e=>{if(XDRAG)return xfDragCancel();if(e.target!==canvas||e.button!==0||!e.isPrimary||DRAW||XF||PP||measuring||!sel.length||pickModes()||(GZ&&(GZ.tc.axis||GZ.tc.dragging)))return;
  const ids=sel.filter(id=>{const o=byId(id);return o&&o.type!=='DXF'});if(ids.length!==sel.length||!hitSel(e))return; // un plano importado se mueve con el comando Mover, no arrastrando
  const P=pickPt(e,{});if(!P)return;controls.enabled=false;const S=xfSet(ids);XDRAG={x:e.clientX,y:e.clientY,base:P.p,basez:P.z!=null?P.z:null,ids,S,A:xfAffected(S),on:false,X:null,copy:false}},true);
 window.addEventListener('pointermove',e=>{const D=XDRAG;if(!D)return;XMV=e;if(!D.on){if(Math.hypot(e.clientX-D.x,e.clientY-D.y)<=5)return;D.on=true;canvas.style.cursor='move'}
  if(D.z){D.copy=e.altKey||e.ctrlKey||e.metaKey;D.X=zX(D,e);xfShow(D.A,D.X,D.copy);zTip(D,D.X,e,D.copy);return}
  const P=pickPt(e,{last:D.base,ortho:ORTHO!==!!e.shiftKey,skip:D.A});if(!P)return;D.copy=e.altKey||e.ctrlKey||e.metaKey;D.X=xfOf(D.base,0,1,[P.p[0]-D.base[0],P.p[1]-D.base[1],P.z!=null&&P.snap!=='f3'?P.z-(D.basez||0):(D.dzKeep||0)]);D.mag=D.X.dz?null:magnet(D.ids,D.A,D.X);if(D.mag)D.X=D.mag.X;xfShow(D.A,D.X,D.copy);if(magMark(D.mag,D.copy))return;
  const r=canvas.getBoundingClientRect(),q=toScr(new THREE.Vector3(P.p[0],P.p[1],P.z||0),r),sn=$('dsnap'),tp=$('dtip');
  if(P.snap){sn.innerHTML=`<svg viewBox="0 0 16 16">${SNAPSVG[P.snap]}</svg><span>${SNAPN[P.snap]}</span>`;sn.style.left=q[0]+'px';sn.style.top=q[1]+'px';sn.hidden=false}else sn.hidden=true;
  tp.textContent=`${D.copy?'Copia · ':''}${fmtL(Math.hypot(D.X.d[0],D.X.d[1]))}`;tp.style.left=(q[0]+16)+'px';tp.style.top=(q[1]+16)+'px';tp.hidden=false},true);
 window.addEventListener('pointerup',e=>{const D=XDRAG;if(!D)return;XDRAG=null;controls.enabled=true;canvas.style.cursor='';$('dsnap').hidden=true;$('dtip').hidden=true;if(!D.on)return;
  xfShow(D.A,null);if(!D.X||xfNone(D.X))return;const res=xfApply(D.ids,D.X,D.copy);xfReport(D.copy?'copy':'move',res,D.X,D);joinAfter(res,D.mag,D.copy,D.ids)},true);
 window.addEventListener('pointercancel',()=>{if(XDRAG)xfDragCancel()},true);
 let hvX=0;canvas.addEventListener('pointermove',e=>{if(e.buttons||XDRAG||DRAW||XF||measuring||e.pointerType==='touch'||!sel.length)return;const now=performance.now();if(now-hvX<90)return;hvX=now;canvas.style.cursor=hitSel(e)&&!sel.some(id=>byId(id)?.type==='DXF')?'move':''})}

/* --- empujar con las flechas: el paso es una medida redonda según el zoom; Shift multiplica por 10 --- */
function nudgeStep(){const r=canvas.getBoundingClientRect(),d=camera.position.distanceTo(controls.target),px=2*d*Math.tan(camera.fov*D2R/2)/(r.height||1);return Math.pow(10,Math.round(Math.log10(Math.max(px*10,1e-3))))}
function nudge(dx,dy,dz=0){const ids=sel.filter(id=>byId(id));if(!ids.length)return;const X=xfOf([0,0],0,1,[dx,dy,dz]),S=xfSet(ids);xfReport('move',xfApply(ids,X,false),X,{S,A:xfAffected(S)})}

/* --- caja de transformación (T): adentro mueve, las esquinas amplían, la manija de arriba gira --- */
function planePt(e){const {ray}=rayAt(e),h=new THREE.Vector3();return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),0),h)?[h.x,h.y]:null}
function xfBoxToggle(){if(XBOX){xfBoxClose();return say('Caja de transformación cerrada')}if(!THREE)return say('El motor 3D no está disponible');if(DRAW)drawFinish(false);xfEnd(true);
 if(!sel.filter(id=>byId(id)).length)return say('Transformar: primero seleccioná uno o más objetos y tocá T');const s=$('xbox');
 s.innerHTML='<polygon class="xb-in" data-h="in"/><line class="xb-l"/>'+[0,1,2,3].map(i=>`<rect class="xb-c xb-c${i}" data-h="c${i}" width="12" height="12"/>`).join('')+'<circle class="xb-r" data-h="r" r="7"/>';
 XBOX={drag:null};xfBoxUpd(true);if(XBOX)say('Caja de transformación: arrastrá adentro para mover (Alt copia), una esquina para ampliar (Alt desde el centro) o el círculo de arriba para girar (Shift de a 15°). T, Enter o Esc la cierran.')}
function xfBoxClose(){if(!XBOX)return;if(XBOX.drag)xfShow(XBOX.drag.A,null);XBOX=null;const s=$('xbox');s.hidden=true;s.innerHTML=''}
function xfBoxUpd(force){const B=XBOX;if(!B||B.drag)return;const ids=sel.filter(id=>byId(id));if(!ids.length)return xfBoxClose();
 if(force||B.rt!==RT||B.key!==ids.join()){B.rt=RT;B.key=ids.join();B.ids=ids;B.S=xfSet(ids);B.A=xfAffected(B.S);const b=xfBounds(B.A);if(!b)return xfBoxClose();B.b=[b.min.x,b.min.y,b.max.x,b.max.y]}xfBoxDraw()}
const xfCorners=(b,X)=>{const C=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]];return X?C.map(p=>xfPt(X,p)):C};
function xfBoxDraw(X){const B=XBOX,s=$('xbox');if(!B||!B.b)return;const r=canvas.getBoundingClientRect(),C=xfCorners(B.b,X).map(p=>toScr(new THREE.Vector3(p[0],p[1],0),r)),q=s.children;if(!q.length)return;
 const cx=(C[0][0]+C[2][0])/2,cy=(C[0][1]+C[2][1])/2,tx=(C[2][0]+C[3][0])/2,ty=(C[2][1]+C[3][1])/2,L=Math.hypot(tx-cx,ty-cy)||1,rx=tx+(tx-cx)/L*30,ry=ty+(ty-cy)/L*30;
 q[0].setAttribute('points',C.map(p=>p.join(',')).join(' '));const l=q[1];l.setAttribute('x1',tx);l.setAttribute('y1',ty);l.setAttribute('x2',rx);l.setAttribute('y2',ry);
 for(let i=0;i<4;i++){q[2+i].setAttribute('x',C[i][0]-6);q[2+i].setAttribute('y',C[i][1]-6)}q[6].setAttribute('cx',rx);q[6].setAttribute('cy',ry);s.hidden=false}
{const s=$('xbox');
 s.addEventListener('pointerdown',e=>{const B=XBOX,h=e.target.closest&&e.target.closest('[data-h]');if(!B||!h||e.button!==0||!B.b)return;e.preventDefault();e.stopPropagation();const p0=h.dataset.h==='in'?(pickPt(e,{})||{}).p:planePt(e);if(!p0)return;
  const b=B.b;B.drag={k:h.dataset.h,p0,ids:B.ids,S:B.S,A:B.A,X:null,copy:false,ctr:[(b[0]+b[2])/2,(b[1]+b[3])/2],C:xfCorners(b)};try{s.setPointerCapture(e.pointerId)}catch(_){}});
 s.addEventListener('pointermove',e=>{const B=XBOX,G=B&&B.drag;if(!G)return;const P=G.k==='in'?pickPt(e,{last:G.p0,ortho:ORTHO!==!!e.shiftKey,skip:G.A}):{p:planePt(e)},p=P&&P.p;if(!p)return;let t;
  if(G.k==='in'){G.copy=e.altKey||e.ctrlKey||e.metaKey;G.X=xfOf(G.p0,0,1,[p[0]-G.p0[0],p[1]-G.p0[1]]);t=`${G.copy?'Copia · ':''}${fmtL(Math.hypot(G.X.d[0],G.X.d[1]))}`}
  else if(G.k==='r'){let a=normA(angDeg(p[0]-G.ctr[0],p[1]-G.ctr[1])-angDeg(G.p0[0]-G.ctr[0],G.p0[1]-G.ctr[1]));if(e.shiftKey)a=Math.round(a/15)*15;G.X=xfOf(G.ctr,a);t=`${fmt(a,1)}°`}
  else{const i=+G.k.slice(1),c=G.C[i],f=e.altKey?G.ctr:G.C[(i+2)%4],v=[c[0]-f[0],c[1]-f[1]],L2=v[0]*v[0]+v[1]*v[1];if(L2<1e-12)return;const k=Math.max(((p[0]-f[0])*v[0]+(p[1]-f[1])*v[1])/L2,.01);G.X=xfOf(f,0,k);t=`× ${fmt(k,3)}`}
  xfShow(G.A,G.X,G.copy);xfBoxDraw(G.X);const tp=$('dtip'),r=canvas.getBoundingClientRect();tp.textContent=t;tp.style.left=(e.clientX-r.left+16)+'px';tp.style.top=(e.clientY-r.top+16)+'px';tp.hidden=false});
 const up=()=>{const B=XBOX,G=B&&B.drag;if(!G)return;B.drag=null;$('dtip').hidden=true;xfShow(G.A,null);if(G.X&&!xfNone(G.X))xfReport(G.k==='in'?(G.copy?'copy':'move'):G.k==='r'?'rotate':'scale',xfApply(G.ids,G.X,G.copy),G.X,G);xfBoxUpd(true)};
 s.addEventListener('pointerup',up);s.addEventListener('pointercancel',up);
 // la rueda sobre la caja sigue haciendo zoom
 s.addEventListener('wheel',e=>{e.preventDefault();canvas.dispatchEvent(new WheelEvent('wheel',{deltaX:e.deltaX,deltaY:e.deltaY,deltaMode:e.deltaMode,clientX:e.clientX,clientY:e.clientY,ctrlKey:e.ctrlKey,shiftKey:e.shiftKey,bubbles:true,cancelable:true}))},{passive:false})}

/* --- teclas: D mover, C copiar, G girar, E escalar, T caja, Ctrl+C / Ctrl+V, flechas --- */
document.addEventListener('keydown',e=>{if(DRAW||XF||XDRAG||SK.o||$('modal').classList.contains('on'))return;const tg=e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]');if(tg)return;
 const k=e.key,lk=String(k).toLowerCase(),mod=e.ctrlKey||e.metaKey;
 if(XBOX&&(k==='Enter'||k==='Escape')){if(k==='Enter')e.preventDefault();xfBoxClose();if(k==='Enter')say('Caja de transformación cerrada');return}
 if(mod&&!e.altKey&&!e.shiftKey&&lk==='c'){if(String(window.getSelection?window.getSelection():'').trim()||!sel.length)return;e.preventDefault();return xfClip()}
 if(mod&&!e.altKey&&!e.shiftKey&&lk==='v'){if(!CLIP)return;e.preventDefault();return xfPaste()}
 if(mod||e.altKey)return;
 if(lk==='d')act('xmove');else if(lk==='c')act('xcopy');else if(lk==='g')act('xrot');else if(lk==='e')act('xscale');else if(lk==='t')act('xbox');
 else if((k==='PageUp'||k==='PageDown')&&sel.length){e.preventDefault();const s=nudgeStep()*(e.shiftKey?10:1);nudge(0,0,k==='PageUp'?s:-s)}
 else if(/^Arrow/.test(k)&&sel.length){e.preventDefault();const s=nudgeStep()*(e.shiftKey?10:1),v={ArrowLeft:[-s,0],ArrowRight:[s,0],ArrowUp:[0,s],ArrowDown:[0,-s]}[k];nudge(v[0],v[1])}});

{const term=App.terminar;Object.assign(App,{
 transformar:(ids,o={})=>{ids=Array.isArray(ids)?ids:[ids];const b=o.base||[0,0],X=o.op==='rotate'?xfOf(b,o.angle,1,[0,0],o.axis||'z',o.bz||0):o.op==='scale'?xfOf(b,0,o.factor):xfOf(b,0,1,o.d||[0,0]);const r=xfApply(ids,X,o.op==='copy');return {ids:r.ids,avisos:[...r.W]}},
 comando:k=>{xfStart({mover:'move',copiar:'copy',girar:'rotate',escalar:'scale'}[k]||k);return !!XF},copiarSel:()=>{xfClip();return !!CLIP},pegar:()=>{xfPaste();return !!XF},
 cajaTransformar:()=>{xfBoxToggle();return !!XBOX},_sel:ids=>{sel=(Array.isArray(ids)?ids:[ids]).filter(id=>byId(id))},terminar:c=>{if(XF){xfFinish();return null}return term(c)},_xf:{xfPt,xfOf,nudgeStep,eje:a=>{xfAxis(a);return XF?XF.ax:null},z:()=>{xfZ();return !!(XF&&XF.z)},nudge,estado:()=>XF?{op:XF.op,base:XF.base,z:!!XF.z}:null}})}
