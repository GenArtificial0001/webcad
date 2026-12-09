/* ===== Medición (Mod/Measure) ===== */
let measuring=false,mPend=null,MDIM=false;const MG=THREE?new THREE.Group():null,mLabels=[];if(MG)scene.add(MG);
function pickables(){const L=[];group.traverseVisible(x=>{if((x.isMesh||x.isLine)&&!x.userData.nopick)L.push(x)});return L}
function rayAt(e){const r=canvas.getBoundingClientRect(),ray=new THREE.Raycaster(),ndc=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);
 const d=camera.position.distanceTo(controls.target),px=camera.isOrthographicCamera?(camera.top-camera.bottom)/camera.zoom/r.height:2*d*Math.tan(camera.fov*D2R/2)/r.height;ray.params.Line.threshold=px*8;ray.params.Points={threshold:px*8};return {ray,r,px}}
function toScr(v,r){const q=v.clone().project(camera);return [(q.x+1)/2*r.width,(1-q.y)/2*r.height]}
function measurePt(e){const {ray,r}=rayAt(e);const hits=ray.intersectObjects(pickables(),false);if(!hits.length)return null;const h=hits[0],o=h.object,pa=o.geometry.attributes.position,c=[];let world=o.matrixWorld;if(o.isInstancedMesh&&h.instanceId!=null){const M=new THREE.Matrix4();o.getMatrixAt(h.instanceId,M);world=o.matrixWorld.clone().multiply(M)}
 if(o.isLineSegments&&h.index!=null){c.push(h.index,h.index+1)}else if(o.isLine&&h.index!=null){c.push(h.index,Math.min(h.index+1,pa.count-1))}else if(h.face){c.push(h.face.a,h.face.b,h.face.c)}
 const sp=[e.clientX-r.left,e.clientY-r.top];let best=h.point.clone(),bd=14,snap=false;
 for(const k of c){const v=new THREE.Vector3().fromBufferAttribute(pa,k).applyMatrix4(world),q=toScr(v,r),dd=Math.hypot(q[0]-sp[0],q[1]-sp[1]);if(dd<bd){bd=dd;best=v;snap=true}}
 if(c.length===2&&!snap){const a=new THREE.Vector3().fromBufferAttribute(pa,c[0]).applyMatrix4(world),b=new THREE.Vector3().fromBufferAttribute(pa,c[1]).applyMatrix4(world),m=a.clone().add(b).multiplyScalar(.5),q=toScr(m,r);if(Math.hypot(q[0]-sp[0],q[1]-sp[1])<14){best=m;snap=true}}
 return {p:best,snap}}
function mDot(p){const g=new THREE.BufferGeometry().setFromPoints([p]);const pt=new THREE.Points(g,new THREE.PointsMaterial({color:0xffd23f,size:9,sizeAttenuation:false,depthTest:false}));pt.renderOrder=10;MG.add(pt);return pt}
function measureClick(e){const m=measurePt(e);if(!m)return say('Tocá sobre una línea o una cara');
 if(!mPend){mPend={p:m.p,dot:mDot(m.p)};say('Punto 1'+(m.snap?' (vértice)':'')+'. Tocá el segundo punto.');return}
 const a=mPend.p,b=m.p;if(MDIM){MG.remove(mPend.dot);mPend=null;MDIM=false;setMeasure(false);const dd=new THREE.Vector3(b.x-a.x,b.y-a.y,0).length();add('Dim',{x1:+a.x.toFixed(1),y1:+a.y.toFixed(1),x2:+b.x.toFixed(1),y2:+b.y.toFixed(1),z:+Math.max(a.z,b.z).toFixed(1),off:Math.round(Math.max(dd*.08,300)),h:Math.round(Math.max(dd*.03,150)),unit:UNI.u==='in'?'mm':UNI.u});return}mDot(b);const g=new THREE.BufferGeometry().setFromPoints([a,b]),ln=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xffd23f,depthTest:false}));ln.renderOrder=10;MG.add(ln);
 const d=a.distanceTo(b),dx=Math.abs(b.x-a.x),dy=Math.abs(b.y-a.y),dz=Math.abs(b.z-a.z),el=document.createElement('div');el.className='mlab';el.textContent=fmtL(d);el.title=`ΔX ${fmt(dx)} · ΔY ${fmt(dy)} · ΔZ ${fmt(dz)}`;cv.appendChild(el);
 mLabels.push({el,p:a.clone().add(b).multiplyScalar(.5)});mPend=null;say(`Distancia ${fmtL(d)} · ΔX ${fmt(dx)} · ΔY ${fmt(dy)} · ΔZ ${fmtL(dz)}`);log(`Medida: ${fmtL(d)} (ΔX ${fmt(dx)}, ΔY ${fmt(dy)}, ΔZ ${fmt(dz)})`,1)}
function clearMeasures(){if(!MG)return;for(const c of [...MG.children]){MG.remove(c);dispose(c)}for(const l of mLabels)l.el.remove();mLabels.length=0;mPend=null}
function setMeasure(on){measuring=on;if(!on)MDIM=false;document.querySelector('[data-a="measure"]')?.classList.toggle('act',on);canvas.style.cursor=on?'crosshair':'';if(!on&&mPend){MG.remove(mPend.dot);mPend=null}say(on?'Medir: tocá dos puntos (se ajusta a vértices y puntos medios). Esc para salir.':'Medición terminada')}
updHook=()=>updLabels();
function updLabels(){if(!mLabels.length)return;const r=canvas.getBoundingClientRect();for(const l of mLabels){const q=l.p.clone().project(camera);if(q.z>1){l.el.style.display='none';continue}l.el.style.display='';l.el.style.left=((q.x+1)/2*r.width)+'px';l.el.style.top=((1-q.y)/2*r.height)+'px'}}
if(THREE){let down=null;canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
 canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;if(GZ&&(GZ.tc.axis||GZ.tc.dragging))return;if(pickModes())return;if(XF)return xfClick(e);if(DRAW)return drawClick(e);if(measuring)return measureClick(e);const {ray}=rayAt(e);
  const ent=entAt(e);if(ent){selectEnt(ent);return}const hit=ray.intersectObjects(pickables(),false).find(h=>h.object.userData.id&&!(h.object.parent&&h.object.parent.userData.keep)&&!isLocked(byId(h.object.userData.id)));SELE=null;setEntHL('sel',null);pick(hit?hit.object.userData.id:null,e.shiftKey||e.ctrlKey||e.metaKey)});
 let hvT=0;canvas.addEventListener('pointermove',e=>{if(e.buttons||measuring||DRAW||XF||e.pointerType==='touch')return;const now=performance.now();if(now-hvT<70)return;hvT=now;const ent=entAt(e);
  const tip=$('htip');if(ent){const g=ent.g,en=g.ents[ent.eid];tip.textContent=entName(g,en);tip.style.left=(e.offsetX+14)+'px';tip.style.top=(e.offsetY+14)+'px';tip.hidden=false;canvas.style.cursor='pointer'}else{tip.hidden=true;canvas.style.cursor=measuring?'crosshair':''}
  if(!ent||!HOV||HOV.o!==ent.o||HOV.eid!==ent.eid){HOV=ent;setEntHL('hov',ent)}});
 canvas.addEventListener('pointerleave',()=>{$('htip').hidden=true;HOV=null;setEntHL('hov',null)})}
