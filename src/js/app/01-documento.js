/* ======= App::Document — objetos, propiedades, recálculo ======= */
let doc={objects:[],blobs:{}};
let RT={};const DXFC=new Map();let sel=[];const undo=[],redo=[];
const PL=[{k:'px',l:'Posición X',t:'num',d:0},{k:'py',l:'Posición Y',t:'num',d:0},{k:'pz',l:'Posición Z',t:'num',d:0},{k:'rx',l:'Rotación X (°)',t:'num',d:0},{k:'ry',l:'Rotación Y (°)',t:'num',d:0},{k:'rz',l:'Rotación Z (°)',t:'num',d:0}];
const MATS={none:['—',0],steel:['Acero',7.85],inox:['Acero inoxidable',8.0],al:['Aluminio',2.70],cu:['Cobre',8.96],brass:['Bronce/latón',8.5],pla:['PLA',1.24],abs:['ABS',1.04],nylon:['Nylon',1.15],wood:['Madera',0.6],conc:['Hormigón',2.4],glass:['Vidrio',2.5],custom:['Otra densidad',0]};
const MATP=[{k:'color',l:'Color',t:'color',d:'#cfd4dc'},{k:'mat',l:'Material',t:'sel',o:Object.entries(MATS).map(([k,v])=>[k,v[1]?v[0]+' ('+String(v[1]).replace('.',',')+' g/cm³)':v[0]]),d:'none'},{k:'dens',l:'Densidad (g/cm³)',t:'num',d:1,show:p=>p.mat==='custom'},{k:'acab',l:'Terminación',t:'sel',o:[['mate','Mate'],['satin','Satinado'],['brillo','Brillante'],['metal','Metálico'],['trans','Translúcido']],d:'satin'},{k:'layer',l:'Capa',t:'layer',d:'0'}];
const CATC={bim:'#8a6d1f',sp:'#5b6475',part:'#1240e0',sk:'#178a4c',pd:'#b5531c',bool:'#7a3fc2',dr:'#0d7c8c',dxf:'#c22f6b'};
const placeM=p=>new THREE.Matrix4().compose(new THREE.Vector3(+p.px||0,+p.py||0,+p.pz||0),new THREE.Quaternion().setFromEuler(new THREE.Euler((+p.rx||0)*D2R,(+p.ry||0)*D2R,(+p.rz||0)*D2R,'ZYX')),new THREE.Vector3(1,1,1));
const basis=pl=>pl==='XZ'?new THREE.Matrix4().makeBasis(new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(0,-1,0)):pl==='YZ'?new THREE.Matrix4().makeBasis(new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0)):new THREE.Matrix4();
const pos=(v,n)=>{if(!(v>0))throw new Error(n+' debe ser mayor que 0');return +v};
const solid=r=>{if(!r||!r.polys)throw new Error('La referencia no es un sólido');return r.polys};
const sketchOf=r=>{if(!r||!r.shapes)throw new Error('La referencia no es un Sketch');if(!r.shapes.length)throw new Error('El Sketch no tiene contornos cerrados');return r};
const ccw=(L,want)=>(C.sarea(L)>0)===want?L:L.slice().reverse();
function capTris(sh){const o=ccw(sh.outer,true),h=sh.holes.map(x=>ccw(x,false));const all=[o,...h].flat();
 const t=THREE.ShapeUtils.triangulateShape(o.map(q=>new THREE.Vector2(q[0],q[1])),h.map(x=>x.map(q=>new THREE.Vector2(q[0],q[1]))));
 return t.map(([a,b,c])=>{a=all[a];b=all[b];c=all[c];return (b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])<0?[a,c,b]:[a,b,c]})}
function prism(shapes,z0,z1){const out=[];for(const sh of shapes){for(const L of [ccw(sh.outer,true),...sh.holes.map(x=>ccw(x,false))])for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length],p=C.mkPoly([[a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1],[a[0],a[1],z1]]);if(p)out.push(p)}
 for(const [a,b,c] of capTris(sh)){const t=C.mkPoly([[a[0],a[1],z1],[b[0],b[1],z1],[c[0],c[1],z1]]),u=C.mkPoly([[a[0],a[1],z0],[c[0],c[1],z0],[b[0],b[1],z0]]);t&&out.push(t);u&&out.push(u)}}return out}
let SIDE=null;
function revolve(shapes,ang,axisU){const P=(q,t)=>[q[0]*Math.cos(t),q[1],q[0]*Math.sin(t)];
 const sides=(L,A,N,out)=>{for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];for(let j=0;j<N;j++){const t0=A*j/N,t1=A*(j+1)/N,f=[P(a,t0),P(b,t0),P(b,t1),P(a,t1)];const p=C.mkPoly(SIDE===false?f.reverse():f);if(p)out.push(p)}}};
 if(SIDE===null){SIDE=true;const t=[];sides([[1,0],[2,0],[2,1],[1,1]],2*Math.PI,16,t);SIDE=C.volume(t)>0}
 const A=Math.min(360,ang)*D2R,full=ang>=359.999,N=Math.max(8,Math.ceil(72*A/(2*Math.PI))),out=[];
 for(let sh of shapes){if(axisU)sh={outer:sh.outer.map(q=>[q[1],q[0]]),holes:sh.holes.map(h=>h.map(q=>[q[1],q[0]]))};
  for(const L of [sh.outer,...sh.holes])if(L.some(q=>q[0]<-1e-9))throw new Error('El perfil cruza el eje de revolución');
  for(const L of [ccw(sh.outer,true),...sh.holes.map(x=>ccw(x,false))])sides(L,A,N,out);
  if(!full)for(const [a,b,c] of capTris(sh)){const s=C.mkPoly([P(a,0),P(c,0),P(b,0)]),e=C.mkPoly([P(a,A),P(b,A),P(c,A)]);s&&out.push(s);e&&out.push(e)}}
 let r=out;if(axisU)r=C.xform(r,new THREE.Matrix4().makeBasis(new THREE.Vector3(0,1,0),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1)).elements);return C.orient(r)}
function profile(p,get){const a=+p.a,b=+p.b,cx=+p.cx||0,cy=+p.cy||0,L=[];
 switch(p.prof){
  case 'rect':pos(a,'Ancho');pos(b,'Alto');return [{outer:[[cx-a/2,cy-b/2],[cx+a/2,cy-b/2],[cx+a/2,cy+b/2],[cx-a/2,cy+b/2]],holes:[]}];
  case 'circle':pos(a,'Radio');for(let i=0;i<96;i++){const t=2*Math.PI*i/96;L.push([cx+a*Math.cos(t),cy+a*Math.sin(t)])}return [{outer:L,holes:[]}];
  case 'ring':pos(a,'Radio');pos(b,'Radio interior');if(b>=a)throw new Error('El radio interior debe ser menor');{const H=[];for(let i=0;i<96;i++){const t=2*Math.PI*i/96;L.push([cx+a*Math.cos(t),cy+a*Math.sin(t)]);H.push([cx+b*Math.cos(t),cy+b*Math.sin(t)])}return [{outer:L,holes:[H]}]}
  case 'poly':{pos(a,'Radio');const n=Math.max(3,Math.round(+p.n||6));for(let i=0;i<n;i++){const t=2*Math.PI*i/n+Math.PI/2;L.push([cx+a*Math.cos(t),cy+a*Math.sin(t)])}return [{outer:L,holes:[]}]}
  case 'slot':{pos(a,'Largo');pos(b,'Radio');for(let i=0;i<=32;i++){const t=-Math.PI/2+Math.PI*i/32;L.push([cx+a/2+b*Math.cos(t),cy+b*Math.sin(t)])}for(let i=0;i<=32;i++){const t=Math.PI/2+Math.PI*i/32;L.push([cx-a/2+b*Math.cos(t),cy+b*Math.sin(t)])}return [{outer:L,holes:[]}]}
  case 'pts':{const q=String(p.pts||'').split(/[;\n]/).map(s=>s.trim()).filter(Boolean).map(s=>s.split(/[ ,]+/).map(Number));if(q.length<3||q.some(v=>v.length<2||v.some(x=>!isFinite(x))))throw new Error('Escribí al menos 3 puntos "x,y" separados por ;');return [{outer:q.map(v=>[v[0]+cx,v[1]+cy]),holes:[]}]}
  case 'draw':{let S;try{S=JSON.parse(p.geo)}catch{}if(!S||!S.P)throw new Error('Abrí el editor de Sketch para dibujar');const L=C.skLoops(S).map(l=>l.map(q=>[q[0]+cx,q[1]+cy])).sort((x,y)=>Math.abs(C.sarea(y))-Math.abs(C.sarea(x)));if(!L.length)throw new Error('El dibujo no tiene contornos cerrados');return C.shapesFrom(L,C.nest(L),-1)}
  case 'dxf':{const r=get(p.dxf);if(!r.dxf)throw new Error('La referencia no es un DXF importado');const g=r.dxf,s=+r.scale||1,idx=Math.round(+p.loop);if(!g.loops.length)throw new Error('El DXF no tiene contornos cerrados');if(idx>=g.loops.length)throw new Error('Contorno inexistente (hay '+g.loops.length+')');
   const ox=g.off[0],oy=g.off[1],T=q=>[(q[0]+ox)*s+cx,(q[1]+oy)*s+cy];return C.shapesFrom(g.loops,g.nest,idx).map(sh=>({outer:sh.outer.map(T),holes:sh.holes.map(h=>h.map(T))}))}
 }throw new Error('Perfil desconocido')}
function resample(L,N){const P=[0];for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];P.push(P[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}const T=P[L.length],out=[];let j=0;
 for(let k=0;k<N;k++){const d=T*k/N;while(j<L.length-1&&P[j+1]<d)j++;const a=L[j],b=L[(j+1)%L.length],f=(d-P[j])/((P[j+1]-P[j])||1);out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}return out}
function loft(a,b){const N=Math.max(a.shapes[0].outer.length,b.shapes[0].outer.length,64);
 const La=resample(ccw(a.shapes[0].outer,true),N),Lb=resample(ccw(b.shapes[0].outer,true),N);
 const W=(L,M)=>L.map(q=>new THREE.Vector3(q[0],q[1],0).applyMatrix4(M));let A=W(La,a.M),B=W(Lb,b.M);
 const nrm=P=>{const n=new THREE.Vector3();for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];n.x+=(p.y-q.y)*(p.z+q.z);n.y+=(p.z-q.z)*(p.x+q.x);n.z+=(p.x-q.x)*(p.y+q.y)}return n};
 let rev=false;if(nrm(A).dot(nrm(B))<0){B.reverse();rev=true}
 let best=0,bd=Infinity;for(let k=0;k<N;k++){let d=0;for(let i=0;i<N;i+=4)d+=A[i].distanceTo(B[(i+k)%N]);if(d<bd){bd=d;best=k}}B=B.map((_,i)=>B[(i+best)%N]);
 const ca=A.reduce((s2,v)=>s2.add(v),new THREE.Vector3()).divideScalar(N),cb=B.reduce((s2,v)=>s2.add(v),new THREE.Vector3()).divideScalar(N);if(ca.distanceTo(cb)<1e-6)throw new Error('Los dos sketches están en el mismo lugar');
 const T=v=>v.toArray(),side=[];for(let i=0;i<N;i++){const j=(i+1)%N;for(const f of [[A[i],A[j],B[j]],[A[i],B[j],B[i]]]){const p=C.mkPoly(f.map(T));if(p)side.push(p)}}
 const ax=cb.clone().sub(ca).normalize();let far=null,fd=-1;for(const p of side){const c=new THREE.Vector3(...p.v[0]),q=ca.clone().addScaledVector(ax,c.clone().sub(ca).dot(ax)),d=c.distanceTo(q);if(d>fd){fd=d;far={p,c,q}}}
 let out=new THREE.Vector3(...far.p.n).dot(far.c.clone().sub(far.q))<0?side.map(C.flipP):side;
 const cap=(Ls,M,away)=>{for(const [p0,p1,p2] of capTris({outer:Ls,holes:[]})){let f=[p0,p1,p2].map(q=>new THREE.Vector3(q[0],q[1],0).applyMatrix4(M).toArray());let pl=C.mkPoly(f);if(!pl)continue;if(new THREE.Vector3(...pl.n).dot(away)<0)pl=C.flipP(pl);out.push(pl)}};
 cap(La,a.M,ca.clone().sub(cb));cap(Lb,b.M,cb.clone().sub(ca));return C.orient(out)}
const MESHC=new Map();
function parseMesh(u8,name){const ext=name.split('.').pop().toLowerCase(),tris=[],td=new TextDecoder();
 if(ext==='obj'){const V=[];for(const line of td.decode(u8).split('\n')){const a=line.trim().split(/\s+/);if(a[0]==='v')V.push([+a[1],+a[2],+a[3]]);else if(a[0]==='f'){const ix=a.slice(1).map(x=>{const i=parseInt(x);return i<0?V.length+i:i-1});for(let k=1;k<ix.length-1;k++)if(V[ix[0]]&&V[ix[k]]&&V[ix[k+1]])tris.push([V[ix[0]],V[ix[k]],V[ix[k+1]]])}}}
 else{const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),n=u8.length>=84?dv.getUint32(80,true):0;
  if(n>0&&u8.length===84+n*50){for(let i=0;i<n;i++){const o=84+i*50+12,v=k=>[dv.getFloat32(o+k*12,true),dv.getFloat32(o+k*12+4,true),dv.getFloat32(o+k*12+8,true)];tris.push([v(0),v(1),v(2)])}}
  else{const re=/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g,t=td.decode(u8);let m,q=[];while((m=re.exec(t))){q.push([+m[1],+m[2],+m[3]]);if(q.length===3){tris.push(q);q=[]}}}}
 if(tris.length>600000)throw new Error('La malla tiene más de 600.000 triángulos');const P=[];for(const t of tris){const p=C.mkPoly(t);if(p)P.push(p)}if(!P.length)throw new Error('No se encontraron triángulos');return P}
const b64e=u8=>{let s2='';for(let i=0;i<u8.length;i+=32768)s2+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return btoa(s2)},b64d=t=>{const b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
function meshData(blob){if(MESHC.has(blob))return MESHC.get(blob);const t=doc.blobs[blob];if(t==null)throw new Error('Archivo grande: no se guarda en el navegador. Volvé a abrirlo con Abrir.');const P=parseMesh(b64d(t.slice(t.indexOf(':')+1)),t.slice(0,t.indexOf(':')));MESHC.set(blob,P);return P}
function dxfData(blob){if(DXFC.has(blob))return DXFC.get(blob);const t=doc.blobs[blob];if(t==null)throw new Error('Archivo grande: no se guarda en el navegador. Volvé a abrirlo con Abrir.');const g=C.buildGeom(t);DXFC.set(blob,g);return g}

