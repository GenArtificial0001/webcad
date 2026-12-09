/* ===== Núcleo sin dependencias: CSG (BSP), lector DXF, contornos, escritor DXF, ZIP ===== */
(function(G){
const EPS=1e-6;
function mkPoly(vv){
 const v=[];for(const p of vv){const q=v[v.length-1];if(!q||Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1])+Math.abs(q[2]-p[2])>1e-9)v.push(p)}
 while(v.length>1){const a=v[0],b=v[v.length-1];if(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])>1e-9)break;v.pop()}
 if(v.length<3)return null;
 let nx=0,ny=0,nz=0,cx=0,cy=0,cz=0;
 for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length];nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1]);cx+=a[0];cy+=a[1];cz+=a[2]}
 const l=Math.hypot(nx,ny,nz);if(l<1e-12)return null;nx/=l;ny/=l;nz/=l;
 return {v,n:[nx,ny,nz],w:(nx*cx+ny*cy+nz*cz)/v.length};
}
function flipP(p){return {v:p.v.slice().reverse(),n:[-p.n[0],-p.n[1],-p.n[2]],w:-p.w}}
let repeatBudget=null;
function split(pl,p,cf,cb,f,b){
 if(repeatBudget&&((++repeatBudget.splits>8000000)||((repeatBudget.splits&4095)===0&&Date.now()>repeatBudget.deadline)))throw new Error('Matriz demasiado costosa para unión booleana interactiva; conservá los datos originales y dividí el trabajo.');
 const n=pl.n,w=pl.w,L=p.v.length;let type=0;const ty=new Array(L);
 for(let i=0;i<L;i++){const v=p.v[i];const t=n[0]*v[0]+n[1]*v[1]+n[2]*v[2]-w;const k=t<-EPS?2:t>EPS?1:0;type|=k;ty[i]=k}
 if(type===0)(n[0]*p.n[0]+n[1]*p.n[1]+n[2]*p.n[2]>0?cf:cb).push(p);
 else if(type===1)f.push(p);else if(type===2)b.push(p);
 else{const fv=[],bv=[];for(let i=0;i<L;i++){const j=(i+1)%L,ti=ty[i],tj=ty[j],vi=p.v[i],vj=p.v[j];
   if(ti!==2)fv.push(vi);if(ti!==1)bv.push(vi);
   if((ti|tj)===3){const t=(w-(n[0]*vi[0]+n[1]*vi[1]+n[2]*vi[2]))/(n[0]*(vj[0]-vi[0])+n[1]*(vj[1]-vi[1])+n[2]*(vj[2]-vi[2]));const q=[vi[0]+(vj[0]-vi[0])*t,vi[1]+(vj[1]-vi[1])*t,vi[2]+(vj[2]-vi[2])*t];fv.push(q);bv.push(q)}}
  if(fv.length>=3)f.push({v:fv,n:p.n,w:p.w});if(bv.length>=3)b.push({v:bv,n:p.n,w:p.w})}
}
class Node{
 constructor(ps){this.pl=null;this.f=null;this.b=null;this.ps=[];if(ps)this.build(ps)}
 invert(){for(let i=0;i<this.ps.length;i++)this.ps[i]=flipP(this.ps[i]);if(this.pl)this.pl={n:[-this.pl.n[0],-this.pl.n[1],-this.pl.n[2]],w:-this.pl.w};if(this.f)this.f.invert();if(this.b)this.b.invert();const t=this.f;this.f=this.b;this.b=t}
 clip(ps){if(!this.pl)return ps.slice();let f=[],b=[];for(const p of ps)split(this.pl,p,f,b,f,b);if(this.f)f=this.f.clip(f);b=this.b?this.b.clip(b):[];return f.concat(b)}
 clipTo(t){this.ps=t.clip(this.ps);if(this.f)this.f.clipTo(t);if(this.b)this.b.clipTo(t)}
 all(){let a=this.ps.slice();if(this.f)a=a.concat(this.f.all());if(this.b)a=a.concat(this.b.all());return a}
 build(ps){if(!ps.length)return;if(!this.pl)this.pl={n:ps[0].n,w:ps[0].w};const f=[],b=[];for(const p of ps)split(this.pl,p,this.ps,this.ps,f,b);if(f.length){if(!this.f)this.f=new Node();this.f.build(f)}if(b.length){if(!this.b)this.b=new Node();this.b.build(b)}}
}
// Matriz compacta EXACTA: sólo cuando se prueba separación estricta de cada
// componente cerrado y orientado. No simplifica, no finge una booleana.
// El runtime conserva una sola malla y transformaciones rígidas, no N mallas.
function isCompact(p){return !!p&&p.kind==='disjoint-matrix-v1'}
class CompactPolys{
 constructor(source,matrices,bounds,proof){
  this.kind='disjoint-matrix-v1';this.source=source;this.matrices=matrices;
  this.bounds=bounds;this.proof=proof;this.length=source.length*matrices.length;
  this.triangles=triangleCount(source)*matrices.length;this.vol=volume(source)*matrices.length;this.ar=area(source)*matrices.length;
 }
 *[Symbol.iterator](){for(const m of this.matrices)yield* xform(this.source,m)}
}
function reviveCompact(p){if(isCompact(p))Object.setPrototypeOf(p,CompactPolys.prototype);return p}
function materialize(p){if(!isCompact(p))return p;if(p.length>250000)throw new Error('La operación exige expandir '+p.length+' caras de una matriz compacta; supera el presupuesto seguro. Conservá la matriz o dividí la operación.');const out=[];for(const q of p)out.push(q);return out}
function triangleCount(p){return isCompact(p)?p.triangles:p.reduce((a,q)=>a+Math.max(0,q.v.length-2),0)}
function repeatCompact(source,matrices){
 const fail=m=>{throw new Error('Matriz compacta: '+m+'. No se modificó ni simplificó la geometría.')};
 if(!Array.isArray(source)||!source.length||source.length>100000||!matrices.length||matrices.length>360)fail('fuente o cantidad fuera del presupuesto de certificación');
 const deadline=Date.now()+10000;
 const checkTime=()=>{if(Date.now()>deadline)fail('límite de tiempo de certificación')};
 // Transformaciones propias rígidas, como Array y Polar. No aceptar escala.
 for(const m of matrices){
  if(m.length!==16||!Array.from(m).every(Number.isFinite)||Math.abs(m[3])+Math.abs(m[7])+Math.abs(m[11])+Math.abs(m[15]-1)>1e-9)fail('transformación inválida');
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){let d=0;for(let k=0;k<3;k++)d+=m[4*i+k]*m[4*j+k];if(Math.abs(d-(i===j?1:0))>1e-8)fail('la transformación no es rígida')}
  const d=m[0]*(m[5]*m[10]-m[9]*m[6])-m[4]*(m[1]*m[10]-m[9]*m[2])+m[8]*(m[1]*m[6]-m[5]*m[2]);if(Math.abs(d-1)>1e-8)fail('orientación de la transformación inválida');
 }
 // Componentes por vértices compartidos EXACTAMENTE. Comprobar que cada
 // arista esté recorrida una vez en cada sentido: malla cerrada orientada.
 const parent=Array.from({length:source.length},(_,i)=>i),vertices=[],keys=new Map(),first=[],edges=new Map(),faces=[];
 const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i};
 const join=(i,j)=>{i=root(i);j=root(j);if(i!==j)parent[i]=j};
 for(let i=0;i<source.length;i++){
  if((i&2047)===0)checkTime();
  const face=source[i];if(!face.v||face.v.length<3)fail('cara degenerada');
  const ids=face.v.map(v=>{if(v.length!==3||!v.every(Number.isFinite))fail('vértice inválido');const k=v.join(',');let j=keys.get(k);if(j===undefined){j=vertices.length;keys.set(k,j);vertices.push(v);first.push(i)}else join(i,first[j]);return j});
  faces.push(ids);
  for(let j=0;j<ids.length;j++){const a=ids[j],b=ids[(j+1)%ids.length];if(a===b)fail('arista degenerada');const k=a<b?a+','+b:b+','+a;let e=edges.get(k);if(!e)edges.set(k,e=[0,0]);e[a<b?0:1]++}
 }
 for(const e of edges.values())if(e[0]!==1||e[1]!==1)fail('la fuente no tiene aristas cerradas y orientadas');
 const components=new Map();
 for(let i=0;i<source.length;i++){const k=root(i);let c=components.get(k);if(!c)components.set(k,c={ids:new Set(),polys:[]});for(const j of faces[i])c.ids.add(j);c.polys.push(source[i])}
 // Una cavidad (componente con orientación negativa) no es un sólido
 // separado. En ese caso no certificar ni sumar volúmenes.
 for(const c of components.values()){if(!(volume(c.polys)>EPS*EPS*EPS))fail('componente con volumen no positivo');c.points=[...c.ids].map(i=>vertices[i]);}
 if(components.size*matrices.length>2000||vertices.length*matrices.length>5e6)fail('demasiados componentes para verificar');
 const boxes=[],bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 const world=(v,m)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]];
 for(const m of matrices)for(const c of components.values()){
  checkTime();const bb=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(const v of c.points){const w=world(v,m);for(let k=0;k<3;k++){bb[k]=Math.min(bb[k],w[k]);bb[k+3]=Math.max(bb[k+3],w[k])}}
  for(let k=0;k<3;k++){bounds[k]=Math.min(bounds[k],bb[k]);bounds[k+3]=Math.max(bounds[k+3],bb[k+3])}
  boxes.push({c,m,bb,center:[0,1,2].map(k=>(bb[k]+bb[k+3])/2)});
 }
 let projected=0,pairs=0,minGap=Infinity;
 // Si las AABB se cruzan, buscar un plano separador entre las envolventes
 // convexas mediante un eje candidato. Sólo aceptar si TODAS las posiciones
 // de ambos componentes quedan estrictamente a lados opuestos. Esto prueba
 // separación incluso de sólidos no convexos; no es una prueba heurística.
 const range=(b,u)=>{const m=b.m,ux=m[0]*u[0]+m[1]*u[1]+m[2]*u[2],uy=m[4]*u[0]+m[5]*u[1]+m[6]*u[2],uz=m[8]*u[0]+m[9]*u[1]+m[10]*u[2],t=m[12]*u[0]+m[13]*u[1]+m[14]*u[2];let lo=Infinity,hi=-Infinity;for(const v of b.c.points){const d=ux*v[0]+uy*v[1]+uz*v[2]+t;lo=Math.min(lo,d);hi=Math.max(hi,d)}return [lo,hi]};
 for(let i=0;i<boxes.length;i++){
  if((i&15)===0)checkTime();
  for(let j=i+1;j<boxes.length;j++){
   pairs++;const a=boxes[i],b=boxes[j],tol=EPS+1e-12*Math.max(...a.bb.map(Math.abs),...b.bb.map(Math.abs),1);
   let gap=-Infinity;for(let k=0;k<3;k++)gap=Math.max(gap,b.bb[k]-a.bb[k+3],a.bb[k]-b.bb[k+3]);
   if(gap<=tol){
    const d=b.center.map((v,k)=>v-a.center[k]),L=Math.hypot(...d);if(!(L>tol))fail('no se certifica separación de copias');
    const u=d.map(v=>v/L),x=range(a,u),y=range(b,u);gap=Math.max(y[0]-x[1],x[0]-y[1]);
    if(!(gap>tol))fail('hay contacto o posible intersección: se requiere una unión CSG verdadera');
    projected++;
   }
   minGap=Math.min(minGap,gap);
  }
 }
 return new CompactPolys(source,matrices.map(m=>Array.from(m)),bounds,{components:components.size,copies:matrices.length,boxes:boxes.length,pairs,projected,minGap:Number.isFinite(minGap)?minGap:null});
}

function bbox(ps){if(isCompact(ps))return ps.bounds.slice();const m=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const p of ps)for(const v of p.v)for(let k=0;k<3;k++){if(v[k]<m[k])m[k]=v[k];if(v[k]>m[k+3])m[k+3]=v[k]}return m}
function overlap(a,b){for(let k=0;k<3;k++)if(a[k]>b[k+3]+EPS||b[k]>a[k+3]+EPS)return false;return true}
function union(A,B){A=materialize(A);B=materialize(B);if(!A.length)return B.slice();if(!B.length)return A.slice();if(!overlap(bbox(A),bbox(B)))return A.concat(B);const a=new Node(A),b=new Node(B);a.clipTo(b);b.clipTo(a);b.invert();b.clipTo(a);b.invert();a.build(b.all());return a.all()}
// La unión de sólidos separados no necesita BSP. Usar cajas por grupo, no la caja
// global de todas las copias: evita procesar espacios vacíos entre ellas.
// No sustituye una unión de piezas que se tocan: allí se ejecuta CSG normal.
function repeatUnion(S,matrices){S=materialize(S);
 const cap=250000;
 if(S.length*matrices.length>cap)throw new Error('Matriz demasiado grande: más de '+cap+' polígonos de entrada; se necesita procesamiento por etapas.');
 const prior=repeatBudget,groups=[];repeatBudget={splits:0,deadline:Date.now()+5000};
 let total=0;
 try{
  for(const m of matrices){
   let part=xform(S,m);if(!part.length)continue;
   const bb=bbox(part),hits=[];
   for(let i=0;i<groups.length;i++)if(overlap(groups[i].bb,bb))hits.push(i);
   if(hits.length){
    let joined=[];for(const i of hits){joined=union(joined,groups[i].part);if(joined.length>cap)throw new Error('Matriz: límite de polígonos intermedios');}
    part=union(joined,part);for(let j=hits.length-1;j>=0;j--){total-=groups[hits[j]].part.length;groups.splice(hits[j],1);}
   }
   total+=part.length;if(total>cap)throw new Error('Matriz: límite de polígonos de salida');
   groups.push({part,bb:bbox(part)});
  }
  const out=[];for(const g of groups)for(const p of g.part)out.push(p);return out;
 }finally{repeatBudget=prior}
}
function subtract(A,B){A=materialize(A);B=materialize(B);if(!A.length||!B.length||!overlap(bbox(A),bbox(B)))return A.slice();const a=new Node(A),b=new Node(B);a.invert();a.clipTo(b);b.clipTo(a);b.invert();b.clipTo(a);b.invert();a.build(b.all());a.invert();return a.all()}
function intersect(A,B){A=materialize(A);B=materialize(B);if(!A.length||!B.length||!overlap(bbox(A),bbox(B)))return [];const a=new Node(A),b=new Node(B);a.invert();b.clipTo(a);b.invert();a.clipTo(b);b.clipTo(a);a.build(b.all());a.invert();return a.all()}
function xform(ps,e){ps=materialize(ps);const det=e[0]*(e[5]*e[10]-e[9]*e[6])-e[4]*(e[1]*e[10]-e[9]*e[2])+e[8]*(e[1]*e[6]-e[5]*e[2]);const out=[];
 for(const p of ps){let v=p.v.map(q=>[e[0]*q[0]+e[4]*q[1]+e[8]*q[2]+e[12],e[1]*q[0]+e[5]*q[1]+e[9]*q[2]+e[13],e[2]*q[0]+e[6]*q[1]+e[10]*q[2]+e[14]]);if(det<0)v.reverse();const r=mkPoly(v);if(r){if(p.vn&&r.v.length===p.vn.length){let vn=p.vn.map(n=>{const x=e[0]*n[0]+e[4]*n[1]+e[8]*n[2],y=e[1]*n[0]+e[5]*n[1]+e[9]*n[2],z=e[2]*n[0]+e[6]*n[1]+e[10]*n[2],L=Math.hypot(x,y,z)||1;return [x/L,y/L,z/L]});if(det<0)vn=vn.reverse();r.vn=vn}out.push(r)}}return out}
function volume(ps){if(isCompact(ps))return ps.vol;let s=0;for(const p of ps){const a=p.v[0];for(let i=1;i<p.v.length-1;i++){const b=p.v[i],c=p.v[i+1];s+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])}}return s/6}
function area(ps){if(isCompact(ps))return ps.ar;let s=0;for(const p of ps){const a=p.v[0];for(let i=1;i<p.v.length-1;i++){const b=p.v[i],c=p.v[i+1];const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];s+=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])/2}}return s}
function orient(ps){return volume(ps)<0?ps.map(flipP):ps}
function outward(ps,c){return ps.map(p=>{let m=[0,0,0];for(const v of p.v){m[0]+=v[0];m[1]+=v[1];m[2]+=v[2]}const k=p.v.length;return (p.n[0]*(m[0]/k-c[0])+p.n[1]*(m[1]/k-c[1])+p.n[2]*(m[2]/k-c[2]))<0?flipP(p):p})}
function polys(faces){const o=[];for(const f of faces){const p=mkPoly(f);if(p)o.push(p)}return o}
/* primitivas (equivalentes a Part::Box, Part::Cylinder, Part::Sphere, Part::Cone, Part::Torus) */
function box(l,w,h){const P=(x,y,z)=>[x*l,y*w,z*h];return outward(polys([[P(0,0,0),P(0,1,0),P(1,1,0),P(1,0,0)],[P(0,0,1),P(1,0,1),P(1,1,1),P(0,1,1)],[P(0,0,0),P(1,0,0),P(1,0,1),P(0,0,1)],[P(0,1,0),P(0,1,1),P(1,1,1),P(1,1,0)],[P(0,0,0),P(0,0,1),P(0,1,1),P(0,1,0)],[P(1,0,0),P(1,1,0),P(1,1,1),P(1,0,1)]]),[l/2,w/2,h/2])}
function cone(r1,r2,h,n=64){const f=[],b=[],t=[];for(let i=0;i<n;i++){const a=2*Math.PI*i/n,a2=2*Math.PI*(i+1)/n;b.push([r1*Math.cos(a),r1*Math.sin(a),0]);t.push([r2*Math.cos(a),r2*Math.sin(a),h]);f.push([[r1*Math.cos(a),r1*Math.sin(a),0],[r1*Math.cos(a2),r1*Math.sin(a2),0],[r2*Math.cos(a2),r2*Math.sin(a2),h],[r2*Math.cos(a),r2*Math.sin(a),h]])}if(r1>0)f.push(b);if(r2>0)f.push(t);return outward(polys(f),[0,0,h/2])}
function sphere(r,nu=40,nv=20){const P=(i,j)=>{if(j===0)return [0,0,-r];if(j===nv)return [0,0,r];const u=2*Math.PI*(i%nu)/nu,v=Math.PI*j/nv-Math.PI/2;return [r*Math.cos(v)*Math.cos(u),r*Math.cos(v)*Math.sin(u),r*Math.sin(v)]};const f=[];for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)f.push([P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)]);return outward(polys(f),[0,0,0])}
function torus(R,r,nu=48,nv=24){const P=(i,j)=>{const u=2*Math.PI*i/nu,v=2*Math.PI*j/nv;return [(R+r*Math.cos(v))*Math.cos(u),(R+r*Math.cos(v))*Math.sin(u),r*Math.sin(v)]};const f=[];for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)f.push([P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)]);return orient(polys(f))}

