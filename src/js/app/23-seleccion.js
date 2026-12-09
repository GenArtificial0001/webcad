/* ===== Seleccionar y bloquear =====
   Recuadro como AutoCAD: de izquierda a derecha toma lo que queda entero adentro (azul); de derecha a izquierda, todo lo que toca (verde).
   Por línea (Borde de AutoCAD): traza una línea y toma todo lo que cruza.
   Shift + arrastrar = recuadro y Alt + arrastrar = línea, en cualquier momento; la herramienta Selección (S) los deja fijos.
   Ctrl o Shift suman a la selección. Ctrl+A todo, Ctrl+I invertir, Esc nada.
   Bloquear (B) por objeto o por capa, como el candado de Photoshop o de las capas de AutoCAD: se ve tenue, se puede
   enganchar y medir, pero no se selecciona en el visor ni se mueve, borra o edita. Shift+B desbloquea todo. */
let SELMODE=0,SB=null;const SELNAME=['Navegar','Recuadro','Por línea'];
function isLocked(o){return !!o&&(!!o.lock||!!(o.p&&(LAY(o.p.layer)||{}).lock))}
function selectable(o){const r=o&&RT[o.id];if(!o||!o.vis||!r||r.error||isLocked(o))return false;const LO=LAY(o.p.layer);return !(LO&&LO.vis===false)}

/* --- geometría en pantalla de cada objeto --- */
const SOLE=new WeakMap();
function solidEdges(r){let E=SOLE.get(r);if(E)return E;const seen=new Set(),A=[];
 if(r.polys&&r.polys.length<40000)for(const p of r.polys){const v=p.v;for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length],ka=a.map(Math.round).join(','),kb=b.map(Math.round).join(','),k=ka<kb?ka+'|'+kb:kb+'|'+ka;if(seen.has(k))continue;seen.add(k);A.push(a[0],a[1],a[2],b[0],b[1],b[2])}}
 E=new Float64Array(A);SOLE.set(r,E);return E}
function scrProj(){camera.updateMatrixWorld();const PV=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),r=canvas.getBoundingClientRect(),v=new THREE.Vector3();
 return (x,y,z)=>{v.set(x,y,z).applyMatrix4(PV);return [(v.x+1)/2*r.width,(1-v.y)/2*r.height]}}
function objScreenSegs(r,P){const out=[],v=new THREE.Vector3(),push=(a,b)=>{out.push(a[0],a[1],b[0],b[1])};
 if(r.ann){const L=objSegs(r).L,z=r.annZ||0;for(let i=0;i<L.length&&out.length<1.2e6;i+=4)push(P(L[i],L[i+1],z),P(L[i+2],L[i+3],z))}
 if(r.shapes&&r.M)for(const s of r.shapes)for(const L of [s.outer,...s.holes])for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];v.set(a[0],a[1],0).applyMatrix4(r.M);const A=P(v.x,v.y,v.z);v.set(b[0],b[1],0).applyMatrix4(r.M);push(A,P(v.x,v.y,v.z))}
 if(r.lib&&r.M)for(const pt of r.lib){const p=pt.pos;for(let i=0;i+5<p.length&&out.length<1.2e6;i+=6){v.set(p[i],p[i+1],p[i+2]).applyMatrix4(r.M);const A=P(v.x,v.y,v.z);v.set(p[i+3],p[i+4],p[i+5]).applyMatrix4(r.M);push(A,P(v.x,v.y,v.z))}}
 if(r.polys){const E=solidEdges(r);for(let i=0;i<E.length&&out.length<1.2e6;i+=6)push(P(E[i],E[i+1],E[i+2]),P(E[i+3],E[i+4],E[i+5]))}
 return out}
const inR=(x,y,R)=>x>=R[0]&&x<=R[2]&&y>=R[1]&&y<=R[3];
function segRect(s,R){if(inR(s[0],s[1],R)||inR(s[2],s[3],R))return true;for(const e of [[R[0],R[1],R[2],R[1]],[R[2],R[1],R[2],R[3]],[R[2],R[3],R[0],R[3]],[R[0],R[3],R[0],R[1]]])if(segX(s,e))return true;return false}
// mode: 'win' (todo adentro), 'cross' (lo toca), 'fence' (lo cruza la línea). R = [x0,y0,x1,y1] en pantalla, F = [x0,y0,x1,y1] la línea
function selTest(S,mode,R,F){if(!S.length)return false;
 if(mode==='win'){for(let i=0;i<S.length;i+=2)if(!inR(S[i],S[i+1],R))return false;return true}
 for(let i=0;i<S.length;i+=4){const s=[S[i],S[i+1],S[i+2],S[i+3]];if(mode==='cross'?segRect(s,R):segX(s,F))return true}return false}
function scrEv(sx,sy){const r=canvas.getBoundingClientRect();return {clientX:r.left+sx,clientY:r.top+sy}}
function inQuad(p,Q){let s=0;for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],c=(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);if(Math.abs(c)<1e-12)continue;const sg=Math.sign(c);if(!s)s=sg;else if(sg!==s)return false}return true}
function segQuad(s,Q){if(inQuad([s[0],s[1]],Q)||inQuad([s[2],s[3]],Q))return true;for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length];if(segX(s,[a[0],a[1],b[0],b[1]]))return true}return false}
function dxfHit(o,r,mode,R,F,P){const g=r.dxf,b=g.bbr||g.bb,v=new THREE.Vector3();
 if(mode==='win'){for(const [x,y] of [[b[0],b[1]],[b[3],b[1]],[b[3],b[4]],[b[0],b[4]]]){v.set(x,y,(b[2]+b[5])/2).applyMatrix4(r.M);const q=P(v.x,v.y,v.z);if(!inR(q[0],q[1],R))return false}return true}
 const inv=r.M.clone().invert(),loc=(sx,sy)=>{const p=planePt(scrEv(sx,sy));if(!p)return null;v.set(p[0],p[1],0).applyMatrix4(inv);return [v.x,v.y]};
 const Q=mode==='cross'?[loc(R[0],R[1]),loc(R[2],R[1]),loc(R[2],R[3]),loc(R[0],R[3])]:[loc(F[0],F[1]),loc(F[2],F[3])];if(Q.some(q=>!q))return false;
 const xs=Q.map(q=>q[0]),ys=Q.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);if(x1<g.bb[0]||x0>g.bb[3]||y1<g.bb[1]||y0>g.bb[4])return false;
 const I=pickIndex(g);if(!I)return mode==='cross';const H=hidSet(o),FL=mode==='fence'?[Q[0][0],Q[0][1],Q[1][0],Q[1][1]]:null;
 const chk=rf=>{const bi=I.bOf(rf),bk=g.lb[bi];if(H.has(g.lnames[bk.l].n))return false;const k=rf-I.off[bi],p=bk.pos,i=k*6,s=[p[i],p[i+1],p[i+3],p[i+4]];return FL?!!segX(s,FL):segQuad(s,Q)};
 const [a0,a1]=I.cell(x0,y0),[c0,c1]=I.cell(x1,y1);for(let yy=a1;yy<=c1;yy++)for(let xx=a0;xx<=c0;xx++){const c=yy*I.nx+xx;for(let j=I.cnt[c];j<I.cnt[c+1];j++)if(chk(I.refs[j]))return true}
 for(const rf of I.longs)if(chk(rf))return true;return false}
// los objetos que toma un recuadro o una línea dibujados en pantalla
function selFind(mode,R,F){const P=scrProj(),out=[];
 for(const o of doc.objects){if(!selectable(o))continue;const r=RT[o.id];let hit=false;try{hit=r.dxf?dxfHit(o,r,mode,R,F,P):selTest(objScreenSegs(r,P),mode,R,F)}catch(_){}if(hit)out.push(o.id)}
 if(mode==='cross'){const {ray}=rayAt(scrEv((R[0]+R[2])/2,(R[1]+R[3])/2)),h=ray.intersectObjects(pickables(),false).find(h=>h.object.userData.id&&selectable(byId(h.object.userData.id)));if(h&&!out.includes(h.object.userData.id))out.push(h.object.userData.id)}
 return out}
function selApply(ids,add){if(add){const s=new Set(sel);for(const id of ids)s.add(id);sel=[...s]}else sel=ids.slice();SELE=null;setEntHL('sel',null);render();renderTree();renderProps();xfBoxUpd&&xfBoxUpd(true)}

/* --- arrastre: recuadro o línea --- */
function selDraw(){const s=$('selbox');if(!SB||!SB.on){s.hidden=true;return}const R=s.children[0],L=s.children[1];
 if(SB.kind==='box'){const win=SB.x1>=SB.x0;R.setAttribute('x',Math.min(SB.x0,SB.x1));R.setAttribute('y',Math.min(SB.y0,SB.y1));R.setAttribute('width',Math.abs(SB.x1-SB.x0));R.setAttribute('height',Math.abs(SB.y1-SB.y0));R.setAttribute('class',win?'sb-win':'sb-cross');R.style.display='';L.style.display='none'}
 else{L.setAttribute('x1',SB.x0);L.setAttribute('y1',SB.y0);L.setAttribute('x2',SB.x1);L.setAttribute('y2',SB.y1);L.style.display='';R.style.display='none'}s.hidden=false}
function selCancel(){if(!SB)return;SB=null;controls.enabled=true;selDraw()}
if(THREE){
 window.addEventListener('pointerdown',e=>{if(e.target!==canvas||e.button!==0||!e.isPrimary||DRAW||XF||XDRAG||measuring||pickModes())return;
  const kind=e.altKey||(SELMODE===2&&!e.shiftKey)?'fence':(e.shiftKey||SELMODE===1)?'box':null;if(!kind)return;
  const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;controls.enabled=false;SB={kind,x0:x,y0:y,x1:x,y1:y,on:false,add:e.ctrlKey||e.metaKey||(e.shiftKey&&SELMODE!==0)}},true);
 window.addEventListener('pointermove',e=>{if(!SB)return;const r=canvas.getBoundingClientRect();SB.x1=e.clientX-r.left;SB.y1=e.clientY-r.top;if(!SB.on&&Math.hypot(SB.x1-SB.x0,SB.y1-SB.y0)>5)SB.on=true;if(SB.on)selDraw()},true);
 window.addEventListener('pointerup',e=>{const B=SB;if(!B)return;SB=null;controls.enabled=true;selDraw();if(!B.on)return;
  const R=[Math.min(B.x0,B.x1),Math.min(B.y0,B.y1),Math.max(B.x0,B.x1),Math.max(B.y0,B.y1)],F=[B.x0,B.y0,B.x1,B.y1],mode=B.kind==='fence'?'fence':B.x1>=B.x0?'win':'cross',ids=selFind(mode,R,F);
  selApply(ids,B.add);const n=sel.length;say(`${{win:'Recuadro (lo que queda adentro)',cross:'Recuadro (lo que toca)',fence:'Por línea (lo que cruza)'}[mode]}: ${ids.length===1?'1 objeto':ids.length+' objetos'}${B.add?` · ${n} en total`:''}`)},true);
 window.addEventListener('pointercancel',selCancel,true)}

/* --- herramienta Selección (S): Navegar → Recuadro → Por línea --- */
function selMode(m){SELMODE=m;const b=$('bSel');b.textContent=m?SELNAME[m]:'Seleccionar';b.classList.toggle('on',m>0);canvas.style.cursor=m?'crosshair':'';
 say(m===1?'Selección por recuadro: arrastrá de izquierda a derecha (lo que queda adentro) o de derecha a izquierda (lo que toca). La vista se mueve con el botón derecho y la rueda. S cambia a Por línea.':m===2?'Selección por línea: arrastrá una línea y se toma todo lo que cruza. S vuelve a Navegar.':'Navegar: arrastrar mueve la vista. Shift+arrastrar hace un recuadro y Alt+arrastrar una línea de selección.')}
const selCycle=()=>selMode((SELMODE+1)%3);
function selAll(){const ids=doc.objects.filter(selectable).map(o=>o.id);selApply(ids,false);say(`Seleccionado todo lo visible y desbloqueado: ${ids.length} objetos`)}
function selInv(){const s=new Set(sel),ids=doc.objects.filter(o=>selectable(o)&&!s.has(o.id)).map(o=>o.id);selApply(ids,false);say(`Selección invertida: ${ids.length} objetos`)}
function selNone(){selApply([],false);say('Nada seleccionado')}

/* --- bloquear --- */
function lockToggle(ids){ids=(ids||sel).filter(id=>byId(id));if(!ids.length)return say('Bloquear: seleccioná uno o más objetos (en el visor o en el árbol) y tocá B');
 const on=!ids.every(id=>byId(id).lock);mut(()=>{for(const id of ids)byId(id).lock=on;if(on)sel=sel.filter(id=>!ids.includes(id))});
 say(on?`${ids.length===1?esc(byId(ids[0]).label)+' bloqueado':ids.length+' objetos bloqueados'}: se ven tenues y no se pueden seleccionar en el visor, mover ni borrar. Para desbloquear: el candado del árbol, B con el objeto elegido en el árbol, o Shift+B.`:`${ids.length===1?esc(byId(ids[0]).label)+' desbloqueado':ids.length+' objetos desbloqueados'}`)}
function unlockAll(){const o=doc.objects.filter(x=>x.lock),L=layers().filter(x=>x.lock);if(!o.length&&!L.length)return say('No hay nada bloqueado');for(const x of L)x.lock=false;mut(()=>{for(const x of o)x.lock=false});say(`Desbloqueado todo: ${o.length} objeto(s) y ${L.length} capa(s)`)}
// lo bloqueado se ve tenue
function fadeObj(c,on){c.traverse(x=>{const ms=x.material?(Array.isArray(x.material)?x.material:[x.material]):[];for(const m of ms){const u=m.userData;if(u.op0===undefined){if(!on)continue;u.op0=m.opacity;u.tr0=m.transparent}m.opacity=u.op0*(on?.3:1);m.transparent=on||u.tr0;m.needsUpdate=true}})}
function lockFade(){for(const c of group.children){const id=xid(c),o=id&&byId(id);if(!o)continue;const on=isLocked(o);if(on||c.userData.keep)fadeObj(c,on)}}
// propiedades: casilla Bloqueado; si lo está, todo lo demás queda de solo lectura
function propsLock(){const P=$('props');if(sel.length!==1)return;const o=byId(sel[0]);if(!o||!P.firstChild)return;const LO=LAY(o.p.layer),byLay=!o.lock&&LO&&LO.lock;
 const d=document.createElement('div');d.className='row lockrow';d.innerHTML=`<label for="pLock">Bloqueado</label><div><input type="checkbox" id="pLock" data-lock ${o.lock?'checked':''}>${byLay?` <span class="msg" style="display:inline">por su capa ${esc(LO.n)}</span>`:''}</div>`;P.insertBefore(d,P.firstChild);
 if(isLocked(o))for(const el of P.querySelectorAll('input,select,textarea,button'))if(el.id!=='pLock')el.disabled=true}
{const rp=renderProps;renderProps=function(){rp();try{propsLock()}catch(_){}}}
$('props').addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.lock!==undefined)lockToggle([sel[0]])});

/* --- teclas --- */
document.addEventListener('keydown',e=>{if(SB&&e.key==='Escape'){selCancel();e.preventDefault();return}
 if(DRAW||XF||XDRAG||SK.o||$('modal').classList.contains('on'))return;const tg=e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]');if(tg)return;
 const lk=String(e.key).toLowerCase(),mod=e.ctrlKey||e.metaKey;
 if(mod&&!e.altKey&&!e.shiftKey&&lk==='a'){e.preventDefault();return selAll()}
 if(mod&&!e.altKey&&!e.shiftKey&&lk==='i'){e.preventDefault();return selInv()}
 if(mod&&!e.altKey&&!e.shiftKey&&lk==='o'){e.preventDefault();return act('open')}
 if(mod&&!e.altKey&&!e.shiftKey&&lk==='s'){e.preventDefault();return act('save')}
 if(mod||e.altKey)return;
 if(lk==='s'&&!e.shiftKey)selCycle();else if(lk==='b')e.shiftKey?unlockAll():lockToggle()});
Object.assign(App,{seleccionarRecuadro:(R,modo)=>{const ids=selFind(modo==='toca'?'cross':'win',R,null);selApply(ids,false);return ids},seleccionarLinea:F=>{const ids=selFind('fence',null,F);selApply(ids,false);return ids},
 bloquear:(ids,on=true)=>{mut(()=>{for(const id of [].concat(ids))if(byId(id))byId(id).lock=!!on})},bloqueado:id=>isLocked(byId(id)),bloquearCapa:(n,on=true)=>{const L=LAY(n);if(L){L.lock=!!on;render();renderTree()}return !!L},seleccion:()=>sel.slice(),todo:()=>{selAll();return sel.slice()},
 _sel2:{selTest,segQuad,inQuad}});
