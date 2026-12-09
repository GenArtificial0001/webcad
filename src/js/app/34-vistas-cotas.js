/* ======= Vistas y cortes desde el 3D, cotas angulares y de radio/diámetro =======
   Vistas: crea frente, planta y lateral (sistema ISO E: la planta debajo del frente y la lateral izquierda a su derecha)
   al costado del modelo, como objetos paramétricos: si la pieza cambia, las vistas se rehacen.
   Corte: una vista de frente cortada por el medio, con la cara del corte rayada.
   Cota angular: tres clics (vértice, un punto de cada lado). Radio / Diámetro: tocar un arco o un círculo. */
let DA=null;
function viewSrc(){const s=selOf('solid');return s.length===1?s[0]:null}
function viewSpot(base){const ids=base?[base.id]:doc.objects.filter(o=>o.vis&&kindOf(o)==='solid').map(o=>o.id);let b=null;for(const id of ids){const r=RT[id];if(!r||!r.polys||!r.polys.length)continue;const q=C.bbox(r.polys);b=b?[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.min(b[2],q[2]),Math.max(b[3],q[3]),Math.max(b[4],q[4]),Math.max(b[5],q[5])]:q}return b}
function viewsMake(){const s=viewSrc(),b=viewSpot(s);if(!b)return say('No hay piezas visibles para sacar vistas');const W=b[3]-b[0],D=b[4]-b[1],H=b[5]-b[2],gap=Math.max(W,D,H)*.35,x0=b[3]+gap*1.5,y0=b[1],h=viewTxt(b);const ids=[];
 mut(()=>{const base=s?s.id:'';for(const [v,x,y] of [['frente',x0,y0],['planta',x0,y0-D-gap],['izquierda',x0+W+gap,y0]]){const o=add('View',{base,vista:v,px:+fmtN(x),py:+fmtN(y),h,layer:CURLAY},VIEW_NAME[v]+(s?' · '+s.label:''));ids.push(o.id)}sel=ids.slice()});
 const bad=ids.filter(id=>RT[id]&&RT[id].error);if(bad.length)say('No se pudo: '+RT[bad[0]].error);else say(`Vistas de ${s?s.label:'todas las piezas visibles'}: frente, planta y lateral, al costado del modelo · se rehacen si la pieza cambia`);return ids}
function viewTxt(b){const m=Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2]),v=m/30,p=Math.pow(10,Math.floor(Math.log10(v||1)));return Math.max(p,Math.round(v/p)*p)}
function sectionMake(){const s=viewSrc(),b=viewSpot(s);if(!b)return say('No hay piezas visibles para cortar');const W=b[3]-b[0],D=b[4]-b[1],H=b[5]-b[2],gap=Math.max(W,D,H)*.35,x0=b[3]+gap*1.5+(W+gap)*2,h=viewTxt(b);let o;
 mut(()=>{o=add('View',{base:s?s.id:'',vista:'frente',corte:true,cpos:0,px:+fmtN(x0),py:+fmtN(b[1]),h,layer:CURLAY},'Corte'+(s?' · '+s.label:''));sel=[o.id]});const r=RT[o.id];
 if(r&&r.error)say('No se pudo cortar: '+r.error);else say('Corte por el medio, visto de frente, con la cara cortada rayada · el plano se mueve en Propiedades');return o.id}
// ---- cotas ----
function daStart(kind){if(DRAW)drawFinish(false);if(XF)xfEnd(false);if(E2)e2Stop();htStop();biStop();if(!is2D)setMode(true);DA={kind,pts:[]};canvas.style.cursor='crosshair';
 say(kind==='ang'?'Cota angular: tocá el vértice':kind==='dia'?'Cota de diámetro: tocá un círculo o un arco':'Cota de radio: tocá un arco o un círculo')}
function daStop(){if(!DA)return;DA=null;canvas.style.cursor=''}
function daClick(e){const D=DA;if(D.kind==='ang'){const r=pickPt(e,{no3d:true});if(!r)return;D.pts.push(r.p);
  if(D.pts.length<3)return say(D.pts.length===1?'Tocá un punto del primer lado':'Tocá un punto del segundo lado');const [c,a,b]=D.pts;daStop();let o;
  mut(()=>{o=add('DimAng',{cx:+fmtN(c[0]),cy:+fmtN(c[1]),x1:+fmtN(a[0]),y1:+fmtN(a[1]),x2:+fmtN(b[0]),y2:+fmtN(b[1]),h:dimH()})});const r2=RT[o.id];return say(r2&&r2.error?'No se pudo: '+r2.error:`Cota angular de ${fmt(r2.deg,0)}°`)}
 const H=e2Pick(e);if(!H||!H.o)return say('Tocá un arco o un círculo');const bu=(H.W.B||[])[H.q.k];if(!bu)return say('Ese tramo es recto: tocá un arco o un círculo');
 const A=C.bulgeArc(H.W.P[H.q.k],H.W.P[(H.q.k+1)%H.W.P.length],bu),ang=Math.atan2(H.x[1]-A.c[1],H.x[0]-A.c[0])*180/Math.PI;let o;
 mut(()=>{o=add('DimRad',{lin:H.o.id,k:H.q.k,diam:D.kind==='dia',ang:+ang.toFixed(1),h:dimH()})});say(`${D.kind==='dia'?'Diámetro':'Radio'} acotado · tocá otro o Esc`);return o.id}
function dimH(){const d=doc.objects.filter(o=>o.type==='Dim').pop();return d?+d.p.h||250:250}
canvas.addEventListener('pointerdown',e=>{if(!DA||e.button!==0)return;e.preventDefault();e.stopPropagation();daClick(e)},true);
window.addEventListener('keydown',e=>{if(e.key!=='Escape'||!DA)return;const tg=e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]');if(tg)return;e.preventDefault();daStop();say('Listo')},true);
Object.assign(App,{_vc:{lineas:id=>RT[id]&&RT[id].ann?RT[id].ann.L.map(l=>({p:[l.p[0],l.p[1],l.p[3],l.p[4]],lt:l.lt||null,c:l.c||null})):[],grados:id=>RT[id]&&RT[id].deg!=null?+RT[id].deg.toFixed(6):null,textos:id=>RT[id]&&RT[id].ann?RT[id].ann.T.map(t=>t.s):[]},_vistas:{crear:viewsMake,corte:sectionMake},_cota:{abrir:daStart,cerrar:daStop,estado:()=>DA&&{kind:DA.kind,n:DA.pts.length}}});
