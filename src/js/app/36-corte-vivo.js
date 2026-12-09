/* ======= Corte de sección en vivo (como Section Plane de SketchUp o el corte de Fusion 360) =======
   Un plano perpendicular a X, Y o Z recorta toda la vista 3D; lo cortado de las piezas se ve "lleno"
   (las caras de atrás se pintan de un color de corte). Se mueve con la barra o escribiendo la medida,
   se invierte el lado, y no cambia el modelo: es solo para mirar. Ctrl+Z no lo afecta. */
let SEC=null,SECH=null;const SECCOL=0xd9534f;
const SECMAT=()=>new THREE.MeshBasicMaterial({color:SECCOL,side:THREE.BackSide,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2});
function secBox(){const b=new THREE.Box3(),v=new THREE.Vector3();for(const o of doc.objects){if(!o.vis)continue;const r=RT[o.id];if(!r||r.error||!r.polys||!r.polys.length)continue;const q=C.bbox(r.polys);b.expandByPoint(v.set(q[0],q[1],q[2]));b.expandByPoint(v.set(q[3],q[4],q[5]))}return b.isEmpty()?null:b}
function secPlane(){const S=SEC,n=new THREE.Vector3(S.ax==='x'?1:0,S.ax==='y'?1:0,S.ax==='z'?1:0).multiplyScalar(S.flip?1:-1);return new THREE.Plane(n,-n.dot(new THREE.Vector3(S.ax==='x'?S.pos:0,S.ax==='y'?S.pos:0,S.ax==='z'?S.pos:0)))}
function secStart(ax){if(!THREE)return say('El motor 3D no está disponible');const b=secBox();if(!b)return say('No hay piezas 3D visibles para cortar');if(is2D)setMode(false);
 const a=ax||'z',k={x:'x',y:'y',z:'z'}[a],mid=(b.min[k]+b.max[k])/2;SEC={ax:a,pos:mid,flip:false,min:b.min[k],max:b.max[k]};secBarShow();render();say(`Corte en vivo a ${fmt(mid,0)} mm en ${a.toUpperCase()} · movelo con la barra · el modelo no cambia`)}
function secStop(){if(!SEC)return;SEC=null;secBarShow();render();say('Corte quitado')}
function secAxis(ax){if(!SEC)return secStart(ax);const b=secBox();if(!b)return;const k=ax;SEC.ax=ax;SEC.min=b.min[k];SEC.max=b.max[k];SEC.pos=(SEC.min+SEC.max)/2;secBarShow();render()}
function secSet(v){if(!SEC)return;SEC.pos=+v;const i=$('secV');if(i&&document.activeElement!==i)i.value=fmtN(SEC.pos);const r=$('secR');if(r&&document.activeElement!==r)r.value=SEC.pos;render()}
function secBar(){let b=$('secbar');if(!b||!b.isConnected){b=document.createElement('div');b.id='secbar';b.setAttribute('role','toolbar');b.setAttribute('aria-label','Corte en vivo');
  b.style.cssText='position:absolute;left:50%;bottom:18px;transform:translateX(-50%);z-index:6;display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:center;background:#141a2b;color:#fff;border:1px solid #3a4a78;border-radius:12px;padding:6px 8px;box-shadow:0 6px 20px rgba(0,0,0,.35);font:500 13px Inter,sans-serif;max-width:min(96%,640px)';cv.appendChild(b);
  b.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-s]');if(!t)return;const k=t.dataset.s;if(k==='x'||k==='y'||k==='z')secAxis(k);else if(k==='flip'){SEC.flip=!SEC.flip;secBarShow();render()}else if(k==='off')secStop()});
  b.addEventListener('input',e=>{if(e.target.id==='secR')secSet(e.target.value);else if(e.target.id==='secV'){const v=parseFloat(String(e.target.value).replace(',','.'));if(isFinite(v))secSet(v)}});
  b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();e.stopPropagation();e.target.blur&&e.target.blur()}})}
 return b}
function secBarShow(){const b=secBar(),S=SEC;if(!S){b.style.display='none';return}b.style.display='flex';const st=(on)=>`style="padding:4px 10px;border-radius:8px;border:1px solid #3a4a78;${on?'background:#2f6df6;color:#fff':'background:transparent;color:#cfd6ea'}"`,span=S.max-S.min||1;
 b.innerHTML=`<b>Corte</b>${['x','y','z'].map(a=>`<button type="button" data-s="${a}" aria-pressed="${S.ax===a}" ${st(S.ax===a)}>${a.toUpperCase()}</button>`).join('')}<input id="secR" type="range" aria-label="Posición del corte" min="${S.min}" max="${S.max}" step="${span/400}" value="${S.pos}" style="width:160px"><input id="secV" inputmode="decimal" aria-label="Posición en mm" value="${esc(fmtN(S.pos))}" style="width:76px;color:#111;background:#fff;border:1px solid #3a4a78;border-radius:6px;padding:3px 6px;font:500 13px Inter,sans-serif"><button type="button" data-s="flip" aria-pressed="${S.flip}" ${st(S.flip)}>Invertir</button><button type="button" data-s="off" ${st(false)}>Quitar</button>`}
// después de armar la escena: recorte global y "tapa" de color en las piezas
const render0Base=render0;render0=function(){render0Base();secApply()};
function secApply(){if(!THREE||!renderer)return;if(SECH){scene.remove(SECH);SECH.geometry&&SECH.geometry.dispose();SECH=null}
 if(!SEC){renderer.clippingPlanes=[];return}const P=secPlane();renderer.clippingPlanes=[P];const caps=[];
 group.traverse(m=>{if(!m.isMesh||!m.userData.id||m.userData.secCap)return;const o=byId(m.userData.id);if(!o||kindOf(o)!=='solid')return;const mt=m.material;if(mt&&!Array.isArray(mt)&&mt.side===THREE.DoubleSide){mt.side=THREE.FrontSide;mt.needsUpdate=true}
  const c=new THREE.Mesh(m.geometry,SECMAT());c.userData.secCap=true;c.userData.id=m.userData.id;c.matrixAutoUpdate=m.matrixAutoUpdate;c.matrix.copy(m.matrix);c.position.copy(m.position);c.quaternion.copy(m.quaternion);c.scale.copy(m.scale);caps.push([m.parent,c])});
 for(const [p,c] of caps)p.add(c);
 // contorno del plano alrededor de las piezas (un poco más grande que ellas)
 const b=secBox();if(b){const m=b.getSize(new THREE.Vector3()).multiplyScalar(.08),lo=b.min.clone().sub(m),hi=b.max.clone().add(m),k=SEC.ax,q=SEC.pos,C4=k==='z'?[[lo.x,lo.y,q],[hi.x,lo.y,q],[hi.x,hi.y,q],[lo.x,hi.y,q]]:k==='y'?[[lo.x,q,lo.z],[hi.x,q,lo.z],[hi.x,q,hi.z],[lo.x,q,hi.z]]:[[q,lo.y,lo.z],[q,hi.y,lo.z],[q,hi.y,hi.z],[q,lo.y,hi.z]];
  SECH=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(C4.map(c=>new THREE.Vector3(...c))),new THREE.LineBasicMaterial({color:0x2f6df6,transparent:true,opacity:.8}));scene.add(SECH)}}
Object.assign(App,{_corte:{abrir:(ax,pos)=>{secStart(ax);if(pos!=null)secSet(pos);return !!SEC},cerrar:secStop,estado:()=>SEC&&{ax:SEC.ax,pos:SEC.pos,flip:SEC.flip,planos:renderer.clippingPlanes.length},invertir:()=>{if(SEC){SEC.flip=!SEC.flip;secBarShow();render()}return SEC&&SEC.flip},mover:secSet,
 // color del píxel de pantalla (x,y en px del visor), dibujando ahora mismo
 pixel:(x,y)=>{render();renderer.render(scene,camera);const gl=renderer.getContext(),d=renderer.getPixelRatio(),px=new Uint8Array(4);gl.readPixels(Math.round(x*d),Math.round(gl.drawingBufferHeight-y*d),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return [...px]}}});
