/* ======= Manipulador 3D (W), como Fusion 360, Blender o Unity =======
   Sobre lo seleccionado aparecen flechas X, Y y Z para mover (y cuadraditos para mover en un plano) o anillos para girar.
   Cada arrastre es un solo paso de Deshacer y usa el mismo motor que Mover y Girar (dependencias, fórmulas, bloqueos).
   W alterna: mover → girar → apagado. Esc lo apaga. Funciona con mouse y con el dedo. */
let GZ=null;
function gzIds(){return sel.filter(id=>byId(id)&&!isLocked(byId(id)))}
function gzCenter(A){const B=xfBounds(A);return B?B.getCenter(new THREE.Vector3()):null}
async function gzStart(mode){if(!THREE)return say('El motor 3D no está disponible');const ids=gzIds();if(!ids.length)return say('Manipulador 3D: primero seleccioná lo que querés mover o girar');
 if(DRAW)drawFinish(false);if(XF)xfEnd(true);xfBoxClose();if(PP)ppStop();
 if(GZ){gzMode(mode);return}
 let TC;try{TC=(await import('three/addons/controls/TransformControls.js')).TransformControls}catch(e){return say('No se pudo cargar el manipulador 3D: '+(e.message||e))}
 const S=xfSet(ids),A=xfAffected(S),c=gzCenter(A);if(!c)return say('Lo seleccionado no tiene forma en 3D para manipular');
 const proxy=new THREE.Object3D();proxy.position.copy(c);scene.add(proxy);const tc=new TC(camera,renderer.domElement);tc.setSpace('world');tc.setSize(1.1);tc.attach(proxy);
 const helper=tc.getHelper?tc.getHelper():tc;scene.add(helper);
 GZ={tc,proxy,helper,ids,S,A,c:c.clone(),start:null,X:null,key:ids.join()};gzMode(mode||'translate');
 tc.addEventListener('dragging-changed',e=>{if(!GZ)return;controls.enabled=!e.value;if(e.value){GZ.start={p:proxy.position.clone(),q:proxy.quaternion.clone()};GZ.X=null}else gzCommit()});
 tc.addEventListener('objectChange',()=>{if(!GZ||!GZ.start)return;GZ.X=gzX();if(GZ.X)xfShow(GZ.A,GZ.X,false);gzTip()});
 gzBar();say(`Manipulador 3D: arrastrá las flechas para mover (la azul es Z, en altura) o los anillos para girar. W cambia entre mover y girar · Esc termina`)}
function gzMode(m){if(!GZ)return;GZ.tc.setMode(m);GZ.tc.setRotationSnap(m==='rotate'?THREE.MathUtils.degToRad(5):null);gzBar()}
function gzStop(quiet){if(!GZ)return;const G=GZ;GZ=null;try{G.tc.detach();scene.remove(G.helper);scene.remove(G.proxy);G.tc.dispose()}catch{}controls.enabled=true;xfShow(G.A,null);const b=$('gzbar');if(b)b.style.display='none';$('dtip').hidden=true;const v=$('bGz');if(v)v.classList.remove('on');if(!quiet)say('Manipulador 3D cerrado')}
// de la posición/giro del proxy a una transformación del motor de WebCAD
function gzX(){const G=GZ,P=G.proxy;if(G.tc.mode==='translate'){const d=P.position.clone().sub(G.start.p);if(d.lengthSq()<1e-12)return null;const r=v=>Math.round(v*1000)/1000;return xfOf([G.c.x,G.c.y],0,1,[r(d.x),r(d.y),r(d.z)])}
 const dq=P.quaternion.clone().multiply(G.start.q.clone().invert());let w=Math.min(1,Math.max(-1,dq.w)),ang=2*Math.acos(w)/D2R,s=Math.sqrt(Math.max(0,1-w*w));if(ang<1e-6||s<1e-9)return null;
 const ax=[dq.x/s,dq.y/s,dq.z/s],k=[0,1,2].reduce((m,i)=>Math.abs(ax[i])>Math.abs(ax[m])?i:m,0),a=Math.round(normA(ang*Math.sign(ax[k]))*1000)/1000;
 return xfOf([G.c.x,G.c.y],a,1,[0,0],'xyz'[k],G.c.z)}
function gzTip(){const X=GZ&&GZ.X,tp=$('dtip');if(!X){tp.hidden=true;return}const r=canvas.getBoundingClientRect(),q=toScr(GZ.proxy.position.clone(),r);
 tp.textContent=GZ.tc.mode==='rotate'?`Eje ${X.ax.toUpperCase()} · ${fmt(X.a,1)}°`:`X ${fmt(X.d[0],0)} · Y ${fmt(X.d[1],0)} · Z ${fmt(X.dz,0)} mm`;tp.style.left=(q[0]+24)+'px';tp.style.top=(q[1]+24)+'px';tp.hidden=false}
function gzCommit(){const G=GZ;if(!G)return;const X=G.X;G.start=null;G.X=null;xfShow(G.A,null);$('dtip').hidden=true;
 if(X&&!xfNone(X)){const res=xfApply(G.ids,X,false);xfReport(GZ.tc.mode==='rotate'?'rotate':'move',res,X,G)}gzRecenter(true)}
function gzRecenter(force){const G=GZ;if(!G)return;const ids=gzIds();if(!ids.length)return gzStop(true);const key=ids.join();if(!force&&key===G.key)return;
 G.ids=ids;G.key=key;G.S=xfSet(ids);G.A=xfAffected(G.S);setTimeout(()=>{if(!GZ)return;const c=gzCenter(GZ.A);if(!c)return gzStop(true);GZ.c.copy(c);GZ.proxy.position.copy(c);GZ.proxy.quaternion.identity()},0)}
function gzBar(){let b=$('gzbar');if(!b||!b.isConnected){b=document.createElement('div');b.id='gzbar';b.setAttribute('role','toolbar');b.setAttribute('aria-label','Manipulador 3D');
  b.style.cssText='position:absolute;left:50%;bottom:18px;transform:translateX(-50%);z-index:6;display:flex;gap:6px;align-items:center;background:#141a2b;color:#fff;border:1px solid #3a4a78;border-radius:12px;padding:6px 8px;box-shadow:0 6px 20px rgba(0,0,0,.35);font:500 13px Inter,sans-serif';cv.appendChild(b);
  b.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-g]');if(!t)return;const k=t.dataset.g;if(k==='fin')gzStop();else gzMode(k)})}
 const m=GZ&&GZ.tc.mode;const st=on=>on?'':'background:transparent;border:1px solid #3a4a78;color:#cfd6ea';
 b.innerHTML=`<b style="margin-right:4px">Manipulador</b><button type="button" class="btn" style="${st(m==='translate')}" aria-pressed="${m==='translate'}" data-g="translate" title="Flechas: mover en X, Y o Z">Mover</button><button type="button" class="btn" style="${st(m==='rotate')}" aria-pressed="${m==='rotate'}" data-g="rotate" title="Anillos: girar sobre X, Y o Z (de a 5°)">Girar</button><button type="button" class="btn" style="${st(false)}" data-g="fin" title="Esc">Listo</button>`;
 b.style.display=GZ?'flex':'none';const v=$('bGz');if(v)v.classList.toggle('on',!!GZ)}
function gzToggle(){if(!GZ)return gzStart('translate');if(GZ.tc.mode==='translate')return gzMode('rotate');gzStop()}
// el manipulador sigue a la selección
// el manipulador sigue a la selección y a la pieza (también al deshacer o editar propiedades)
let gzT=0;{const prev=updHook;updHook=()=>{prev();if(!GZ||GZ.start)return;gzRecenter(false);const now=performance.now();if(now-gzT<150)return;gzT=now;const c=gzCenter(GZ.A);if(c&&c.distanceToSquared(GZ.proxy.position)>1e-6){GZ.c.copy(c);GZ.proxy.position.copy(c);GZ.proxy.quaternion.identity()}}}
document.addEventListener('keydown',e=>{const tg=e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]');if(tg||SK.o||$('modal').classList.contains('on'))return;
 if(GZ&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();gzStop();return}
 if(String(e.key).toLowerCase()==='w'&&!(e.ctrlKey||e.metaKey||e.altKey)&&!DRAW&&!XF&&!PP){e.preventDefault();gzToggle()}},true);
App._gz={eje:()=>GZ?GZ.tc.axis:null,centro:()=>GZ?GZ.proxy.position.toArray():null,activo:()=>!!GZ,modo:()=>GZ?GZ.tc.mode:null,abrir:m=>gzStart(m),cerrar:()=>gzStop(true),
 // para pruebas: simula un arrastre del manipulador con un desplazamiento o un giro
 aplicar:(t)=>{if(!GZ)return null;GZ.start={p:GZ.proxy.position.clone(),q:GZ.proxy.quaternion.clone()};if(t.d)GZ.proxy.position.add(new THREE.Vector3(...t.d));if(t.ax){const v=new THREE.Vector3(t.ax==='x'?1:0,t.ax==='y'?1:0,t.ax==='z'?1:0);GZ.proxy.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(v,t.a*D2R))}if(t.mode)GZ.tc.setMode(t.mode);GZ.X=gzX();gzCommit();return true}};
