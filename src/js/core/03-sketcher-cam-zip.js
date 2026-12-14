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
/* Recuperar un DWG con errores graves. LibreDWG igual lee lo que puede (dwg_read_data da los objetos sanos aunque el código
   sea ≥ 128) y libredwg-web los pasa a una base de JS (convert); con eso armamos un DXF R12 (líneas, polilíneas con combas,
   círculos, arcos, elipses y splines como polilíneas, textos, bloques e inserciones, cotas por su bloque). */
/* Recuperar un DWG con errores graves (LibreDWG no escribe el DXF): se lee lo que se pudo y se arma un DXF R12 propio.
   Con la clase de conversión de libredwg-web (Conv) se recorre objeto por objeto y cada entidad se escribe y se suelta:
   la memoria queda cerca de la lectura del DWG. Sin Conv, se usa convert(), que arma la base entera en JavaScript
   (con un plano de 50 MB: 2,5 GB más, y la pestaña puede cerrarse). */
function dwgRecover(lib,u8,Conv){if(!lib||typeof lib.dwg_read_data!=='function')return null;let data=null,R=null;
 const stream=typeof Conv==='function'&&typeof lib.dwg_get_num_objects==='function';if(!stream&&typeof lib.convert!=='function')return null;
 try{const ab=u8.byteOffset===0&&u8.byteLength===u8.buffer.byteLength?u8.buffer:u8.slice().buffer;data=lib.dwg_read_data(ab,0);if(!data)return null;
  if(stream){try{R=dwgStreamToDxf(lib,data,Conv)}catch(e){R=null}}
  if(!R&&typeof lib.convert==='function'){let db=lib.convert(data);R=dwgDbToDxf(db,true);db=null;R.modo='base'}}
 catch(e){return null}finally{try{data&&lib.dwg_free(data)}catch(_){}}
 if(!R||!R.n)return null;return {out:R.bytes,n:R.n,skip:R.skip,tipos:R.tipos,modo:R.modo||'objeto por objeto'}}
// escritor de DXF R12 en trozos ya codificados (un plano de 900 mil entidades armado como un solo arreglo de cadenas no entra en memoria);
// BLOCKS y ENTITIES se juntan por separado y se unen al final
function dwgDxfW(){const f=x=>(+(+x||0).toFixed(6)).toString(),LY=new Map(),tipos={},skip={},enc=new TextEncoder(),S={B:{c:[],n:0},E:{c:[],n:0}};let o=[],cur=S.B;
 const flush=()=>{if(!o.length)return;const b=enc.encode(o.join('\n')+'\n');cur.c.push(b);cur.n+=b.length;o=[]},chk=()=>{if(o.length>=200000)flush()};
 const clean=s=>String(s==null?'0':s).replace(/[\r\n]/g,' ')||'0',ci=e=>{const c=e&&e.colorIndex;return c===0?'0':c>=1&&c<=255?String(c):'256'};
 const ext=e=>{const x=e&&e.extrusionDirection;return x&&(Math.abs(x.x||0)>1e-9||Math.abs(x.y||0)>1e-9||(x.z!=null&&x.z<0))?['210',f(x.x),'220',f(x.y),'230',f(x.z)]:[]};
 const head=(T,e)=>['0',T,'8',clean(e.layer),'62',ci(e)];
 const poly=(e,P,closed,z,B)=>{o.push(...head('POLYLINE',e),'66','1','10','0','20','0','30',f(z||0),'70',closed?'1':'0',...ext(e));for(let i=0;i<P.length;i++){o.push('0','VERTEX','8',clean(e.layer),'10',f(P[i][0]),'20',f(P[i][1]),'30',f(P[i][2]!=null?P[i][2]:z||0));if(B&&B[i])o.push('42',f(B[i]))}o.push('0','SEQEND','8',clean(e.layer))};
 const txt=(e,s,p,h,rotRad)=>{String(s).split('\n').forEach((line,i)=>{if(!line.trim())return;const dy=-i*h*1.6;o.push(...head('TEXT',e),'10',f(p.x-dy*Math.sin(rotRad)),'20',f(p.y+dy*Math.cos(rotRad)),'30',f(p.z||0),'40',f(h||1),'1',line,'50',f(rotRad*180/Math.PI))})};
 const mtextPlain=s=>String(s||'').replace(/\\P/g,'\n').replace(/\\[ACFHQTWfhpqtw][^;\\{}]*;/g,'').replace(/\\[LlOoKk]/g,'').replace(/\\S([^;]*);/g,(m,x)=>x.replace(/[#^\/]/,'/')).replace(/[{}]/g,'').replace(/\\~/g,' ').replace(/\\\\/g,'\\');
 // B-spline por de Boor (con pesos si los hay)
 const spl=e=>{const C=e.controlPoints||[],K=e.knots||[],p=e.degree||3,W=e.weights&&e.weights.length===C.length?e.weights:null;if(C.length<2||K.length!==C.length+p+1)return (e.fitPoints&&e.fitPoints.length>1?e.fitPoints:C).map(q=>[q.x,q.y,q.z||0]);
  const t0=K[p],t1=K[C.length],N=Math.max(8,Math.min(64,C.length*3)),out=[];for(let s=0;s<=N;s++){const t=Math.min(t0+(t1-t0)*s/N,t1-1e-12);let k=p;while(k<C.length-1&&K[k+1]<=t)k++;
   const d=[];for(let j=0;j<=p;j++){const q=C[k-p+j],w=W?W[k-p+j]:1;d.push([q.x*w,q.y*w,(q.z||0)*w,w])}
   for(let r=1;r<=p;r++)for(let j=p;j>=r;j--){const i=k-p+j,a=(t-K[i])/((K[i+p-r+1]-K[i])||1);for(let c=0;c<4;c++)d[j][c]=(1-a)*d[j-1][c]+a*d[j][c]}const q=d[p];out.push([q[0]/q[3],q[1]/q[3],q[2]/q[3]])}return out};
 const ent=e=>{const T=e.type;try{switch(T){
  case 'LINE':o.push(...head('LINE',e),'10',f(e.startPoint.x),'20',f(e.startPoint.y),'30',f(e.startPoint.z),'11',f(e.endPoint.x),'21',f(e.endPoint.y),'31',f(e.endPoint.z));break;
  case 'LWPOLYLINE':{const V=e.vertices||[];if(V.length<2)return false;// en el DWG, «cerrada» de una LWPOLYLINE es el bit 512 (en el DXF es el 1)
   poly(e,V.map(v=>[v.x,v.y,e.elevation||0]),!!((e.flag||0)&512),e.elevation||0,V.map(v=>v.bulge||0));break}
  case 'POLYLINE2D':{const V=(e.vertices||[]).filter(v=>!((v.flag||0)&16));if(V.length<2)return false;poly(e,V.map(v=>[v.x,v.y,e.elevation||0]),!!((e.flag||0)&1),e.elevation||0,V.map(v=>v.bulge||0));break}
  case 'POLYLINE3D':{const V=e.vertices||[];if(V.length<2)return false;poly(Object.assign({},e,{extrusionDirection:null}),V.map(v=>[v.x,v.y,v.z||0]),!!((e.flag||0)&1),0,null);break}
  case 'CIRCLE':o.push(...head('CIRCLE',e),'10',f(e.center.x),'20',f(e.center.y),'30',f(e.center.z),'40',f(e.radius),...ext(e));break;
  case 'ARC':o.push(...head('ARC',e),'10',f(e.center.x),'20',f(e.center.y),'30',f(e.center.z),'40',f(e.radius),'50',f(e.startAngle*180/Math.PI),'51',f(e.endAngle*180/Math.PI),...ext(e));break;
  case 'ELLIPSE':{const c=e.center,m=e.majorAxisEndPoint,r=e.axisRatio||1,a0=e.startAngle||0;let a1=e.endAngle;if(a1==null||Math.abs(a1-a0)<1e-9)a1=a0+2*Math.PI;if(a1<a0)a1+=2*Math.PI;
   const L=Math.hypot(m.x,m.y,m.z||0),u=[m.x/L,m.y/L],v=[-u[1]*r*L,u[0]*r*L],N=Math.max(8,Math.min(64,Math.ceil((a1-a0)/(Math.PI/32)))),P=[];for(let i=0;i<=N;i++){const t=a0+(a1-a0)*i/N;P.push([c.x+m.x*Math.cos(t)+v[0]*Math.sin(t),c.y+m.y*Math.cos(t)+v[1]*Math.sin(t),c.z||0])}
   const full=Math.abs(a1-a0-2*Math.PI)<1e-6;if(full)P.pop();poly(e,P,full,c.z||0,null);break}
  case 'SPLINE':{const P=spl(e);if(P.length<2)return false;poly(Object.assign({},e,{extrusionDirection:null}),P,false,0,null);break}
  case 'TEXT':case 'ATTRIB':{const p=e.startPoint||{x:0,y:0};txt(e,e.text,{x:p.x,y:p.y,z:e.elevation||0},e.textHeight,e.rotation||0);break}
  case 'MTEXT':{const d=e.direction,rot=d&&(d.x||d.y)?Math.atan2(d.y,d.x):(e.rotation||0);txt(e,mtextPlain(e.text),e.insertionPoint,e.textHeight,rot);break}
  case 'INSERT':o.push(...head('INSERT',e),'2',clean(e.name),'10',f(e.insertionPoint.x),'20',f(e.insertionPoint.y),'30',f(e.insertionPoint.z),'41',f(e.xScale??1),'42',f(e.yScale??1),'43',f(e.zScale??1),'50',f((e.rotation||0)*180/Math.PI),...ext(e));
   for(const a of e.attribs||[])ent(Object.assign({},a,{type:'ATTRIB'}));break;
  case 'DIMENSION':if(!e.name)return false;o.push(...head('INSERT',e),'2',clean(e.name),'10','0','20','0','30','0');break;
  case 'SOLID':case '3DFACE':{const Q=[e.corner1,e.corner2,e.corner4||e.corner3,e.corner3].filter(Boolean);if(T==='SOLID')[Q[2],Q[3]]=[Q[3],Q[2]];poly(Object.assign({},e,{extrusionDirection:T==='SOLID'?e.extrusionDirection:null}),Q.map(q=>[q.x,q.y,q.z||0]),true,0,null);break}
  case 'POINT':return false;
  default:skip[T]=(skip[T]||0)+1;return false}}catch(err){skip[T]=(skip[T]||0)+1;return false}tipos[T]=(tipos[T]||0)+1;chk();return true};
 return {ent,f,clean,tipos,skip,
  layer(name,c){const k=clean(name);if(!LY.has(k))LY.set(k,Math.abs(c)||7)},
  block(name,bp){bp=bp||{x:0,y:0,z:0};o.push('0','BLOCK','8','0','2',clean(name),'70','0','10',f(bp.x),'20',f(bp.y),'30',f(bp.z),'3',clean(name))},
  endBlock(){o.push('0','ENDBLK','8','0');chk()},
  entities(){flush();cur=S.E},
  finish(asBytes,insunits){flush();if(!LY.has('0'))LY.set('0',7);
   const h=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1009','9','$INSUNITS','70',String(insunits||4),'0','ENDSEC','0','SECTION','2','TABLES','0','TABLE','2','LAYER','70',String(LY.size)];
   for(const [k,c] of LY)h.push('0','LAYER','2',k,'70','0','62',String(c),'6','CONTINUOUS');h.push('0','ENDTAB','0','ENDSEC','0','SECTION','2','BLOCKS');
   const parts=[enc.encode(h.join('\n')+'\n'),...S.B.c,enc.encode('0\nENDSEC\n0\nSECTION\n2\nENTITIES\n'),...S.E.c,enc.encode('0\nENDSEC\n0\nEOF\n')];S.B.c=[];S.E.c=[];
   if(asBytes){let len=0;for(const p of parts)len+=p.length;const out=new Uint8Array(len);let k=0;while(parts.length){const c=parts.shift();out.set(c,k);k+=c.length}return out}
   const dec=new TextDecoder();return parts.map(c=>dec.decode(c)).join('')}}}
// a partir de la base de JavaScript de libredwg-web (convert)
function dwgDbToDxf(db,asBytes){const W=dwgDxfW();let n=0;
 for(const l of (db.tables&&db.tables.LAYER&&db.tables.LAYER.entries)||[])W.layer(l.name,l.colorIndex);
 for(const b of (db.tables&&db.tables.BLOCK_RECORD&&db.tables.BLOCK_RECORD.entries)||[]){if(/^\*(model|paper)_space/i.test(b.name||''))continue;W.block(b.name,b.basePoint);for(const e of b.entities||[])W.ent(e);b.entities=null;W.endBlock()}
 W.entities();const EN=db.entities||[];db.entities=null;for(let i=0;i<EN.length;i++){const e=EN[i];EN[i]=null;if(!e||e.isInPaperSpace||e.type==='ATTRIB')continue;if(W.ent(e))n++}
 const r=W.finish(asBytes,db.header&&db.header.INSUNITS);return asBytes?{bytes:r,n,tipos:W.tipos,skip:W.skip}:{text:r,n,tipos:W.tipos,skip:W.skip}}
// objeto por objeto, con la clase de conversión de libredwg-web (la misma que usa convert, sin guardar la base):
// cada entidad se convierte, se escribe y se suelta
function dwgStreamToDxf(lib,data,Conv){const W=dwgDxfW(),cv=new Conv(lib),ec=cv.entityConverter;if(!ec||typeof ec.convert!=='function')throw new Error('libredwg-web sin conversor de entidades');
 if(typeof lib.prepareStringDecoder==='function')lib.prepareStringDecoder(data);if(ec.clear)ec.clear();
 cv.orphanEntitiesByBlock=null;cv.ownerlessOrphanIndices=null;cv.orphanIndexDataPtr=data;cv.layerPlotFlagSupported=true;
 const hd={};try{cv.convertHeader(data,hd)}catch(_){}try{const cl=[];cv.convertClasses(data,cl);ec.setClasses&&ec.setClasses(cl)}catch(_){}
 const N=lib.dwg_get_num_objects(data),T=lib.dwg_object_get_fixedtype.bind(lib),tio=o=>{try{return cv.safeObjectTio?cv.safeObjectTio(o):lib.dwg_object_to_object_tio(o)}catch(_){return 0}};
 const TY={LAYER:51,LTYPE:57,BLOCK_HEADER:49};// Dwg_Object_Type
 const BH=[];for(let i=0;i<N;i++){const ob=lib.dwg_get_object(data,i);if(!ob)continue;const t=T(ob);if(t!==TY.LAYER&&t!==TY.LTYPE&&t!==TY.BLOCK_HEADER)continue;const ti=tio(ob);if(!ti)continue;
  try{if(t===TY.LAYER){const l=cv.convertLayer(ti,ob);ec.layers.set(l.handle,l.name);W.layer(l.name,l.colorIndex)}else if(t===TY.LTYPE){const l=cv.convertLineType(ti,ob);ec.ltypes.set(l.handle,l.name)}else BH.push(i)}catch(_){}}
 let ensured=false;const orphans=(ob,model)=>{try{if(!ensured){ensured=true;cv.ensureOrphanEntityIndex&&cv.ensureOrphanEntityIndex(data)}}catch(_){return []}
  const a=(cv.orphanEntitiesByBlock&&cv.orphanEntitiesByBlock.get(ob))||[],b=model&&cv.ownerlessOrphanIndices||[];return a.length&&b.length?a.concat(b):a.length?a:b};
 // una pasada por cada bloque: qué entidades tiene, en el orden del DWG; el espacio modelo va al final (sección ENTITIES)
 const blocks=[];let model=null;for(const i of BH){const ob=lib.dwg_get_object(data,i),ti=tio(ob);let name='',bp=null;
  try{const c=cv.getCommonTableEntryAttrs(ti,ob);name=c.name;const bk=lib.dwg_entity_block_header_get_block(ti);if(bk&&bk.name)name=bk.name;bp=lib.dwg_dynapi_entity_data(ti,'base_pt')}catch(_){}
  if(/^\*paper_space/i.test(name||''))continue;const B={ob,ti,name,bp,model:/^\*model_space/i.test(name||'')};if(B.model)model=B;else blocks.push(B)}
 let n=0,cnt=0;const walk=(B,emit)=>{const seen=new Set(),O=orphans(B.ob,B.model),track=O.length>0;let k=0;
  const one=ptr=>{let e;try{e=ptr?ec.convert(ptr):null}catch(_){e=null}if(!e)return;if(track){if(seen.has(e.handle))return;seen.add(e.handle)}k++;if(!(++cnt%50000)&&typeof postMessage==='function'&&typeof window==='undefined')try{postMessage({stage:'Recuperando objetos: '+cnt.toLocaleString('es-AR')})}catch(_){}emit(e)};
  try{let nx=lib.get_first_owned_entity(B.ob);while(nx){one(nx);nx=lib.get_next_owned_entity(B.ob,nx)}}catch(_){}
  if(!k)try{const no=lib.dwg_dynapi_entity_data(B.ti,'num_owned'),ep=lib.dwg_dynapi_entity_data(B.ti,'entities');if(ep&&no){const R=lib.dwg_ptr_to_object_ref_ptr_array(ep,no);for(let j=0;j<no;j++)one(lib.dwg_ref_get_object(R[j]))}}catch(_){}
  for(const j of O)one(lib.dwg_get_object(data,j))};
 for(const B of blocks){W.block(B.name,B.bp);walk(B,e=>{W.ent(e)});W.endBlock()}
 W.entities();if(model)walk(model,e=>{if(!e.isInPaperSpace&&W.ent(e))n++});
 const bytes=W.finish(true,hd.INSUNITS);return {bytes,n,tipos:W.tipos,skip:W.skip}}
/* Orgánico: piel continua a partir de un esqueleto (superficie implícita, como el modelado por metaballs / SDF).
   Cada elemento da una distancia con signo; se funden con una mínima suave y la piel se extrae con surface nets. */
function orgRot(rot){if(!rot)return null;const [x,y,z]=rot.map(v=>(+v||0)*Math.PI/180),cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
 // R = Rz·Ry·Rx (como la ubicación de WebCAD); se usa transpuesta para pasar al sistema local
 return [cz*cy,cz*sy*sx-sz*cx,cz*sy*cx+sz*sx, sz*cy,sz*sy*sx+cz*cx,sz*sy*cx-cz*sx, -sy,cy*sx,cy*cx]}
/* Plantilla anatómica de mano a partir de los 21 puntos estándar (orden de MediaPipe / MANO):
   0 muñeca · pulgar 1 CMC, 2 MCP, 3 IP, 4 punta · índice 5-8 · medio 9-12 · anular 13-16 · meñique 17-20 (nudillo, PIP, DIP, punta).
   La IA (o un detector) da la pose; las proporciones anatómicas salen de acá, como hace HaMeR con MANO. */
function orgHand(e){const P=(e.p||e.puntos||[]).map(q=>Array.isArray(q)?[+q[0]||0,+q[1]||0,+q[2]||0]:null);if(P.length!==21||P.some(q=>!q))throw new Error('La mano necesita los 21 puntos (muñeca, pulgar 1-4 y cada dedo con nudillo, articulaciones y punta)');
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],len=a=>Math.hypot(a[0],a[1],a[2]),nor=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]},mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
 const s=len(sub(P[9],P[0]))||90,g=Math.max(.5,Math.min(2,+e.grosor||1)),R=k=>k*s*g,out=[],cap=(a,b,r1,r2)=>out.push({k:0,a,b,r1,r2,sub:false});
 const u=nor(sub(P[17],P[5])),up=nor(sub(P[9],P[0]));
 // dedos: falanges que se afinan hacia la punta; la punta queda justo en el punto marcado
 [[5,.098],[9,.1],[13,.094],[17,.082]].forEach(([b,r0])=>{const r=[R(r0),R(r0*.92),R(r0*.85),R(r0*.78)];for(let k=0;k<3;k++){let A=P[b+k],B=P[b+k+1];if(k===2)B=add(B,nor(sub(A,B)),r[3]);cap(A,B,r[k],r[k+1])}
  out.push({k:1,c:P[b],r:[R(r0*1.1),R(r0*1.1),R(r0*1.1)],R:null,sub:false})});
 // pulgar: metacarpiano grueso y dos falanges
 {const r=[R(.15),R(.125),R(.108),R(.095)];cap(P[1],P[2],r[0],r[1]);cap(P[2],P[3],r[1],r[2]);cap(P[3],add(P[4],nor(sub(P[3],P[4])),r[3]),r[2],r[3])}
 // palma: abanico desde la muñeca a cada nudillo, unido entre nudillos; tenar e hipotenar
 const t=R(.15);for(const b of [5,9,13,17])cap(mix(P[0],P[b],.12),P[b],t,t*.92);cap(P[5],P[9],t*.9,t*.9);cap(P[9],P[13],t*.9,t*.9);cap(P[13],P[17],t*.88,t*.85);
 cap(P[0],mix(P[1],P[2],.3),R(.17),R(.15));cap(mix(P[0],P[1],.5),P[5],R(.14),R(.11));cap(add(P[0],u,R(.12)),P[17],R(.14),R(.11));
 // muñeca ovalada: dos cápsulas lado a lado, más ancha que gruesa
 const W0=add(P[0],up,-R(.5));for(const k of [-1,1])cap(add(W0,u,k*R(.07)),add(P[0],u,k*R(.1)),R(.19),R(.19));
 return out}
function orgElems(E){const out=[];for(const e of (Array.isArray(E)?E:[]).slice(0,200)){if(String(e.t||e.tipo||'').toLowerCase()==='mano'){out.push(...orgHand(e));continue}const t=String(e.t||e.tipo||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''),num=v=>+v||0,v3=v=>Array.isArray(v)?[num(v[0]),num(v[1]),num(v[2])]:[0,0,0],sub=!!(e.resta||e.restar);
  if(t.startsWith('caps')){const a=v3(e.a),b=v3(e.b),r=Array.isArray(e.r)?e.r:[e.r,e.r2??e.r],r1=Math.max(.1,num(r[0])),r2=Math.max(.1,num(r[1]??r[0]));out.push({k:0,a,b,r1,r2,sub})}
  else if(t.startsWith('elip')){const r=v3(e.r).map(v=>Math.max(.1,v));out.push({k:1,c:v3(e.c),r,R:orgRot(e.rot),sub})}
  else if(t.startsWith('esf')||t.startsWith('sph')){out.push({k:1,c:v3(e.c),r:[1,1,1].map(()=>Math.max(.1,num(Array.isArray(e.r)?e.r[0]:e.r))),R:null,sub})}
  else if(t.startsWith('caja')||t.startsWith('box')){out.push({k:2,c:v3(e.c),h:v3(e.s).map(v=>Math.max(.1,v)/2),rr:Math.max(0,num(e.r)),R:orgRot(e.rot),sub})}}
 return out}
function orgBounds(E){let lo=[1e18,1e18,1e18],hi=[-1e18,-1e18,-1e18];const add=(p,m)=>{for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]-m);hi[i]=Math.max(hi[i],p[i]+m)}};
 for(const e of E){if(e.k===0){add(e.a,e.r1);add(e.b,e.r2)}else if(e.k===1)add(e.c,Math.max(...e.r));else add(e.c,Math.hypot(...e.h)+e.rr)}return [lo,hi]}
function orgSDF(E,blend){const k=Math.max(1e-6,blend);
 const loc=(x,y,z,c,R)=>{const dx=x-c[0],dy=y-c[1],dz=z-c[2];return R?[R[0]*dx+R[3]*dy+R[6]*dz,R[1]*dx+R[4]*dy+R[7]*dz,R[2]*dx+R[5]*dy+R[8]*dz]:[dx,dy,dz]};
 const one=(e,x,y,z)=>{if(e.k===0){const ax=e.b[0]-e.a[0],ay=e.b[1]-e.a[1],az=e.b[2]-e.a[2],L2=ax*ax+ay*ay+az*az,px=x-e.a[0],py=y-e.a[1],pz=z-e.a[2];let t=L2>0?(px*ax+py*ay+pz*az)/L2:0;t=t<0?0:t>1?1:t;return Math.hypot(px-ax*t,py-ay*t,pz-az*t)-(e.r1+(e.r2-e.r1)*t)}
  if(e.k===1){const p=loc(x,y,z,e.c,e.R),r=e.r,k0=Math.hypot(p[0]/r[0],p[1]/r[1],p[2]/r[2]),k1=Math.hypot(p[0]/(r[0]*r[0]),p[1]/(r[1]*r[1]),p[2]/(r[2]*r[2]));return k1>0?k0*(k0-1)/k1:-Math.min(...r)}
  const p=loc(x,y,z,e.c,e.R),qx=Math.abs(p[0])-e.h[0]+e.rr,qy=Math.abs(p[1])-e.h[1]+e.rr,qz=Math.abs(p[2])-e.h[2]+e.rr;return Math.hypot(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0))+Math.min(Math.max(qx,qy,qz),0)-e.rr};
 const smin=(a,b)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b)=>-smin(-a,-b);
 return (x,y,z)=>{let d=1e9,any=false;for(const e of E){if(e.sub)continue;const v=one(e,x,y,z);d=any?smin(d,v):v;any=true}for(const e of E)if(e.sub)d=smax(d,-one(e,x,y,z));return d}}
function organic(elems,blend=6,res=72){const E=orgElems(elems);if(!E.some(e=>!e.sub))throw new Error('El esqueleto no tiene elementos (capsula, elipsoide, esfera o caja)');
 res=Math.max(16,Math.min(140,res|0||72));blend=Math.max(.01,+blend||0);const f=orgSDF(E,blend),[lo,hi]=orgBounds(E.filter(e=>!e.sub)),size=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]),h=size/res,pad=2*h+blend;
 const o=[lo[0]-pad,lo[1]-pad,lo[2]-pad],n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i]+2*pad)/h)+1);if(n[0]*n[1]*n[2]>4.5e6)throw new Error('Demasiado detalle: bajá “Detalle (celdas)”');
 const [nx,ny,nz]=n,V=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)V[id(i,j,k)]=f(o[0]+i*h,o[1]+j*h,o[2]+k*h);
 // un vértice por celda que corta la superficie: promedio de los cruces de sus 12 aristas
 const CI=new Int32Array((nx-1)*(ny-1)*(nz-1)).fill(-1),ci=(i,j,k)=>i+(nx-1)*(j+(ny-1)*k),P=[],C8=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],ED=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const v=C8.map(c=>V[id(i+c[0],j+c[1],k+c[2])]);let m=0;for(let q=0;q<8;q++)if(v[q]<0)m|=1<<q;if(m===0||m===255)continue;
  let sx=0,sy=0,sz=0,c=0;for(const [a,b] of ED){if((v[a]<0)===(v[b]<0))continue;const t=v[a]/(v[a]-v[b]),A=C8[a],B=C8[b];sx+=A[0]+(B[0]-A[0])*t;sy+=A[1]+(B[1]-A[1])*t;sz+=A[2]+(B[2]-A[2])*t;c++}
  CI[ci(i,j,k)]=P.length;P.push([o[0]+(i+sx/c)*h,o[1]+(j+sy/c)*h,o[2]+(k+sz/c)*h])}
 // normales suaves desde el gradiente de la distancia
 const e=h*.5,N=P.map(p=>{const gx=f(p[0]+e,p[1],p[2])-f(p[0]-e,p[1],p[2]),gy=f(p[0],p[1]+e,p[2])-f(p[0],p[1]-e,p[2]),gz=f(p[0],p[1],p[2]+e)-f(p[0],p[1],p[2]-e),L=Math.hypot(gx,gy,gz)||1;return [gx/L,gy/L,gz/L]});
 const polys=[],tri=(a,b,c)=>{const p=mkPoly([P[a],P[b],P[c]]);if(p){p.vn=[N[a],N[b],N[c]];polys.push(p)}},quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;if(flip){tri(a,d,c);tri(a,c,b)}else{tri(a,b,c);tri(a,c,d)}};
 // una cara por cada arista de la grilla que cruza la superficie, uniendo las 4 celdas que la comparten
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=V[id(i,j,k)],b=V[id(i+1,j,k)];if((a<0)===(b<0))continue;quad(CI[ci(i,j-1,k-1)],CI[ci(i,j,k-1)],CI[ci(i,j,k)],CI[ci(i,j-1,k)],!(a<0))}
 for(let k=1;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=V[id(i,j,k)],b=V[id(i,j+1,k)];if((a<0)===(b<0))continue;quad(CI[ci(i-1,j,k-1)],CI[ci(i-1,j,k)],CI[ci(i,j,k)],CI[ci(i,j,k-1)],!(a<0))}
 for(let k=0;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=V[id(i,j,k)],b=V[id(i,j,k+1)];if((a<0)===(b<0))continue;quad(CI[ci(i-1,j-1,k)],CI[ci(i,j-1,k)],CI[ci(i,j,k)],CI[ci(i-1,j,k)],!(a<0))}
 if(!polys.length)throw new Error('El esqueleto no generó superficie');return polys}
/* ===== Modelos 3D de otros programas (glTF/GLB, FBX, OBJ, COLLADA de SketchUp, KMZ, 3DS, 3MF, AMF, PLY, VRML, USDZ, Rhino) =====
   l: lector de three.js · u: unidad del archivo en mm (0 = el formato no la dice: se deduce por el tamaño) · up: eje vertical del archivo */
const MODEL_FMT={glb:{n:'glTF binario (GLB)',l:'gltf',u:1000,up:'y'},gltf:{n:'glTF',l:'gltf',u:1000,up:'y'},fbx:{n:'FBX (Autodesk)',l:'fbx',u:10,up:'y'},obj:{n:'OBJ (Wavefront)',l:'obj',u:0,up:'y'},
 dae:{n:'COLLADA (SketchUp)',l:'dae',u:1000,up:'y'},kmz:{n:'KMZ (SketchUp / Google Earth)',l:'kmz',u:1000,up:'y'},'3ds':{n:'3D Studio (3DS)',l:'3ds',u:0,up:'z'},'3mf':{n:'3MF (impresión 3D)',l:'3mf',u:1,up:'z'},
 amf:{n:'AMF (impresión 3D)',l:'amf',u:1,up:'z'},ply:{n:'PLY (escaneo 3D)',l:'ply',u:0,up:'z'},wrl:{n:'VRML',l:'wrl',u:1000,up:'y'},vrml:{n:'VRML',l:'wrl',u:1000,up:'y'},usdz:{n:'USDZ (Apple)',l:'usdz',u:1000,up:'y'},'3dm':{n:'Rhino (3DM)',l:'3dm',u:1,up:'z'}};
// unidad en mm: la del formato si da un tamaño razonable (1 mm a 200 m); si no, metros para objetos chicos en números (≤ 30) y milímetros para el resto
function modelUnit(u,d){if(!(d>0))return u||1;if(u>0&&d*u>=1&&d*u<=2e5)return u;return d<=30?1000:1}
// triángulos de varias mallas (posiciones, índices opcionales, matriz 4×4 por columnas) → polígonos de WebCAD; la caja abarca todo aunque se corte por cantidad
function meshTris(list,max=Infinity){const out=[],bb=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];let n=0,cut=false;
 for(const m of list){const P=m.pos,I=m.idx,e=m.m||[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],nv=P.length/3,cnt=I?I.length:nv;
  const det=e[0]*(e[5]*e[10]-e[9]*e[6])-e[4]*(e[1]*e[10]-e[9]*e[2])+e[8]*(e[1]*e[6]-e[5]*e[2]);
  const T=i=>{const x=P[3*i],y=P[3*i+1],z=P[3*i+2];return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]};
  for(let i=0;i<nv;i++){const v=T(i);for(let k=0;k<3;k++){if(v[k]<bb[k])bb[k]=v[k];if(v[k]>bb[k+3])bb[k+3]=v[k]}}
  if(cut||m.pts)continue;
  for(let k=0;k+2<cnt;k+=3){if(n>=max){cut=true;break}const a=T(I?I[k]:k);let b=T(I?I[k+1]:k+1),c=T(I?I[k+2]:k+2);if(det<0){const t=b;b=c;c=t}const p=mkPoly([a,b,c]);if(p){out.push(p);n++}}}
 return {polys:out,n,cut,bb:bb[0]<=bb[3]?bb:[0,0,0,0,0,0]}}
// caja del archivo vista con Z hacia arriba (un archivo Y-arriba se gira +90° en X: (x,y,z) → (x,−z,y))
const upBox=(bb,up)=>up==='y'?[bb[0],-bb[5],bb[1],bb[3],-bb[2],bb[4]]:bb.slice();
/* ===== Unir líneas (como JOIN de AutoCAD): encadena polilíneas abiertas cuyos extremos coinciden; si el primero y el último se tocan, queda cerrada =====
   L: [{pts:[[x,y]…], closed, z}] · devuelve [{pts, closed, z, src:[índices de L]}] */
function joinChains(L,tol=.5){const eq=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=tol,used=L.map(()=>false),out=[];
 for(let i=0;i<L.length;i++){if(used[i])continue;used[i]=true;const z=+L[i].z||0;
  if(L[i].closed){out.push({pts:L[i].pts.map(q=>[q[0],q[1]]),closed:true,z,src:[i]});continue}
  let P=L[i].pts.map(q=>[q[0],q[1]]);const src=[i];let grew=true;
  while(grew){grew=false;for(let j=0;j<L.length;j++){if(used[j]||L[j].closed||Math.abs((+L[j].z||0)-z)>tol)continue;const Q=L[j].pts.map(q=>[q[0],q[1]]),a=P[0],b=P[P.length-1];
   if(eq(b,Q[0]))P=P.concat(Q.slice(1));else if(eq(b,Q[Q.length-1]))P=P.concat(Q.slice(0,-1).reverse());else if(eq(a,Q[Q.length-1]))P=Q.slice(0,-1).concat(P);else if(eq(a,Q[0]))P=Q.slice(1).reverse().concat(P);else continue;
   used[j]=true;src.push(j);grew=true}}
  let closed=false;if(P.length>3&&eq(P[0],P[P.length-1])){P.pop();closed=true}
  // vértices intermedios alineados (dos tramos rectos seguidos) se funden en uno
  const n=P.length,keep=P.filter((q,k)=>{if(!closed&&(k===0||k===n-1))return true;const A=P[(k-1+n)%n],B=P[(k+1)%n],cr=(q[0]-A[0])*(B[1]-q[1])-(q[1]-A[1])*(B[0]-q[0]),ln=Math.hypot(q[0]-A[0],q[1]-A[1])*Math.hypot(B[0]-q[0],B[1]-q[1]);return !(ln>0&&Math.abs(cr)<=1e-6*ln&&((q[0]-A[0])*(B[0]-q[0])+(q[1]-A[1])*(B[1]-q[1]))>0)});
  out.push({pts:keep.length>=2?keep:P,closed,z,src})}
 return out}
/* ===== Empujar / Tirar (como SketchUp y Fusion 360): qué medida cambia al arrastrar una cara =====
   t: tipo · p: propiedades resueltas (números) · n: normal de la cara en el mundo · h: punto tocado en el mundo
   ex: datos extra (Volumen: {pts, z} de su línea; Pad: {skN, skO} normal y origen del sketch)
   Devuelve {label, f(d)} donde f da las propiedades nuevas para una cara movida d mm hacia afuera (negativo = hacia adentro);
   las claves _pts y _z son de la línea del Volumen. null si esa cara no tiene una medida directa. */
function rotZYX(rx,ry,rz){const D=Math.PI/180,[a,b,c]=[(+rx||0)*D,(+ry||0)*D,(+rz||0)*D],cx=Math.cos(a),sx=Math.sin(a),cy=Math.cos(b),sy=Math.sin(b),cz=Math.cos(c),sz=Math.sin(c);
 // Rz·Ry·Rx (orden 'ZYX' de three.js), por filas
 return [[cz*cy,cz*sy*sx-sz*cx,cz*sy*cx+sz*sx],[sz*cy,sz*sy*sx+cz*cx,sz*sy*cx-cz*sx],[-sy,cy*sx,cy*cx]]}
function ppPlan(t,p,n,h,ex={}){const R=rotZYX(p.rx,p.ry,p.rz),pos=[+p.px||0,+p.py||0,+p.pz||0],tr=v=>[0,1,2].map(i=>R[0][i]*v[0]+R[1][i]*v[1]+R[2][i]*v[2]);
 const nl=tr(n),hl=tr([h[0]-pos[0],h[1]-pos[1],h[2]-pos[2]]),ax=[0,1,2].reduce((m,i)=>Math.abs(nl[i])>Math.abs(nl[m])?i:m,0),sg=Math.sign(nl[ax])||1,dirW=[R[0][ax],R[1][ax],R[2][ax]],r3=v=>Math.round(v*1e6)/1e6;
 const aligned=Math.abs(nl[ax])>.995;
 const face=(k,label)=>!aligned||!k?null:{label,f:d=>{const o={[k]:r3((+p[k]||0)+d)};if(sg<0){o.px=r3(pos[0]-dirW[0]*d);o.py=r3(pos[1]-dirW[1]*d);o.pz=r3(pos[2]-dirW[2]*d)}return o}};
 const L3=['Largo','Ancho','Alto'];
 switch(t){
  case 'Box':return face(['length','width','height'][ax],L3[ax]);
  case 'Equipo':return face(['w','d','h'][ax],L3[ax]);
  case 'Cylinder':return ax===2&&aligned?face('height','Altura'):Math.abs(nl[2])<.2?{label:'Radio',f:d=>({radius:r3(+p.radius+d)})}:null;
  case 'Cone':return ax===2&&aligned?face('height','Altura'):{label:'Radios',f:d=>Object.assign({r1:r3(+p.r1+d)},+p.r2>0?{r2:r3(+p.r2+d)}:{})};
  case 'Sphere':return {label:'Radio',f:d=>({radius:r3(+p.radius+d)})};
  case 'Ellipsoid':{const k=['a','b','c'][ax];return {label:'Radio en '+'XYZ'[ax],f:d=>({[k]:r3((+p[k]||0)+d)})}}
  case 'Wall':return n[2]>.995?{label:'Altura',f:d=>({h:r3(+p.h+d)})}:null;
  case 'Volumen':{if(ax===2&&aligned)return sg>0?{label:'Altura',f:d=>({h:r3(+p.h+d)})}:{label:'Altura',f:d=>({h:r3(+p.h+d),_z:r3((+ex.z||0)-d)})};
   const P=(ex.pts||[]).map(q=>[q[0],q[1]]);if(P.length>3&&Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1])<1e-6)P.pop();const N=Math.hypot(nl[0],nl[1]);if(P.length<3||N<.99)return null;
   const N2=[nl[0]/N,nl[1]/N],sz=Math.max(...P.map(q=>Math.hypot(q[0]-P[0][0],q[1]-P[0][1])),1),tol=Math.max(.5,sz*.002);let best=null;
   for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1e-9)continue;const u=[(b[0]-a[0])/L,(b[1]-a[1])/L],m=[u[1],-u[0]];
    if(Math.abs(m[0]*N2[0]+m[1]*N2[1])<.995)continue;const off=Math.abs((hl[0]-a[0])*m[0]+(hl[1]-a[1])*m[1]),along=(hl[0]-a[0])*u[0]+(hl[1]-a[1])*u[1];
    if(off<=tol&&along>=-tol&&along<=L+tol&&(!best||off<best.off))best={i,off}}
   if(!best)return null;const n0=P.length,i=best.i,j=(i+1)%n0,A=P[i],B=P[j],pv=P[(i-1+n0)%n0],nx=P[(j+1)%n0];
   const slide=(V,from,d)=>{const L=Math.hypot(V[0]-from[0],V[1]-from[1]),u=L?[(V[0]-from[0])/L,(V[1]-from[1])/L]:N2,k=u[0]*N2[0]+u[1]*N2[1];return Math.abs(k)>.2?[r3(V[0]+u[0]*d/k),r3(V[1]+u[1]*d/k)]:[r3(V[0]+N2[0]*d),r3(V[1]+N2[1]*d)]};
   return {label:'Lado',f:d=>{const Q=P.map(q=>q.slice());Q[i]=slide(A,pv,d);Q[j]=slide(B,nx,d);return {_pts:Q}}}}
  case 'Pad':{const k=ex.skN,o=ex.skO;if(!k)return null;const dot=n[0]*k[0]+n[1]*k[1]+n[2]*k[2];if(Math.abs(dot)<.995)return null;const dist=(h[0]-o[0])*k[0]+(h[1]-o[1])*k[1]+(h[2]-o[2])*k[2],eps=1e-3;
   const far=p.mode==='rev'?dist<-eps&&dot<0:p.mode==='sym'?Math.abs(dist)>eps:dist>eps&&dot>0;return far?{label:'Longitud',f:d=>({length:r3(+p.length+(p.mode==='sym'?2*d:d))})}:null}}
 return null}
G.Core={dwgRecover,dwgDbToDxf,dwgStreamToDxf,polys,outward,ppPlan,rotZYX,joinChains,MODEL_FMT,modelUnit,meshTris,upBox,organic,orgHand,dwgToDxf,dwgErrText,defaultHidden,lum,skNew,skSolve,skLoops,skRad,roundLoop,offsetLoop,wallShapes,gcode,nest,colorRGB,EPS,mkPoly,flipP,union,repeatUnion,repeatCompact,isCompact,reviveCompact,materialize,triangleCount,subtract,intersect,xform,volume,area,bbox,orient,box,cone,sphere,torus,buildGeom,shapesFrom,sarea,writeDXF,dwgVersion,UNITS,zip,aci};
})(typeof window!=='undefined'?window:globalThis);
