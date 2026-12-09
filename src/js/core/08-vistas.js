/* ===== Vistas y cortes desde el 3D (como TechDraw de FreeCAD) =====
   viewEdges: aristas de la pieza vistas desde una dirección, separadas en visibles y ocultas.
   Una arista cuenta si separa caras con más de `ang` grados entre sí o si es contorno (silueta) en esa vista;
   así un cilindro muestra sus tapas y sus dos líneas de contorno, no cada faceta.
   La visibilidad se decide por muestras a lo largo de la arista contra las caras que miran al observador
   (con una grilla en el plano de la vista para no probar todas las caras).
   section: la pieza cortada por un plano (queda la parte de atrás) y las caras del corte, para rayarlas. */
(function(G){
const C=G.Core;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]};
const R3=1/Math.sqrt(3),R2=1/Math.sqrt(2);
const VIEWS={planta:{w:[0,0,1],u:[1,0,0]},inferior:{w:[0,0,-1],u:[1,0,0]},frente:{w:[0,-1,0],u:[1,0,0]},posterior:{w:[0,1,0],u:[-1,0,0]},derecha:{w:[1,0,0],u:[0,1,0]},izquierda:{w:[-1,0,0],u:[0,-1,0]},iso:{w:[R3,-R3,R3],u:[R2,R2,0]}};
function viewBasis(k){const V=VIEWS[k]||VIEWS.frente,w=unit(V.w),u=unit(V.u);return {u,v:cross(w,u),w}}
function viewEdges(polys,view,opt={}){const B=typeof view==='string'?viewBasis(view):view,{u,v,w}=B,ang=(opt.ang??30)*Math.PI/180,want=opt.hidden!==false;
 const P=q=>[dot(q,u),dot(q,v),dot(q,w)],bb=C.bbox(polys),diag=Math.hypot(bb[3]-bb[0],bb[4]-bb[1],bb[5]-bb[2])||1,tol=diag*1e-6+1e-7;
 // caras que miran al observador, proyectadas
 const T=[];for(const p of polys){if(dot(unit(p.n),w)<=1e-9)continue;const Q=p.v.map(P);for(let i=1;i<Q.length-1;i++){const a=Q[0],b=Q[i],c=Q[i+1],den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-18)continue;T.push({a,b,c,den,x0:Math.min(a[0],b[0],c[0]),x1:Math.max(a[0],b[0],c[0]),y0:Math.min(a[1],b[1],c[1]),y1:Math.max(a[1],b[1],c[1])})}}
 let ux0=Infinity,uy0=Infinity,ux1=-Infinity,uy1=-Infinity;for(const t of T){ux0=Math.min(ux0,t.x0);uy0=Math.min(uy0,t.y0);ux1=Math.max(ux1,t.x1);uy1=Math.max(uy1,t.y1)}
 const N=Math.max(1,Math.min(256,Math.ceil(Math.sqrt(T.length)*1.5))),cw=Math.max((ux1-ux0)/N,1e-9),ch=Math.max((uy1-uy0)/N,1e-9),Gd=new Map();
 const ci=(x,y)=>[Math.max(0,Math.min(N-1,Math.floor((x-ux0)/cw))),Math.max(0,Math.min(N-1,Math.floor((y-uy0)/ch)))];
 T.forEach((t,i)=>{const [a0,b0]=ci(t.x0,t.y0),[a1,b1]=ci(t.x1,t.y1);for(let x=a0;x<=a1;x++)for(let y=b0;y<=b1;y++){const k=x*N+y;let l=Gd.get(k);if(!l)Gd.set(k,l=[]);l.push(i)}});
 const hidden=q=>{if(!T.length)return false;const [x,y]=ci(q[0],q[1]),l=Gd.get(x*N+y);if(!l)return false;
  for(const i of l){const t=T[i];if(q[0]<t.x0||q[0]>t.x1||q[1]<t.y0||q[1]>t.y1)continue;const {a,b,c,den}=t,l1=((b[1]-c[1])*(q[0]-c[0])+(c[0]-b[0])*(q[1]-c[1]))/den,l2=((c[1]-a[1])*(q[0]-c[0])+(a[0]-c[0])*(q[1]-c[1]))/den,l3=1-l1-l2;
   if(l1<-1e-9||l2<-1e-9||l3<-1e-9)continue;const d=l1*a[2]+l2*b[2]+l3*c[2];if(d>q[2]+tol*10)return true}return false};
 const K=C.snapCands(polys,Infinity),vis=[],hid=[];if(!K)return {vis,hid,basis:B};
 for(const e of K.e){let keep=true,back=false;if(e.f.length>=2){const n1=unit(e.f[0].n),n2=unit(e.f[1].n),d1=dot(n1,w),d2=dot(n2,w),sil=(d1>1e-9)!==(d2>1e-9);keep=sil||Math.acos(Math.max(-1,Math.min(1,dot(n1,n2))))>ang;back=d1<=1e-9&&d2<=1e-9&&!sil}
  if(!keep)continue;const A=P(e.a),Bq=P(e.b),L=Math.hypot(Bq[0]-A[0],Bq[1]-A[1]);if(L<diag*1e-7)continue;
  if(back){if(want)hid.push([A[0],A[1],Bq[0],Bq[1]]);continue}
  const n=Math.max(2,Math.min(64,Math.ceil(L/(diag/120))));let st=null,s0=0;
  for(let i=0;i<n;i++){const t=(i+.5)/n,q=[A[0]+(Bq[0]-A[0])*t,A[1]+(Bq[1]-A[1])*t,A[2]+(Bq[2]-A[2])*t],h=hidden(q);
   if(st===null){st=h;s0=0}else if(h!==st){const tt=i/n,o=st?hid:vis;if(!st||want)o.push([A[0]+(Bq[0]-A[0])*s0,A[1]+(Bq[1]-A[1])*s0,A[0]+(Bq[0]-A[0])*tt,A[1]+(Bq[1]-A[1])*tt]);st=h;s0=tt}}
  const o=st?hid:vis;if(!st||want)o.push([A[0]+(Bq[0]-A[0])*s0,A[1]+(Bq[1]-A[1])*s0,Bq[0],Bq[1]])}
 return {vis,hid,basis:B}}
// corte: lo que queda detrás del plano (lado −n) y las caras del corte (polígonos 3D sobre el plano, mirando a +n)
function section(polys,o,n){const nn=unit(n),bb=C.bbox(polys),L=(Math.hypot(bb[3]-bb[0],bb[4]-bb[1],bb[5]-bb[2])||1)*4,F=C.faceFrame(o,nn),R=C.rotZYX(F.rx,F.ry,F.rz);
 const off=[-L,-L,0],t=[R[0][0]*off[0]+R[0][1]*off[1]+o[0],R[1][0]*off[0]+R[1][1]*off[1]+o[1],R[2][0]*off[0]+R[2][1]*off[1]+o[2]];
 const M=[R[0][0],R[1][0],R[2][0],0,R[0][1],R[1][1],R[2][1],0,R[0][2],R[1][2],R[2][2],0,t[0],t[1],t[2],1],cutter=C.xform(C.box(2*L,2*L,L),M),rest=C.subtract(polys,cutter);
 const tol=L*1e-7+1e-7,cut=rest.filter(p=>dot(unit(p.n),nn)>.9999&&Math.abs(dot(sub(p.v[0],o),nn))<tol*100);return {polys:rest,cut}}
Object.assign(C,{VIEWS,viewBasis,viewEdges,section});
})(typeof window!=='undefined'?window:globalThis);
