/* ======= Imán de extremos, Unir, Solidificar y pinzamientos (como AutoCAD) =======
   - Imán: al mover o copiar líneas (arrastre, Mover D, Copiar C), un vértice que pasa cerca de un vértice de otra línea se pega;
     si se mueve una sola línea abierta y a su otro extremo le falta poco para tocar otro vértice, se estira al soltar.
   - Al soltar con extremos que se tocan aparece la barra Unir / Solidificar.
   - Unir (J): las líneas cuyos extremos coinciden quedan en una sola polilínea; si cierra, queda cerrada.
   - Solidificar: un contorno cerrado se vuelve una placa (Volumen unido a la línea) con el espesor elegido.
   - Pinzamientos: con líneas seleccionadas, cada vértice tiene un cuadradito; arrastrarlo alarga o acorta la línea con referencias y orto. */
const JTOL=.5,MAGPX=14;let SOLT=10,GRIP=null,JBT=0;
const fmtN=v=>String(Math.round(v*1000)/1000);
const ptsStr=P=>P.map(q=>fmtN(q[0])+','+fmtN(q[1])).join('; ');
function linePath(id){const r=RT[id];return r&&r.path?r.path:null}
function magTargets(skip){const T=[];for(const o of doc.objects){if(o.type!=='Linea'||!o.vis||skip.has(o.id)||isLocked(o))continue;const LO=LAY(o.p.layer);if(LO&&LO.vis===false)continue;const P=linePath(o.id);if(!P)continue;for(const q of P.pts)T.push([q[0],q[1],P.z])}return T}
function magMoving(ids){const M=[];for(const id of ids){const o=byId(id);if(!o||o.type!=='Linea')continue;const P=linePath(id);if(!P)continue;const n=P.pts.length;P.pts.forEach((q,i)=>M.push({id,i,end:!P.closed&&(i===0||i===n-1),p:[q[0],q[1]],z:P.z}))}return M}
// devuelve el desplazamiento corregido para que un vértice de lo que se mueve caiga justo sobre un vértice cercano de otra línea
function magnet(ids,A,X){if(!THREE||!X||X.a||X.s!==1)return null;const mv=magMoving(ids);if(!mv.length||mv.length>400)return null;const tg=magTargets(A instanceof Set?A:new Set(ids));if(!tg.length||tg.length>20000)return null;
 const r=canvas.getBoundingClientRect(),V=new THREE.Vector3(),sc=(x,y,z)=>toScr(V.set(x,y,z),r),TS=tg.map(t=>sc(t[0],t[1],t[2]));let best=null;
 for(const m of mv){const s=sc(m.p[0]+X.d[0],m.p[1]+X.d[1],m.z);for(let k=0;k<tg.length;k++){const d=Math.hypot(TS[k][0]-s[0],TS[k][1]-s[1])+(m.end?0:4);if(d<=MAGPX&&(!best||d<best.d))best={d,m,t:tg[k],k}}}
 if(!best)return null;const X2={...X,d:[best.t[0]-best.m.p[0],best.t[1]-best.m.p[1]]};let stretch=null;
 const lines=new Set(mv.map(m=>m.id));
 if(lines.size===1&&best.m.end){const o=mv.find(m=>m.end&&m.i!==best.m.i);if(o){const q=[o.p[0]+X2.d[0],o.p[1]+X2.d[1]],s=sc(q[0],q[1],o.z);let bb=null;
  for(let k=0;k<tg.length;k++){if(k===best.k)continue;const d=Math.hypot(TS[k][0]-s[0],TS[k][1]-s[1]),w=Math.hypot(tg[k][0]-q[0],tg[k][1]-q[1]);if(d<=MAGPX*1.6&&w>JTOL&&(!bb||d<bb.d))bb={d,t:tg[k]}}
  if(bb)stretch={id:o.id,i:o.i,to:[bb.t[0],bb.t[1]],from:q}}}
 return {X:X2,at:best.t,stretch}}
function magMark(MG,copy){const sn=$('dsnap'),tp=$('dtip');if(!MG)return false;const r=canvas.getBoundingClientRect(),q=toScr(new THREE.Vector3(MG.at[0],MG.at[1],MG.at[2]||0),r);
 sn.innerHTML=`<svg viewBox="0 0 16 16">${SNAPSVG.end}</svg><span>Imán: se une al soltar${MG.stretch?' (y se estira '+fmt(Math.hypot(MG.stretch.to[0]-MG.stretch.from[0],MG.stretch.to[1]-MG.stretch.from[1]),0)+' mm)':''}</span>`;sn.style.left=q[0]+'px';sn.style.top=q[1]+'px';sn.hidden=false;
 tp.textContent=`${copy?'Copia · ':''}${fmt(Math.hypot(MG.X.d[0],MG.X.d[1]),0)} mm`;tp.style.left=(q[0]+16)+'px';tp.style.top=(q[1]+16)+'px';tp.hidden=false;return true}
// después de mover o copiar: estira el extremo que faltaba y ofrece Unir / Solidificar si hay extremos que se tocan
function joinAfter(res,MG,copy,ids){if(!res||!res.ids)return;let moved=(copy?res.ids:ids||res.ids).filter(id=>byId(id)&&byId(id).type==='Linea');
 if(MG&&MG.stretch){const id=copy?moved[0]:MG.stretch.id,o=byId(id);if(o&&o.type==='Linea'){const P=linePath(id);if(P&&P.pts[MG.stretch.i]){const L=P.pts.map(q=>[q[0],q[1]]);L[MG.stretch.i]=MG.stretch.to.slice();const dl=Math.hypot(MG.stretch.to[0]-MG.stretch.from[0],MG.stretch.to[1]-MG.stretch.from[1]);
  mut(()=>{o.p.pts=ptsStr(L)});say(`El otro extremo también se unió: la línea se estiró ${fmt(dl,0)} mm`)}}}
 joinOffer(moved)}
function touching(ids){const set=new Set(ids),ends=[];for(const id of ids){const P=linePath(id);if(P&&!P.closed&&P.pts.length)ends.push(P.pts[0],P.pts[P.pts.length-1])}if(!ends.length)return [];
 const out=[];for(const o of doc.objects){if(o.type!=='Linea'||set.has(o.id)||!o.vis||isLocked(o))continue;const P=linePath(o.id);if(!P||P.closed)continue;const a=P.pts[0],b=P.pts[P.pts.length-1];if(ends.some(e=>Math.hypot(e[0]-a[0],e[1]-a[1])<=JTOL||Math.hypot(e[0]-b[0],e[1]-b[1])<=JTOL))out.push(o.id)}return out}
function joinOffer(ids){if(!ids||!ids.length)return;const grp=[...new Set([...ids,...touching(ids)])];if(grp.length<2)return;
 const ch=C.joinChains(grp.map(id=>linePath(id)).filter(Boolean),JTOL);if(!ch.some(c=>c.src.length>1))return;jbar(grp,ch.some(c=>c.closed&&c.src.length>1))}
function jbar(ids,closed){let b=$('jbar');if(!b||!b.isConnected){b=document.createElement('div');b.id='jbar';b.setAttribute('role','toolbar');b.setAttribute('aria-label','Unir líneas');
  b.style.cssText='position:absolute;left:50%;bottom:18px;transform:translateX(-50%);z-index:6;display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;background:#141a2b;color:#fff;border:1px solid #3a4a78;border-radius:12px;padding:8px 10px;box-shadow:0 6px 20px rgba(0,0,0,.35);font:500 13px Inter,sans-serif;max-width:94%';cv.appendChild(b)}
 b.innerHTML=`<span>Los extremos se tocan</span><button type="button" class="btn" data-j="unir" title="Las líneas quedan en una sola (J)">Unir</button>${closed?`<button type="button" class="btn" data-j="solid" title="Unir y convertir el contorno cerrado en una placa">Solidificar</button><label style="display:flex;gap:4px;align-items:center">espesor <input id="jbT" type="number" min="0.1" step="any" value="${SOLT}" aria-label="Espesor de la placa en mm" style="width:70px;color:#111;background:#fff;border:1px solid #8a9;border-radius:6px;padding:3px 6px"> mm</label>`:''}<button type="button" class="btn" data-j="no" aria-label="Dejar separadas">✕</button>`;
 b.hidden=false;b.style.display='flex';b.onclick=e=>{const t=e.target.closest&&e.target.closest('[data-j]');if(!t)return;const k=t.dataset.j;jbarHide();if(k==='unir')joinLines(ids);else if(k==='solid'){const v=+($('jbT')&&$('jbT').value);if(v>0)SOLT=v;solidify(ids,SOLT)}};
 clearTimeout(JBT);JBT=setTimeout(jbarHide,25000)}
function jbarHide(){const b=$('jbar');if(b&&b.style){b.hidden=true;b.style.display='none'}clearTimeout(JBT)}
function joinLines(ids,{quiet=false}={}){const L=(ids||[]).map(byId).filter(o=>o&&o.type==='Linea'&&!isLocked(o)&&linePath(o.id));
 if(L.length<2){if(!quiet)say('Seleccioná dos o más líneas cuyos extremos se toquen');return L.map(o=>o.id)}
 const ch=C.joinChains(L.map(o=>linePath(o.id)),JTOL),jo=ch.filter(c=>c.src.length>1);
 if(!jo.length){if(!quiet)say('Ningún extremo coincide: acercalos (el imán los pega al mover) y volvé a Unir');return L.map(o=>o.id)}
 const made=[],rm=new Map(),T=TYPES.Linea;
 mut(()=>{for(const c of jo){const first=L[c.src[0]],p={};for(const d of T.P)p[d.k]=d.d;Object.assign(p,{pts:ptsStr(c.pts),closed:c.closed,z:c.z,layer:first.p.layer||'0'});
   const o={id:uniq('Linea'),type:'Linea',label:first.label,vis:true,p};doc.objects.push(o);made.push(o.id);for(const k of c.src)rm.set(L[k].id,o.id)}
  for(const o of doc.objects)for(const k in o.p)if(typeof o.p[k]==='string'&&rm.has(o.p[k]))o.p[k]=rm.get(o.p[k]);
  doc.objects=doc.objects.filter(o=>!rm.has(o.id));sel=made.slice()});
 const left=ch.filter(c=>c.src.length===1).map(c=>L[c.src[0]].id);
 if(!quiet)say(`${rm.size} líneas unidas en ${made.length===1?'una sola':made.length}`+(jo.some(c=>c.closed)?' · contorno cerrado: podés Solidificarlo':'')+(left.length?` · ${left.length} no tocaban a ninguna`:''));
 log('App.unir('+JSON.stringify(L.map(o=>o.id))+')');return made.concat(left)}
function solidify(ids,h=SOLT){let L=(ids||[]).map(byId).filter(o=>o&&o.type==='Linea'&&!isLocked(o));if(!L.length)return say('Seleccioná el contorno (una o más líneas) y volvé a elegir Solidificar'),[];
 if(L.length>1)L=joinLines(L.map(o=>o.id),{quiet:true}).map(byId).filter(Boolean);
 const cl=L.filter(o=>o.p.closed||(()=>{const P=linePath(o.id);return P&&P.pts.length>3&&Math.hypot(P.pts[0][0]-P.pts[P.pts.length-1][0],P.pts[0][1]-P.pts[P.pts.length-1][1])<=JTOL})());
 if(!cl.length){const P=L.map(o=>linePath(o.id)).filter(Boolean),g=P.length===1&&!P[0].closed?Math.hypot(P[0].pts[0][0]-P[0].pts[P[0].pts.length-1][0],P[0].pts[0][1]-P[0].pts[P[0].pts.length-1][1]):0;
  say('El contorno no está cerrado'+(g?`: faltan ${fmt(g,0)} mm entre el primer y el último punto`:'')+'. Acercá los extremos (el imán los pega) o marcá la línea como Cerrada');return []}
 const made=make3D(cl,{k:'vol',h:+h||SOLT,hide:true});if(made.length){look3D(made);say(`${made.length===1?'Placa creada':made.length+' placas creadas'} de ${fmt(+h||SOLT,1)} mm de espesor, unida${made.length>1?'s':''} a la línea: si movés sus vértices, se actualiza`)}return made}
function solidDialog(){const L=sel.map(byId).filter(o=>o&&o.type==='Linea');if(!L.length)return say('Seleccioná el contorno (una o más líneas) y volvé a elegir Solidificar');
 modal(`<h2>Solidificar</h2><p>${L.length===1?'La línea':'Las '+L.length+' líneas'} se ${L.length>1?'unen y se ':''}convierte${L.length>1?'n':''} en una placa. Tiene que formar un contorno cerrado.</p><div class="row"><label for="soT">Espesor (mm)</label><div><input id="soT" type="number" min="0.1" step="any" value="${SOLT}"></div></div>`,
  [['Solidificar',()=>{const v=+$('soT').value;if(!(v>0)){say('El espesor tiene que ser mayor que 0');return false}SOLT=v;solidify(L.map(o=>o.id),v)}],['Cancelar']])}

/* ----- pinzamientos ----- */
let GS=null,GKEY='';
function gripSvg(){if(GS&&GS.isConnected)return GS;GS=document.createElementNS('http://www.w3.org/2000/svg','svg');GS.setAttribute('class','xbox');GS.id='grips';GS.setAttribute('aria-label','Pinzamientos');cv.appendChild(GS);
 GS.addEventListener('pointerdown',gripDown);return GS}
function gripList(){if(!THREE||DRAW||XF||XDRAG||PP||XBOX||measuring)return [];const L=[];
 for(const id of sel){const o=byId(id);if(!o||o.type!=='Linea'||!o.vis||isLocked(o))continue;const P=linePath(id);if(!P)continue;P.pts.forEach((q,i)=>L.push({id,i,p:[q[0],q[1]],z:P.z}))}return L.length>400?[]:L}
function gripUpd(){if(GRIP)return gripDraw();const L=gripList(),s=gripSvg();if(!L.length){if(GKEY){s.innerHTML='';GKEY=''}s.hidden=true;return}
 const r=canvas.getBoundingClientRect(),V=new THREE.Vector3(),Q=L.map(g=>toScr(V.set(g.p[0],g.p[1],g.z),r)),key=Q.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(';')+'|'+L.map(g=>g.id).join();
 s.hidden=false;if(key===GKEY)return;GKEY=key;
 s.innerHTML=L.map((g,k)=>`<rect class="xb-c" data-g="${esc(g.id)}|${g.i}" x="${Q[k][0]-6}" y="${Q[k][1]-6}" width="12" height="12" style="cursor:crosshair"><title>Arrastrá para alargar o acortar</title></rect>`).join('')}
function gripDown(e){const t=e.target.closest&&e.target.closest('[data-g]');if(!t||e.button!==0)return;e.preventDefault();e.stopPropagation();
 const [id,si]=t.dataset.g.split('|'),i=+si,o=byId(id),P=linePath(id);if(!o||!P||!P.pts[i])return;
 GRIP={id,i,L:P.pts.map(q=>[q[0],q[1]]),z:P.z,closed:P.closed,cur:null};controls.enabled=false;try{GS.setPointerCapture(e.pointerId)}catch{}
 GS.addEventListener('pointermove',gripMove);GS.addEventListener('pointerup',gripUp);GS.addEventListener('pointercancel',gripCancel)}
function gripNb(G){const n=G.L.length,a=G.i>0?G.i-1:G.closed?n-1:null,b=G.i<n-1?G.i+1:G.closed?0:null;return [a,b]}
function gripMove(e){const G=GRIP;if(!G)return;const [a,b]=gripNb(G),last=G.L[a!=null?a:b];const P=pickPt(e,{last,ortho:ORTHO!==!!e.shiftKey,skip:new Set([G.id])});if(!P)return;G.cur=P.p;G.snap=P.snap;gripDraw();
 const r=canvas.getBoundingClientRect(),q=toScr(new THREE.Vector3(P.p[0],P.p[1],G.z),r),sn=$('dsnap'),tp=$('dtip');
 if(P.snap){sn.innerHTML=`<svg viewBox="0 0 16 16">${SNAPSVG[P.snap]}</svg><span>${SNAPN[P.snap]}</span>`;sn.style.left=q[0]+'px';sn.style.top=q[1]+'px';sn.hidden=false}else sn.hidden=true;
 const seg=[a,b].filter(k=>k!=null).map(k=>fmt(Math.hypot(P.p[0]-G.L[k][0],P.p[1]-G.L[k][1]),0)+' mm');tp.textContent=seg.join(' · ');tp.style.left=(q[0]+16)+'px';tp.style.top=(q[1]+16)+'px';tp.hidden=false}
function gripDraw(){const G=GRIP,s=gripSvg();if(!G)return;const r=canvas.getBoundingClientRect(),V=new THREE.Vector3(),L=G.L.map((q,k)=>k===G.i&&G.cur?G.cur:q),Q=L.map(q=>toScr(V.set(q[0],q[1],G.z),r));
 s.innerHTML=`<polyline points="${(G.closed?Q.concat([Q[0]]):Q).map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="none" stroke="#ffd23f" stroke-width="1.5" stroke-dasharray="6 4"/>`+Q.map((q,k)=>`<rect class="xb-c" x="${q[0]-6}" y="${q[1]-6}" width="12" height="12"${k===G.i?' style="fill:#ffd23f"':''}/>`).join('');GKEY=''}
function gripEnd(){GS.removeEventListener('pointermove',gripMove);GS.removeEventListener('pointerup',gripUp);GS.removeEventListener('pointercancel',gripCancel);controls.enabled=true;$('dsnap').hidden=true;$('dtip').hidden=true}
function gripCancel(){if(!GRIP)return;GRIP=null;gripEnd();GKEY='';gripUpd()}
function gripUp(){const G=GRIP;if(!G)return;GRIP=null;gripEnd();GKEY='';const o=byId(G.id);if(!G.cur||!o){gripUpd();return}const a=G.L[G.i];if(Math.hypot(G.cur[0]-a[0],G.cur[1]-a[1])<1e-6){gripUpd();return}
 G.L[G.i]=G.cur;const [p,n]=gripNb(G);mut(()=>{o.p.pts=ptsStr(G.L)});
 say('Vértice movido · '+[p,n].filter(k=>k!=null).map(k=>fmt(Math.hypot(G.cur[0]-G.L[k][0],G.cur[1]-G.L[k][1]),0)+' mm').join(' · '));joinOffer([G.id])}
function gripCancelKey(e){if(GRIP&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();gripCancel();say('Pinzamiento cancelado')}}
document.addEventListener('keydown',gripCancelKey,true);
{const prev=updHook;updHook=()=>{prev();try{gripUpd()}catch{}}}
document.addEventListener('keydown',e=>{if(DRAW||XF||XDRAG||GRIP||SK.o||$('modal').classList.contains('on'))return;const tg=e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]');if(tg)return;
 if(String(e.key).toLowerCase()==='j'&&!(e.ctrlKey||e.metaKey||e.altKey)){e.preventDefault();joinLines(sel)}});

App.unir=ids=>joinLines(ids||sel);App.solidificar=(ids,h)=>solidify(ids||sel,h);
App._iman={scr:(x,y,z=0)=>toScr(new THREE.Vector3(x,y,z),canvas.getBoundingClientRect()),magnet,joinAfter,joinOffer,touching,grips:gripList,chains:ids=>C.joinChains(ids.map(linePath),JTOL)};
