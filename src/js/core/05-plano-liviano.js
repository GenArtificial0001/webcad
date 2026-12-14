/* ===== Plano liviano (.wcplano) =====
   Un plano DWG/DXF ya leído (resultado de buildGeom) se guarda como binario compacto: el celular lo abre sin convertir
   el DWG (que puede necesitar más de 2 GB) y sin el DXF intermedio.
   - geomThin: si hay más segmentos que el límite, simplifica el trazo con la menor tolerancia que alcance:
     los tramos encadenados más cortos que esa tolerancia se funden en uno; ninguna pieza desaparece ni se corta.
   - packGeom / unpackGeom: cabecera JSON + buffers Float32 / Uint32 alineados a 4 bytes. */
(function(G){
const C=G.Core,MAGIC='WCPLANO1';
// simplificación del trazo: los tramos encadenados (el final de uno es el inicio del siguiente, misma entidad) se van sumando
// hasta medir eps y se reemplazan por un solo segmento; así ninguna curva se corta y nada desaparece salvo lo menor que eps/4
function simp(b,eps,out){const P=b.pos,E=b.ei,n=E.length;let k=0,cs=-1,ce=-1,len=0,glued=false;const e2=eps/4;
 const emit=(i0,i1,e)=>{if(out){const o=k*6;out.pos[o]=P[i0*6];out.pos[o+1]=P[i0*6+1];out.pos[o+2]=P[i0*6+2];out.pos[o+3]=P[i1*6+3];out.pos[o+4]=P[i1*6+4];out.pos[o+5]=P[i1*6+5];out.ei[k]=e}k++};
 // resto final de una cadena: si es muy corto y viene pegado al tramo anterior, se suma a ese tramo (la curva termina donde debe)
 const flush=()=>{if(cs<0)return;if(len>=e2)emit(cs,ce,E[ce]);else if(glued&&k>0){if(out){const o=(k-1)*6;out.pos[o+3]=P[ce*6+3];out.pos[o+4]=P[ce*6+4];out.pos[o+5]=P[ce*6+5]}}};
 for(let s=0;s<n;s++){const o=s*6,d=Math.hypot(P[o+3]-P[o],P[o+4]-P[o+1],P[o+5]-P[o+2]),prev=s>0?s-1:-1;
  const linked=prev>=0&&E[s]===E[prev]&&P[o]===P[prev*6+3]&&P[o+1]===P[prev*6+4]&&P[o+2]===P[prev*6+5];
  if(cs>=0&&!linked){flush();cs=-1}
  if(cs<0){cs=s;len=0;glued=linked&&k>0}
  ce=s;len+=d;if(len>=eps){emit(cs,ce,E[ce]);cs=-1;len=0}}
 flush();return k}
function simpGroup(b,eps){const n=simp(b,eps,null);if(n===b.ei.length)return b;const out={pos:new Float32Array(n*6),ei:new Uint32Array(n)};simp(b,eps,out);return {...b,pos:out.pos,ei:out.ei}}
// triángulos: se quitan los de lado mayor menor que t
function triKeep(b,t,out){const P=b.pos,n=b.ei.length;let k=0;for(let s=0;s<n;s++){const o=s*9,m=Math.max(Math.hypot(P[o+3]-P[o],P[o+4]-P[o+1]),Math.hypot(P[o+6]-P[o+3],P[o+7]-P[o+4]),Math.hypot(P[o]-P[o+6],P[o+1]-P[o+7]));if(m>=t){if(out){out.pos.set(P.subarray(o,o+9),k*9);out.ei[k]=b.ei[s]}k++}}return k}
function search(count,max,hi){let lo=0;if(count(hi)>max)hi*=1e3;for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(count(mid)>max)lo=mid;else hi=mid;if(hi-lo<=hi*1e-3)break}return hi}
function geomThin(g,maxSeg=2.5e6,maxTri=1.5e6){const nseg=g.lb.reduce((a,b)=>a+b.ei.length,0),ntri=g.fb.reduce((a,b)=>a+b.ei.length,0);if(nseg<=maxSeg&&ntri<=maxTri)return {g,cut:0,eps:0};
 const B=g.bbr||g.bb||[0,0,0,1,1,1],diag=Math.hypot(B[3]-B[0],B[4]-B[1])||1;let eps=0,tt=0,lb=g.lb,fb=g.fb;
 if(nseg>maxSeg){eps=search(e=>g.lb.reduce((a,b)=>a+simp(b,e,null),0),maxSeg,diag*1e-3);lb=g.lb.map(b=>simpGroup(b,eps)).filter(b=>b.ei.length)}
 if(ntri>maxTri){tt=search(t=>g.fb.reduce((a,b)=>a+triKeep(b,t,null),0),maxTri,diag*1e-3);fb=g.fb.map(b=>{const n=triKeep(b,tt,null);if(n===b.ei.length)return b;const out={pos:new Float32Array(n*9),ei:new Uint32Array(n)};triKeep(b,tt,out);return {...b,pos:out.pos,ei:out.ei}}).filter(b=>b.ei.length)}
 const ns=lb.reduce((a,b)=>a+b.ei.length,0),nt=fb.reduce((a,b)=>a+b.ei.length,0);
 return {g:{...g,lb,fb,nseg:ns,ntri:nt,lite:{seg:nseg,tri:ntri,eps,tri_min:tt}},cut:nseg-ns+ntri-nt,eps}}
function packGeom(g){const meta=[],bufs=[];for(const k of ['lb','fb'])for(const b of g[k]){meta.push({k,l:b.l,c:b.c,np:b.pos.length,ne:b.ei.length});bufs.push(b.pos,b.ei)}
 const rest={};for(const k in g)if(k!=='lb'&&k!=='fb')rest[k]=g[k];
 const head=new TextEncoder().encode(JSON.stringify({v:1,meta,g:rest})),pad=(4-(8+4+head.length)%4)%4;let tot=8+4+head.length+pad;for(const b of bufs)tot+=b.byteLength;
 const out=new Uint8Array(tot),dv=new DataView(out.buffer);out.set(new TextEncoder().encode(MAGIC));dv.setUint32(8,head.length,true);out.set(head,12);let o=12+head.length+pad;
 for(const b of bufs){out.set(new Uint8Array(b.buffer,b.byteOffset,b.byteLength),o);o+=b.byteLength}return out}
function unpackGeom(u8){if(new TextDecoder().decode(u8.subarray(0,8))!==MAGIC)throw new Error('no es un plano liviano de WebCAD');const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),hl=dv.getUint32(8,true);
 const H=JSON.parse(new TextDecoder().decode(u8.subarray(12,12+hl)));if(H.v!==1)throw new Error('versión de plano liviano desconocida');let o=12+hl+(4-(12+hl)%4)%4;
 const ab=u8.byteOffset%4===0?u8.buffer:u8.slice().buffer,base=u8.byteOffset%4===0?u8.byteOffset:0,g={...H.g,lb:[],fb:[]};
 for(const m of H.meta){const pos=new Float32Array(ab,base+o,m.np);o+=m.np*4;const ei=new Uint32Array(ab,base+o,m.ne);o+=m.ne*4;g[m.k].push({l:m.l,c:m.c,pos,ei})}
 if(o>u8.length)throw new Error('el plano liviano está incompleto');return g}
// memoria aproximada para abrir un archivo (MB), medida con un DWG de 50 MB: LibreDWG + DXF de 327 MB + geometría ≈ 2,3–2,5 GB
// recuperar un DWG dañado: LibreDWG lee todo, libredwg-web arma su base de JS y de ahí sale el DXF (medido: 50 MB → unos 3,5 GB)
function recoverCostMB(bytes,stream){return Math.round(bytes/1048576*(stream?36:65)+300)}
function openCostMB(ext,bytes){const mb=bytes/1048576;return Math.round(ext==='dwg'?mb*48+150:ext==='dxf'?mb*7+100:ext==='wcplano'?mb*14+80:mb*4)}

/* ===== Referencias 3D: vértices, puntos medios de arista y centros de cara de una pieza =====
   Las aristas internas entre caras coplanares (las que deja la triangulación o las booleanas) no cuentan. */
function snapCands(polys,max=30000){if(!polys||!polys.length||polys.length>max)return null;const key=v=>v.map(x=>Math.round(x*1e4)/1e4).join(','),plane=p=>p.n.map(x=>Math.round(x*1e3)).join(',')+'|'+Math.round((p.n[0]*p.v[0][0]+p.n[1]*p.v[0][1]+p.n[2]*p.v[0][2])*100);
 const E=new Map(),F=new Map();let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const p of polys){const pk=plane(p),n=p.v.length;let a=0,cx=0,cy=0,cz=0;
  for(let i=0;i<n;i++){const A=p.v[i],B=p.v[(i+1)%n],ka=key(A),kb=key(B);for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],A[k]);hi[k]=Math.max(hi[k],A[k])}if(ka===kb)continue;const ek=ka<kb?ka+'#'+kb:kb+'#'+ka;let e=E.get(ek);if(!e){e={a:A,b:B,pl:new Set(),side:new Map()};E.set(ek,e)}e.pl.add(pk);
   // hacia adentro de esta cara desde la arista: n × (B−A) (el contorno gira a la izquierda visto desde la normal)
   if(!e.side.has(pk)){const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],w=[p.n[1]*d[2]-p.n[2]*d[1],p.n[2]*d[0]-p.n[0]*d[2],p.n[0]*d[1]-p.n[1]*d[0]],wl=Math.hypot(...w)||1;e.side.set(pk,{n:p.n.slice(),w:w.map(v=>v/wl)})}}
  for(let i=1;i<n-1;i++){const A=p.v[0],B=p.v[i],C=p.v[i+1],u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],w=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],t=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])/2;a+=t;cx+=t*(A[0]+B[0]+C[0])/3;cy+=t*(A[1]+B[1]+C[1])/3;cz+=t*(A[2]+B[2]+C[2])/3}
  let f=F.get(pk);if(!f){f={a:0,c:[0,0,0],n:p.n.slice()};F.set(pk,f)}f.a+=a;f.c[0]+=cx;f.c[1]+=cy;f.c[2]+=cz}
 const diag=Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])||1,tol=diag*1e-6+1e-9,cs=diag/48,cell=(x,y,z)=>Math.floor((x-lo[0])/cs)+','+Math.floor((y-lo[1])/cs)+','+Math.floor((z-lo[2])/cs);
 // índice espacial de aristas para saber si el medio de una arista toca una arista de otra cara (arista real) o no (costura entre caras coplanares)
 const G=new Map(),all=[...E.values()];all.forEach((e,i)=>{const mn=[0,1,2].map(k=>Math.floor((Math.min(e.a[k],e.b[k])-lo[k])/cs)),mx=[0,1,2].map(k=>Math.floor((Math.max(e.a[k],e.b[k])-lo[k])/cs));
  for(let x=mn[0];x<=mx[0];x++)for(let y=mn[1];y<=mx[1];y++)for(let z=mn[2];z<=mx[2];z++){const k=x+','+y+','+z;let l=G.get(k);if(!l)G.set(k,l=[]);l.push(i)}});
 const onSeg=(m,e)=>{const d=[e.b[0]-e.a[0],e.b[1]-e.a[1],e.b[2]-e.a[2]],L2=d[0]*d[0]+d[1]*d[1]+d[2]*d[2];if(!L2)return false;const t=((m[0]-e.a[0])*d[0]+(m[1]-e.a[1])*d[1]+(m[2]-e.a[2])*d[2])/L2;if(t<-1e-9||t>1+1e-9)return false;return Math.hypot(e.a[0]+d[0]*t-m[0],e.a[1]+d[1]*t-m[1],e.a[2]+d[2]*t-m[2])<=tol*10};
 const feat=all.filter(e=>{if(e.pl.size>1)return true;const pk=[...e.pl][0],m=[(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2,(e.a[2]+e.b[2])/2],l=G.get(cell(...m))||[];return l.some(i=>{const o=all[i];return o!==e&&![...o.pl].every(q=>q===pk)&&onSeg(m,o)})});
 // aristas partidas sobre la misma recta se funden en una
 const lines=new Map();for(const e of feat){let d=[e.b[0]-e.a[0],e.b[1]-e.a[1],e.b[2]-e.a[2]];const L=Math.hypot(...d);d=d.map(v=>v/L);const sg=d[0]<-1e-9||(Math.abs(d[0])<=1e-9&&(d[1]<-1e-9||(Math.abs(d[1])<=1e-9&&d[2]<0)))?-1:1;d=d.map(v=>v*sg);
  const ta=e.a[0]*d[0]+e.a[1]*d[1]+e.a[2]*d[2],tb=e.b[0]*d[0]+e.b[1]*d[1]+e.b[2]*d[2],o=[e.a[0]-ta*d[0],e.a[1]-ta*d[1],e.a[2]-ta*d[2]],lk=d.map(v=>Math.round(v*1e4)).join(',')+'|'+o.map(v=>Math.round(v*1e3)).join(',');
  let l=lines.get(lk);if(!l)lines.set(lk,l={d,o,iv:[],side:new Map()});l.iv.push([Math.min(ta,tb),Math.max(ta,tb)]);for(const [k,v] of e.side)if(!l.side.has(k))l.side.set(k,v)}
 const V=new Map(),M=[],Ed=[];for(const l of lines.values()){l.iv.sort((p,q)=>p[0]-q[0]);const out=[];for(const iv of l.iv){const t=out[out.length-1];if(t&&iv[0]<=t[1]+tol*10)t[1]=Math.max(t[1],iv[1]);else out.push(iv.slice())}
  for(const [t0,t1] of out){const A=[0,1,2].map(k=>l.o[k]+l.d[k]*t0),B=[0,1,2].map(k=>l.o[k]+l.d[k]*t1);V.set(key(A),A);V.set(key(B),B);M.push([(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2]);Ed.push({a:A,b:B,f:[...l.side.values()]})}}
 const Fc=[...F.values()].filter(f=>f.a>1e-9).map(f=>({c:f.c.map(x=>x/f.a),n:f.n}));return {v:[...V.values()],m:M,f:Fc,e:Ed}}
// ubicación (px..rz, grados, orden ZYX como placeM) de un plano con origen o y normal n: el X local queda horizontal en caras verticales
function faceFrame(o,n){const L=Math.hypot(...n)||1,z=n.map(v=>v/L);let x=Math.abs(z[2])>.999?[1,0,0]:[-z[1],z[0],0];const xl=Math.hypot(...x);x=x.map(v=>v/xl);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
 // R = [x y z] por columnas → Euler ZYX
 const R=[[x[0],y[0],z[0]],[x[1],y[1],z[1]],[x[2],y[2],z[2]]],D=180/Math.PI,ry=Math.asin(Math.max(-1,Math.min(1,-R[2][0]))),rx=Math.atan2(R[2][1],R[2][2]),rz=Math.atan2(R[1][0],R[0][0]),r=v=>Math.round(v*1e6)/1e6;
 return {px:r(o[0]),py:r(o[1]),pz:r(o[2]),rx:r(rx*D),ry:r(ry*D),rz:r(rz*D)}}
Object.assign(C,{snapCands,faceFrame});
Object.assign(C,{geomThin,packGeom,unpackGeom,openCostMB,recoverCostMB,WCPLANO:MAGIC});
})(typeof window!=='undefined'?window:globalThis);
