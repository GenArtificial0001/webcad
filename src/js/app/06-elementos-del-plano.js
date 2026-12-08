/* ===== Elementos individuales del plano: índice espacial, resaltado y selección ===== */
let HOV=null,SELE=null;const HLE={hov:null,sel:null};
const TNAME={LINE:'Línea',LWPOLYLINE:'Polilínea',POLYLINE:'Polilínea',ARC:'Arco',CIRCLE:'Círculo',ELLIPSE:'Elipse',SPLINE:'Spline',INSERT:'Bloque',DIMENSION:'Cota',TEXT:'Texto',MTEXT:'Texto',ATTRIB:'Atributo',HATCH:'Rayado',SOLID:'Cara',TRACE:'Cara','3DFACE':'Cara 3D'};
const entName=(g,en)=>(TNAME[en.t]||en.t)+(en.n?' '+en.n:'')+' · capa '+g.lnames[en.l].n;
function pickIndex(g){if(g._pi)return g._pi;if(!g._piBusy)pickIndexBuild(g);return null}
async function pickIndexBuild(g){g._piBusy=true;const B=g.lb,off=[];let tot=0;for(const b of B){off.push(tot);tot+=b.pos.length/6}const bb=g.bb,W=Math.max(bb[3]-bb[0],1e-9),Hh=Math.max(bb[4]-bb[1],1e-9);
 const N=Math.max(8,Math.min(1024,Math.ceil(Math.sqrt(tot/3)))),cs=Math.max(W,Hh)/N,nx=Math.ceil(W/cs)+1,ny=Math.ceil(Hh/cs)+1,cnt=new Uint32Array(nx*ny+1),longs=[];
 const cx=x=>Math.max(0,Math.min(nx-1,Math.floor((x-bb[0])/cs))),cy=y=>Math.max(0,Math.min(ny-1,Math.floor((y-bb[1])/cs))),cell=(x,y)=>[cx(x),cy(y)];
 const big=tot>400000,pause=()=>new Promise(r=>setTimeout(r,0));let done=0;
 async function each(f,pass){for(let bi=0;bi<B.length;bi++){const p=B[bi].pos;for(let i=0,k=0;i<p.length;i+=6,k++){const x0=cx(Math.min(p[i],p[i+3])),y0=cy(Math.min(p[i+1],p[i+4])),x1=cx(Math.max(p[i],p[i+3])),y1=cy(Math.max(p[i+1],p[i+4]));f(off[bi]+k,x0,y0,x1,y1);
   if(big&&++done%250000===0){say(`Preparando la selección de elementos: ${Math.round(done/(tot*2)*100)} %`);await pause()}}}}
 await each((r,a0,a1,c0,c1)=>{if((c0-a0+1)*(c1-a1+1)>64){longs.push(r);return}for(let y=a1;y<=c1;y++)for(let x=a0;x<=c0;x++)cnt[y*nx+x+1]++},1);
 for(let i=1;i<cnt.length;i++)cnt[i]+=cnt[i-1];const fill=cnt.slice(),refs=new Uint32Array(cnt[cnt.length-1]);
 await each((r,a0,a1,c0,c1)=>{if((c0-a0+1)*(c1-a1+1)>64)return;for(let y=a1;y<=c1;y++)for(let x=a0;x<=c0;x++)refs[fill[y*nx+x]++]=r},2);
 const bOf=r=>{let lo=0,hi=off.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(off[m]<=r)lo=m;else hi=m-1}return lo};
 g._pi={off,cnt,refs,longs,nx,ny,cs,cell,bOf};g._piBusy=false;if(big)say('Selección de elementos lista: pasá el mouse sobre el plano')}
function entAt(e){if(!THREE)return null;const {ray,px}=rayAt(e);let best=null;
 for(const o of doc.objects){const r=RT[o.id];if(!o.vis||!r||!r.dxf||isLocked(o))continue;const g=r.dxf,inv=r.M.clone().invert(),O=ray.ray.origin.clone().applyMatrix4(inv),Dd=ray.ray.direction.clone().transformDirection(inv);
  const lz=(g.bb[2]+g.bb[5])/2;if(Math.abs(Dd.z)<1e-9)continue;const t=(lz-O.z)/Dd.z;if(t<0)continue;const x=O.x+Dd.x*t,y=O.y+Dd.y*t,sc=new THREE.Vector3().setFromMatrixScale(r.M).x||1,tol=px*7/sc;
  if(x<g.bb[0]-tol||x>g.bb[3]+tol||y<g.bb[1]-tol||y>g.bb[4]+tol)continue;const I=pickIndex(g);if(!I)continue;const H=hidSet(o);let bd=tol,bref=-1;
  const test=rf=>{const bi=I.bOf(rf),b=g.lb[bi];if(H.has(g.lnames[b.l].n))return;const k=rf-I.off[bi],p=b.pos,i=k*6,vx=p[i+3]-p[i],vy=p[i+4]-p[i+1],L2=vx*vx+vy*vy||1e-18,u=Math.max(0,Math.min(1,((x-p[i])*vx+(y-p[i+1])*vy)/L2)),d=Math.hypot(p[i]+vx*u-x,p[i+1]+vy*u-y);if(d<bd){bd=d;bref=rf}};
  const [a0,a1]=I.cell(x-tol,y-tol),[c0,c1]=I.cell(x+tol,y+tol);for(let yy=a1;yy<=c1;yy++)for(let xx=a0;xx<=c0;xx++){const c=yy*I.nx+xx;for(let j=I.cnt[c];j<I.cnt[c+1];j++)test(I.refs[j])}for(const rf of I.longs)test(rf);
  if(bref>=0&&(!best||bd*sc<best.d)){const bi=I.bOf(bref);best={o,g,r,eid:g.lb[bi].ei[bref-I.off[bi]],d:bd*sc}}}
 return best}
function entGeom(g,eid){g._eg=g._eg||new Map();if(g._eg.has(eid))return g._eg.get(eid);const P=[];const bb=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];let len=0,ns=0;
 for(const b of g.lb){const ei=b.ei,p=b.pos;let i0=ei.indexOf(eid);if(i0<0)continue;for(let k=i0;k<ei.length;k++){if(ei[k]!==eid)continue;const i=k*6;for(let q=0;q<6;q++)P.push(p[i+q]);len+=Math.hypot(p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]);ns++;for(let q=0;q<6;q++){const a=q%3;if(p[i+q]<bb[a])bb[a]=p[i+q];if(p[i+q]>bb[a+3])bb[a+3]=p[i+q]}}}
 const r={pos:new Float32Array(P),bb,len,ns};if(g._eg.size>200)g._eg.clear();g._eg.set(eid,r);return r}
function setEntHL(kind,ent){if(HLE[kind]){scene.remove(HLE[kind]);dispose(HLE[kind]);HLE[kind]=null}if(!ent)return;const G=entGeom(ent.g,ent.eid);if(!G.ns)return;const col=kind==='sel'?0xffd23f:0x46d3ff,W=new THREE.Group();
 const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(G.pos,3));const l=new THREE.LineSegments(bg,new THREE.LineBasicMaterial({color:col,depthTest:false,transparent:true,opacity:1}));l.renderOrder=12;W.add(l);
 const b=G.bb,pad=Math.max(b[3]-b[0],b[4]-b[1])*0.06+1e-6,rc=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[b[0]-pad,b[1]-pad],[b[3]+pad,b[1]-pad],[b[3]+pad,b[4]+pad],[b[0]-pad,b[4]+pad]].map(q=>new THREE.Vector3(q[0],q[1],b[2]))),new THREE.LineDashedMaterial({color:col,dashSize:pad*.8,gapSize:pad*.5,depthTest:false,transparent:true,opacity:.8}));
 rc.computeLineDistances();rc.renderOrder=12;W.add(rc);W.matrixAutoUpdate=false;W.matrix.copy(ent.r.M);scene.add(W);HLE[kind]=W}
function selectEnt(ent){SELE={o:ent.o.id,eid:ent.eid};setEntHL('sel',ent);sel=[ent.o.id];renderTree();renderProps();say(entName(ent.g,ent.g.ents[ent.eid]))}
function entSection(o,r){if(!SELE||SELE.o!==o.id)return '';const g=r.dxf,en=g.ents[SELE.eid];if(!en)return '';const G=entGeom(g,SELE.eid),sc=r.scale||1,b=G.bb;
 return `<h3>Elemento seleccionado</h3><div class="row"><label>Tipo</label><div class="ro">${esc(TNAME[en.t]||en.t)}</div></div>${en.n?`<div class="row"><label>Bloque</label><div class="ro" style="white-space:normal">${esc(en.n)}</div></div>`:''}<div class="row"><label>Capa</label><div class="ro" style="white-space:normal">${esc(g.lnames[en.l].n)}</div></div>
 <div class="row"><label>Tamaño</label><div class="ro">${G.ns?fmt((b[3]-b[0])*sc)+' × '+fmt((b[4]-b[1])*sc)+' mm':'—'}</div></div><div class="row"><label>Largo de líneas</label><div class="ro">${fmt(G.len*sc)} mm</div></div>
 <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"><button class="btn" type="button" data-ent="zoom">Acercar</button><button class="btn g" type="button" data-ent="solo">Solo esta capa</button><button class="btn g" type="button" data-ent="hide">Ocultar capa</button><button class="btn g" type="button" data-ent="lib">Agregar a biblioteca</button>${en.n?`<button class="btn g" type="button" data-ent="same">Buscar iguales</button>`:''}</div>`}
function entAction(k){const o=byId(SELE&&SELE.o);if(!o)return;const r=RT[o.id],g=r.dxf,en=g.ents[SELE.eid],ln=g.lnames[en.l].n;
 if(k==='zoom'){const G=entGeom(g,SELE.eid),b=G.bb,c=new THREE.Vector3((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2).applyMatrix4(r.M),s=Math.max(b[3]-b[0],b[4]-b[1],1e-6)*(r.scale||1)*2.2;flyTo(c,s)}
 else if(k==='solo'){o.p.hidden=JSON.stringify(g.lnames.map(x=>x.n).filter(n=>n!==ln));render();save();renderProps()}
 else if(k==='hide'){const H=hidSet(o);H.add(ln);o.p.hidden=JSON.stringify([...H]);SELE=null;setEntHL('sel',null);render();save();renderProps()}
 else if(k==='lib')libAddEnt(o,SELE.eid);
 else if(k==='same'){openSearch();$('q').value=en.n;$('qt').value='Bloque';runSearch()}}

