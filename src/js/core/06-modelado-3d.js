/* ===== Modelado 3D: redondeo y chaflán de aristas, vaciado (shell) y barrido (sweep) =====
   - edgeCut / filletEdges: cada arista recta entre dos caras planas se redondea o achaflana con una herramienta prismática
     (la sección entre la arista y el arco, o el triángulo del chaflán, extruida a lo largo de la arista).
     Arista convexa: se resta material. Arista cóncava (rincón): se agrega. Las aristas se ubican por su punto medio,
     así la operación sigue siendo paramétrica cuando cambia la pieza base.
   - shell: cada vértice se corre hacia adentro de modo que cada cara quede a la distancia del espesor (cuadrados mínimos
     cuando un vértice toca más de tres planos); la pieza menos el interior. Una cara abierta se elige por su dirección.
   - sweep: un contorno 2D recorre una polilínea 3D; en cada quiebre la sección es el corte a inglete (plano bisector).
   Como Part::Fillet, Part::Chamfer, Part::Thickness y Part::Sweep de FreeCAD. */
(function(G){
const C=G.Core;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
 dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]};
// prisma de sección `ring` (puntos 3D en el plano por a, perpendicular a la arista) entre a−ext y b+ext; ring[0] ve a todos (abanico)
function prismAlong(ring,a,b,ext){const d=unit(sub(b,a)),L=len(sub(b,a));let nw=[0,0,0];for(let i=0;i<ring.length;i++){const p=ring[i],q=ring[(i+1)%ring.length];nw=add(nw,cross(p,q))}
 let R=ring;if(dot(nw,d)<0)R=[ring[0],...ring.slice(1).reverse()];
 const R0=R.map(p=>sub(p,mul(d,ext))),R1=R.map(p=>add(p,mul(d,L+ext))),f=[],n=R.length;
 for(let i=0;i<n;i++){const j=(i+1)%n;f.push([R0[i],R0[j],R1[j],R1[i]])}
 for(let i=1;i<n-1;i++){f.push([R1[0],R1[i],R1[i+1]]);f.push([R0[0],R0[i+1],R0[i]])}
 return C.polys(f)}
// herramienta para una arista {a,b,f:[{n,w},{n,w}]} (n normal de la cara, w hacia adentro de la cara desde la arista)
function edgeCut(e,r,kind='fillet',seg=16){if(!e||!e.f||e.f.length!==2||!(r>0))return null;const [F1,F2]=e.f,n1=unit(F1.n),n2=unit(F2.n),w1=unit(F1.w),w2=unit(F2.w);
 if(dot(n1,n2)>.9999||dot(n1,n2)<-.9999)return null;const convex=dot(n2,w1)<0,m1=convex?n1:mul(n1,-1),m2=convex?n2:mul(n2,-1),p=e.a,s=r*.6;
 const Q=add(p,mul(unit(add(m1,m2)),s*1.5));let ring;
 if(kind==='chamfer'){const q1=add(p,mul(w1,r)),q2=add(p,mul(w2,r));ring=[Q,add(q2,mul(m2,s)),q2,q1,add(q1,mul(m1,s))]}
 else{const a=mul(add(m1,m2),1/(1+dot(m1,m2))),c=sub(p,mul(a,r)),t1=add(c,mul(m1,r)),t2=add(c,mul(m2,r)),th=Math.acos(Math.max(-1,Math.min(1,dot(m1,m2)))),arc=[];
  for(let k=1;k<seg;k++){const t=k/seg,s1=Math.sin((1-t)*th),s2=Math.sin(t*th),sn=Math.sin(th)||1;arc.push(add(c,mul(add(mul(m2,s1/sn),mul(m1,s2/sn)),r)))}
  ring=[Q,add(t2,mul(m2,s)),t2,...arc,t1,add(t1,mul(m1,s))]}
 return {polys:prismAlong(ring,e.a,e.b,Math.max(1e-4,r*.02)),convex}}
// aristas de la pieza más cercanas a cada punto medio pedido
function edgesAt(polys,mids){const K=C.snapCands(polys,Infinity);if(!K)return {found:[],missing:mids.slice()};const b=C.bbox(polys),tol=Math.max(1e-6,Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])*1e-4),found=[],missing=[];
 for(const m of mids){let best=null;for(const e of K.e){const mm=[(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2,(e.a[2]+e.b[2])/2],d=len(sub(mm,m));if(d<=tol&&(!best||d<best.d))best={d,e}}best?found.push(best.e):missing.push(m)}
 return {found,missing}}
function filletEdges(polys,mids,r,kind='fillet',seg=16){const {found,missing}=edgesAt(polys,mids);let out=polys;const skipped=[];
 for(const e of found){const L=len(sub(e.b,e.a));if(kind==='chamfer'?r>=L:false){skipped.push(e);continue}const T=edgeCut(e,r,kind,seg);if(!T){skipped.push(e);continue}out=T.convex?C.subtract(out,T.polys):C.union(out,T.polys)}
 return {polys:out,count:found.length-skipped.length,missing,skipped}}
// ---- vaciado ----
function solve3(A,b){const d=A[0][0]*(A[1][1]*A[2][2]-A[1][2]*A[2][1])-A[0][1]*(A[1][0]*A[2][2]-A[1][2]*A[2][0])+A[0][2]*(A[1][0]*A[2][1]-A[1][1]*A[2][0]);if(Math.abs(d)<1e-14)return null;
 const r=k=>{const M=A.map((row,i)=>row.map((v,j)=>j===k?b[i]:v));return (M[0][0]*(M[1][1]*M[2][2]-M[1][2]*M[2][1])-M[0][1]*(M[1][0]*M[2][2]-M[1][2]*M[2][0])+M[0][2]*(M[1][0]*M[2][1]-M[1][1]*M[2][0]))/d};return [r(0),r(1),r(2)]}
function insetSolid(polys,t){const key=v=>v.map(x=>Math.round(x*1e4)/1e4).join(','),N=new Map();
 for(const p of polys){const n=unit(p.n),nk=n.map(x=>Math.round(x*1e4)).join(',');for(const v of p.v){const k=key(v);let m=N.get(k);if(!m)N.set(k,m=new Map());m.set(nk,n)}}
 const D=new Map();for(const [k,m] of N){const ns=[...m.values()];let dl;
  if(ns.length===1)dl=mul(ns[0],-t);
  else{const A=[[0,0,0],[0,0,0],[0,0,0]],b=[0,0,0];for(const n of ns)for(let i=0;i<3;i++){b[i]+=-t*n[i];for(let j=0;j<3;j++)A[i][j]+=n[i]*n[j]}
   const lam=1e-9*(A[0][0]+A[1][1]+A[2][2]);for(let i=0;i<3;i++)A[i][i]+=lam;dl=solve3(A,b);
   if(!dl){let s=[0,0,0];for(const n of ns)s=add(s,n);dl=mul(unit(s),-t)}}
  D.set(k,dl)}
 return C.polys(polys.map(p=>p.v.map(v=>add(v,D.get(key(v))))))}
function shell(polys,t,open=null){if(!(t>0))throw new Error('El espesor tiene que ser mayor que 0');const V=C.volume(polys),inner=insetSolid(polys,t),Vi=C.volume(inner);
 if(!(Vi>1e-9)||Vi>=V)throw new Error('El espesor es demasiado grande para esta pieza');
 // el interior no puede salirse de la pieza (pasa cuando el espesor supera la mitad de alguna pared)
 const bi=C.bbox(inner),bo=C.bbox(polys);for(let k=0;k<3;k++)if(bi[k]<bo[k]-1e-9||bi[k+3]>bo[k+3]+1e-9||bi[k+3]-bi[k]<=1e-9)throw new Error('El espesor es demasiado grande para esta pieza');
 let cav=inner;if(open){const d=unit(open),k=2*t,M=[1,0,0,0,0,1,0,0,0,0,1,0,d[0]*k,d[1]*k,d[2]*k,1];cav=C.union(inner,C.xform(inner,M))}
 return C.subtract(polys,cav)}
// ---- barrido ----
function sarea2(L){let a=0;for(let i=0;i<L.length;i++){const p=L[i],q=L[(i+1)%L.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2}
// triangulación por orejas de un contorno simple antihorario
function earcut2(L){const idx=L.map((_,i)=>i),T=[],cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let guard=0;
 const inside=(p,a,b,c)=>cr(a,b,p)>=0&&cr(b,c,p)>=0&&cr(c,a,p)>=0;
 while(idx.length>3&&guard++<L.length*L.length){let cut=false;for(let k=0;k<idx.length;k++){const i0=idx[(k+idx.length-1)%idx.length],i1=idx[k],i2=idx[(k+1)%idx.length],a=L[i0],b=L[i1],c=L[i2];if(cr(a,b,c)<=1e-12)continue;
   let ok=true;for(const j of idx){if(j===i0||j===i1||j===i2)continue;const p=L[j];if((p[0]===a[0]&&p[1]===a[1])||(p[0]===b[0]&&p[1]===b[1])||(p[0]===c[0]&&p[1]===c[1]))continue;if(inside(p,a,b,c)){ok=false;break}}
   if(ok){T.push([i0,i1,i2]);idx.splice(k,1);cut=true;break}}if(!cut)break}
 if(idx.length===3)T.push(idx.slice());return T}
function rotAbout(v,ax,ang){const k=unit(ax),c=Math.cos(ang),s=Math.sin(ang);return add(add(mul(v,c),mul(cross(k,v),s)),mul(k,dot(k,v)*(1-c)))}
function sweep(loop,path,closed=false){let L=loop.map(q=>[+q[0],+q[1]]);if(L.length>2&&L[0][0]===L[L.length-1][0]&&L[0][1]===L[L.length-1][1])L.pop();if(L.length<3)throw new Error('El perfil necesita al menos 3 puntos');if(sarea2(L)<0)L=L.reverse();
 let P=path.map(q=>[+q[0],+q[1],+(q[2]||0)]).filter((q,i,a)=>!i||len(sub(q,a[i-1]))>1e-9);if(closed&&P.length>2&&len(sub(P[0],P[P.length-1]))<1e-9)P.pop();
 if(P.length<2)throw new Error('El recorrido necesita al menos 2 puntos');if(closed&&P.length<3)closed=false;
 const n=P.length,ns=closed?n:n-1,d=[];for(let k=0;k<ns;k++)d.push(unit(sub(P[(k+1)%n],P[k])));
 const Z=[0,0,1],ref=Math.abs(d[0][2])>.99?[0,1,0]:Z,V0=unit(sub(ref,mul(d[0],dot(ref,d[0])))),U=[cross(V0,d[0])],V=[V0];
 for(let k=1;k<ns;k++){const ax=cross(d[k-1],d[k]),s=len(ax),c=dot(d[k-1],d[k]);let u=U[k-1],v=V[k-1];if(s>1e-12){const a=Math.atan2(s,c);u=rotAbout(u,ax,a);v=rotAbout(v,ax,a)}else if(c<0)throw new Error('El recorrido vuelve sobre sí mismo');U.push(u);V.push(v)}
 const ring=(i)=>{// sección en el vértice i, con el marco del tramo que llega (o del primero en el inicio de un recorrido abierto)
  const kin=closed?(i+ns-1)%ns:i-1;if(!closed&&i===0)return L.map(q=>add(P[0],add(mul(U[0],q[0]),mul(V[0],q[1]))));
  if(!closed&&i===n-1)return L.map(q=>add(P[i],add(mul(U[kin],q[0]),mul(V[kin],q[1]))));
  const T=unit(add(d[kin],d[i%ns])),cs=dot(d[kin],T);if(cs<.08)throw new Error('Un quiebre del recorrido es demasiado cerrado');
  return L.map(q=>{const o=add(mul(U[kin],q[0]),mul(V[kin],q[1])),s=-dot(o,T)/cs;return add(add(P[i],o),mul(d[kin],s))})};
 const R=[];for(let i=0;i<n;i++)R.push(ring(i));const f=[],m=L.length;
 for(let i=0;i<(closed?n:n-1);i++){const A=R[i],B=R[(i+1)%n];for(let j=0;j<m;j++){const j2=(j+1)%m;f.push([A[j],A[j2],B[j2],B[j]])}}
 if(!closed){const T=earcut2(L);for(const t of T){f.push([R[n-1][t[0]],R[n-1][t[1]],R[n-1][t[2]]]);f.push([R[0][t[2]],R[0][t[1]],R[0][t[0]]])}}
 return C.orient(C.polys(f))}
// un sketch con agujeros: barrido del contorno menos el de cada agujero
function sweepShapes(shapes,path,closed=false){let out=null;for(const s of shapes){let r=sweep(s.outer,path,closed);for(const h of s.holes||[])r=C.subtract(r,sweep(h,path,closed));out=out?C.union(out,r):r}return out||[]}
Object.assign(C,{edgeCut,edgesAt,filletEdges,insetSolid,shell,sweep,sweepShapes,earcut2});
})(typeof window!=='undefined'?window:globalThis);
