/* ---------- DXF ---------- */
const ACI=[[0,0,0],[255,0,0],[255,255,0],[0,255,0],[0,255,255],[0,0,255],[255,0,255],[255,255,255],[128,128,128],[192,192,192]];
function aci(i){i=Math.abs(i|0);if(!(i>=1&&i<=255))i=7;if(i<10)return ACI[i];if(i>=250){const g=[51,91,132,173,214,255][i-250];return [g,g,g]}
 const h=Math.floor((i-10)/10)*15,k=i%10,s=k%2?0.5:1,l=[0.5,0.38,0.28,0.2,0.12][Math.floor(k/2)];const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
 const [r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return [(r+m)*255|0,(g+m)*255|0,(b+m)*255|0]}
const UNITS={0:['sin unidad',1],1:['pulgadas',25.4],2:['pies',304.8],4:['milímetros',1],5:['centímetros',10],6:['metros',1000],14:['decímetros',100]};
const VERS={AC1009:'R12',AC1012:'R13',AC1014:'R14',AC1015:'AutoCAD 2000',AC1018:'AutoCAD 2004',AC1021:'AutoCAD 2007',AC1024:'AutoCAD 2010',AC1027:'AutoCAD 2013',AC1032:'AutoCAD 2018'};
function gv(e,c,d){for(const p of e.g)if(p[0]===c)return p[1];return d}
function gn(e,c,d){const v=gv(e,c);if(v===undefined)return d;const x=parseFloat(v);return isNaN(x)?d:x}
function verts(e,cx,cy,cz,extra){const out=[];let cur=null;for(const [c,v] of e.g){if(c===cx){cur={x:+v,y:0,z:0};out.push(cur)}else if(cur&&c===cy)cur.y=+v;else if(cur&&c===cz)cur.z=+v;else if(cur&&extra&&extra[c])cur[extra[c]]=+v}return out}
/* Lector DXF en streaming: recorre el archivo línea por línea (texto o bytes) sin cargarlo entero en memoria */
function lineReader(src){
 if(typeof src==='string'){let p=0;const n=src.length;return ()=>{if(p>=n)return null;let e=src.indexOf('\n',p);if(e<0)e=n;let t=src.slice(p,e);p=e+1;if(t.charCodeAt(t.length-1)===13)t=t.slice(0,-1);return t}}
 const u=src,n=u.length,td=new TextDecoder('utf-8');let p=0;
 return ()=>{if(p>=n)return null;let e=u.indexOf(10,p);if(e<0)e=n;let end=e;if(end>p&&u[end-1]===13)end--;let ascii=end-p<2048;if(ascii)for(let i=p;i<end;i++)if(u[i]>127){ascii=false;break}
  const t=ascii?String.fromCharCode.apply(null,u.subarray(p,end)):td.decode(u.subarray(p,end));p=e+1;return t}}
function pairReader(rd){return ()=>{for(;;){const a=rd();if(a===null)return null;const c=parseInt(a,10);if(isNaN(c))continue;const v=rd();if(v===null)return null;return [c,v.trim()]}}}
function grouper(emit){let pl=null;return {push(e){
  if(e.t==='VERTEX'&&pl){if(pl.t==='POLYLINE')pl.verts.push(e);return}
  if(e.t==='ATTRIB'&&pl){if(pl.t==='INSERT')(pl.att||(pl.att=[])).push(e);return}
  if(e.t==='SEQEND'){if(pl){emit(pl);pl=null}return}
  if(pl){emit(pl);pl=null}
  if(e.t==='POLYLINE'){e.verts=[];pl=e;return}
  if(e.t==='INSERT'&&gn(e,66,0)===1){pl=e;return}
  emit(e)},flush(){if(pl){emit(pl);pl=null}}}}
function parseStream(src,dx,onEnt,progress){
 const next=pairReader(lineReader(src));let cur=next(),cnt=0;
 const readEnt=()=>{const e={t:cur[1],g:[]};cur=next();while(cur&&cur[0]!==0){e.g.push(cur);cur=next()}if(progress&&++cnt%200000===0)progress(cnt);return e};
 while(cur){
  if(cur[0]===0&&cur[1]==='SECTION'){cur=next();const name=cur?cur[1]:'';cur=next();let blk=null,hv=null;
   const grp=grouper(name==='ENTITIES'?onEnt:e=>{if(e.t==='BLOCK'){blk={base:[gn(e,10,0),gn(e,20,0),gn(e,30,0)],ents:[]};dx.blocks[gv(e,2,'')]=blk}else if(e.t==='ENDBLK')blk=null;else if(blk)blk.ents.push(e)});
   while(cur&&!(cur[0]===0&&cur[1]==='ENDSEC')){
    if(cur[0]!==0){if(name==='HEADER'){if(cur[0]===9)hv=cur[1];else if(hv==='$INSUNITS')dx.units=parseInt(cur[1])||0;else if(hv==='$ACADVER')dx.ver=cur[1];else if(hv==='$EXTMIN'&&cur[0]<30)dx.emin[cur[0]===10?0:1]=+cur[1];else if(hv==='$EXTMAX'&&cur[0]<30)dx.emax[cur[0]===10?0:1]=+cur[1]}cur=next();continue}
    const e=readEnt();
    if(name==='TABLES'){if(e.t==='LAYER'){const c=gn(e,62,7),f=gn(e,70,0);dx.layers[gv(e,2,'0')]={c:(Math.abs(c)>=1&&Math.abs(c)<=255)?Math.abs(c):7,tc:gv(e,420),off:c<0||(f&1)===1}}}
    else if(name==='BLOCKS'||name==='ENTITIES')grp.push(e)}
   grp.flush();cur=next()}
  else cur=next()}}
function mmul(a,b){const r=new Array(16);for(let c=0;c<4;c++)for(let rr=0;rr<4;rr++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+rr]*b[c*4+k];r[c*4+rr]=s}return r}
function mT(x,y,z){return [1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]}
function mS(x,y,z){return [x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]}
function mRz(a){const c=Math.cos(a),s=Math.sin(a);return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]}
const I4=mT(0,0,0);
let TOL=0;
function segN(r,sw,sc){const F=2*Math.PI;if(!(TOL>0))return Math.max(4,Math.ceil(sw/F*48));const rw=Math.abs(r*(sc||1));if(rw<=TOL*2)return Math.max(2,Math.ceil(sw/F*8));const a=2*Math.acos(Math.max(-1,1-TOL/rw));return Math.min(96,Math.max(2,Math.ceil(sw/F*12),Math.ceil(sw/a)))}
function arcPts(cx,cy,r,a1,a2,z,sc){let sw=a2-a1;while(sw<=0)sw+=2*Math.PI;const k=segN(r,sw,sc);const o=[];for(let j=0;j<=k;j++){const a=a1+sw*j/k;o.push([cx+r*Math.cos(a),cy+r*Math.sin(a),z])}return o}
function bulgePts(a,b,bu,z,sc){if(Math.abs(bu)<1e-9)return [[b.x,b.y,z]];const th=4*Math.atan(bu),dx=b.x-a.x,dy=b.y-a.y,c=Math.hypot(dx,dy);if(c<1e-12)return [[b.x,b.y,z]];
 const h=(c/2)/Math.tan(th/2),cx=(a.x+b.x)/2-dy/c*h,cy=(a.y+b.y)/2+dx/c*h,r=Math.hypot(a.x-cx,a.y-cy),a1=Math.atan2(a.y-cy,a.x-cx);const k=segN(r,Math.abs(th),sc);const o=[];for(let j=1;j<=k;j++){const t=a1+th*j/k;o.push([cx+r*Math.cos(t),cy+r*Math.sin(t),z])}return o}
function polyPts(vs,closed,z,sc){if(!vs.length)return [];const zz=i=>z===null?vs[i].z:z;const o=[[vs[0].x,vs[0].y,zz(0)]];
 for(let i=0;i<vs.length-1;i++)o.push(...bulgePts(vs[i],vs[i+1],vs[i].b||0,zz(i+1),sc));
 if(closed&&vs.length>2){const last=vs[vs.length-1];const pts=bulgePts(last,vs[0],last.b||0,zz(0),sc);pts.pop();o.push(...pts)}return o}
function nurbs(deg,knots,ctrl,w){const n=ctrl.length;if(n<2||knots.length!==n+deg+1)return ctrl;
 const lo=knots[deg],hi=knots[n],N=Math.max(12,n*6),out=[];
 for(let s=0;s<=N;s++){let t=lo+(hi-lo)*s/N;if(s===N)t=hi-1e-9*(hi-lo||1);let k=deg;while(k<n-1&&t>=knots[k+1])k++;
  const d=[];for(let j=0;j<=deg;j++){const c=ctrl[k-deg+j],ww=w[k-deg+j]||1;d.push([c[0]*ww,c[1]*ww,c[2]*ww,ww])}
  for(let r=1;r<=deg;r++)for(let j=deg;j>=r;j--){const i=k-deg+j,den=knots[i+deg-r+1]-knots[i],al=den===0?0:(t-knots[i])/den;for(let q=0;q<4;q++)d[j][q]=(1-al)*d[j-1][q]+al*d[j][q]}
  const p=d[deg];out.push([p[0]/p[3],p[1]/p[3],p[2]/p[3]])}return out}
function growF(init){let a=new Float32Array(init||1<<16),n=0;return {add(x){if(n>=a.length){const b=new Float32Array(a.length*2);b.set(a);a=b}a[n++]=x},get n(){return n},out(){return n>a.length*0.7?a.subarray(0,n):a.slice(0,n)}}}
function growU32(){let a=new Uint32Array(1<<12),n=0;return {add(x){if(n>=a.length){const b=new Uint32Array(a.length*2);b.set(a);a=b}a[n++]=x},out(){return n>a.length*0.7?a.subarray(0,n):a.slice(0,n)}}}
function growU(){let a=new Uint8Array(1<<16),n=0;return {add(x){if(n>=a.length){const b=new Uint8Array(a.length*2);b.set(a);a=b}a[n++]=x},out(){return a.slice(0,n)}}}
const DMEM=(typeof navigator!=='undefined'&&navigator.deviceMemory)||4;
const MAXSEG=DMEM>=8?14e6:DMEM>=4?8e6:4e6,MAXTRI=4e6,MAXPATHPTS=8e5,MAXTXT=60000,MAXHP=1.5e6;
function stripM(t){return t.replace(/\\P/g,'\n').replace(/\\~/g,' ').replace(/\\[A-Za-z][^;\\{}]*;/g,'').replace(/\\[LlOoKkNn]/g,'').replace(/[{}]/g,'').replace(/%%[cC]/g,'Ø').replace(/%%[dD]/g,'°').replace(/%%[pP]/g,'±').replace(/%%%/g,'%').replace(/\\\\/g,'\\')}
function hatchLoops(e,bsc){const g=e.g;let i=g.findIndex(p=>p[0]===91);if(i<0)return [];const np=+g[i][1];i++;const out=[];
 const nx=c=>{while(i<g.length&&g[i][0]!==c)i++;return i<g.length?+g[i++][1]:0};
 for(let pth=0;pth<np&&i<g.length;pth++){const fl=nx(92),pts=[];
  if(fl&2){const hb=nx(72);nx(73);const n=nx(93),vs=[];for(let k=0;k<n;k++){const v={x:nx(10),y:nx(20),b:0};if(hb)v.b=nx(42);vs.push(v)}const q=polyPts(vs,true,0,bsc);for(const p of q)pts.push([p[0],p[1]])}
  else{const n=nx(93);for(let k=0;k<n;k++){const t=nx(72);let q=[];
   if(t===1){q=[[nx(10),nx(20)],[nx(11),nx(21)]]}
   else if(t===2){const cx=nx(10),cy=nx(20),r=nx(40),a1=nx(50)*Math.PI/180,a2=nx(51)*Math.PI/180,ccw=nx(73);if(ccw)q=arcPts(cx,cy,r,a1,a2,0,bsc);else{q=arcPts(cx,cy,r,-a2,-a1,0,bsc).reverse()}}
   else if(t===3){const cx=nx(10),cy=nx(20),mx=nx(11),my=nx(21),ra=nx(40);let s0=nx(50)*Math.PI/180,s1=nx(51)*Math.PI/180;const ccw=nx(73);if(!ccw){const t0=s0;s0=-s1;s1=-t0}if(s1<=s0)s1+=2*Math.PI;const kk=segN(Math.hypot(mx,my),s1-s0,bsc);for(let j=0;j<=kk;j++){const a=s0+(s1-s0)*j/kk;q.push([cx+mx*Math.cos(a)-my*ra*Math.sin(a),cy+my*Math.cos(a)+mx*ra*Math.sin(a)])}if(!ccw)q.reverse()}
   else if(t===4){const deg=nx(94);nx(73);nx(74);const nk=nx(95),nc=nx(96),kn=[],ct=[];for(let j=0;j<nk;j++)kn.push(nx(40));for(let j=0;j<nc;j++)ct.push([nx(10),nx(20),0]);q=nurbs(deg,kn,ct,[]).map(p=>[p[0],p[1]])}
   for(const p of q){const l=pts[pts.length-1];if(!l||Math.abs(l[0]-p[0])+Math.abs(l[1]-p[1])>1e-9)pts.push(p)}}}
  if(pts.length>2){const f=pts[0],l=pts[pts.length-1];if(Math.abs(f[0]-l[0])+Math.abs(f[1]-l[1])<1e-9)pts.pop();if(pts.length>2)out.push(pts)}}
 return out}
function buildGeom(src,progress){
 const ents=[],inserts=[],dx={units:0,ver:'',layers:{},blocks:{},emin:[NaN,NaN],emax:[NaN,NaN]},LB=new Map(),FB=new Map(),paths=[],stats={},skip={},texts=[],hatches=[],LN=[],LI=new Map();
 let off=null,nseg=0,ntri=0,npp=0,nhp=0,trunc=false,ptrunc=false,ttrunc=0,tolSet=false;const bb=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 const ap=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
 let bad=0;const okP=q=>Number.isFinite(q[0])&&Number.isFinite(q[1])&&Number.isFinite(q[2])&&Math.abs(q[0])<1e11&&Math.abs(q[1])<1e11&&Math.abs(q[2])<1e11;
 const rel=q=>{if(!off)off=[q[0],q[1],q[2]];const r=[q[0]-off[0],q[1]-off[1],q[2]-off[2]];for(let k=0;k<3;k++){if(r[k]<bb[k])bb[k]=r[k];if(r[k]>bb[k+3])bb[k+3]=r[k]}return r};
 const lay=dx.layers,P3=(A,q)=>{A.add(q[0]);A.add(q[1]);A.add(q[2])};
 const lid=n=>{let i=LI.get(n);if(i===undefined){i=LN.length;LI.set(n,i);const L=lay[n];LN.push({n,c:L?L.c:7,tc:L&&+L.tc>0?+L.tc:0,off:!!(L&&L.off)})}return i};
 const buck=(M,li,c)=>{const k=li+'|'+c;let b=M.get(k);if(!b){b={l:li,c,a:growF(4096),ei:growU32()};M.set(k,b)}return b};let EID=0;
 const scl=m=>Math.hypot(m[0],m[1],m[2]);
 function color(e,ctx,ln){let tc=gv(e,420);if(tc!==undefined&&!(+tc>0))tc=undefined;let c=gn(e,62,256);if(c===256){if(tc!==undefined)return 0x1000000|(+tc);if(ln==='0'&&ctx.depth>0)return ctx.c;const L=lay[ln];if(L&&+L.tc>0)return 0x1000000|(+L.tc);c=L?L.c:7}else if(tc!==undefined)return 0x1000000|(+tc);if(c===0)return ctx.c;return Math.abs(c)}
 function path(pts,closed,m,ci,li,ocs){if(pts.length<2)return;if(nseg+pts.length>MAXSEG){trunc=true;return}const W0=pts.map(p=>ap(m,ocs?[-p[0],p[1],-p[2]]:p));if(!W0.every(okP)){bad++;return}const w=W0.map(rel);
  const Bk=buck(LB,li,ci),A=Bk.a,n=w.length,ns=closed&&n>2?n:n-1;for(let k=0;k<ns;k++){P3(A,w[k]);P3(A,w[(k+1)%n]);Bk.ei.add(EID)}nseg+=ns;
  if(npp+n<MAXPATHPTS){npp+=n;paths.push({p:w.map(q=>[q[0],q[1]]),closed})}else ptrunc=true}
 function face(q,m,ci,li,ocs){if(ntri>MAXTRI){trunc=true;return}const W0=q.map(p=>ap(m,ocs?[-p[0],p[1],-p[2]]:p));if(!W0.every(okP)){bad++;return}const w=W0.map(rel);const Bk=buck(FB,li,ci),A=Bk.a;const add=(a,b,c)=>{P3(A,a);P3(A,b);P3(A,c);Bk.ei.add(EID);ntri++};add(w[0],w[1],w[2]);if(w[3]&&Math.hypot(w[3][0]-w[2][0],w[3][1]-w[2][1],w[3][2]-w[2][2])>1e-12)add(w[0],w[2],w[3])}
 function text(s,x,y,z,h,rot,ha,va,m,ci,li,ocs){if(!s||!(h>0))return;if(texts.length>=MAXTXT){ttrunc++;return}const p0=ocs?[-x,y,-z]:[x,y,z],d=ocs?[-Math.cos(rot),Math.sin(rot),0]:[Math.cos(rot),Math.sin(rot),0];
  const P=ap(m,p0),D=[m[0]*d[0]+m[4]*d[1],m[1]*d[0]+m[5]*d[1]],sc=Math.hypot(D[0],D[1])||1;if(!okP(P)){bad++;return}texts.push({p:rel(P),h:h*sc,r:Math.atan2(D[1],D[0]),s,c:ci,l:li,ha,va,e:EID})}
 function one(e,m,ctx){const t=e.t;let ln=gv(e,8,'0');if(ln==='0'&&ctx.depth>0)ln=ctx.ly;const li=lid(ln);if(ctx.depth===0){EID=ents.length;ents.push(t==='INSERT'?{t,l:li,n:gv(e,2,'')}:{t,l:li})}
   if(!tolSet){tolSet=true;const ex=Math.max(dx.emax[0]-dx.emin[0],dx.emax[1]-dx.emin[1]);TOL=isFinite(ex)&&ex>0&&ex<1e12?ex/30000:0}
   const ci=color(e,ctx,ln),ocs=gn(e,230,1)<0,sc=scl(m);stats[t]=(stats[t]||0)+1;
   if(t==='LINE')path([[gn(e,10,0),gn(e,20,0),gn(e,30,0)],[gn(e,11,0),gn(e,21,0),gn(e,31,0)]],false,m,ci,li,false);
   else if(t==='CIRCLE'){const p=arcPts(gn(e,10,0),gn(e,20,0),gn(e,40,0),0,2*Math.PI,gn(e,30,0),sc);p.pop();path(p,true,m,ci,li,ocs)}
   else if(t==='ARC')path(arcPts(gn(e,10,0),gn(e,20,0),gn(e,40,0),gn(e,50,0)*Math.PI/180,gn(e,51,0)*Math.PI/180,gn(e,30,0),sc),false,m,ci,li,ocs);
   else if(t==='LWPOLYLINE'){const vs=verts(e,10,20,-1,{42:'b'}),cl=(gn(e,70,0)&1)===1;path(polyPts(vs,cl,gn(e,38,0),sc),cl,m,ci,li,ocs)}
   else if(t==='POLYLINE'){const f=gn(e,70,0);
    if(f&64){const V=[],F=[];for(const v of e.verts){const vf=gn(v,70,0);if((vf&192)===192||(vf&64&&!(vf&128)))V.push([gn(v,10,0),gn(v,20,0),gn(v,30,0)]);else if(vf&128)F.push([71,72,73,74].map(c=>Math.abs(gn(v,c,0))).filter(Boolean))}
     for(const fc of F){const q=fc.map(k=>V[k-1]).filter(Boolean);if(q.length>=3)face(q,m,ci,li,false)}}
    else if(f&16){const M=gn(e,71,0),N=gn(e,72,0),V=e.verts.map(v=>[gn(v,10,0),gn(v,20,0),gn(v,30,0)]);if(M*N===V.length)for(let a=0;a<M-1;a++)for(let b=0;b<N-1;b++)face([V[a*N+b],V[a*N+b+1],V[(a+1)*N+b+1],V[(a+1)*N+b]],m,ci,li,false)}
    else{const vs=e.verts.map(v=>({x:gn(v,10,0),y:gn(v,20,0),z:gn(v,30,0),b:gn(v,42,0)}));const cl=(f&1)===1,is3d=(f&8)===8;path(polyPts(vs,cl,is3d?null:gn(e,30,0),sc),cl,m,ci,li,!is3d&&ocs)}}
   else if(t==='ELLIPSE'){const c=[gn(e,10,0),gn(e,20,0),gn(e,30,0)],M=[gn(e,11,1),gn(e,21,0),gn(e,31,0)],r=gn(e,40,1),s=gn(e,41,0);let en=gn(e,42,2*Math.PI);if(en<=s)en+=2*Math.PI;
    const N=[gn(e,210,0),gn(e,220,0),gn(e,230,1)],mi=[(N[1]*M[2]-N[2]*M[1])*r,(N[2]*M[0]-N[0]*M[2])*r,(N[0]*M[1]-N[1]*M[0])*r];const full=Math.abs(en-s-2*Math.PI)<1e-6,k=segN(Math.hypot(...M),en-s,sc),p=[];
    for(let j=0;j<=k;j++){const a=s+(en-s)*j/k;p.push([c[0]+M[0]*Math.cos(a)+mi[0]*Math.sin(a),c[1]+M[1]*Math.cos(a)+mi[1]*Math.sin(a),c[2]+M[2]*Math.cos(a)+mi[2]*Math.sin(a)])}if(full)p.pop();path(p,full,m,ci,li,false)}
   else if(t==='SPLINE'){const deg=gn(e,71,3),kn=e.g.filter(p=>p[0]===40).map(p=>+p[1]),ww=e.g.filter(p=>p[0]===41).map(p=>+p[1]),ctl=verts(e,10,20,30).map(v=>[v.x,v.y,v.z]),fit=verts(e,11,21,31).map(v=>[v.x,v.y,v.z]);
    path(ctl.length>deg?nurbs(deg,kn,ctl,ww):fit,(gn(e,70,0)&1)===1,m,ci,li,false)}
   else if(t==='3DFACE')face([[gn(e,10,0),gn(e,20,0),gn(e,30,0)],[gn(e,11,0),gn(e,21,0),gn(e,31,0)],[gn(e,12,0),gn(e,22,0),gn(e,32,0)],[gn(e,13,0),gn(e,23,0),gn(e,33,0)]],m,ci,li,false);
   else if(t==='SOLID'||t==='TRACE')face([[gn(e,10,0),gn(e,20,0),gn(e,30,0)],[gn(e,11,0),gn(e,21,0),gn(e,31,0)],[gn(e,13,0),gn(e,23,0),gn(e,33,0)],[gn(e,12,0),gn(e,22,0),gn(e,32,0)]],m,ci,li,ocs);
   else if(t==='TEXT'||t==='ATTRIB'){if(t==='ATTRIB'&&(gn(e,70,0)&1))return;const h72=gn(e,72,0),v73=gn(e,t==='ATTRIB'?74:73,0),al=h72||v73;const x=al?gn(e,11,gn(e,10,0)):gn(e,10,0),y=al?gn(e,21,gn(e,20,0)):gn(e,20,0);
    text(stripM(gv(e,1,'')),x,y,gn(e,30,0),gn(e,40,1),gn(e,50,0)*Math.PI/180,h72===1||h72===4?1:h72===2?2:0,v73===3?2:v73===2||h72===4?1:0,m,ci,li,ocs)}
   else if(t==='MTEXT'){let s='';for(const p of e.g)if(p[0]===3)s+=p[1];s+=gv(e,1,'');let rot=gn(e,50,NaN);if(isNaN(rot)){const dx1=gn(e,11,NaN),dy1=gn(e,21,0);rot=isNaN(dx1)?0:Math.atan2(dy1,dx1)}else rot=rot*Math.PI/180;
    const at=gn(e,71,1)-1;text(stripM(s),gn(e,10,0),gn(e,20,0),gn(e,30,0),gn(e,40,1),rot,at%3,[2,1,0][(at/3)|0]??2,m,ci,li,ocs)}
   else if(t==='HATCH'){if(nhp>MAXHP){trunc=true;return}const L=hatchLoops(e,sc),z=gn(e,30,0);if(!L.length)return;if(!L.every(lp=>lp.every(p=>okP(ap(m,[p[0],p[1],z]))))){bad++;return}const W=L.map(lp=>lp.map(p=>{const q=rel(ap(m,ocs?[-p[0],p[1],-z]:[p[0],p[1],z]));return [q[0],q[1]]}));
    const zz=rel(ap(m,[L[0][0][0],L[0][0][1],ocs?-z:z]))[2];nhp+=W.reduce((a,b)=>a+b.length,0);hatches.push({loops:W,z:zz,c:ci,l:li,solid:gn(e,70,0)===1,e:EID})}
   else if(t==='INSERT'||t==='DIMENSION'){const b=dx.blocks[gv(e,2,'')];if(t==='INSERT'&&ctx.depth===0&&inserts.length<200000)inserts.push({n:gv(e,2,''),p:rel(ap(m,[gn(e,10,0),gn(e,20,0),gn(e,30,0)])),l:li});if(!b||ctx.depth>12||trunc)return;const sub={c:ci,depth:ctx.depth+1,ly:ln};
    if(t==='DIMENSION'){for(const x of b.ents)one(x,m,sub);return}
    const cols=Math.max(1,gn(e,70,1)),rows=Math.max(1,gn(e,71,1)),csp=gn(e,44,0),rsp=gn(e,45,0),rot=gn(e,50,0)*Math.PI/180;
    for(let ii=0;ii<cols;ii++)for(let jj=0;jj<rows;jj++){let lm=mmul(mT(gn(e,10,0),gn(e,20,0),gn(e,30,0)),mmul(mRz(rot),mmul(mT(ii*csp,jj*rsp,0),mmul(mS(gn(e,41,1),gn(e,42,1),gn(e,43,1)),mT(-b.base[0],-b.base[1],-b.base[2])))));
     if(ocs)lm=mmul(mS(-1,1,-1),lm);const mm=mmul(m,lm);for(const x of b.ents)if(x.t!=='ATTDEF')one(x,mm,sub)}
    if(e.att)for(const a of e.att)one(a,m,{c:ctx.c,depth:ctx.depth+1,ly:ln})}
   else{skip[t]=(skip[t]||0)+1;stats[t]--;if(!stats[t])delete stats[t]}}
 parseStream(src,dx,e=>one(e,I4,{c:7,depth:0,ly:'0'}),progress);
 for(const n of Object.keys(dx.layers))lid(n);
 const ext=isFinite(bb[0])?Math.max(bb[3]-bb[0],bb[4]-bb[1],1e-9):1;
 if(progress)progress(-1);
 const loops=extractLoops(paths,ext);paths.length=0;
 const lb=[...LB.values()].map(b=>({l:b.l,c:b.c,pos:b.a.out(),ei:b.ei.out()})),fb=[...FB.values()].map(b=>({l:b.l,c:b.c,pos:b.a.out(),ei:b.ei.out()}));
 const zones=zonesOf(lb,bb);return {zones,bbr:zones.length>1?zones[0].bb:robustBB(lb,bb),bad,lb,fb,texts,hatches,inserts,ents,lnames:LN,bb,off:off||[0,0,0],loops,nest:nest(loops),stats,skip,units:dx.units,ver:dx.ver,layers:LN.length,nseg,ntri,trunc,ptrunc,ttrunc,maxseg:MAXSEG};
}
function zonesOf(lb,bb){let tot=0;for(const b of lb)tot+=b.pos.length/3;if(tot<2)return [];const N=160,W=Math.max(bb[3]-bb[0],1e-9),H=Math.max(bb[4]-bb[1],1e-9),cs=Math.max(W,H)/N,nx=Math.ceil(W/cs)+1,ny=Math.ceil(H/cs)+1,cnt=new Float64Array(nx*ny);
 const step=Math.max(1,Math.floor(tot/400000));let k=0;for(const b of lb){const p=b.pos;for(let i=0;i<p.length;i+=3){if(k++%step)continue;const x=Math.min(nx-1,Math.max(0,Math.floor((p[i]-bb[0])/cs))),y=Math.min(ny-1,Math.max(0,Math.floor((p[i+1]-bb[1])/cs)));cnt[y*nx+x]++}}
 const lab=new Int32Array(nx*ny).fill(-1),Z=[];for(let c0=0;c0<cnt.length;c0++){if(!cnt[c0]||lab[c0]>=0)continue;const id=Z.length,st=[c0];lab[c0]=id;let n=0,x0=Infinity,y0=Infinity,x1=-1,y1=-1;
  while(st.length){const c=st.pop(),cx=c%nx,cy=(c-cx)/nx;n+=cnt[c];if(cx<x0)x0=cx;if(cx>x1)x1=cx;if(cy<y0)y0=cy;if(cy>y1)y1=cy;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const xx=cx+dx,yy=cy+dy;if(xx<0||yy<0||xx>=nx||yy>=ny)continue;const q=yy*nx+xx;if(cnt[q]&&lab[q]<0){lab[q]=id;st.push(q)}}}
  Z.push({n,bb:[bb[0]+x0*cs,bb[1]+y0*cs,bb[2],bb[0]+(x1+1)*cs,bb[1]+(y1+1)*cs,bb[5]]})}
 const E=Z.map(()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]);k=0;for(const b of lb){const p=b.pos;for(let i=0;i<p.length;i+=3){if(k++%step)continue;const x=Math.min(nx-1,Math.max(0,Math.floor((p[i]-bb[0])/cs))),y=Math.min(ny-1,Math.max(0,Math.floor((p[i+1]-bb[1])/cs))),e=E[lab[y*nx+x]];if(!e)continue;for(let q=0;q<3;q++){if(p[i+q]<e[q])e[q]=p[i+q];if(p[i+q]>e[q+3])e[q+3]=p[i+q]}}}
 Z.forEach((z,i)=>{const e=E[i];if(Number.isFinite(e[0])){const pad=Math.max(e[3]-e[0],e[4]-e[1],1e-9)*.03;z.bb=[e[0]-pad,e[1]-pad,e[2],e[3]+pad,e[4]+pad,e[5]]}});
 const sum=Z.reduce((a,z)=>a+z.n,0)||1;Z.forEach(z=>z.frac=z.n/sum);Z.sort((a,b)=>b.n-a.n);return Z.filter(z=>z.frac>=0.002).slice(0,12)}
function robustBB(lb,bb){let tot=0;for(const b of lb)tot+=b.pos.length/3;if(tot<50)return bb.slice();const step=Math.max(1,Math.floor(tot/60000)),X=[],Y=[],Z=[];let k=0;
 for(const b of lb){const p=b.pos;for(let i=0;i<p.length;i+=3){if(k++%step)continue;X.push(p[i]);Y.push(p[i+1]);Z.push(p[i+2])}}
 const q=(A,f)=>{A.sort((a,b)=>a-b);return A[Math.min(A.length-1,Math.max(0,Math.floor(f*(A.length-1))))]};const r=[q(X,.005),q(Y,.005),q(Z,.005),q(X,.995),q(Y,.995),q(Z,.995)];
 const pad=Math.max(r[3]-r[0],r[4]-r[1],1e-9)*.04;return [r[0]-pad,r[1]-pad,r[2],r[3]+pad,r[4]+pad,r[5]]}
function defaultHidden(g){const cnt=new Array(g.lnames.length).fill(0);let tot=0;for(const b of g.lb){const n=b.pos.length/6;cnt[b.l]+=n;tot+=n}for(const b of g.fb){const n=b.pos.length/9;cnt[b.l]+=n;tot+=n}for(const t of g.texts){cnt[t.l]++;tot++}
 const off=g.lnames.map((x,i)=>i).filter(i=>g.lnames[i].off),offCnt=off.reduce((a,i)=>a+cnt[i],0);
 if(!off.length)return {hidden:[],ignored:false};if(tot===0||offCnt>=tot*0.5)return {hidden:[],ignored:true,n:off.length};return {hidden:off.map(i=>g.lnames[i].n),ignored:false}}
function colorRGB(c){return c>=0x1000000?[(c>>16)&255,(c>>8)&255,c&255]:aci(c)}
function lum(v){return 0.299*v[0]+0.587*v[1]+0.114*v[2]}
function sarea(L){let s=0;for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2}
function extractLoops(paths,ext){
 const tol=ext*1e-6,key=q=>Math.round(q[0]/tol)+','+Math.round(q[1]/tol),loops=[],open=[];
 for(const p of paths){let pts=p.p;if(pts.length<2)continue;const same=key(pts[0])===key(pts[pts.length-1]);
  if(p.closed||(same&&pts.length>3)){if(same)pts=pts.slice(0,-1);if(pts.length>=3)loops.push(pts)}else open.push(pts)}
 if(open.length<=40000){const used=new Uint8Array(open.length),map=new Map();
  open.forEach((p,i)=>{for(const q of [p[0],p[p.length-1]]){const k=key(q);if(!map.has(k))map.set(k,[]);map.get(k).push(i)}});
  const take=k=>{const l=map.get(k);if(l)for(const j of l)if(!used[j])return j;return -1};
  for(let i=0;i<open.length;i++){if(used[i])continue;used[i]=1;let ch=open[i].slice();
   for(let g=0;g<100000;g++){const k=key(ch[ch.length-1]);if(key(ch[0])===k&&ch.length>3)break;const j=take(k);if(j<0)break;used[j]=1;let q=open[j];if(key(q[0])!==k)q=q.slice().reverse();for(let z=1;z<q.length;z++)ch.push(q[z])}
   if(ch.length>3&&key(ch[0])===key(ch[ch.length-1])){ch.pop();loops.push(ch)}}}
 const out=loops.filter(L=>Math.abs(sarea(L))>tol*tol*10).sort((a,b)=>Math.abs(sarea(b))-Math.abs(sarea(a)));return out.slice(0,3000)}
function pip(pt,L){let c=false;for(let i=0,j=L.length-1;i<L.length;j=i++){const a=L[i],b=L[j];if((a[1]>pt[1])!==(b[1]>pt[1])&&pt[0]<(b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function lbb(L){const m=[Infinity,Infinity,-Infinity,-Infinity];for(const p of L){if(p[0]<m[0])m[0]=p[0];if(p[1]<m[1])m[1]=p[1];if(p[0]>m[2])m[2]=p[0];if(p[1]>m[3])m[3]=p[1]}return m}
function nest(loops){const n=loops.length,bb=loops.map(lbb),depth=new Array(n).fill(0),parent=new Array(n).fill(-1);
 for(let i=0;i<n;i++){const L=loops[i],t=[(L[0][0]+L[1][0])/2,(L[0][1]+L[1][1])/2];for(let j=0;j<i;j++){const b=bb[j];if(t[0]<b[0]||t[0]>b[2]||t[1]<b[1]||t[1]>b[3])continue;if(pip(t,loops[j])){depth[i]++;parent[i]=j}}}
 return {depth,parent}}
function shapesFrom(loops,nst,idx){const S=[];const sel=idx>=0?[idx]:loops.map((_,i)=>i).filter(i=>nst.depth[i]%2===0);
 for(const i of sel){if(!loops[i])continue;S.push({outer:loops[i],holes:loops.map((_,j)=>j).filter(j=>nst.parent[j]===i&&nst.depth[j]===nst.depth[i]+1).map(j=>loops[j])})}return S}
// R12 (AC1009): líneas, textos y, en `ex`, polilíneas con combas (los círculos y arcos sueltos salen como CIRCLE y ARC),
// definiciones de bloque (BLOCKS) e inserciones (INSERT). ex = {polys:[{P,B,closed,z,lay,c}], blocks:[{name,lines,texts,polys}], inserts:[{name,x,y,z,s,rot,lay,c}]}
function writeDXF(lines,texts,ex){texts=texts||[];ex=ex||{};const polys=ex.polys||[],blocks=ex.blocks||[],inserts=ex.inserts||[];
 const f=x=>(+(+x).toFixed(4)).toString(),fb=x=>(+(+x).toFixed(8)).toString(),clean=n=>String(n||'0').replace(/[<>\/\\":;?*|=',]/g,'_').slice(0,60)||'0',LY=new Map(),col=c=>String(c>=1&&c<=255?c:256);
 const lay=(n,c)=>{n=clean(n);if(!LY.has(n))LY.set(n,c>=1&&c<=255?c:7)};
 for(const l of lines)lay(l[6],l[7]);for(const t of texts)lay(t[6],t[7]);for(const q of polys)lay(q.lay,q.c);for(const i of inserts)lay(i.lay,i.c);
 for(const bk of blocks){for(const l of bk.lines||[])lay(l[6],l[7]);for(const t of bk.texts||[])lay(t[6],t[7]);for(const q of bk.polys||[])lay(q.lay,q.c)}if(!LY.has('0'))LY.set('0',7);
 const o=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1009','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','TABLES','0','TABLE','2','LTYPE','70','1','0','LTYPE','2','CONTINUOUS','70','0','3','Solid line','72','65','73','0','40','0.0','0','ENDTAB','0','TABLE','2','LAYER','70',String(LY.size)];
 for(const [n,c] of LY)o.push('0','LAYER','2',n,'70','0','62',String(c),'6','CONTINUOUS');o.push('0','ENDTAB','0','ENDSEC');
 const ent=(L,T,PL)=>{
  for(const l of L)o.push('0','LINE','8',clean(l[6]),'62',col(l[7]),'10',f(l[0]),'20',f(l[1]),'30',f(l[2]),'11',f(l[3]),'21',f(l[4]),'31',f(l[5]));
  for(const q of PL){const ly=clean(q.lay),c=col(q.c),z=q.z||0,P=q.P,B=q.B||[],n=P.length,bu=k=>+B[k]||0;
   // círculo: dos vértices con media vuelta de igual sentido; arco suelto: un tramo curvo abierto
   if(q.closed&&n===2&&Math.abs(Math.abs(bu(0))-1)<1e-9&&Math.abs(bu(0)-bu(1))<1e-9){const cx=(P[0][0]+P[1][0])/2,cy=(P[0][1]+P[1][1])/2;o.push('0','CIRCLE','8',ly,'62',c,'10',f(cx),'20',f(cy),'30',f(z),'40',f(Math.hypot(P[0][0]-cx,P[0][1]-cy)));continue}
   if(!q.closed&&n===2&&bu(0)){const a=P[0],b=P[1],k0=bu(0),ch=[b[0]-a[0],b[1]-a[1]],L2=Math.hypot(...ch),r=L2*(1+k0*k0)/(4*Math.abs(k0)),kk=(1-k0*k0)/(4*k0),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],cc=[m[0]-ch[1]*kk,m[1]+ch[0]*kk];
    let s0=Math.atan2(a[1]-cc[1],a[0]-cc[0])*180/Math.PI,s1=Math.atan2(b[1]-cc[1],b[0]-cc[0])*180/Math.PI;if(k0<0)[s0,s1]=[s1,s0];o.push('0','ARC','8',ly,'62',c,'10',f(cc[0]),'20',f(cc[1]),'30',f(z),'40',f(r),'50',f(s0),'51',f(s1));continue}
   o.push('0','POLYLINE','8',ly,'62',c,'66','1','10','0','20','0','30',f(z),'70',q.closed?'1':'0');
   P.forEach((p,k)=>{o.push('0','VERTEX','8',ly,'10',f(p[0]),'20',f(p[1]),'30',f(z));if(bu(k))o.push('42',fb(bu(k)))});o.push('0','SEQEND','8',ly)}
  for(const t of T){const lines2=String(t[5]).split('\n');lines2.forEach((s2,i)=>{if(!s2.trim())return;const dy=-i*t[3]*1.6,rr=(t[4]||0)*Math.PI/180;o.push('0','TEXT','8',clean(t[6]),'62',col(t[7]),'10',f(t[0]-dy*Math.sin(rr)),'20',f(t[1]+dy*Math.cos(rr)),'30',f(t[2]),'40',f(t[3]),'1',s2.replace(/[\r\n]/g,' '),'50',f(t[4]||0))})}};
 if(blocks.length){o.push('0','SECTION','2','BLOCKS');for(const bk of blocks){const nm=clean(bk.name);o.push('0','BLOCK','8','0','2',nm,'70','0','10','0','20','0','30','0','3',nm);ent(bk.lines||[],bk.texts||[],bk.polys||[]);o.push('0','ENDBLK','8','0')}o.push('0','ENDSEC')}
 o.push('0','SECTION','2','ENTITIES');ent(lines,texts,polys);
 for(const i of inserts){const s2=+i.s||1;o.push('0','INSERT','8',clean(i.lay),'62',col(i.c),'2',clean(i.name),'10',f(i.x),'20',f(i.y),'30',f(i.z||0),'41',f(s2),'42',f(s2),'43',f(s2),'50',f(i.rot||0))}
 o.push('0','ENDSEC','0','EOF');return o.join('\n')+'\n'}
function dwgVersion(u8){const s=String.fromCharCode(...u8.slice(0,6));return {code:s,name:VERS[s]||(s.startsWith('AC')?s:null)}}
/* ZIP sin compresión, para descargar STL/DXF dentro de un .zip */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zip(files){const enc=new TextEncoder(),parts=[],cen=[];let off=0;
 for(const f of files){const nm=enc.encode(f.name),d=typeof f.data==='string'?enc.encode(f.data):f.data,c=crc(d);const h=new DataView(new ArrayBuffer(30));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
  parts.push(new Uint8Array(h.buffer),nm,d);const z=new DataView(new ArrayBuffer(46));z.setUint32(0,0x02014b50,true);z.setUint16(4,20,true);z.setUint16(6,20,true);z.setUint32(16,c,true);z.setUint32(20,d.length,true);z.setUint32(24,d.length,true);z.setUint16(28,nm.length,true);z.setUint32(42,off,true);
  cen.push(new Uint8Array(z.buffer),nm);off+=30+nm.length+d.length}
 const cs=cen.reduce((s,a)=>s+a.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
 return new Blob([...parts,...cen,new Uint8Array(e.buffer)],{type:'application/zip'})}

