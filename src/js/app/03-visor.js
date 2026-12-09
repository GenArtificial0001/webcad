/* ======= Gui::View3DInventor — visor ======= */
let updHook=()=>{},DRAW=null,XF=null,XDRAG=null,PP=null,cam3,ctl3,is2D=false,ANIM=null,HL=null,SCN=1000;const cv=$('cv'),canvas=$('c');let renderer,scene,camera,controls,group,grid,axes;
if(THREE){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio));
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(40,1,0.1,1e6);camera.up.set(0,0,1);camera.position.set(120,-160,110);
 controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.12;controls.zoomToCursor=true;controls.zoomSpeed=.7;cam3=camera;ctl3=controls;

 {const hm=new THREE.HemisphereLight(0xffffff,0x334455,1.4);hm.position.set(0,0,1);scene.add(hm)}const hl=new THREE.DirectionalLight(0xffffff,1.6);camera.add(hl);hl.position.set(2,3,4);scene.add(camera);
 grid=new THREE.GridHelper(400,40,0x6d7a95,0x434d63);grid.rotation.x=Math.PI/2;scene.add(grid);axes=new THREE.AxesHelper(30);scene.add(axes);
 group=new THREE.Group();scene.add(group);
 const ro=new ResizeObserver(()=>requestAnimationFrame(()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam3.aspect=w/h;cam3.updateProjectionMatrix()}));ro.observe(cv);
 requestAnimationFrame(function loop(){requestAnimationFrame(loop);try{if(ANIM)stepAnim();if(HL&&HL.children.length){const now=performance.now();for(const G of HL.children){const t=(now-G.userData.t0)/1000;const k=t<2.5?1+0.35*Math.sin(t*8):1;G.children[0].scale.setScalar(k)}}controls.update();clipFit();renderer.render(scene,camera);updHook()}catch(err){reportErr(err,'dibujo')}});
}
const SEL=0x1cad1c;
const ACAB={mate:{roughness:.92,metalness:0},satin:{roughness:.55,metalness:.08},brillo:{roughness:.18,metalness:.04},metal:{roughness:.3,metalness:.85},trans:{roughness:.25,metalness:0,transparent:true,opacity:.55,depthWrite:false}};
function meshOf(polys,id,on,colr,acab){if(C.isCompact(polys))return compactMeshOf(polys,id,on,colr,acab);const pos=[],nor=[];let smooth=false;for(const p of polys){const a=p.v[0],vn=p.vn;if(vn)smooth=true;for(let i=1;i<p.v.length-1;i++){pos.push(...a,...p.v[i],...p.v[i+1]);if(vn)nor.push(...vn[0],...vn[i],...vn[i+1]);else for(let k=0;k<3;k++)nor.push(...p.n)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
 const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:on?new THREE.Color(colr||0xcfd4dc).lerp(new THREE.Color(SEL),.45):(colr||0xcfd4dc),metalness:.08,roughness:.55,...(ACAB[acab]||{}),polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,side:THREE.DoubleSide}));m.userData.id=id;
 const e=new THREE.LineSegments(new THREE.EdgesGeometry(g,smooth?60:24),new THREE.LineBasicMaterial({color:on?0x0b4d0b:0x12151c}));e.userData.id=id;const G=new THREE.Group();G.add(m,e);return G}
// Reutiliza atributos de malla y aristas: no crea polígonos ni vértices por copia.
function compactMeshOf(P,id,on,colr,acab){
 const src=meshOf(P.source,id,on,colr,acab),base=src.children[0],edge=src.children[1],G=new THREE.Group(),I=new THREE.InstancedMesh(base.geometry,base.material,P.matrices.length),E=new THREE.Group();
 I.userData.id=id;
 for(let i=0;i<P.matrices.length;i++){const M=new THREE.Matrix4().fromArray(P.matrices[i]);I.setMatrixAt(i,M);const line=new THREE.LineSegments(edge.geometry,edge.material);line.userData.id=id;line.matrixAutoUpdate=false;line.matrix.copy(M);E.add(line)}
 I.instanceMatrix.needsUpdate=true;I.computeBoundingBox();I.computeBoundingSphere();G.add(I,E);return G;
}
// Rótulo 3D: el texto se dibuja en un lienzo y se pega a una lámina vertical que mira a −Y (se curva si tiene radio)
function labelObj(r,o,on){const L=r.label,lines=(L.text||' ').split(/\n/).slice(0,8),fs=96,pad=fs*.25,cv=document.createElement('canvas'),g=cv.getContext('2d'),font=`${L.bold?'700':'500'} ${fs}px Inter, Arial, sans-serif`;g.font=font;
 const tw=Math.max(1,...lines.map(s=>+g.measureText(s).width||fs*s.length*.6));cv.width=Math.min(4096,Math.ceil(tw+pad*2));cv.height=Math.min(2048,Math.ceil(lines.length*fs*1.15+pad*2));
 g.font=font;if(L.bg){g.fillStyle=L.bg;g.fillRect(0,0,cv.width,cv.height)}g.fillStyle=on?'#1cad1c':L.color;g.textBaseline='middle';g.textAlign='center';lines.forEach((s,i)=>g.fillText(s,cv.width/2,pad+fs*1.15*(i+.5)));
 const tex=new THREE.CanvasTexture(cv);tex.anisotropy=4;if(THREE.SRGBColorSpace)tex.colorSpace=THREE.SRGBColorSpace;
 const hh=L.h*(lines.length*1.15+.5),ww=hh*cv.width/cv.height,seg=L.R>0?Math.max(2,Math.ceil(ww/L.R/.08)):1,geo=new THREE.PlaneGeometry(ww,hh,seg,1),pa=geo.attributes.position;
 for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i);let X=x,Y=0;if(L.R>0){const a=x/L.R;X=L.R*Math.sin(a);Y=L.R*(1-Math.cos(a))}pa.setXYZ(i,X,Y,y)}geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.userData.id=o.id;m.renderOrder=3;
 const G=new THREE.Group();G.add(m);G.matrixAutoUpdate=false;G.matrix.copy(r.M);return G}
function render(){if(!THREE)return;try{render0();lockFade()}finally{afterRender()}}
function render0(){for(const c of [...group.children]){group.remove(c);if(!c.userData.keep)dispose(c)}for(const [k,c] of DXFR)if(!doc.objects.some(o=>o.type==='DXF'&&o.p.blob===k)){dispose(c.G);DXFR.delete(k)}
 for(const o of doc.objects){const r=RT[o.id];if(!o.vis||!r||r.error)continue;const LO=LAY(o.p.layer);if(LO&&LO.vis===false)continue;const on=sel.includes(o.id);if(r.ann)group.add(annObj(r,o,on));
  if(r.label)group.add(labelObj(r,o,on));if(r.model)group.add(modelObj(r,o,on));else if(r.polys)group.add(meshOf(r.polys,o.id,on,o.p.color,o.p.acab));
  else if(r.shapes){const G=new THREE.Group();for(const s of r.shapes)for(const L of [s.outer,...s.holes]){const g=new THREE.BufferGeometry().setFromPoints(L.map(q=>new THREE.Vector3(q[0],q[1],0)));const l=new THREE.LineLoop(g,new THREE.LineBasicMaterial({color:on?SEL:0x8cf0a8}));l.userData.id=o.id;G.add(l)}G.matrixAutoUpdate=false;G.matrix.copy(r.M);group.add(G)}
  else if(r.lib){const G=new THREE.Group();for(const pt of r.lib){const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(pt.pos,3));const l=new THREE.LineSegments(bg,new THREE.LineBasicMaterial({color:on?SEL:rgb01(pt.c)}));l.userData.id=o.id;G.add(l)}G.matrixAutoUpdate=false;G.matrix.copy(r.M);group.add(G)}
  else if(r.dxf){const c=dxfObj(o.p.blob,r.dxf),H=hidSet(o);for(const [li,arr] of c.by){const v=!H.has(r.dxf.lnames[li].n);for(const x of arr){x.visible=v;x.userData.id=o.id}}
   c.G.matrixAutoUpdate=false;c.G.matrix.copy(r.M);c.G.userData.keep=true;c.G.userData.bbr=r.dxf.bbr||r.dxf.bb;group.add(c.G);
   if(on){const b=r.dxf.bbr||r.dxf.bb,bh=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(b[0],b[1],b[2]),new THREE.Vector3(b[3],b[4],b[5])),SEL),W=new THREE.Group();W.add(bh);W.matrixAutoUpdate=false;W.matrix.copy(r.M);group.add(W)}}}}
function afterRender(){if(PAPER)applyPaper()}
function annObj(r,o,on){const A=r.ann,G=new THREE.Group(),Ly=LAY(o.p.layer)||{c:'#e6e9f2',lt:'cont'},z=r.annZ||0,grp=new Map();
 for(const s2 of A.L){const lt=s2.lt||Ly.lt,c=on?'#1cad1c':(s2.c||Ly.c),k=lt+'|'+c;if(!grp.has(k))grp.set(k,{lt,c,p:[]});const P=grp.get(k).p;P.push(s2.p[0],s2.p[1],z,s2.p[3],s2.p[4],z)}
 for(const g2 of grp.values()){const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(g2.p,3));const dash=g2.lt!=='cont';
  const m=dash?new THREE.LineDashedMaterial({color:g2.c,dashSize:g2.lt==='eje'?A.ds*2.4:A.ds,gapSize:A.ds*(g2.lt==='eje'?.6:.7)}):new THREE.LineBasicMaterial({color:g2.c});const l=new THREE.LineSegments(bg,m);if(dash)l.computeLineDistances();l.userData.id=o.id;G.add(l)}
 for(const f of A.F){const H=f.H||[],all=[f.P,...H].flat();let t;try{t=THREE.ShapeUtils.triangulateShape(f.P.map(q=>new THREE.Vector2(q[0],q[1])),H.map(h=>h.map(q=>new THREE.Vector2(q[0],q[1]))))}catch{continue}const P=[];for(const tr of t)for(const k of tr)P.push(all[k][0],all[k][1],z-1);
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));const m=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:on?'#1cad1c':(f.c||Ly.c),transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}));m.userData.id=o.id;G.add(m)}
 if(A.T.length){const tw=A.T.reduce((s2,t)=>s2+String(t.s).length*17+10,0),S=tw<4000?512:tw<30000?1024:2048;
  for(const t of textMeshes(A.T.map(t=>({p:[t.x,t.y,(t.z||0)+z],h:t.h,r:t.r,s:String(t.s),c:0x1000000|parseInt(String(on?'#1cad1c':(t.c||Ly.c)).slice(1),16),l:0,ha:t.ha,va:t.va})),S)){t.mesh.userData.id=o.id;G.add(t.mesh)}}
 G.matrixAutoUpdate=false;G.matrix.copy(r.annM||r.M||new THREE.Matrix4());return G}
const hidSet=o=>{try{return new Set(JSON.parse(o.p.hidden||'[]'))}catch{return new Set()}};
const DXFR=new Map();
function dispose(o){const gs=new Set(),ms=new Set(),ts=new Set();o.traverse(x=>{if(x.geometry&&!gs.has(x.geometry)){gs.add(x.geometry);x.geometry.dispose()}for(const m of (Array.isArray(x.material)?x.material:x.material?[x.material]:[])){if(ms.has(m))continue;ms.add(m);if(m.map&&!m.userData?.shared&&!ts.has(m.map)){ts.add(m.map);m.map.dispose()}m.dispose()}if(x.isInstancedMesh&&typeof x.dispose==='function')x.dispose()})}
const dispRGB=c=>{const v=C.colorRGB(c),l=C.lum(v);return !(l>=70)?[235,238,245]:v};
const rgb01=c=>new THREE.Color(...dispRGB(c).map(x=>x/255));
function dxfObj(blob,g){let c=DXFR.get(blob);if(c&&c.g===g)return c;if(c)dispose(c.G);
 const G=new THREE.Group(),by=new Map(),put=(li,o,np)=>{o.userData.li=li;o.frustumCulled=false;if(np)o.userData.nopick=1;if(!by.has(li))by.set(li,[]);by.get(li).push(o);G.add(o)};
 for(const b of g.lb){if(!b.pos.length)continue;const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(b.pos,3));{const l=new THREE.LineSegments(bg,new THREE.LineBasicMaterial({color:rgb01(b.c),transparent:true,opacity:1}));l.renderOrder=2;put(b.l,l)}}
 for(const b of g.fb){if(!b.pos.length)continue;const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(b.pos,3));put(b.l,new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:rgb01(b.c),side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})))}
 const HB=new Map();for(const h of g.hatches){const L=h.loops.slice().sort((a,b)=>Math.abs(C.sarea(b))-Math.abs(C.sarea(a)));let sh;try{sh=C.shapesFrom(L,C.nest(L),-1)}catch{continue}
  const k=h.l+'|'+h.c+'|'+(h.solid?1:0);if(!HB.has(k))HB.set(k,{l:h.l,c:h.c,solid:h.solid,p:[]});const P=HB.get(k).p;
  for(const s2 of sh){let t;try{t=THREE.ShapeUtils.triangulateShape(s2.outer.map(q=>new THREE.Vector2(q[0],q[1])),s2.holes.map(x=>x.map(q=>new THREE.Vector2(q[0],q[1]))))}catch{continue}const fl=[s2.outer,...s2.holes].flat();for(const tr of t)for(const k2 of tr){const q=fl[k2];if(q)P.push(q[0],q[1],h.z)}}}
 for(const b of HB.values()){if(!b.p.length)continue;const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));put(b.l,new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:rgb01(b.c),transparent:true,opacity:b.solid?.45:.14,side:THREE.DoubleSide,depthWrite:false})),true);G.children[G.children.length-1].renderOrder=1}
 for(const t of textMeshes(g.texts)){t.mesh.renderOrder=3;put(t.l,t.mesh,true)}
 c={g,G,by};DXFR.set(blob,c);return c}
function textMeshes(texts,S0){const out=[];if(!texts.length)return out;const S=S0||2048,FP=28,H=36,CAP=20,atl=[],map=new Map();let cv,cx,x=0,y=0,full=false;
 const newA=()=>{cv=document.createElement('canvas');cv.width=cv.height=S;cx=cv.getContext('2d');cx.font=`${FP}px Inter, Arial, sans-serif`;cx.fillStyle='#fff';const tex=new THREE.CanvasTexture(cv);tex.anisotropy=4;
  atl.push({cv,mat:new THREE.MeshBasicMaterial({map:tex,transparent:true,vertexColors:true,depthWrite:false,side:THREE.DoubleSide,alphaTest:.04}),grp:new Map()});x=0;y=0};newA();
 const glyph=s=>{let r=map.get(s);if(r!==undefined)return r;const w=Math.min(S-4,Math.ceil(cx.measureText(s).width)+4);if(x+w>S){x=0;y+=H}if(y+H>S){if(atl.length>=6){full=true;map.set(s,null);return null}newA()}
  cx.fillText(s,x+2,y+H-9);r={a:atl.length-1,u0:x/S,u1:(x+w)/S,v1:1-y/S,v0:1-(y+H)/S,ar:w/H};map.set(s,r);x+=w;return r};
 for(const t of texts){const lines=t.s.split('\n'),n=lines.length,h=t.h,lh=1.6*h,bh=h*H/CAP,bo=h*9/CAP;const b0=t.va===2?-h:t.va===1?((n-1)*lh+h)/2-h:(n-1)*lh;
  const co=Math.cos(t.r),si=Math.sin(t.r),col=dispRGB(t.c);
  lines.forEach((ln,i)=>{if(!ln.trim())return;const g2=glyph(ln.slice(0,300));if(!g2)return;const w=bh*g2.ar,by=b0-i*lh-bo,bx=t.ha===1?-w/2:t.ha===2?-w:0;
   const A=atl[g2.a];const k=t.l;if(!A.grp.has(k))A.grp.set(k,{p:[],u:[],c:[]});const G2=A.grp.get(k);
   const cs=[[bx,by,g2.u0,g2.v0],[bx+w,by,g2.u1,g2.v0],[bx+w,by+bh,g2.u1,g2.v1],[bx,by,g2.u0,g2.v0],[bx+w,by+bh,g2.u1,g2.v1],[bx,by+bh,g2.u0,g2.v1]];
   for(const [lx,ly,u,v] of cs){G2.p.push(t.p[0]+lx*co-ly*si,t.p[1]+lx*si+ly*co,t.p[2]);G2.u.push(u,v);G2.c.push(col[0]/255,col[1]/255,col[2]/255)}})}
 for(const A of atl){A.mat.map.needsUpdate=true;for(const [l,G2] of A.grp){const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(G2.p,3));bg.setAttribute('uv',new THREE.Float32BufferAttribute(G2.u,2));bg.setAttribute('color',new THREE.Float32BufferAttribute(G2.c,3));
  const m=new THREE.Mesh(bg,A.mat);out.push({l,mesh:m})}A.mat.userData.shared=false}
 if(full)say('Algunos textos no se dibujaron: demasiados textos distintos');return out}
function sceneBox(){const b=new THREE.Box3();group.updateMatrixWorld(true);for(const c of group.children){const r=c.userData.bbr;if(r){b.union(new THREE.Box3(new THREE.Vector3(r[0],r[1],r[2]),new THREE.Vector3(r[3],r[4],r[5])).applyMatrix4(c.matrixWorld))}else b.expandByObject(c)}return b}
function clipFit(){const d=camera.position.distanceTo(controls.target);if(!(d>0))return;const n=Math.max(d/3000,1e-5),f=d*400+SCN*4;if(Math.abs(camera.near-n)>n*0.2||Math.abs(camera.far-f)>f*0.2){camera.near=n;camera.far=f;camera.updateProjectionMatrix()}}
function setMode(two){if(!THREE||two===is2D)return;is2D=two;const t=controls.target.clone(),d=camera.position.distanceTo(t);
 controls.enableRotate=!two;controls.screenSpacePanning=true;controls.mouseButtons=two?{LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN}:{LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN};
 controls.touches=two?{ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_PAN}:{ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};
 const dir=two?new THREE.Vector3(0,-1e-6,1):(SAVED3||new THREE.Vector3(1,-1,.8)).clone();if(two)SAVED3=camera.position.clone().sub(t).normalize();
 camera.position.copy(t).addScaledVector(dir.normalize(),d);controls.update();$('bMode').textContent=two?'Vista 3D':'Vista 2D';setPaper(two&&PAPERPREF);
 say(two?'Vista 2D: arrastrá para desplazarte, rueda o pellizco para el zoom, + y − para acercar de a poco':'Vista 3D: arrastrá para girar, clic derecho o dos dedos para desplazarte')}
let SAVED3=null,PAPER=false,PAPERPREF=false;
function applyPaper(){for(const c of DXFR.values())c.G.traverse(x=>{const m=x.material;if(!m)return;if(!m.userData.orig)m.userData.orig={c:m.color.clone(),o:m.opacity};
  if(PAPER){m.color.set(x.isLineSegments?0x111111:m.map?0x111111:m.transparent?0x555555:0x333333);if(m.transparent&&!m.map)m.opacity=Math.min(m.userData.orig.o,.35)}else{m.color.copy(m.userData.orig.c);m.opacity=m.userData.orig.o}})}
function setPaper(on){PAPER=on;cv.classList.toggle('paper',on);$('bPaper').classList.toggle('on',on);if(grid){grid.visible=!on;axes.visible=!on}applyPaper()}
function animTo(o){ANIM={t0:performance.now(),dur:o.dur||450,t1:controls.target.clone(),t2:o.target||controls.target.clone(),p1:camera.position.clone(),p2:o.pos||camera.position.clone()}}
function stepAnim(){const A=ANIM;const t=Math.min(1,(performance.now()-A.t0)/A.dur),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;controls.target.lerpVectors(A.t1,A.t2,e);camera.position.lerpVectors(A.p1,A.p2,e);if(t>=1)ANIM=null}
function zoomStep(f){if(!THREE)return;const t=controls.target,v=camera.position.clone().sub(t),nd=v.length()/f;if(nd<controls.minDistance||nd>controls.maxDistance)return;animTo({pos:t.clone().add(v.multiplyScalar(1/f)),dur:180})}
function flyTo(pt,size){size=Math.max(size,1e-3);const dir=camera.position.clone().sub(controls.target).normalize(),d=size/(2*Math.tan(camera.fov*D2R/2));animTo({target:pt.clone(),pos:pt.clone().addScaledVector(dir,d),dur:700})}
function setSide(hide){document.body.classList.toggle('noside',hide);$('bSide').textContent=hide?'Mostrar panel':'Ocultar panel';try{localStorage.setItem('webcad.noside',hide?'1':'')}catch(_){}
 if(document.body.classList.contains('focus'))return;say(hide?'Panel oculto: Tab o la pestaña › del borde lo vuelven a mostrar':'Panel visible')}
function setFocus(on){const B=document.body;B.classList.toggle('focus',on);B.classList.remove('show-top','show-side');$('bFull').textContent=on?'Salir':'Pantalla completa';
 try{if(on&&document.documentElement.requestFullscreen&&!document.fullscreenElement)document.documentElement.requestFullscreen().catch(()=>{});else if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch{}
 if(on)say('Pantalla completa: acercá el mouse arriba para ver la barra, o al borde derecho para ver el panel. F o Esc para salir.')}
let fT=null;document.addEventListener('mousemove',e=>{const B=document.body;if(!B.classList.contains('focus'))return;
 const onTop=e.clientY<40||e.target.closest('.top,.tb'),onSide=e.clientX>innerWidth-24||e.target.closest('.side');
 if(onTop)B.classList.add('show-top');if(onSide)B.classList.add('show-side');clearTimeout(fT);fT=setTimeout(()=>{if(!onTop)B.classList.remove('show-top');if(!onSide&&!document.activeElement?.closest?.('.side'))B.classList.remove('show-side')},onTop||onSide?1200:350)});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('focus'))setFocus(false)});
function view(k){if(!THREE)return;if(k==='grid'){grid.visible=!grid.visible;axes.visible=grid.visible;return}
 if(k==='mode')return setMode(!is2D);if(k==='paper'){PAPERPREF=!PAPER;return setPaper(!PAPER)}if(k==='full')return setFocus(!document.body.classList.contains('focus'));if(k==='selm')return selCycle();if(k==='pp')return ppToggle();if(k==='gz')return gzToggle();if(k==='side')return setSide(!document.body.classList.contains('noside'));if(k==='zin')return zoomStep(1.3);if(k==='zout')return zoomStep(1/1.3);if(k==='search')return openSearch();
 if(['iso','front','right'].includes(k)&&is2D)setMode(false);
 const b=sceneBox();const c=b.isEmpty()?new THREE.Vector3():b.getCenter(new THREE.Vector3()),sz=b.isEmpty()?new THREE.Vector3(100,100,100):b.getSize(new THREE.Vector3()),s2=Math.max(sz.x,sz.y,sz.z,1e-3);
 const gs=Math.pow(10,Math.ceil(Math.log10(s2*2)));grid.scale.setScalar(gs/400);axes.scale.setScalar(Math.max(s2*.25,1)/30);SCN=s2;controls.maxDistance=s2*20;controls.minDistance=s2*1e-6;
 let dir={iso:[1,-1,.8],front:[0,-1,0],top:[0,-1e-6,1],right:[1,0,0]}[k]||camera.position.clone().sub(controls.target).normalize().toArray();if(is2D)dir=[0,-1e-6,1];
 const d=s2/(2*Math.tan(camera.fov*D2R/2))*(is2D?1.1:1.35)+(is2D?0:s2/2);const v=new THREE.Vector3(...dir).normalize();camera.position.copy(c).addScaledVector(v,d);controls.target.copy(c);ANIM=null;clipFit();controls.update()}
