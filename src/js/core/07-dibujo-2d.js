/* ===== Dibujo 2D: polilíneas con arcos (comba o "bulge", como LWPOLYLINE de DXF), desfase, recortar, alargar y empalme =====
   Una polilínea es P (vértices [x,y]), B (comba por tramo: 0 recto, tan(ángulo/4) un arco; positiva antihoraria) y closed.
   Un círculo es una polilínea cerrada de dos vértices con combas 1;1. */
(function(G){
const C=G.Core,EPS=1e-9;
const cr2=(a,b)=>a[0]*b[1]-a[1]*b[0],d2=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const nseg=(P,closed)=>closed?P.length:P.length-1,bOf=(B,k)=>+((B||[])[k])||0;
// centro, radio, ángulo inicial y barrido del arco de a a b con comba bu
function bulgeArc(a,b,bu){const c=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...c),th=4*Math.atan(bu),r=L*(1+bu*bu)/(4*Math.abs(bu)),k=(1-bu*bu)/(4*bu),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],o=[m[0]-c[1]*k,m[1]+c[0]*k];
 return {c:o,r,a0:Math.atan2(a[1]-o[1],a[0]-o[0]),th}}
// punto del tramo k en la fracción t (0..1)
function segPt(P,B,closed,k,t){const a=P[k],b=P[(k+1)%P.length],bu=bOf(B,k);if(!bu)return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];const A=bulgeArc(a,b,bu),q=A.a0+A.th*t;return [A.c[0]+A.r*Math.cos(q),A.c[1]+A.r*Math.sin(q)]}
// dirección (unitaria) del tramo k en t
function segDir(P,B,closed,k,t){const a=P[k],b=P[(k+1)%P.length],bu=bOf(B,k);if(!bu){const L=d2(a,b)||1;return [(b[0]-a[0])/L,(b[1]-a[1])/L]}const A=bulgeArc(a,b,bu),q=A.a0+A.th*t,s=Math.sign(A.th);return [-Math.sin(q)*s,Math.cos(q)*s]}
// puntos para dibujar (arcos en tramos de a lo sumo `step` grados)
function bulgeTess(P,B,closed,step=4){const out=[],n=nseg(P,closed);if(!P.length)return out;out.push(P[0].slice());
 for(let k=0;k<n;k++){const bu=bOf(B,k),b=P[(k+1)%P.length];if(bu){const A=bulgeArc(P[k],b,bu),m=Math.max(2,Math.ceil(Math.abs(A.th)*180/Math.PI/step));for(let i=1;i<m;i++)out.push(segPt(P,B,closed,k,i/m))}if(!(closed&&k===n-1))out.push(b.slice())}
 return out}
// comba del arco que pasa por a, m y b
function bulgeFrom3(a,m,b){const s=cr2([m[0]-a[0],m[1]-a[1]],[b[0]-m[0],b[1]-m[1]]);if(Math.abs(s)<EPS*Math.max(1,d2(a,b)**2))return 0;
 const u=[a[0]-m[0],a[1]-m[1]],v=[b[0]-m[0],b[1]-m[1]],phi=Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/((Math.hypot(...u)*Math.hypot(...v))||1)))),th=2*Math.PI-2*phi;
 return Math.sign(s)*Math.tan(th/4)}
// comba del arco tangente a la dirección t en a que llega a b
function tangentBulge(t,a,b){const c=[b[0]-a[0],b[1]-a[1]],al=Math.atan2(cr2(t,c),t[0]*c[0]+t[1]*c[1]);return Math.tan(al/2)}
// largo de la polilínea
function pathLen(P,B,closed){let L=0;for(let k=0;k<nseg(P,closed);k++){const bu=bOf(B,k),a=P[k],b=P[(k+1)%P.length];L+=bu?Math.abs(bulgeArc(a,b,bu).r*4*Math.atan(bu)):d2(a,b)}return L}
// ---- desfase: d > 0 hacia la izquierda del sentido del dibujo ----
function lineX(p,u,q,v){const den=cr2(u,v);if(Math.abs(den)<1e-12)return null;const t=cr2([q[0]-p[0],q[1]-p[1]],v)/den;return [p[0]+u[0]*t,p[1]+u[1]*t]}
function offsetPath(P,B,closed,d){const n=nseg(P,closed),S=[];
 for(let k=0;k<n;k++){const a=P[k],b=P[(k+1)%P.length],bu=bOf(B,k);
  if(!bu){const L=d2(a,b);if(L<EPS)continue;const u=[(b[0]-a[0])/L,(b[1]-a[1])/L],nl=[-u[1],u[0]];S.push({a:[a[0]+nl[0]*d,a[1]+nl[1]*d],b:[b[0]+nl[0]*d,b[1]+nl[1]*d],bu:0,u})}
  else{const A=bulgeArc(a,b,bu),s=Math.sign(A.th),r2=A.r-s*d;if(r2<=1e-9)throw new Error('El desfase es más grande que el radio de un arco');
   const p=q=>[A.c[0]+(q[0]-A.c[0])*r2/A.r,A.c[1]+(q[1]-A.c[1])*r2/A.r];S.push({a:p(a),b:p(b),bu})}}
 if(!S.length)throw new Error('La línea no tiene largo');
 const tol=Math.max(1e-6,Math.abs(d)*1e-6),outP=[],outB=[];
 const join=(s1,s2)=>{if(d2(s1.b,s2.a)<=tol)return [s1.b];if(!s1.bu&&!s2.bu){const x=lineX(s1.a,s1.u,s2.a,s2.u);if(x)return [x]}return [s1.b,s2.a]};
 if(closed){const J=S.map((s,i)=>join(S[(i+S.length-1)%S.length],s));// J[i]: unión antes del tramo i
  for(let i=0;i<S.length;i++){const j=J[i];if(j.length===2){outP.push(j[0]);outB.push(0)}outP.push(j[j.length-1]);outB.push(S[i].bu)}}
 else{outP.push(S[0].a);for(let i=0;i<S.length;i++){outB.push(S[i].bu);if(i<S.length-1){const j=join(S[i],S[i+1]);if(j.length===2){outP.push(j[0]);outB.push(0)}outP.push(j[j.length-1])}else outP.push(S[i].b)}}
 return {P:outP,B:outB,closed}}
// ---- cortes con otras líneas (como segmentos) ----
function segSegT(a,b,c,d){const r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],den=cr2(r,s);if(Math.abs(den)<1e-14)return null;const q=[c[0]-a[0],c[1]-a[1]],t=cr2(q,s)/den,u=cr2(q,r)/den;return u>=-1e-9&&u<=1+1e-9?t:null}
// posiciones {k,t} donde la polilínea cruza los segmentos `cut` ([[x1,y1,x2,y2],…])
function crossings(P,B,closed,cut){const out=[],n=nseg(P,closed);
 for(let k=0;k<n;k++){const a=P[k],b=P[(k+1)%P.length],bu=bOf(B,k);
  if(!bu){for(const s of cut){const t=segSegT(a,b,[s[0],s[1]],[s[2],s[3]]);if(t!=null&&t>=-1e-9&&t<=1+1e-9)out.push({k,t:Math.max(0,Math.min(1,t))})}}
  else{const A=bulgeArc(a,b,bu);for(const s of cut){// círculo × segmento
    const p=[s[0],s[1]],v=[s[2]-s[0],s[3]-s[1]],f=[p[0]-A.c[0],p[1]-A.c[1]],aa=v[0]*v[0]+v[1]*v[1],bb=2*(f[0]*v[0]+f[1]*v[1]),cc=f[0]*f[0]+f[1]*f[1]-A.r*A.r,disc=bb*bb-4*aa*cc;if(aa<1e-18||disc<0)continue;
    for(const sg of [-1,1]){const u=(-bb+sg*Math.sqrt(disc))/(2*aa);if(u<-1e-9||u>1+1e-9)continue;const x=[p[0]+v[0]*u,p[1]+v[1]*u];let q=Math.atan2(x[1]-A.c[1],x[0]-A.c[0])-A.a0;
     const tw=2*Math.PI;if(A.th>0){q=((q%tw)+tw)%tw}else{q=-((((-q)%tw)+tw)%tw)}const t=q/A.th;if(t>=-1e-9&&t<=1+1e-9)out.push({k,t:Math.max(0,Math.min(1,t))})}}}}
 return out}
// tramo de la polilínea entre dos posiciones (de p0 a p1 avanzando; en una cerrada puede dar la vuelta)
const posLess=(a,b)=>a.k<b.k||(a.k===b.k&&a.t<b.t-1e-12);
function subPath(P,B,closed,p0,p1){const n=nseg(P,closed),oP=[segPt(P,B,closed,p0.k,p0.t)],oB=[],wrap=closed&&!posLess(p0,p1);let k=p0.k,t=p0.t;
 const sub=(kk,t0,t1)=>{const bu=bOf(B,kk);return bu?Math.tan(Math.atan(bu)*(t1-t0)):0};
 for(let step=0;step<=n;step++){
  if(k===p1.k&&(step>0||!wrap)&&p1.t>=t-1e-12){if(p1.t-t>1e-12){oB.push(sub(k,t,p1.t));oP.push(segPt(P,B,closed,k,p1.t))}break}
  if(1-t>1e-12){oB.push(sub(k,t,1));oP.push(segPt(P,B,closed,k,1))}k++;t=0;if(closed)k%=n;else if(k>=n)break}
 return {P:oP,B:oB,closed:false}}
// recortar: quita el pedazo de la polilínea alrededor de `at` ({k,t}) entre los cruces vecinos; devuelve las partes que quedan
function trimPath(P,B,closed,at,cut){const n=nseg(P,closed),X=crossings(P,B,closed,cut).filter(x=>!(!closed&&((x.k===0&&x.t<1e-9)||(x.k===n-1&&x.t>1-1e-9)))).sort((a,b)=>a.k-b.k||a.t-b.t);
 const uniq=[];for(const x of X){const l=uniq[uniq.length-1];if(!l||l.k!==x.k||Math.abs(l.t-x.t)>1e-9)uniq.push(x)}
 if(!uniq.length)return null;const before=uniq.filter(x=>posLess(x,at)),after=uniq.filter(x=>posLess(at,x));
 if(closed){if(uniq.length<2)return null;const lo=before.length?before[before.length-1]:uniq[uniq.length-1],hi=after.length?after[0]:uniq[0];return [subPath(P,B,closed,hi,lo)]}
 const parts=[],lo=before[before.length-1],hi=after[0];if(lo)parts.push(subPath(P,B,false,{k:0,t:0},lo));if(hi)parts.push(subPath(P,B,false,hi,{k:n-1,t:1}));
 return parts.filter(p=>p.P.length>=2&&pathLen(p.P,p.B,false)>1e-6)}
// alargar el extremo (0 = inicio, 1 = final) de una polilínea abierta hasta el primer cruce con `cut`
function extendPath(P,B,end,cut){const n=P.length-1;if(n<1)return null;const k=end?n-1:0;if(bOf(B,k))throw new Error('El extremo es un arco: solo se alargan los tramos rectos');
 const e=end?P[n]:P[0],o=end?P[n-1]:P[1],L=d2(o,e);if(L<EPS)return null;const u=[(e[0]-o[0])/L,(e[1]-o[1])/L];let best=null;
 for(const s of cut){const c=[s[0],s[1]],v=[s[2]-s[0],s[3]-s[1]],den=cr2(u,v);if(Math.abs(den)<1e-14)continue;const q=[c[0]-e[0],c[1]-e[1]],t=cr2(q,v)/den,w=cr2(q,u)/den;if(t>1e-7&&w>=-1e-9&&w<=1+1e-9&&(!best||t<best))best=t}
 if(best==null)return null;const Q=P.map(p=>p.slice()),np=[e[0]+u[0]*best,e[1]+u[1]*best];Q[end?n:0]=np;return {P:Q,B:(B||[]).slice(),closed:false,d:best}}
// empalme de radio r en el vértice i (los dos tramos que llegan tienen que ser rectos)
function filletCorner(P,B,closed,i,r){const n=P.length,ns=nseg(P,closed);if(!closed&&(i<=0||i>=n-1))throw new Error('El empalme va en una esquina, no en un extremo');
 const kp=(i-1+n)%n,kn=i%ns;if(bOf(B,kp)||bOf(B,kn))throw new Error('Los dos tramos de la esquina tienen que ser rectos');
 const p=P[i],a=P[kp],b=P[(i+1)%n],la=d2(p,a),lb=d2(p,b),u=[(a[0]-p[0])/la,(a[1]-p[1])/la],v=[(b[0]-p[0])/lb,(b[1]-p[1])/lb],cosg=Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1])),g=Math.acos(cosg);
 if(g>Math.PI-1e-6)throw new Error('Los tramos están alineados: no hay esquina');const t=r/Math.tan(g/2);if(t>la+1e-9||t>lb+1e-9)throw new Error('El radio es demasiado grande para esos tramos');
 const T1=[p[0]+u[0]*t,p[1]+u[1]*t],T2=[p[0]+v[0]*t,p[1]+v[1]*t],turn=cr2([p[0]-a[0],p[1]-a[1]],[b[0]-p[0],b[1]-p[1]]),bu=Math.sign(turn)*Math.tan((Math.PI-g)/4);
 const Q=P.map(q=>q.slice()),BB=Array.from({length:ns},(_,k)=>bOf(B,k));Q.splice(i,1,T1,T2);BB.splice(i,0,bu);
 // quitar vértices repetidos si el empalme se comió un tramo entero
 const oP=[],oB=[];for(let k=0;k<Q.length;k++){if(oP.length&&d2(oP[oP.length-1],Q[k])<1e-9){continue}oP.push(Q[k]);if(k<BB.length)oB[oP.length-1]=BB[k]}
 if(closed&&d2(oP[0],oP[oP.length-1])<1e-9)oP.pop();return {P:oP,B:Array.from({length:nseg(oP,closed)},(_,k)=>+oB[k]||0),closed}}
// polígono regular: centro, un vértice y lados
function polygonPts(c,v,n){const r=d2(c,v),a0=Math.atan2(v[1]-c[1],v[0]-c[0]),out=[];for(let i=0;i<n;i++){const a=a0+2*Math.PI*i/n;out.push([c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)])}return out}
// posición de la polilínea más cercana al punto x: {k,t,d,pt}
function nearestOnPath(P,B,closed,x){let best=null;const n=nseg(P,closed);
 for(let k=0;k<n;k++){const a=P[k],b=P[(k+1)%P.length],bu=bOf(B,k);let t;
  if(!bu){const v=[b[0]-a[0],b[1]-a[1]],L2=v[0]*v[0]+v[1]*v[1];t=L2?Math.max(0,Math.min(1,((x[0]-a[0])*v[0]+(x[1]-a[1])*v[1])/L2)):0}
  else{const A=bulgeArc(a,b,bu),tw=2*Math.PI;let q=Math.atan2(x[1]-A.c[1],x[0]-A.c[0])-A.a0;q=A.th>0?((q%tw)+tw)%tw:-((((-q)%tw)+tw)%tw);t=q/A.th;if(t>1){const e1=Math.abs(q-A.th),e0=tw-Math.abs(q);t=e1<e0?1:0}}
  const pt=segPt(P,B,closed,k,t),d=d2(pt,x);if(!best||d<best.d)best={k,t,d,pt}}
 return best}
// ---- sombreado ----
// punto dentro de un contorno (par-impar)
function inLoop(x,L){let c=false;for(let i=0,j=L.length-1;i<L.length;j=i++){const a=L[i],b=L[j];if((a[1]>x[1])!==(b[1]>x[1])&&x[0]<(b[0]-a[0])*(x[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
// rayado de los contornos `loops` (borde y huecos, regla par-impar) con rectas a `ang` grados separadas `sp`; segmentos [x1,y1,x2,y2]
function hatchLines(loops,ang,sp,max=200000){if(!(sp>0))throw new Error('La separación tiene que ser mayor que 0');const a=ang*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 const R=loops.map(L=>L.map(q=>[q[0]*c+q[1]*s,-q[0]*s+q[1]*c]));let y0=Infinity,y1=-Infinity;for(const L of R)for(const q of L){y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
 if((y1-y0)/sp>max)throw new Error('La separación es muy chica para este contorno');const out=[];
 for(let y=Math.ceil(y0/sp)*sp;y<=y1;y+=sp){const X=[];for(const L of R)for(let i=0;i<L.length;i++){const p=L[i],q=L[(i+1)%L.length];if((p[1]>y)!==(q[1]>y))X.push(p[0]+(y-p[1])*(q[0]-p[0])/(q[1]-p[1]))}
  X.sort((u,v)=>u-v);for(let i=0;i+1<X.length;i+=2){const u=X[i],v=X[i+1];if(v-u<1e-9)continue;out.push([u*c-y*s,u*s+y*c,v*c-y*s,v*s+y*c])}
  if(out.length>max)throw new Error('El sombreado tiene demasiadas líneas: usá una separación mayor')}
 return out}
// área con signo (positiva antihoraria)
function loopArea(L){let a=0;for(let i=0;i<L.length;i++){const p=L[i],q=L[(i+1)%L.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2}
// chaflán de distancias da (hacia el vértice anterior) y db (hacia el siguiente) en el vértice i
function chamferCorner(P,B,closed,i,da,db=da){const n=P.length,ns=nseg(P,closed);if(!closed&&(i<=0||i>=n-1))throw new Error('El chaflán va en una esquina, no en un extremo');
 const kp=(i-1+n)%n,kn=i%ns;if(bOf(B,kp)||bOf(B,kn))throw new Error('Los dos tramos de la esquina tienen que ser rectos');const p=P[i],a=P[kp],b=P[(i+1)%n],la=d2(p,a),lb=d2(p,b);
 if(!(da>0)||!(db>0))throw new Error('Las distancias tienen que ser mayores que 0');if(da>la+1e-9||db>lb+1e-9)throw new Error('La distancia es más grande que el tramo');
 const T1=[p[0]+(a[0]-p[0])/la*da,p[1]+(a[1]-p[1])/la*da],T2=[p[0]+(b[0]-p[0])/lb*db,p[1]+(b[1]-p[1])/lb*db],Q=P.map(q=>q.slice()),BB=Array.from({length:ns},(_,k)=>bOf(B,k));Q.splice(i,1,T1,T2);BB.splice(i,0,0);
 const oP=[],oB=[];for(let k=0;k<Q.length;k++){if(oP.length&&d2(oP[oP.length-1],Q[k])<1e-9)continue;oP.push(Q[k]);if(k<BB.length)oB[oP.length-1]=BB[k]}if(closed&&d2(oP[0],oP[oP.length-1])<1e-9)oP.pop();
 return {P:oP,B:Array.from({length:nseg(oP,closed)},(_,k)=>+oB[k]||0),closed}}
// empalme o chaflán entre dos líneas distintas: cada una {P,B,k (tramo tocado), at ([x,y] tocado)}; el tramo tocado tiene que ser recto y un extremo de la línea.
// Se recortan o alargan las dos hasta el arco (o el chaflán) y se devuelve también la pieza nueva que las une. r = 0: esquina viva.
function joinCorner(A,Bl,r,mode='fillet',r2=r){const end=L=>{const n=L.P.length-1,k=L.k;if(bOf(L.B,k))throw new Error('Tocá tramos rectos');if(k!==0&&k!==n-1)throw new Error('Tocá el tramo del extremo de cada línea');return {a:L.P[k],b:L.P[k+1]}};
 const s1=end(A),s2=end(Bl),u=[s1.b[0]-s1.a[0],s1.b[1]-s1.a[1]],v=[s2.b[0]-s2.a[0],s2.b[1]-s2.a[1]],X=lineX(s1.a,u,s2.a,v);if(!X)throw new Error('Las líneas son paralelas: no se cruzan');
 // lado que queda: hacia donde se tocó
 const side=(s,at)=>{const d=[s.b[0]-s.a[0],s.b[1]-s.a[1]],L=Math.hypot(...d),w=[d[0]/L,d[1]/L],t=(at[0]-X[0])*w[0]+(at[1]-X[1])*w[1];return Math.abs(t)<1e-9?null:t>0?w:[-w[0],-w[1]]};
 const u1=side(s1,A.at),u2=side(s2,Bl.at);if(!u1||!u2)throw new Error('Tocá cada línea lejos del cruce');const cg=Math.max(-1,Math.min(1,u1[0]*u2[0]+u1[1]*u2[1])),g=Math.acos(cg);if(g<1e-6||g>Math.PI-1e-6)throw new Error('Las líneas están alineadas');
 const t1=mode==='chamfer'?r:r/Math.tan(g/2),t2=mode==='chamfer'?r2:t1,T1=[X[0]+u1[0]*t1,X[1]+u1[1]*t1],T2=[X[0]+u2[0]*t2,X[1]+u2[1]*t2];
 const move=(L,T,u,t)=>{const n=L.P.length-1,ends=[0,n].filter(i=>i===L.k||i===L.k+1),i=ends.reduce((b,j)=>d2(L.P[j],X)<d2(L.P[b],X)?j:b,ends[0]),o=ends.length>1?ends.find(j=>j!==i):(i===L.k?L.k+1:L.k),q=L.P[o];
  if((q[0]-X[0])*u[0]+(q[1]-X[1])*u[1]<t-1e-9)throw new Error(mode==='chamfer'?'La distancia es más grande que la línea':'El radio es demasiado grande para esas líneas');const P=L.P.map(p=>p.slice());P[i]=T;return {P,B:(L.B||[]).slice(),closed:false}};
 const RA=move(A,T1,u1,t1),RB=move(Bl,T2,u2,t2);let join=null;
 if(r>0){if(mode==='chamfer')join={P:[T1,T2],B:[0],closed:false};else{const cr=(T2[0]-T1[0])*(X[1]-T1[1])-(T2[1]-T1[1])*(X[0]-T1[0]);join={P:[T1,T2],B:[-Math.sign(cr)*Math.tan((Math.PI-g)/4)],closed:false}}}
 return {A:RA,B:RB,join,X}}
// elipse: centro, semiejes a y b, giro en radianes → puntos
function ellipsePts(c,a,b,rot=0,n=96){const out=[],cs=Math.cos(rot),sn=Math.sin(rot);for(let i=0;i<n;i++){const t=2*Math.PI*i/n,x=a*Math.cos(t),y=b*Math.sin(t);out.push([c[0]+x*cs-y*sn,c[1]+x*sn+y*cs])}return out}
Object.assign(C,{chamferCorner,joinCorner,ellipsePts,inLoop,hatchLines,loopArea,nearestOnPath,bulgeArc,bulgeTess,bulgeFrom3,tangentBulge,segPt,segDir,pathLen,offsetPath,crossings,subPath,trimPath,extendPath,filletCorner,polygonPts});
})(typeof window!=='undefined'?window:globalThis);
