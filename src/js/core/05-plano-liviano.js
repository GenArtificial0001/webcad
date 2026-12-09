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
function openCostMB(ext,bytes){const mb=bytes/1048576;return Math.round(ext==='dwg'?mb*48+150:ext==='dxf'?mb*7+100:ext==='wcplano'?mb*14+80:mb*4)}
Object.assign(C,{geomThin,packGeom,unpackGeom,openCostMB,WCPLANO:MAGIC});
})(typeof window!=='undefined'?window:globalThis);
