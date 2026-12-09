/* ======= Sketch sobre una cara (como «Sketch on face» de SolidWorks y Fusion 360) =======
   Con el modo activo, la cara bajo el mouse se ilumina; un clic crea un Sketch apoyado en esa cara
   (origen en el centro de la cara, normal hacia afuera) y abre el editor. Después, Pad lo levanta desde la cara.
   En una cara curva (el costado de un cilindro) usa el plano tangente en el punto tocado. Esc sale. */
let SKF=null;
function skfStart(){if(SKF)return;if(DRAW)drawFinish(false);if(XF)xfEnd(false);if(PP)ppStop();if(GZ)gzStop();if(ED)edStop();if(SHM)shStop();SKF={hov:null};canvas.style.cursor='crosshair';
 if(is2D)say('Sketch sobre cara: pasá a la vista 3D y tocá la cara de una pieza');else say('Sketch sobre cara: tocá la cara de una pieza donde querés dibujar · Esc para salir')}
function skfStop(){if(!SKF)return;SKF=null;ppHL(null);canvas.style.cursor=''}
// plano de la cara tocada: centro de la cara plana que contiene el punto, o el punto mismo en una cara curva
function skfPlane(H){const r=RT[H.id],n=H.n,L=Math.hypot(...n)||1,u=n.map(v=>v/L),c=u[0]*H.p[0]+u[1]*H.p[1]+u[2]*H.p[2];let o=H.p.slice(),flat=false;
 const K=r&&r.polys&&snap3Cands(r.polys);if(K){const b=C.bbox(r.polys),tol=Math.max(1e-3,Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])*1e-4);
  for(const f of K.f){const fl=Math.hypot(...f.n)||1,fn=f.n.map(v=>v/fl);if(fn[0]*u[0]+fn[1]*u[1]+fn[2]*u[2]<.9999)continue;if(Math.abs(fn[0]*f.c[0]+fn[1]*f.c[1]+fn[2]*f.c[2]-c)>tol)continue;o=f.c.slice();flat=true;break}}
 return {o,n:u,flat}}
function skfMake(id,o,n,flat){const host=byId(id),F=C.faceFrame(o,n),nm=uniq('Sketch');const sk=add('Sketch',Object.assign({plane:'XY',prof:'draw',geo:JSON.stringify(C.skNew())},F),nm);
 say(`Sketch apoyado en ${flat?'la cara':'el plano tangente'} de ${host?host.label:'la pieza'} · dibujá y después Pad para levantarlo`);return sk}
function skfPick(e){const H=ppHit(e);if(!H||H.line)return null;return H}
canvas.addEventListener('pointermove',e=>{if(!SKF)return;const H=skfPick(e);SKF.hov=H;ppHL(H)},true);
canvas.addEventListener('pointerdown',e=>{if(!SKF||e.button!==0)return;const H=skfPick(e);if(!H){say('Tocá la cara de una pieza (no un plano ni una línea)');return}
 e.preventDefault();e.stopPropagation();const P=skfPlane(H);skfStop();const sk=skfMake(H.id,P.o,P.n,P.flat);if(sk)openSketch(byId(sk.id))},true);
window.addEventListener('keydown',e=>{if(SKF&&e.key==='Escape'){skfStop();say('Sketch sobre cara cancelado')}});
Object.assign(App,{_ref3d:{pick:(x,y,z)=>{const r=pickPt({clientX:x,clientY:y},{z});return r&&{p:r.p,z:r.z==null?null:r.z,snap:r.snap}},bbox:id=>RT[id]&&RT[id].polys?C.bbox(RT[id].polys):null,volumen:id=>RT[id]&&RT[id].polys?C.volume(RT[id].polys):null,error:id=>RT[id]&&RT[id].error||null,refs:id=>RT[id]&&RT[id].polys?C.snapCands(RT[id].polys):null},
 _skf:{editor:()=>$('ske').classList.contains('on'),salirEditor:()=>{if(SK.o)skClose(false)},plano:skfPlane,crear:(id,o,n)=>{const sk=skfMake(id,o,n,true);return sk&&sk.id},activo:()=>!!SKF,abrir:skfStart,cerrar:skfStop,
 // atajo para pruebas: un Sketch en la cara de la pieza `id` cuya normal se parece a n
 enCara:(id,n)=>{const r=RT[id],K=r&&r.polys&&C.snapCands(r.polys);if(!K)return null;const L=Math.hypot(...n)||1,u=n.map(v=>v/L);let best=null;for(const f of K.f){const fl=Math.hypot(...f.n)||1,d=(f.n[0]*u[0]+f.n[1]*u[1]+f.n[2]*u[2])/fl;if(!best||d>best.d)best={d,f}}if(!best||best.d<.99)return null;const sk=skfMake(id,best.f.c,best.f.n.map(v=>v/(Math.hypot(...best.f.n)||1)),true);return sk&&sk.id}}});
