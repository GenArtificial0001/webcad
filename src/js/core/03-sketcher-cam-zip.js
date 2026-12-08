/* ===== Sketcher: geometría con restricciones y solver (Levenberg-Marquardt), como Mod/Sketcher ===== */
function skNew(){return {P:[[0,0],[40,0],[40,20],[0,20]],E:[{t:'L',p:[0,1]},{t:'L',p:[1,2]},{t:'L',p:[2,3]},{t:'L',p:[3,0]}],K:[{t:'hor',e:[0]},{t:'hor',e:[2]},{t:'ver',e:[1]},{t:'ver',e:[3]},{t:'fix',p:[0]}]}}
function skRad(S,ei){const e=S.E[ei];if(e.t==='C')return e.r;const c=S.P[e.c],a=S.P[e.p[0]];return Math.hypot(a[0]-c[0],a[1]-c[1])}
function skRes(S){const R=[],P=S.P,E=S.E,d=ei=>{const e=E[ei],a=P[e.p[0]],b=P[e.p[1]];return [b[0]-a[0],b[1]-a[1]]},len=v=>Math.hypot(v[0],v[1])||1e-12;
 for(const e of E)if(e.t==='A'){const c=P[e.c],a=P[e.p[0]],b=P[e.p[1]];R.push(Math.hypot(b[0]-c[0],b[1]-c[1])-Math.hypot(a[0]-c[0],a[1]-c[1]))}
 for(const k of S.K){const e0=k.e&&E[k.e[0]],e1=k.e&&E[k.e[1]];switch(k.t){
  case 'hor':R.push(P[e0.p[0]][1]-P[e0.p[1]][1]);break;
  case 'ver':R.push(P[e0.p[0]][0]-P[e0.p[1]][0]);break;
  case 'par':{const a=d(k.e[0]),b=d(k.e[1]);R.push((a[0]*b[1]-a[1]*b[0])/(len(a)*len(b)));break}
  case 'perp':{const a=d(k.e[0]),b=d(k.e[1]);R.push((a[0]*b[0]+a[1]*b[1])/(len(a)*len(b)));break}
  case 'eq':if(e0.t==='L'&&e1.t==='L')R.push(len(d(k.e[0]))-len(d(k.e[1])));else R.push(skRad(S,k.e[0])-skRad(S,k.e[1]));break;
  case 'dist':if(k.e)R.push(len(d(k.e[0]))-k.v);else{const a=P[k.p[0]],b=P[k.p[1]];R.push(Math.hypot(b[0]-a[0],b[1]-a[1])-k.v)}break;
  case 'dx':R.push(P[k.p[1]][0]-P[k.p[0]][0]-k.v);break;
  case 'dy':R.push(P[k.p[1]][1]-P[k.p[0]][1]-k.v);break;
  case 'rad':R.push(skRad(S,k.e[0])-k.v);break;
  case 'ang':{const a=d(k.e[0]),b=d(k.e[1]);let x=Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1])-k.v*Math.PI/180;x=Math.atan2(Math.sin(x),Math.cos(x));R.push(x);break}
  case 'coin':{const a=P[k.p[0]],b=P[k.p[1]];R.push(a[0]-b[0],a[1]-b[1]);break}
  case 'tan':{const L=e0.t==='L'?e0:e1,ci=e0.t==='L'?k.e[1]:k.e[0],Cc=E[ci],c=P[Cc.c],a=P[L.p[0]],b=P[L.p[1]],v=[b[0]-a[0],b[1]-a[1]];R.push(Math.abs((c[0]-a[0])*v[1]-(c[1]-a[1])*v[0])/len(v)-skRad(S,ci));break}
  case 'on':{const q=P[k.p[0]];if(e0.t==='L'){const a=P[e0.p[0]],b=P[e0.p[1]],v=[b[0]-a[0],b[1]-a[1]];R.push(((q[0]-a[0])*v[1]-(q[1]-a[1])*v[0])/len(v))}else{const c=P[e0.c];R.push(Math.hypot(q[0]-c[0],q[1]-c[1])-skRad(S,k.e[0]))}break}
 }}return R}
function skVars(S,drag){const fx=new Set();for(const k of S.K)if(k.t==='fix')for(const i of k.p)fx.add(i);if(drag)fx.add(drag.i);const V=[];
 const used=new Set();for(const e of S.E){if(e.p)e.p.forEach(i=>used.add(i));if(e.c!=null)used.add(e.c)}
 for(let i=0;i<S.P.length;i++)if(!fx.has(i)&&used.has(i)){V.push([0,i,0],[0,i,1])}S.E.forEach((e,i)=>{if(e.t==='C')V.push([1,i])});return V}
const gV=(S,v)=>v[0]===0?S.P[v[1]][v[2]]:S.E[v[1]].r,sV=(S,v,x)=>{if(v[0]===0)S.P[v[1]][v[2]]=x;else S.E[v[1]].r=x};
function linsolve(A,b){const n=b.length;for(let i=0;i<n;i++){let m=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[m][i]))m=r;[A[i],A[m]]=[A[m],A[i]];[b[i],b[m]]=[b[m],b[i]];const pv=A[i][i]||1e-14;for(let r=i+1;r<n;r++){const f=A[r][i]/pv;if(!f)continue;for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}
 const x=new Array(n).fill(0);for(let i=n-1;i>=0;i--){let s2=b[i];for(let c=i+1;c<n;c++)s2-=A[i][c]*x[c];x[i]=s2/(A[i][i]||1e-14)}return x}
function skJac(S,V,R0){const J=R0.map(()=>new Array(V.length).fill(0));V.forEach((v,j)=>{const x=gV(S,v),h=1e-7*Math.max(1,Math.abs(x));sV(S,v,x+h);const R=skRes(S);sV(S,v,x);for(let i=0;i<R.length;i++)J[i][j]=(R[i]-R0[i])/h});return J}
function rank(J,n){const A=J.map(r=>r.slice());let rk=0;for(let c=0;c<n&&rk<A.length;c++){let m=rk;for(let r=rk+1;r<A.length;r++)if(Math.abs(A[r][c])>Math.abs(A[m][c]))m=r;if(Math.abs(A[m][c])<1e-7)continue;[A[rk],A[m]]=[A[m],A[rk]];for(let r=rk+1;r<A.length;r++){const f=A[r][c]/A[rk][c];for(let q=c;q<n;q++)A[r][q]-=f*A[rk][q]}rk++}return rk}
function skSolve(S,drag){if(drag)S.P[drag.i]=[drag.x,drag.y];const V=skVars(S,drag),n=V.length;let R=skRes(S),err=R.reduce((a,x)=>a+x*x,0),lam=1e-3;
 for(let it=0;it<200&&err>1e-20&&n;it++){const J=skJac(S,V,R),A=Array.from({length:n},(_,i)=>new Array(n).fill(0)),g=new Array(n).fill(0);
  for(let i=0;i<R.length;i++){const Ji=J[i];for(let a=0;a<n;a++){if(!Ji[a])continue;g[a]+=Ji[a]*R[i];for(let b=0;b<n;b++)A[a][b]+=Ji[a]*Ji[b]}}
  const x0=V.map(v=>gV(S,v));let ok=false;
  for(let t=0;t<12;t++){const M=A.map((r,i)=>r.map((x,j)=>i===j?x+lam*(1+x)+1e-12:x)),dx=linsolve(M,g.map(x=>-x));V.forEach((v,j)=>sV(S,v,x0[j]+dx[j]));const R2=skRes(S),e2=R2.reduce((a,x)=>a+x*x,0);
   if(e2<err){R=R2;err=e2;lam=Math.max(1e-12,lam/4);ok=true;break}V.forEach((v,j)=>sV(S,v,x0[j]));lam*=6}if(!ok)break}
 const J=n?skJac(S,V,R):[];return {ok:err<1e-12,err,dof:n-(n?rank(J,n):0),n}}
function skLoops(S,arcN){const P=S.P,E=S.E,loops=[],used=new Set(),seg=[];
 E.forEach((e,i)=>{if(e.cons)return;if(e.t==='C'){const c=P[e.c],L=[];const N=arcN||96;for(let k=0;k<N;k++){const a=2*Math.PI*k/N;L.push([c[0]+e.r*Math.cos(a),c[1]+e.r*Math.sin(a)])}loops.push(L)}else if(e.t==='L'||e.t==='A')seg.push(i)});
 const pts=(i,from)=>{const e=E[i];let q;if(e.t==='L')q=[P[e.p[0]],P[e.p[1]]];else{const c=P[e.c],a=P[e.p[0]],b=P[e.p[1]],r=Math.hypot(a[0]-c[0],a[1]-c[1]);let a1=Math.atan2(a[1]-c[1],a[0]-c[0]),a2=Math.atan2(b[1]-c[1],b[0]-c[0]);if(a2<=a1)a2+=2*Math.PI;const N=Math.max(4,Math.ceil((a2-a1)/(2*Math.PI)*(arcN||96)));q=[];for(let k=0;k<=N;k++){const t=a1+(a2-a1)*k/N;q.push([c[0]+r*Math.cos(t),c[1]+r*Math.sin(t)])}}return from===e.p[0]?q:q.slice().reverse()};
 for(const s0 of seg){if(used.has(s0))continue;const start=E[s0].p[0];let cur=E[s0].p[1],L=pts(s0,start).slice(0,-1),chain=[s0],okc=false;used.add(s0);
  for(let g=0;g<10000;g++){if(cur===start){okc=true;break}const nx=seg.find(j=>!used.has(j)&&(E[j].p[0]===cur||E[j].p[1]===cur));if(nx===undefined)break;used.add(nx);chain.push(nx);const q=pts(nx,cur);L.push(...q.slice(0,-1));cur=E[nx].p[0]===cur?E[nx].p[1]:E[nx].p[0]}
  if(okc&&L.length>=3)loops.push(L)}
 return loops}
function roundLoop(L,r,mode){if(!(r>0)||L.length<3)return L;const n=L.length,out=[];
 for(let i=0;i<n;i++){const p=L[i],a=L[(i-1+n)%n],b=L[(i+1)%n],u=[a[0]-p[0],a[1]-p[1]],w=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lw=Math.hypot(...w);
  if(lu<1e-9||lw<1e-9){out.push(p);continue}u[0]/=lu;u[1]/=lu;w[0]/=lw;w[1]/=lw;const al=Math.acos(Math.max(-1,Math.min(1,u[0]*w[0]+u[1]*w[1])));
  if(al>Math.PI*0.94){out.push(p);continue}let t=mode==='cha'?r:r/Math.tan(al/2);t=Math.min(t,lu*0.5,lw*0.5);const A=[p[0]+u[0]*t,p[1]+u[1]*t],B=[p[0]+w[0]*t,p[1]+w[1]*t];
  if(mode==='cha'){out.push(A,B);continue}const rr=t*Math.tan(al/2),bs=[u[0]+w[0],u[1]+w[1]],lb=Math.hypot(...bs)||1,dc=rr/Math.sin(al/2),c=[p[0]+bs[0]/lb*dc,p[1]+bs[1]/lb*dc];
  let a1=Math.atan2(A[1]-c[1],A[0]-c[0]),a2=Math.atan2(B[1]-c[1],B[0]-c[0]),sw=a2-a1;while(sw>Math.PI)sw-=2*Math.PI;while(sw<-Math.PI)sw+=2*Math.PI;const N=Math.max(3,Math.ceil(Math.abs(sw)/(Math.PI/24)));
  for(let k=0;k<=N;k++){const t2=a1+sw*k/N;out.push([c[0]+rr*Math.cos(t2),c[1]+rr*Math.sin(t2)])}}
 return out}
function offsetLoop(L,d){const n=L.length,out=[],ccwL=sarea(L)>0;const s2=ccwL?1:-1;
 for(let i=0;i<n;i++){const a=L[(i-1+n)%n],p=L[i],b=L[(i+1)%n];const n1=nrm2(a,p),n2=nrm2(p,b);let m=[n1[0]+n2[0],n1[1]+n2[1]];const lm=Math.hypot(...m);if(lm<1e-9){m=n1}else{m=[m[0]/lm,m[1]/lm]}
  let k=d/Math.max(0.25,m[0]*n1[0]+m[1]*n1[1]);out.push([p[0]+m[0]*k*s2,p[1]+m[1]*k*s2])}return out}
function nrm2(a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return [dy/l,-dx/l]}
function polyOffset(pts,d1,d2,closed){const n=pts.length,side=(d)=>{const o=[];for(let i=0;i<n;i++){const p=pts[i];let n1=i>0||closed?nrm2(pts[(i-1+n)%n],p):null,n2=i<n-1||closed?nrm2(p,pts[(i+1)%n]):null;if(!n1)n1=n2;if(!n2)n2=n1;
  let m=[n1[0]+n2[0],n1[1]+n2[1]];const lm=Math.hypot(...m)||1;m=[m[0]/lm,m[1]/lm];const k=d/Math.max(0.25,m[0]*n1[0]+m[1]*n1[1]);o.push([p[0]+m[0]*k,p[1]+m[1]*k])}return o};return [side(d1),side(d2)]}
function wallShapes(pts,closed,t,align){if(pts.length<2)throw new Error('El muro necesita al menos 2 puntos');const [d1,d2]=align==='left'?[0,-t]:align==='right'?[t,0]:[t/2,-t/2];const [A,B]=polyOffset(pts,d1,d2,closed);
 if(!closed)return [{outer:A.concat(B.reverse()),holes:[]}];const LA=Math.abs(sarea(A)),LB=Math.abs(sarea(B));return [{outer:LA>LB?A:B,holes:[LA>LB?B:A]}]}
function gcode(shapes,o){const L=[],r=o.tool/2,passes=Math.max(1,Math.ceil(o.depth/o.step)),f=x=>(+x.toFixed(3)).toString(),path3=[];
 L.push('(WebCAD - contorneado 2D)','(Herramienta D'+f(o.tool)+' mm, profundidad '+f(o.depth)+' mm en '+passes+' pasadas)','G21 G90 G17','G0 Z'+f(o.safe),'M3 S'+Math.round(o.rpm));
 const conts=[];for(const s of shapes){conts.push({L:s.outer,out:o.side==='out'});for(const h of s.holes)conts.push({L:h,out:o.side!=='out'})}
 for(const c of conts){let P=c.L;const ccw=sarea(P)>0;P=offsetLoop(P,(c.out?1:-1)*r);if(!ccw)P=P.slice();const q=o.climb?P.slice().reverse():P;
  L.push('G0 X'+f(q[0][0])+' Y'+f(q[0][1]));for(let k=1;k<=passes;k++){const z=-Math.min(o.depth,k*o.step);L.push('G1 Z'+f(z)+' F'+Math.round(o.plunge));for(let i=1;i<=q.length;i++){const p=q[i%q.length];L.push('G1 X'+f(p[0])+' Y'+f(p[1])+(i===1?' F'+Math.round(o.feed):''))}path3.push(q.map(p=>[p[0],p[1],z]))}
  L.push('G0 Z'+f(o.safe))}
 L.push('M5','G0 Z'+f(o.safe),'M30');return {code:L.join('\n')+'\n',paths:path3}}
/* DWG → DXF con LibreDWG tolerando avisos. libredwg-web descarta el DXF ante cualquier código distinto de 0,
   pero LibreDWG marca con bits lo que encontró: por debajo de 128 (DWG_ERR_CRITICAL) son avisos y el DXF sirve. */
const DWGERR=[[1,'CRC incorrecto'],[2,'algo aún no soportado'],[4,'objetos de clases no reconocidas'],[8,'tipos de objeto inválidos'],[16,'referencias rotas'],[32,'datos extendidos inválidos'],[64,'valores fuera de rango'],
 [128,'faltan clases'],[256,'falta una sección'],[512,'falta una página'],[1024,'error interno'],[2048,'DWG inválido'],[4096,'error de lectura'],[8192,'sin memoria']];
function dwgErrText(c){c=c|0;return c<=0?'':DWGERR.filter(([b])=>c&b).map(x=>x[1]).join(', ')||'código '+c}
function dwgToDxf(lib,u8){const W=lib&&lib.wasmInstance;
 if(!W||!W.FS||typeof W.dwg_write_dxf!=='function'){const out=lib.dwg_write_dxf(u8);return {out:out||null,code:out?0:-1}}
 const FS=W.FS,i='webcad_in.dwg',o='webcad_out.dxf',rm=f=>{try{if(FS.analyzePath(f,false).exists)FS.unlink(f)}catch(_){}};
 try{rm(o);FS.writeFile(i,u8);const code=W.dwg_write_dxf(i,o)|0;let out=null;try{if(FS.analyzePath(o,false).exists)out=FS.readFile(o)}catch(_){}
  return {out:out&&out.length?out:null,code}}finally{rm(i);rm(o)}}
G.Core={dwgToDxf,dwgErrText,defaultHidden,lum,skNew,skSolve,skLoops,skRad,roundLoop,offsetLoop,wallShapes,gcode,nest,colorRGB,EPS,mkPoly,flipP,union,subtract,intersect,xform,volume,area,bbox,orient,box,cone,sphere,torus,buildGeom,shapesFrom,sarea,writeDXF,dwgVersion,UNITS,zip,aci};
})(typeof window!=='undefined'?window:globalThis);
