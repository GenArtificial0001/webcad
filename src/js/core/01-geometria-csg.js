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
function bbox(ps){const m=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const p of ps)for(const v of p.v)for(let k=0;k<3;k++){if(v[k]<m[k])m[k]=v[k];if(v[k]>m[k+3])m[k+3]=v[k]}return m}
function overlap(a,b){for(let k=0;k<3;k++)if(a[k]>b[k+3]+EPS||b[k]>a[k+3]+EPS)return false;return true}
function union(A,B){if(!A.length)return B.slice();if(!B.length)return A.slice();if(!overlap(bbox(A),bbox(B)))return A.concat(B);const a=new Node(A),b=new Node(B);a.clipTo(b);b.clipTo(a);b.invert();b.clipTo(a);b.invert();a.build(b.all());return a.all()}
// La unión de sólidos separados no necesita BSP. Usar cajas por grupo, no la caja
// global de todas las copias: evita procesar espacios vacíos entre ellas.
// No sustituye una unión de piezas que se tocan: allí se ejecuta CSG normal.
function repeatUnion(S,matrices){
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
function subtract(A,B){if(!A.length||!B.length||!overlap(bbox(A),bbox(B)))return A.slice();const a=new Node(A),b=new Node(B);a.invert();a.clipTo(b);b.clipTo(a);b.invert();b.clipTo(a);b.invert();a.build(b.all());a.invert();return a.all()}
function intersect(A,B){if(!A.length||!B.length||!overlap(bbox(A),bbox(B)))return [];const a=new Node(A),b=new Node(B);a.invert();b.clipTo(a);b.invert();a.clipTo(b);b.clipTo(a);a.build(b.all());a.invert();return a.all()}
function xform(ps,e){const det=e[0]*(e[5]*e[10]-e[9]*e[6])-e[4]*(e[1]*e[10]-e[9]*e[2])+e[8]*(e[1]*e[6]-e[5]*e[2]);const out=[];
 for(const p of ps){let v=p.v.map(q=>[e[0]*q[0]+e[4]*q[1]+e[8]*q[2]+e[12],e[1]*q[0]+e[5]*q[1]+e[9]*q[2]+e[13],e[2]*q[0]+e[6]*q[1]+e[10]*q[2]+e[14]]);if(det<0)v.reverse();const r=mkPoly(v);if(r){if(p.vn&&r.v.length===p.vn.length){let vn=p.vn.map(n=>{const x=e[0]*n[0]+e[4]*n[1]+e[8]*n[2],y=e[1]*n[0]+e[5]*n[1]+e[9]*n[2],z=e[2]*n[0]+e[6]*n[1]+e[10]*n[2],L=Math.hypot(x,y,z)||1;return [x/L,y/L,z/L]});if(det<0)vn=vn.reverse();r.vn=vn}out.push(r)}}return out}
function volume(ps){let s=0;for(const p of ps){const a=p.v[0];for(let i=1;i<p.v.length-1;i++){const b=p.v[i],c=p.v[i+1];s+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])}}return s/6}
function area(ps){let s=0;for(const p of ps){const a=p.v[0];for(let i=1;i<p.v.length-1;i++){const b=p.v[i],c=p.v[i+1];const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];s+=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])/2}}return s}
function orient(ps){return volume(ps)<0?ps.map(flipP):ps}
function outward(ps,c){return ps.map(p=>{let m=[0,0,0];for(const v of p.v){m[0]+=v[0];m[1]+=v[1];m[2]+=v[2]}const k=p.v.length;return (p.n[0]*(m[0]/k-c[0])+p.n[1]*(m[1]/k-c[1])+p.n[2]*(m[2]/k-c[2]))<0?flipP(p):p})}
function polys(faces){const o=[];for(const f of faces){const p=mkPoly(f);if(p)o.push(p)}return o}
/* primitivas (equivalentes a Part::Box, Part::Cylinder, Part::Sphere, Part::Cone, Part::Torus) */
function box(l,w,h){const P=(x,y,z)=>[x*l,y*w,z*h];return outward(polys([[P(0,0,0),P(0,1,0),P(1,1,0),P(1,0,0)],[P(0,0,1),P(1,0,1),P(1,1,1),P(0,1,1)],[P(0,0,0),P(1,0,0),P(1,0,1),P(0,0,1)],[P(0,1,0),P(0,1,1),P(1,1,1),P(1,1,0)],[P(0,0,0),P(0,0,1),P(0,1,1),P(0,1,0)],[P(1,0,0),P(1,1,0),P(1,1,1),P(1,0,1)]]),[l/2,w/2,h/2])}
function cone(r1,r2,h,n=64){const f=[],b=[],t=[];for(let i=0;i<n;i++){const a=2*Math.PI*i/n,a2=2*Math.PI*(i+1)/n;b.push([r1*Math.cos(a),r1*Math.sin(a),0]);t.push([r2*Math.cos(a),r2*Math.sin(a),h]);f.push([[r1*Math.cos(a),r1*Math.sin(a),0],[r1*Math.cos(a2),r1*Math.sin(a2),0],[r2*Math.cos(a2),r2*Math.sin(a2),h],[r2*Math.cos(a),r2*Math.sin(a),h]])}if(r1>0)f.push(b);if(r2>0)f.push(t);return outward(polys(f),[0,0,h/2])}
function sphere(r,nu=40,nv=20){const P=(i,j)=>{const u=2*Math.PI*i/nu,v=Math.PI*j/nv-Math.PI/2;return [r*Math.cos(v)*Math.cos(u),r*Math.cos(v)*Math.sin(u),r*Math.sin(v)]};const f=[];for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)f.push([P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)]);return outward(polys(f),[0,0,0])}
function torus(R,r,nu=48,nv=24){const P=(i,j)=>{const u=2*Math.PI*i/nu,v=2*Math.PI*j/nv;return [(R+r*Math.cos(v))*Math.cos(u),(R+r*Math.cos(v))*Math.sin(u),r*Math.sin(v)]};const f=[];for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)f.push([P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)]);return orient(polys(f))}

