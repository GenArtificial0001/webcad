// Prueba de humo de la interfaz de WebCAD: corre el programa completo con un navegador simulado
// y three.js simulado, ejecuta los comandos principales y falla si aparece cualquier error de código.
// Uso: node tests/smoke.test.cjs
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','dist','index.html'),'utf8');
const core=html.split('<script id="core">')[1].split('</script>')[0];
let mod=html.split('<script type="module">')[1].split('</script>')[0];
mod="'use strict';"+mod.replace("try{THREE=await import('three');({OrbitControls}=await import('three/addons/controls/OrbitControls.js'))}","try{THREE=globalThis.__THREE;OrbitControls=globalThis.__THREE.OrbitControls}");
const H={},NUM=+(process.env.STUB_NUM||1);
function mk(name,init){const store=Object.assign({},init||{});const f=function(){};return new Proxy(f,{
 get(t,k){if(k in store)return store[k];if(k===Symbol.iterator)return function*(){};if(k===Symbol.toPrimitive)return()=>NUM;if(k==='then'||k==='toJSON')return undefined;
  if(['isMesh','isLine','isLineSegments','isOrthographicCamera','isPoints','isGroup'].includes(k))return false;
  if(k==='addEventListener')return (ty,fn)=>{(H[name+':'+ty]=H[name+':'+ty]||[]).push(fn)};
  if(k==='getBoundingClientRect')return()=>({width:800,height:600,left:0,top:0});if(k==='clientWidth')return 800;if(k==='clientHeight')return 600;
  if(k==='value')return '';if(k==='textContent'||k==='innerHTML')return '';if(k==='dataset')return store.dataset=(store.dataset||{});
  const v=mk(name+'.'+String(k));store[k]=v;return v},
 set(t,k,v){store[k]=v;return true},apply(){return mk(name+'()')},construct(){return mk('new '+name)}})}
const els={};const el=id=>els[id]||(els[id]=mk('#'+id));
globalThis.__THREE=mk('THREE');
const raf=[];
// navigator: existe en el navegador y en Node 22+, no en Node 20; se fija igual para todas las versiones
Object.defineProperty(globalThis,'navigator',{value:{userAgent:'node',deviceMemory:8,hardwareConcurrency:4,platform:'test'},configurable:true,writable:true});
Object.assign(globalThis,{window:globalThis,devicePixelRatio:1,innerWidth:1280,innerHeight:800,matchMedia:()=>({matches:true}),location:{protocol:'file:'},
 document:mk('document',{getElementById:el,querySelector:s=>el(s),querySelectorAll:()=>[],createElement:t=>mk('<'+t+'>'),body:mk('body')}),
 localStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},requestAnimationFrame:f=>raf.push(f),
 ResizeObserver:class{constructor(f){this.f=f}observe(){}},MutationObserver:class{observe(){}}});
globalThis.addEventListener=(ty,fn)=>{(H['window:'+ty]=H['window:'+ty]||[]).push(fn)};
new Function(core)();
const errors=[];
const run=async(label,fn)=>{try{await fn()}catch(e){errors.push(label+': '+(e&&e.stack||e))}};
const frames=n=>{for(let i=0;i<n;i++){const q=raf.splice(0);for(const f of q){try{f(performance.now())}catch(e){errors.push('frame: '+e.stack)}}}};
(async()=>{
 await run('arranque',()=>new (Object.getPrototypeOf(async function(){}).constructor)(mod)());
 frames(3);
 const fire=(key,ev)=>{for(const f of H[key]||[])f(ev)};
 const tb=k=>({target:{closest:()=>({dataset:{a:k,v:k}})},shiftKey:false,ctrlKey:false,metaKey:false,preventDefault(){}});
 const acts=['box','cyl','sph','cone','torus','sketch','pad','pocket','rev','groove','fuse','cut','common','array','polar','mirror','params','wall','measure','measure','mclear','search','bom','undo','redo','sample','skedit','lib','edxf','stl','grid','cols','wall','open2','equip','textp','zone','linep','rectp','linep','to3d','xmove','xcopy','xrot','xscale','xbox','xbox','xpaste','xclip','selbox','selfence','selfence','selmulti','selmulti','selall','selinv','selnone','lock','unlockall','photo3d','ellip','organic','label3d','dimc','layers','ai','del','new','sample'];
 for(const c of ['archivo','planta','modelado','ops','herr','editar','planta']){await run('menú '+c,()=>{const ce=el('cat-'+c);ce.dataset.cat=c;fire('#tb:click',{target:{closest:s=>s==='[data-cat]'?ce:null}});fire('#tb:click',{target:{closest:s=>s==='[data-cat]'?ce:null}});fire('#tb:mouseover',{target:{closest:s=>s==='[data-cat]'?ce:null}});fire('#tb:mouseleave',{})});frames(1)}
 for(const a of acts){await run('acción '+a,()=>fire('#tb:click',tb(a)));frames(2)}
 for(const v of ['full','full','mode','zin','zout','paper','paper','fit','iso','front','top','right','grid','grid','mode','search']){await run('vista '+v,()=>fire('.vb:click',{target:{closest:()=>({dataset:{v}})}}));frames(30)}
 for(const k of ['+','-','2','3','p','v','f','escape','m','escape','d','escape','c','escape','g','escape','e','escape','t','escape','ArrowUp','Tab','Tab','s','s','s','b','/']){await run('tecla '+k,()=>fire('document:keydown',{key:k,target:{closest:()=>null},preventDefault(){},stopImmediatePropagation(){}}));frames(2)}
 await run('búsqueda',async()=>{el('q').value='bloque';fire('#q:input',{});await new Promise(r=>setTimeout(r,250));fire('#q:keydown',{key:'Enter',preventDefault(){}});fire('#qr:click',{target:{closest:s=>s==='.qrw'?{dataset:{i:'0'}}:null}});frames(40)});
 await run('etiqueta',()=>{fire('#qr:click',{target:{closest:s=>s==='[data-tag]'?{dataset:{tag:'0'}}:null}})});
 await run('elementos del plano',()=>{const ev={clientX:400,clientY:300,offsetX:400,offsetY:300,buttons:0,pointerType:'mouse',shiftKey:false,ctrlKey:false,metaKey:false};fire('#c:pointermove',ev);fire('#c:pointerdown',ev);fire('#c:pointerup',ev);frames(3)});
 await run('biblioteca',()=>{const o=globalThis.App.get('DXF');if(!o)throw new Error('sin DXF de ejemplo');globalThis.App.select('DXF');globalThis.App.diagnostico('DXF');const n0=globalThis.App.biblioteca().length;globalThis.App.agregarABiblioteca('DXF',0);if(globalThis.App.biblioteca().length!==n0+1)throw new Error('no se agregó a la biblioteca');globalThis.App.insertarDeBiblioteca(n0);frames(2);if(!globalThis.App.list().some(x=>/Lib/.test(x)&&!/ERROR/.test(x)))throw new Error('no se insertó el elemento de biblioteca: '+globalThis.App.list().join(' | '))});
 await run('asistente IA (plan de ejemplo)',()=>{const plan={explicacion:'prueba',comandos:[
  {accion:'capa',nombre:'X-PRUEBA',color:'#ff0000',tipo_linea:'trazos'},
  {accion:'crear',ref:'ejes',tipo:'Grid',etiqueta:'Ejes nave',props:{sx:'6000*8',sy:'8000*3',dims:true}},
  {accion:'crear',ref:'col',tipo:'Columns',props:{grid:'@ejes',w:400,d:400,h:6000,skip:'A1'}},
  {accion:'crear',ref:'m1',tipo:'Wall',etiqueta:'Muro perimetral',props:{pts:'0,0; 48000,0; 48000,24000; 0,24000',closed:true,t:200,h:6000}},
  {accion:'crear',ref:'p1',tipo:'Opening',props:{base:'@m1',wall:'@m1',kind:'porton',at:10000,width:4000,height:4500}},
  {accion:'crear',ref:'p2',tipo:'Opening',props:{base:'@p1',wall:'@m1',kind:'puerta',at:30000,width:900,height:2100}},
  {accion:'crear',tipo:'Opening',props:{base:'@p2',wall:'@m1',kind:'ventana',at:47500,width:1500,height:1200,sill:1000}},
  {accion:'crear',tipo:'Equipo',props:{name:'Prensa 1',w:3000,d:2000,h:2500,px:6000,py:4000}},
  {accion:'crear',tipo:'Zona',props:{name:'Producción',pts:'0,0; 30000,0; 30000,24000; 0,24000'}},
  {accion:'crear',tipo:'Dim',props:{x1:0,y1:0,x2:48000,y2:0,off:-4000}},
  {accion:'crear',tipo:'Texto',props:{s:'NAVE 1',x:24000,y:12000,h:800}},
  {accion:'crear',tipo:'Linea',props:{pts:'0,12000; 48000,12000'}},
  {accion:'crear',tipo:'Inventado',props:{}}]};
  const r=globalThis.App.aplicarIA(plan);frames(3);
  if(r.made.length!==11)throw new Error('se esperaban 11 objetos, hubo '+r.made.length);
  const errs=r.warn.filter(w=>!/Inventado/.test(w));
  if(errs.length!==1||!/ventana|Abertura|no entra/i.test(errs[0]))throw new Error('avisos inesperados: '+r.warn.join(' | '));
  if(!/Grid/.test(globalThis.App.promptIA('nave')))throw new Error('el pedido a la IA no describe los tipos')});
 await run('dibujo con el mouse',()=>{const A=globalThis.App,eq=(a,b,m)=>{if(a!==b)throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))};
  // línea: punto inicial, largo, relativo y polar
  if(!A.dibujar('linea'))throw new Error('no arrancó la herramienta Línea');A.punto(0,0);A.entrada('6000');A.entrada('@0,4000');A.entrada('3000<180');
  if(A.entrada('cualquier cosa'))throw new Error('aceptó una entrada inválida');let id=A.terminar();const L=A.get(id);
  eq(L.type,'Linea','tipo');eq(L.p.pts,'0,0; 6000,0; 6000,4000; 3000,4000','puntos de la línea');eq(L.p.closed,false,'cerrada');eq(L.p.layer,'0','capa por defecto continua');
  // contorno cerrado con coordenadas absolutas (#) y C
  A.dibujar('linea');A.entrada('100,100');A.entrada('#900,100');A.entrada('#900,700');A.entrada('c');const Z=A.get(A.list().slice(-1)[0].split(' ')[0]);
  eq(Z.p.pts,'100,100; 900,100; 900,700','contorno');eq(Z.p.closed,true,'contorno cerrado');
  // rectángulo: esquina y ancho,alto (el segundo punto lo cierra solo)
  A.dibujar('rect');A.punto(1000,1000);A.entrada('5000,-2000');const R=A.get(A.list().slice(-1)[0].split(' ')[0]);
  eq(R.p.pts,'1000,-1000; 6000,-1000; 6000,1000; 1000,1000','rectángulo');eq(R.p.closed,true,'rectángulo cerrado');
  // cancelar no crea nada; una línea de un solo punto tampoco
  const n0=A.list().length;A.dibujar('linea');A.punto(0,0);A.cancelar();A.dibujar('linea');A.punto(5,5);eq(A.terminar(),null,'línea de un punto');eq(A.list().length,n0,'objetos tras cancelar');
  // referencias: extremo, punto medio, intersección y perpendicular
  const segs=[[0,0,1000,0,true],[700,-500,700,500,true]],ref=(x,y,last)=>{const r=A._referencia(x,y,30,segs,[],last);return r&&r.t+':'+r.p.map(v=>Math.round(v)).join(',')};
  eq(ref(990,8),'end:1000,0','extremo');eq(ref(505,10),'mid:500,0','punto medio');eq(ref(710,-12),'int:700,0','intersección');eq(ref(800,9,[800,300]),'per:800,0','perpendicular');eq(ref(300,200),null,'lejos de todo');
  // convertir en 3D: muro sobre la línea abierta y volumen sobre el rectángulo (aquí three.js es simulado: se prueba el vínculo y el trazado, no el volumen)
  const rt=A._rt,J=JSON.stringify,ok=id=>{const r=rt(id);if(!r||r.error)throw new Error('error en '+id+': '+(r&&r.error))};
  const [w]=A.convertir3D(L.id,{k:'wall',t:200,h:3000,align:'left'});ok(w);const W=A.get(w);eq(W.type,'Wall','tipo muro');eq(W.p.lin,L.id,'muro unido a la línea');eq(W.p.t,200,'espesor');eq(W.p.h,3000,'altura');eq(W.p.align,'left','lado');eq(A.get(L.id).vis,false,'línea oculta');
  eq(J(rt(w).wall.pts),J([[0,0],[6000,0],[6000,4000],[3000,4000]]),'trazado del muro');eq(rt(w).wall.closed,false,'muro abierto');
  const [v]=A.convertir3D([R.id],{k:'vol',h:500,hide:false});ok(v);eq(A.get(v).type,'Volumen','tipo volumen');eq(A.get(v).p.lin,R.id,'volumen unido');eq(A.get(R.id).vis,true,'línea visible si se pide');
  // asociativo: al cambiar la línea, el 3D se actualiza
  A.set(L.id,'pts','0,0; 8000,0');ok(w);eq(J(rt(w).wall.pts),J([[0,0],[8000,0]]),'muro tras editar la línea');
  A.set(R.id,'pts','0,0; 10000,0; 10000,3000; 0,3000; 0,0');ok(v);
  // una línea de 2 puntos no sirve para volumen; si la línea queda con 2 puntos el volumen avisa el error
  eq(A.convertir3D(L.id,{k:'vol'}).length,0,'volumen con 2 puntos');A.set(R.id,'pts','0,0; 100,0');if(!rt(v).error)throw new Error('el volumen no avisó el contorno inválido');A.undo();ok(v);
  frames(2)});
 await run('transformar',()=>{const A=globalThis.App,J=JSON.stringify,eq=(a,b,m)=>{if(J(a)!==J(b))throw new Error(m+': se esperaba '+J(b)+' y hubo '+J(a))},P=id=>A.get(id).p;
  // función pura: p → b + s·R(a)·(p − b) + d
  eq(A._xf.xfPt(A._xf.xfOf([10,10],90,2,[5,0]),[11,10]).map(Math.round),[15,12],'transformación del plano');
  // un sólido con ubicación propia: mover, girar y escalar
  const b=A.add('Box',{length:1000,width:500,height:300,px:1000,py:0});
  A.transformar(b,{op:'move',d:[500,200]});eq([P(b).px,P(b).py],[1500,200],'mover cubo');
  A.transformar(b,{op:'rotate',base:[0,0],angle:90});eq([P(b).px,P(b).py,P(b).rz],[-200,1500,90],'girar cubo');
  A.transformar(b,{op:'scale',base:[0,0],factor:2});eq([P(b).px,P(b).py,P(b).length,P(b).width,P(b).height],[-400,3000,2000,1000,600],'escalar cubo');
  // muro unido a una línea: se mueve la línea y el muro la sigue (su ubicación no cambia)
  const l=A.add('Linea',{pts:'0,0; 4000,0'}),[w]=A.convertir3D(l,{k:'wall',h:3000});
  A.transformar(w,{op:'move',d:[1000,0]});eq(P(l).pts,'1000,0; 5000,0','la línea del muro se movió');eq(P(w).px,0,'el muro no se corre de su línea');
  // copiar el muro copia también su línea y deja la copia unida a la línea nueva
  let n0=A.list().length;const c=A.transformar(w,{op:'copy',d:[0,3000]});eq(A.list().length,n0+2,'copia del muro y su línea');const w2=A.get(c.ids[0]);
  eq(w2.type,'Wall','tipo de la copia');if(w2.p.lin===l)throw new Error('la copia quedó unida a la línea original');eq(P(w2.p.lin).pts,'1000,3000; 5000,3000','línea de la copia');eq(P(l).pts,'1000,0; 5000,0','el original no cambió');
  A.transformar(w,{op:'scale',base:[1000,0],factor:2});eq([P(w).t,P(w).h,P(l).pts],[400,6000,'1000,0; 9000,0'],'escalar muro');
  // texto, cota y ejes
  const t=A.add('Texto',{s:'A',x:100,y:0,rot:0});A.transformar(t,{op:'rotate',base:[0,0],angle:90});eq([P(t).x,P(t).y,P(t).rot],[0,100,90],'girar texto');
  const d=A.add('Dim',{x1:0,y1:0,x2:1000,y2:0,off:500,h:250});A.transformar(d,{op:'scale',base:[0,0],factor:3});eq([P(d).x2,P(d).off,P(d).h],[3000,1500,750],'escalar cota');
  const g=A.add('Grid',{sx:'6000*4',sy:'8000, 7000'});A.transformar(g,{op:'scale',factor:.5});eq([P(g).sx,P(g).sy,P(g).bub],['3000*4','4000, 3500',450],'escalar ejes');
  // simetría y matriz acompañan
  const m=A.add('Mirror',{src:b,plane:'YZ',off:1000});A.transformar(m,{op:'rotate',base:[0,0],angle:90});eq([P(m).plane,P(m).off],['XZ',1000],'simetría girada 90°');
  const ar=A.add('Array',{src:b,count:2,dx:100,dy:0});A.transformar(ar,{op:'rotate',base:[0,0],angle:90});eq([P(ar).dx,P(ar).dy],[0,100],'paso de la matriz girado');
  // una fórmula no se pisa y queda el aviso
  const f=A.add('Box',{length:'=500*2',width:10});const rf=A.transformar(f,{op:'scale',factor:2});eq([P(f).length,P(f).width],['=500*2',20],'fórmula intacta');if(!rf.avisos.length)throw new Error('faltó el aviso de la fórmula');
  // comandos con punto base y medidas por teclado
  A._sel(t);if(!A.comando('mover'))throw new Error('no arrancó Mover');A.punto(0,0);A.entrada('@500,0');eq([P(t).x,P(t).y],[500,100],'Mover con @dx,dy');
  A._sel(t);A.comando('girar');A.punto(500,100);A.entrada('-90');eq(P(t).rot,0,'Girar escribiendo el ángulo');
  A._sel(t);A.comando('escalar');A.punto(500,100);A.entrada('200%');eq(P(t).h,700,'Escalar con porcentaje');
  n0=A.list().length;A._sel(t);A.comando('copiar');A.punto(0,0);A.entrada('@1000,0');A.entrada('@2000,0');A.terminar();eq(A.list().length,n0+2,'dos copias seguidas');
  const cp=A.list().slice(-2).map(x=>x.split(' ')[0]),xs=cp.map(id=>P(id).x);eq(xs,[1500,2500],'copias medidas desde el mismo punto base');
  n0=A.list().length;A._sel(t);A.copiarSel();if(!A.pegar())throw new Error('no arrancó Pegar');A.entrada('#5000,5000');eq(A.list().length,n0+1,'Ctrl+C / Ctrl+V');
  const mine=new Set([b,l,w,w2.id,w2.p.lin,t,d,g,m,ar,f,...cp]),bad=A.list().filter(x=>x.includes('ERROR')&&mine.has(x.split(' ')[0]));if(bad.length)throw new Error('objetos con error: '+bad.join(' | '));
  frames(2)});
 await run('seleccionar y bloquear',()=>{const A=globalThis.App,J=JSON.stringify,eq=(a,b,m)=>{if(J(a)!==J(b))throw new Error(m+': se esperaba '+J(b)+' y hubo '+J(a))},T=A._sel2;
  // recuadro de izquierda a derecha (todo adentro), de derecha a izquierda (lo toca) y por línea (lo cruza), sobre segmentos en pantalla
  const S=[0,0,10,0, 10,0,10,10];eq(T.selTest(S,'win',[-1,-1,11,11]),true,'adentro entero');eq(T.selTest(S,'win',[5,-1,20,20]),false,'a medias no entra en ventana');
  eq(T.selTest(S,'cross',[5,-1,20,1]),true,'a medias sí toca');eq(T.selTest(S,'cross',[20,20,30,30]),false,'lejos no toca');
  eq(T.selTest(S,'cross',[2,-3,4,3]),true,'el recuadro cruza el segmento sin contener puntas');
  eq(T.selTest(S,'fence',null,[5,-5,5,5]),true,'la línea cruza');eq(T.selTest(S,'fence',null,[20,-5,20,5]),false,'la línea no cruza');
  eq(T.segQuad([-5,5,15,5],[[0,0],[10,0],[10,10],[0,10]]),true,'segmento que atraviesa el contorno');eq(T.inQuad([5,5],[[0,0],[10,0],[10,10],[0,10]]),true,'punto adentro');
  // bloquear un objeto: no se transforma ni se borra; desbloquear lo libera
  const b=A.add('Box',{length:100,width:100,height:100,px:0,py:0});A.bloquear(b,true);eq(A.bloqueado(b),true,'bloqueado');
  const r=A.transformar(b,{op:'move',d:[500,0]});eq(A.get(b).p.px,0,'no se movió');if(!r.avisos.some(x=>/bloquead/.test(x)))throw new Error('faltó el aviso de bloqueo');
  if(A.todo().includes(b))throw new Error('Ctrl+A tomó un objeto bloqueado');
  A.bloquear(b,false);A.transformar(b,{op:'move',d:[500,0]});eq(A.get(b).p.px,500,'se movió al desbloquear');if(!A.todo().includes(b))throw new Error('Ctrl+A no tomó el objeto desbloqueado');
  // bloquear una capa bloquea lo que está en ella
  const t=A.add('Texto',{s:'X',x:0,y:0,layer:'TEXTOS'});eq(A.bloqueado(t),false,'texto libre');A.bloquearCapa('TEXTOS',true);eq(A.bloqueado(t),true,'bloqueado por su capa');if(A.todo().includes(t))throw new Error('Ctrl+A tomó un objeto de capa bloqueada');A.bloquearCapa('TEXTOS',false);eq(A.bloqueado(t),false,'capa desbloqueada');
  frames(2)});
 await run('de foto a 3D',()=>{const A=globalThis.App,F=A.fotoA3D,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))};
  const pr=F.prompt('Termo de acero','alto total 300 mm');for(const k of ['plane="XZ"','axis="v"','alto total 300 mm','Termo de acero','"comandos"','Revolution','Boolean','"zonas"','"articulaciones"','"textos"','Organico','Rotulo','COLOR Y TERMINACIÓN','"capsula"','"t":"mano"','MediaPipe'])if(!pr.includes(k))throw new Error('al pedido le falta: '+k);
  // un plan como el que devolvería Claude: cuerpo de revolución, tapa, manija con agujero
  const plan={explicacion:'Termo',medidas:'90 × 90 × 300 mm',comandos:[
   {accion:'crear',ref:'perfil',tipo:'Sketch',etiqueta:'Perfil del cuerpo',props:{plane:'XZ',prof:'pts',pts:'0,0; 45,0; 45,250; 35,270; 0,270'}},
   {accion:'crear',ref:'cuerpo',tipo:'Revolution',etiqueta:'Cuerpo',props:{sketch:'@perfil',axis:'v',angle:360,color:'#9aa4ad',mat:'inox'}},
   {accion:'crear',ref:'tapa',tipo:'Cylinder',etiqueta:'Tapa',props:{radius:36,height:30,pz:270,color:'#222222'}},
   {accion:'crear',ref:'boton',tipo:'Ellipsoid',etiqueta:'Botón',props:{a:12,b:12,c:6,pz:300,color:'#d02020'}},
   {accion:'crear',ref:'manija',tipo:'Box',etiqueta:'Manija',props:{length:20,width:12,height:120,px:45,py:-6,pz:80}},
   {accion:'crear',ref:'hueco',tipo:'Box',etiqueta:'Hueco',props:{length:10,width:14,height:90,px:50,py:-7,pz:95}},
   {accion:'crear',ref:'asa',tipo:'Boolean',etiqueta:'Asa',props:{op:'cut',a:'@manija',b:'@hueco'}}]};
  const made=F.aplicar(plan);eq(made.length,7,'piezas creadas');const L=A.list(),bad=L.filter(x=>made.slice(0,6).includes(x.split(' ')[0])&&x.includes('ERROR'));// el corte se verifica en el núcleo: aquí three.js es simulado
  if(bad.length)throw new Error('piezas con error: '+bad.join(' | '));
  eq(A.get(made[1]).p.sketch,made[0],'la revolución usa su perfil');eq(A.get(made[5]).vis,false,'la herramienta del corte queda oculta');eq(A.get(made[1]).p.mat,'inox','material');
  // corregir comparando reemplaza el modelo anterior
  const n0=A.list().length,made2=F.reemplazar({comandos:[{accion:'crear',ref:'c',tipo:'Cylinder',etiqueta:'Cuerpo',props:{radius:45,height:300}}]});
  eq(made2.length,1,'modelo corregido');eq(A.list().length,n0-7+1,'el modelo anterior se reemplazó');eq(F.piezas(),made2,'piezas actuales');
  // respuestas al estilo de ChatGPT o Gemini: bloque de código, texto alrededor, coma de más, tipos en español, props como "properties", referencias sin @
  const P=A._ia.parse('Acá tenés el modelo:\n```json\n{"comandos":[{"accion":"create","ref":"base","type":"cilindro","properties":{"radius":"30","height":"80","color":"#ffffff"}},{"tipo":"Esfera","ref":"bola","props":{"radius":15,"pz":80}},{"accion":"crear","tipo":"Booleana","props":{"op":"fuse","a":"base","b":"@bola"}},],}\n```\nEspero que sirva.');
  // JSON exportado desde ChatGPT como Markdown con saltos duros y sangría HTML.
  const copied="{\\\n&#x20;  \"objeto\": {\\\n&#x20;    \"nombre\": \"Perro blanco y marrón\"\\\n&#x20;  },\\\n&#x20;  \"comandos\": [\\\n&#x20;    {\\\n&#x20;      \"accion\": \"crear\",\\\n&#x20;      \"tipo\": \"Organico\",\\\n&#x20;      \"props\": {\\\n&#x20;        \"elems\": [\\\n&#x20;          {\\\n&#x20;            \"t\": \"capsula\",\\\n&#x20;            \"a\": [\\\n&#x20;              0,\\\n&#x20;              0,\\\n&#x20;              0\\\n&#x20;            ],\\\n&#x20;            \"b\": [\\\n&#x20;              1,\\\n&#x20;              2,\\\n&#x20;              3\\\n&#x20;            ],\\\n&#x20;            \"r\": [\\\n&#x20;              1,\\\n&#x20;              2\\\n&#x20;            ]\\\n&#x20;          }\\\n&#x20;        ],\\\n&#x20;        \"color\": \"#eeeae0\",\\\n&#x20;        \"res\": 100\\\n&#x20;      }\\\n&#x20;    },\\\n&#x20;    {\\\n&#x20;      \"accion\": \"crear\",\\\n&#x20;      \"tipo\": \"Ellipsoid\",\\\n&#x20;      \"etiqueta\": \"Ojo\",\\\n&#x20;      \"props\": {\\\n&#x20;        \"a\": 7,\\\n&#x20;        \"b\": 17,\\\n&#x20;        \"c\": 5.5\\\n&#x20;      }\\\n&#x20;    }\\\n&#x20;  ]\\\n}";
  eq(A._ia.parse(copied),{"objeto":{"nombre":"Perro blanco y marrón"},"comandos":[{"accion":"crear","tipo":"Organico","props":{"elems":[{"t":"capsula","a":[0,0,0],"b":[1,2,3],"r":[1,2]}],"color":"#eeeae0","res":100}},{"accion":"crear","tipo":"Ellipsoid","etiqueta":"Ojo","props":{"a":7,"b":17,"c":5.5}}]},'importar JSON pegado desde ChatGPT sin perder datos');
  const nested={comandos:[{accion:'crear',tipo:'Organico',props:{elems:JSON.stringify([{t:'capsula',a:[0,0,0],b:[0,0,20],r:[2,2]}])}}]};
  const doubled=JSON.stringify(nested,null,2).replace(/\\/g,'\\\\').split('\n').map((line,i)=>i?'&#x20;'+line:line).join('\\\n');
  eq(A._ia.parse(doubled),nested,'Markdown con doble escape en elems');
  eq(A._ia.parse(JSON.stringify(JSON.stringify(nested))),nested,'JSON doblemente codificado');
  const schema=A._ia.schema();eq(schema.properties.schema_version.const,1,'contrato v1');
  if(!schema.properties.comandos.items.oneOf.some(x=>x.properties.tipo?.const==='Organico'&&x.properties.props.properties.elems.type==='array'))throw new Error('contrato sin esqueleto');
  let wrong=false;try{A._ia.validate({objeto:{nombre:'Foto'},comandos:[{tipo:'Box',props:{inventada:1}}]})}catch{wrong=true}eq(wrong,true,'validación de foto sin modo');
  const canonical={schema_version:1,modo:'planta',comandos:[{accion:'crear',tipo:'Box',ref:'caja',props:{length:10}}]};
  A._ia.expand(canonical);
  let strictError=false;try{A._ia.expand({...canonical,comandos:[{accion:'crear',tipo:'Box',ref:'caja',props:{length:'10'}}]})}catch{strictError=true}eq(strictError,true,'contrato v1 rechaza tipo incorrecto');
  eq(A._ia.canInspect({objeto:{nombre:'Foto'},comandos:[{tipo:'Box',props:{}}]}),true,'inspección de foto sin modo');
  const project=(categoria,representacion)=>({nombre:'Prueba',categoria,representacion,origen:'texto',unidades:'mm'});
  for(const categoria of A._ia.schemaV2().properties.proyecto.properties.categoria.enum){const p={schema_version:2,proyecto:project(categoria,'3D'),comandos:[{accion:'crear',ref:'b',tipo:'Box',props:{length:10}}]};A._ia.expand(p);eq(A._ia.is3D(p),true,'categoría 3D '+categoria);}
  const industrial={schema_version:2,proyecto:project('industrial','2D'),comandos:[{accion:'crear',ref:'l',tipo:'Linea',props:{pts:'0,0; 10,10'}}]};
  A._ia.expand(industrial);eq(A._ia.is3D(industrial),false,'industrial 2D');eq(A._ia.is3D({...industrial,proyecto:project('industrial','mixta')}),true,'industrial mixto');
  const photoV2={schema_version:2,proyecto:{...project('organico','3D'),origen:'fotografia'},objeto:{nombre:'Persona'},comandos:[{accion:'crear',ref:'p',tipo:'Box',props:{length:10}}]};
  eq(A._ia.canInspect(photoV2),true,'foto v2 inspeccionable');A._ia.expand(photoV2);
  for(const bad of [{...industrial,proyecto:project('planta','2D')},{...industrial,modo:'modelo3d'},{...industrial,proyecto:{...industrial.proyecto,unidades:'cm'}}]){let rejected=false;try{A._ia.expand(bad)}catch{rejected=true}eq(rejected,true,'contrato v2 inválido rechazado');}
  const g=A._ia.geometrySummary([{nombre:'A',limites:[0,0,0,10,10,10]},{nombre:'B',limites:[5,5,5,15,15,15]}],[0,0,0,15,15,15],{alto:30});
  eq(g.totalSolapamientosAABB,1,'candidatos AABB');eq(g.desviaciones.length,1,'medidas declaradas vs reales');
  // Caso exacto informado: 68 comandos, dos matrices orgánicas pesadas.
  const jar=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','frasco-entrenuts.json'),'utf8'));
  eq(jar.comandos.length,68,'fixture completo');
  A._ia.validate(jar);const cost=A._ia.preflight(jar);eq(cost.ok,false,'modelo complejo detectado antes de construir');
  eq(cost.risks.map(x=>x.ref),['distribucion_cristales_01','distribucion_cristales_02'],'matrices que disparan protección');
  const beforeJar=A.list().length,rawJar=JSON.stringify(jar);
  eq(F.aplicar(jar).length,0,'importación excesiva no crea piezas');eq(A.list().length,beforeJar,'proyecto preservado');eq(JSON.stringify(jar),rawJar,'JSON y detalle intactos');
  eq(A._ia.preflight({comandos:[{tipo:'Cylinder',ref:'rib',props:{}},{tipo:'Polar',props:{src:'@rib',count:96}}]}).ok,true,'estrías simples permitidas');
  const rawJson="{\"comandos\":[],\"texto\":\"Conservar &#x20; y literal ,} y URL https://example.com/a\"}";eq(A._ia.parse(rawJson),{"comandos":[],"texto":"Conservar &#x20; y literal ,} y URL https://example.com/a"},'no modificar entidades ni comas dentro de cadenas válidas');
  eq(A._ia.parse('{"comandos":[], "texto":"literal ,}", /* comentario */}').texto,'literal ,}','limpieza solo fuera de cadenas');
  const m3=F.aplicar(P);eq(m3.length,3,'respuesta de otra IA aplicada');eq(A.get(m3[0]).type,'Cylinder','tipo en español');eq(A.get(m3[0]).p.radius,30,'número escrito como texto');eq(A.get(m3[2]).p.a,m3[0],'referencia sin @');eq(A.get(m3[2]).p.b,m3[1],'referencia con @');
  // plantilla completa: zonas → capas con el nombre del objeto, esqueleto orgánico como lista, rótulo en la capa de textos
  const mano={objeto:{nombre:'Mano'},zonas:[{zona:'Palma',color:'#d9a38a'},{zona:'Uñas',color:'#f0d6cc'}],textos:[{texto:'WEBCAD'}],comandos:[
   {accion:'crear',ref:'piel',tipo:'Organico',zona:'Palma',etiqueta:'Piel de la mano',props:{elems:[{t:'caja',c:[0,0,50],s:[80,22,84],r:12},{t:'capsula',a:[-26,0,100],b:[-28,0,170],r:[9,7]}],suave:5,res:40,color:'#d9a38a',acab:'satin'}},
   {accion:'crear',tipo:'Ellipsoid',zona:'Uñas',etiqueta:'Uña del índice',props:{a:6,b:2,c:7,px:-28,py:-6,pz:165,color:'#f0d6cc',acab:'brillo'}},
   {accion:'crear',tipo:'Rotulo',etiqueta:'Marca',props:{texto:'WEBCAD',h:6,py:-12,pz:40}}]};
  const mm=F.aplicar(mano);eq(mm.length,3,'mano aplicada');eq(A.get(mm[0]).p.layer,'Mano · Palma','zona → capa');eq(A.get(mm[1]).p.layer,'Mano · Uñas','capa de uñas');eq(A.get(mm[2]).p.layer,'Mano · Textos','rótulo en la capa de textos');
  eq(typeof A.get(mm[0]).p.elems,'string','el esqueleto queda como texto editable');eq(JSON.parse(A.get(mm[0]).p.elems).length,2,'esqueleto completo');eq(A.get(mm[0]).p.acab,'satin','terminación');
  // la mano desde 21 puntos: un solo Organico; "Nuevo pedido" (y Nuevo documento) olvidan las fotos y los textos anteriores
  const P21=[[0,0,0],[-22,-6,18],[-45,-12,45],[-64,-15,70],[-80,-16,92],[-26,0,95],[-32,-2,137],[-36,-3,162],[-39,-3,182],[-6,0,100],[-7,-2,146],[-8,-3,174],[-8,-3,196],[14,0,97],[19,-2,140],[22,-3,166],[25,-3,186],[32,0,88],[42,-2,121],[47,-3,141],[51,-3,158]];
  const mh=F.aplicar({objeto:{nombre:'Mano'},comandos:[{accion:'crear',tipo:'Organico',zona:'Piel',props:{elems:[{t:'mano',p:P21}],suave:6,res:40,color:'#d9a38a'}}]});eq(mh.length,1,'mano por puntos');
  A._ia.reset();eq(F.piezas().length,0,'nuevo pedido vacía el estado');
  // El motor expande modelos semánticos a geometría nativa y conserva dimensiones, colores y posición.
  const assets={modo:'modelo3d',comandos:[{accion:'modelo',modelo:'vaca',zona:'Vaca',props:{px:1800,altura:1500,rz:90}},{accion:'modelo',modelo:'arbol_frondoso',zona:'Árbol',props:{}},{accion:'modelo',modelo:'sombra',props:{largo:6500,ancho:6000}}]};
  const expanded=A._ia.expand(assets).comandos;
  if(expanded.length<30)throw new Error('faltan detalles de la escena');
  eq(expanded[0].tipo,'Organico','cuerpo orgánico');eq(expanded[0].props.px,1800,'ubicación');
  eq(expanded[0].props.rz,90,'rotación');eq(expanded.filter(c=>c.etiqueta.includes('Pezuña')).length,8,'pezuñas hendidas');
  if(!expanded.some(c=>c.etiqueta.includes('Tronco y ramificación'))||expanded.filter(c=>c.etiqueta.includes('Follaje')).length!==9)throw new Error('árbol sin ramas o follaje');
  let rejected=false;try{A._ia.expand({comandos:[{accion:'modelo',modelo:'inexistente'}]})}catch{rejected=true}eq(rejected,true,'modelo desconocido rechazado');
  const simple=A._ia.expand({comandos:[{accion:'modelo',modelo:'vaca',props:{altura:750,px:300}}]}).comandos;
  eq(simple[0].props.elems[0].r[0],382.5,'escala anatómica');eq(simple[0].props.px,300,'traslación independiente');
  const demo=A._ia.expand(A._ia.demo());eq(A._ia.validate(demo).length,0,'escena de demostración sin avisos estructurales');
  let invalid=false;try{A._ia.validate({modo:'modelo3d',comandos:[{accion:'crear',tipo:'Ellipsoid',props:{a:'no es una medida'}}]})}catch{invalid=true}eq(invalid,true,'medidas inválidas rechazadas');
  const sample=demo.comandos.filter(c=>c.etiqueta.includes('Cuerpo y cuatro patas')||c.etiqueta.includes('Tronco y ramificación')||c.etiqueta.includes('Follaje 1')).map(c=>({...c,props:{...c.props,res:24}}));
  const built=F.aplicar({modo:'modelo3d',comandos:sample});eq(built.length,3,'geometría de la escena generada');
  // El Matrix4 simulado del smoke no transforma coordenadas reales. Comprobamos el núcleo sin el mock.
  for(const c of sample){const polys=globalThis.Core.organic(c.props.elems,c.props.suave,c.props.res);if(!polys.length||!globalThis.Core.bbox(polys).every(Number.isFinite))throw new Error('núcleo orgánico vacío: '+c.etiqueta)}
  const before=A.list().length,inspection=A._ia.inspect({modo:'modelo3d',comandos:sample});eq(A.list().length,before,'inspección no muta el documento');if(!inspection.report||!Array.isArray(inspection.report.errores))throw new Error('falta informe');
  eq(A._ia.canInspect({modo:'modelo3d',comandos:[{accion:'borrar',id:'Box'}]}),false,'no se inspeccionan ediciones');
  // asistente de texto: decide entre plano de planta y modelo 3D; una vaca bajo un árbol es un modelo 3D
  const q=A._ia.prompt('una vaca bajo la sombra de un árbol');for(const k of ['"modo"','modelo3d','REGLAS 3D','ANIMALES','ÁRBOLES','ESCENAS','Organico','Wall'])if(!q.includes(k))throw new Error('al pedido de texto le falta: '+k);
  eq(A._ia.is3D({modo:'modelo3d'}),true,'modo 3D declarado');eq(A._ia.is3D({modo:'planta'}),false,'modo planta declarado');
  const vaca=F.aplicar({modo:'modelo3d',comandos:[{accion:'crear',ref:'cuerpo',tipo:'Organico',zona:'Vaca · Cuerpo',props:{elems:[{t:'elipsoide',c:[0,0,1050],r:[800,330,380]},{t:'capsula',a:[560,170,900],b:[580,180,70],r:[110,56]}],suave:55,res:32,color:'#f4f2ee'}},{accion:'crear',tipo:'Box',zona:'Suelo',props:{length:9000,width:7000,height:20,px:-4500,py:-3500,pz:-20,color:'#7fae55'}}]});
  eq(vaca.length,2,'escena creada');eq(A._ia.is3D({},vaca),true,'sin modo, solo sólidos: 3D');eq(A.get(vaca[0]).p.layer,'Vaca · Cuerpo','zona de la escena → capa');
  frames(2)});
 await run('modelos 3D de otros programas',async()=>{const A=globalThis.App,M=A._modelos,C=globalThis.Core,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))};
  const E={root:new globalThis.__THREE.Group(),polys:C.box(2,1,3),bb:[0,0,0,2,1,3],n:12,heavy:false,fmt:C.MODEL_FMT.glb,ext:'glb',file:'silla.glb',miss:new Set(),note:[],tex:2,mats:3,sel:new Map(),flat:new Map()};
  M.cache.set('gprueba',E);const id=A.add('Modelo',{blob:'gprueba',file:'silla.glb',info:M.info(E),unit:'1000',up:'y'},'Silla');frames(2);
  eq(M.estado(id),'ok','el modelo se construye');eq(M.info(E),'glTF binario (GLB) · 12 triángulos · 2 texturas · 3 materiales','resumen del contenido');
  A.select(id);frames(2);A.set(id,'look','color');A.set(id,'up','z');A.set(id,'piso',false);frames(2);eq(M.estado(id),'ok','con un solo color, Z arriba y sin centrar');
  A.add('Modelo',{blob:'gnoexiste',file:'x.glb'},'Perdido');frames(2);
  const F=(name,n=8)=>({name,size:n,arrayBuffer:async()=>new ArrayBuffer(n),text:async()=>''});
  await M.abrir([F('casa.skp')]);await M.abrir([F('textura.png')]);await M.abrir([F('auto.glb'),F('auto.bin'),F('pintura.jpg')]);await M.abrir([F('modelos.zip')]);
  if(M.archivos.size)throw new Error('quedaron archivos de un modelo que no se pudo abrir');await M.glb();frames(2);
  A.select(id);M.mallas([A.get(id)]);for(const [k] of M.formatos)await M.exportar(k);frames(2)});
 await run('unir, solidificar y pinzamientos',()=>{const A=globalThis.App,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))};
  const n0=A.list().length,u=A.add('Linea',{pts:'0,0; 0,1000; 2000,1000; 2000,0'},'U'),b=A.add('Linea',{pts:'2000,0; 0,0'},'Base'),v=A.add('Volumen',{lin:u,h:500},'Vol U');frames(2);
  eq(A._iman.touching([b]),[u],'la base toca a la U');A.select(b);A._iman.joinOffer([b]);
  const made=A.unir([u,b]);frames(2);eq(made.length,1,'quedó una sola línea');const L=A.get(made[0]);eq(L.p.closed,true,'cerrada');eq(L.p.pts,'0,0; 0,1000; 2000,1000; 2000,0','vértices del rectángulo');
  eq(A.get(u),undefined,'la U original ya no está');eq(A.get(v).p.lin,made[0],'el volumen que usaba la U ahora usa la línea unida');eq(A.list().length,n0+2,'objetos después de unir');
  A.undo();frames(2);if(!A.get(u)||!A.get(b))throw new Error('deshacer no recuperó las dos líneas');A.redo();frames(2);
  const p=A.solidificar(made,12);frames(2);eq(p.length,1,'placa creada');eq(A.get(p[0]).type,'Volumen','es un volumen');eq(A.get(p[0]).p.h,12,'espesor');eq(A.get(p[0]).p.lin,made[0],'unida a la línea');
  const ab=A.add('Linea',{pts:'0,0; 500,0; 500,400'},'Abierta');eq(A.solidificar([ab],10),[],'abierta no se solidifica');
  A.select(made[0]);frames(2);A._iman.grips();A._iman.magnet([made[0]],new Set([made[0]]),{b:[0,0],a:0,s:1,d:[5,5]});A._iman.joinAfter({ids:[made[0]]},null,false,[made[0]]);
  for(const k of ['joinl','solidify'])fire('#tb:click',tb(k));frames(2)});
 await run('empujar / tirar',()=>{const A=globalThis.App,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))};
  const bx=A.add('Box',{length:100,width:60,height:40,px:5000,py:5000},'Caja Q');frames(2);
  A.empujar(bx,'arriba',25);eq(A.get(bx).p.height,65,'caja más alta');A.undo();eq(A.get(bx).p.height,40,'deshacer en un paso');A.redo();
  A.empujar(bx,'x-',10);eq([A.get(bx).p.length,A.get(bx).p.px],[110,4990],'cara −X');
  const ln=A.add('Linea',{pts:'8000,0; 10000,0; 10000,1000; 8000,1000',closed:true},'Contorno Q');const vo=A.add('Volumen',{lin:ln,h:500},'Vol Q');frames(2);
  A.empujar(vo,'arriba',100);eq(A.get(vo).p.h,600,'volumen más alto');A.empujar(vo,'x+',300);eq(A.get(ln).p.pts,'8000,0; 10300,0; 10300,1000; 8000,1000','lado del volumen corrido');
  const c2=A.add('Linea',{pts:'12000,0; 13000,0; 13000,500; 12000,500',closed:true},'Para levantar');const v2=A.empujar(c2,'arriba',250);eq([A.get(v2).type,A.get(v2).p.h,A.get(v2).p.lin],['Volumen',250,c2],'contorno levantado');
  let err='';const bo=A.add('Sphere',{radius:5,px:-9000},'Bola Q');try{A.empujar(bo,'arriba',2)}catch(e){err=e.message}eq(A.get(bo).p.radius,7,'esfera: radio');
  A._sel([vo]);A.accion('pad');eq(A._pp.activo(),true,'Pad sobre un sólido sin sketch entra a Empujar / Tirar');A._pp.stop();eq(A._pp.activo(),false,'sale del modo');
  A.accion('pushpull');eq(A._pp.activo(),true,'el comando activa el modo');A.accion('pushpull');eq(A._pp.activo(),false,'y lo alterna');
  eq(A._pp.inside([[0,0],[10,0],[10,10],[0,10]],5,5),true,'adentro');eq(A._pp.inside([[0,0],[10,0],[10,10],[0,10]],15,5),false,'afuera');frames(2)});
 await run('plano liviano para el celular',async()=>{const A=globalThis.App,L=A._liviano,C=globalThis.Core,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))};
  L.forzarCelular(true);const n0=A.list().length;await A._modelos.abrir([{name:'enorme.dwg',size:50.7*1048576,slice:()=>{throw new Error('no debía leerse')},arrayBuffer:async()=>{throw new Error('no debía leerse')}}]);
  eq(L.ultimoAviso(),'enorme.dwg','en el celular avisa antes de convertir');eq(L.permiteIntentar(),false,'sin «Intentar igual» cuando fallaría seguro');eq(A.list().length,n0,'no agregó nada');
  const dxf='0\nSECTION\n2\nENTITIES\n0\nLINE\n8\n0\n10\n0\n20\n0\n30\n0\n11\n100\n21\n50\n31\n0\n0\nCIRCLE\n8\nMuros\n10\n50\n20\n50\n30\n0\n40\n20\n0\nENDSEC\n0\nEOF\n';
  const g=C.buildGeom(new TextEncoder().encode(dxf)),pk=C.packGeom({...g,wc:{file:'obra.dwg',scale:1,hidden:[]}});
  await L.abrir('obra.wcplano',pk);eq(A.list().length,n0+1,'el plano liviano se abre en el celular');const o=A.get(A.list()[A.list().length-1].split(' ')[0]);eq([o.type,o.p.file],['DXF','obra.dwg'],'como importación del plano original');
  await L.exportar();L.forzarCelular(false);eq(L.celular(),false,'vuelve a la detección real');frames(2)});
 await run('acerca de',()=>{const A=globalThis.App,h=A.acercaDe();for(const k of ['WebCAD','™','Futur@','LibreDWG','GPL-3.0','proyecto GNU','FreeCAD','arquitectura base modificada de FreeCAD, con mejoras','no incluye código de FreeCAD','three.js','OpenCASCADE','Autodesk',A.version()])if(!h.includes(k))throw new Error('Acerca de sin «'+k+'»');
  if(h.includes('®'))throw new Error('Acerca de no debe usar ® sin registro');A.accion('about');frames(2)});
 await run('mover en Z',()=>{const A=globalThis.App,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))};
  const bx=A.add('Box',{length:100,width:100,height:100,px:3000,py:3000,pz:0},'Caja Z');A.transformar(bx,{d:[0,0,500]});eq(A.get(bx).p.pz,500,'subir 500');A.undo();eq(A.get(bx).p.pz,0,'deshacer');A.redo();
  A.transformar(bx,{d:[10,20,-200]});eq([A.get(bx).p.px,A.get(bx).p.py,A.get(bx).p.pz],[3010,3020,300],'mover en 3D a la vez');
  const ln=A.add('Linea',{pts:'0,0; 100,0; 100,100; 0,100',closed:true,z:0},'Base Z'),vo=A.add('Volumen',{lin:ln,h:50},'Vol Z'),tx=A.add('Texto',{s:'Hola',x:0,y:0,z:0},'Txt Z');
  A.transformar(vo,{d:[0,0,250]});eq(A.get(ln).p.z,250,'el volumen sube con su línea');A.transformar(tx,{d:[0,0,40]});eq(A.get(tx).p.z,40,'el texto también tiene altura');
  A._sel([bx]);eq(A.comando('mover'),true,'Mover');A.punto([3010,3020]);A.entrada('@0,0,100');eq(A.get(bx).p.pz,400,'@dx,dy,dz');
  A._sel([bx]);A.comando('mover');eq(A._xf.z(),false,'sin punto base no entra al eje Z');A.punto([3010,3020]);eq(A._xf.z(),true,'tecla Z activa el eje Z');A.entrada('-150');eq(A.get(bx).p.pz,250,'en el eje Z un número es la altura');
  A._sel([bx]);A._xf.nudge(0,0,10);eq(A.get(bx).p.pz,260,'Re Pág empuja en Z');frames(2)});
 await run('girar en X e Y y manipulador',async()=>{const A=globalThis.App,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))};
  const bx=A.add('Box',{length:100,width:100,height:100,px:0,py:0,pz:0},'Caja eje');
  // las cuentas con matrices se verifican con three.js real en tests/navegador-manipulador.test.mjs; acá, que el giro en X cambie la pieza, se deshaga y no rompa
  const r0=A.transformar(bx,{op:'rotate',angle:90,axis:'x',base:[50,50],bz:50});eq(r0.ids,[bx],'gira sobre X');A.undo();eq(A.get(bx).p.rx,0,'deshacer');
  const ln=A.add('Linea',{pts:'0,0; 100,0; 100,100; 0,100',closed:true},'Contorno eje'),vo=A.add('Volumen',{lin:ln,h:20},'Placa eje');const pts0=A.get(ln).p.pts;
  const r=A.transformar(ln,{op:'rotate',angle:90,axis:'y',base:[0,0],bz:0});eq(A.get(ln).p.pts,pts0,'una línea sola no gira en Y');if(!r.avisos.some(w=>/solo gira alrededor del eje Z/.test(w)))throw new Error('falta el aviso de la línea');
  A.transformar(vo,{op:'rotate',angle:90,axis:'y',base:[50,50],bz:10});eq(A.get(ln).p.pts,pts0,'la placa gira en Y y su contorno queda igual');
  A._sel([bx]);A.comando('girar');eq(A._xf.eje('x'),'x','tecla X: eje X');eq(A._xf.eje('y'),'y','tecla Y: eje Y');eq(A._xf.eje('z'),'z','tecla Z: vuelve al eje vertical');A.terminar();
  A._sel([bx]);await A._gz.abrir('translate');A._gz.cerrar();frames(2)});
 await run('referencias 3D y sketch sobre cara',async()=>{const A=globalThis.App,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))};
  // la puntería con el mouse se verifica en Chrome real (tests/navegador-referencias-3d.test.mjs); acá, el modo, las referencias de una pieza, el Sketch en una cara y la línea con altura
  // (con el THREE de prueba las piezas no tienen malla; las referencias de una pieza real están en el núcleo y en Chrome)
  const bx=A.add('Box',{length:100,width:60,height:40,px:0,py:0,pz:0},'Caja ref');
  A.accion('skface');eq(A._skf.activo(),true,'el modo se activa');A.accion('skface');eq(A._skf.activo(),false,'el mismo comando lo apaga');
  A.accion('skface');A._skf.cerrar();eq(A._skf.activo(),false,'cerrar sale del modo');
  const sk=A._skf.crear(bx,[50,30,40],[0,0,1]),o=A.get(sk);eq([o.type,o.p.px,o.p.py,o.p.pz,o.p.rx,o.p.ry,o.p.prof,o.p.plane],['Sketch',50,30,40,0,0,'draw','XY'],'Sketch en la tapa');
  const s2=A.get(A._skf.crear(bx,[50,0,20],[0,-1,0])).p;eq([s2.px,s2.py,s2.pz,s2.rx],[50,0,20,90],'Sketch en la cara de adelante: parado');
  A.dibujar('line');A.punto(0,0,40);A.punto(100,0);A.terminar&&A.terminar();
  const l=A.list(),li=A.get(l[l.length-1].split(' ')[0]);eq([li.type,li.p.z],['Linea',40],'la línea toma la altura del primer punto');frames(2)});
 await run('redondeo, chaflán, vaciado y barrido',async()=>{const A=globalThis.App,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))};
  // los volúmenes se verifican en el núcleo y en Chrome real (tests/navegador-modelado-3d.test.mjs); acá, comandos, modos, tipos y deshacer
  const bx=A.add('Box',{length:100,width:60,height:40},'Caja red');A._sel([bx]);
  A.accion('fillet3d');eq(A._aristas.estado().kind,'fillet','Redondear abre el modo');eq(A._aristas.estado().id,bx,'toma la pieza seleccionada');A._aristas.radio(7);
  A.accion('chamfer3d');eq(A._aristas.estado().kind,'chamfer','Achaflanar cambia el modo');A.accion('chamfer3d');eq(A._aristas.estado(),null,'el mismo comando lo cierra');
  A.accion('fillet3d');A._aristas.cerrar();eq(A._aristas.estado(),null,'cancelar');
  A._sel([bx]);A.accion('shell3d');eq(A._vaciar.activo(),true,'Vaciar espera la cara');A.accion('shell3d');eq(A._vaciar.activo(),false,'y se cierra');
  for(const [T,pr] of [['Fillet3D',{base:bx,r:5,aristas:'50,0,40'}],['Chamfer3D',{base:bx,r:5,aristas:'50,0,40; 0,30,40'}],['Shell',{base:bx,t:4,abierta:'+z'}]]){const id=A.add(T,pr);eq(A.get(id).type,T,'tipo '+T);A.undo();eq(A.get(id)==null,true,'deshacer '+T)}
  A._sel([]);A.barrido();const n0=A.list().length;const sk=A.add('Sketch',{prof:'rect',a:10,b:10}),ln=A.add('Linea',{pts:'0,0; 100,0; 100,100'});A._sel([sk,ln]);A.barrido();eq(A.list().length,n0+3,'Barrido con Sketch + Línea');
  const sw=A.list()[A.list().length-1].split(' ')[0];eq([A.get(sw).type,A.get(sw).p.sketch,A.get(sw).p.path],['Sweep',sk,ln],'referencias del barrido');frames(2)});
 await run('dibujo 2D: círculo, arco, polígono, arcos en la polilínea y modificar',async()=>{const A=globalThis.App,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))},lastO=()=>{const l=A.list();return A.get(l[l.length-1].split(' ')[0])};
  A.dibujar('circle');A.punto(100,50);A.punto(130,50);let o=lastO();eq([o.type,o.p.pts,o.p.closed,o.p.arc],['Linea','130,50; 70,50',true,'1; 1'],'círculo de radio 30');
  A.dibujar('arc');A.punto(10,0);A.punto(0,10);A.punto(-10,0);o=lastO();eq([o.p.pts,o.p.arc],['10,0; -10,0','1'],'arco por tres puntos');
  A.dibujar('poly');A.entrada('8L');A.punto(0,0);A.punto(10,0);o=lastO();eq([o.p.pts.split(';').length,o.p.closed,o.p.arc||''],[8,true,''],'octógono');
  A.dibujar('line');A.punto(0,0);A.punto(100,0);eq(A.arcoTangente(),true,'A activa el arco tangente');A.punto(100,100);eq(A.arcoTangente(),false,'A otra vez vuelve a recto');A.punto(0,100);A.terminar();o=lastO();
  const b=o.p.arc.split(';').map(Number);eq([b.length,b[0],Math.abs(b[1]-1)<1e-9,b[2]],[3,0,true,0],'polilínea recto + media vuelta tangente + recto');
  A.dibujar('arc');A.punto(0,0);A.punto(5,0);A.punto(10,0);eq(A.list().length>0,true,'tres puntos alineados no crean arco');
  A.dibujar('ellipse');A.punto(0,0);A.punto(100,0);A.entrada('40');o=lastO();eq([o.p.closed,o.p.pts.split(';').length,o.p.arc.split(';').length],[true,16,16],'elipse: 16 arcos cerrados');
  eq(o.p.arc.split(';').every(b=>String(+b).replace(/^-?0\./,'').length>3),true,'las combas se guardan con precisión (no redondeadas a 0,1)');
  A.dibujar('ellipse');A.punto(0,0);A.punto(50,0);A.punto(0,50);o=lastO();eq([o.p.pts.split(';').length,o.p.arc],[2,'1; 1'],'elipse con ejes iguales = círculo');
  for(const op of ['offset','trim','extend','fillet','chamfer']){A._e2.abrir(op);eq(A._e2.estado().op,op,'modo '+op);A._e2.cerrar();eq(A._e2.estado(),null,'cierra '+op)}
  A.accion('offset2d');eq(A._e2.estado().op,'offset','Desfase desde el menú');A.accion('offset2d');eq(A._e2.estado(),null,'el mismo comando lo cierra');
  eq(A._e2.medida('fillet',250),250,'radio del empalme');frames(2)});
 await run('sombreado y bloques',async()=>{const A=globalThis.App,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))};
  // el dibujo y la posición de las copias se verifican en Chrome real (tests/navegador-sombreado-bloques.test.mjs)
  const out=A.add('Linea',{pts:'90000,0; 90100,0; 90100,100; 90000,100',closed:true}),hole=A.add('Linea',{pts:'90030,30; 90070,30; 90070,70; 90030,70',closed:true});frames(1);
  A.accion('hatch2d');eq(A._hatch.activo(),true,'Sombrear abre el modo');const h=A._hatch.en(90010,10);eq([A.get(h).type,A.get(h).p.lin,A.get(h).p.huecos],['Hatch',out,hole],'sombreado con su hueco');
  const h2=A._hatch.en(90050,50);eq(A.get(h2).p.lin,hole,'tocar adentro del hueco sombrea el hueco');A._hatch.cerrar();eq(A._hatch.activo(),false,'cierra');
  const n0=A.list().length;A._sel([out,hole,h]);const r=A._bloque.crear();eq([A.get(r.bloque).type,A.get(r.inserto).type,A.get(r.inserto).p.bloque],['Block','Insert',r.bloque],'Crear bloque deja la definición y una copia');
  eq([A.get(out).vis,A.get(hole).vis,A.get(h).vis],[false,false,false],'el contenido queda oculto');eq([A.get(r.bloque).p.bx,A.get(r.bloque).p.by],[90000,0],'punto base en la esquina');
  A._sel([r.inserto]);A._bloque.insertar();const c2=A._bloque.poner(95000,0);eq([A.get(c2).p.bloque,A.get(c2).p.px],[r.bloque,95000],'Insertar pone otra copia');A._bloque.cerrar();
  A._sel([c2]);A._bloque.editar();eq(A._bloque.editando(),r.bloque,'Editar bloque');eq(A.get(out).vis,true,'muestra el contenido');A._bloque.editar();eq([A._bloque.editando(),A.get(out).vis],[null,false],'terminar lo vuelve a ocultar');
  A.undo();A.undo();A.undo();A.undo();eq(A.get(r.bloque)==null&&A.get(out).vis===true,true,'deshacer: crear bloque en un paso');eq(A.list().length,n0,'quedan los objetos de antes');frames(2)});
 await run('vistas, cortes y cotas angulares y de radio',async()=>{const A=globalThis.App,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))},err=id=>(A.list().find(l=>l.startsWith(id+' '))||'').includes('ERROR');
  // las aristas visibles y ocultas se verifican en el núcleo y en Chrome real (tests/navegador-vistas-cotas.test.mjs)
  const da=A.add('DimAng',{cx:0,cy:0,x1:1000,y1:0,x2:0,y2:1000});eq([A.get(da).type,err(da)],['DimAng',false],'cota angular');
  const bad=A.add('DimAng',{cx:0,cy:0,x1:0,y1:0,x2:0,y2:1000});eq(err(bad),true,'cota angular con un punto en el vértice da error claro');
  const ci=A.add('Linea',{pts:'10,0; -10,0',closed:true,arc:'1; 1'}),dr=A.add('DimRad',{lin:ci,k:0,diam:true});eq([A.get(dr).type,err(dr)],['DimRad',false],'cota de diámetro de un círculo');
  const ln=A.add('Linea',{pts:'0,0; 100,0'}),dr2=A.add('DimRad',{lin:ln,k:0});eq(err(dr2),true,'cota de radio en un tramo recto da error');
  for(const [c,k] of [['dimang','ang'],['dimrad','rad'],['dimdia','dia']]){A.accion(c);eq(A._cota.estado().kind,k,'modo '+c);A.accion(c);eq(A._cota.estado(),null,'cierra '+c)}
  const v=A.add('View',{vista:'planta',px:0,py:0});eq(A.get(v).type,'View','tipo Vista');A.undo();eq(A.get(v)==null,true,'deshacer la vista');frames(2)});
 await run('láminas y PDF a escala',async()=>{const A=globalThis.App,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))},err=id=>(A.list().find(l=>l.startsWith(id+' '))||'').includes('ERROR');
  // el PDF (tamaño de página, escala real, textos) se verifica en el núcleo y en Chrome real (tests/navegador-laminas-pdf.test.mjs)
  eq(A._lamina.ajuste([0,0,20000,10000],'A3','h').n,75,'20 × 10 m entran en A3 a 1:75');eq(A._lamina.ajuste([0,0,3000,2000],'A4','h').n,20,'3 × 2 m en A4 a 1:20');eq(A._lamina.ajuste([0,0,3000,8000],'A3','v').n,25,'3 × 8 m en A3 vertical a 1:25');
  const sh=A.add('Sheet',{formato:'A2',escala:'100',titulo:'Planta'});eq([A.get(sh).type,err(sh)],['Sheet',false],'lámina A2 1:100');const bad=A.add('Sheet',{escala:'0'});eq(err(bad),true,'escala inválida da error');frames(2)});
 await run('corte en vivo',async()=>{const A=globalThis.App;
  // el recorte y la tapa de color se verifican en Chrome real con píxeles (tests/navegador-corte-vivo.test.mjs); acá, que el comando no rompa nada y se cierre
  const n0=A.list().length;A.accion('corte3d');A.accion('corte3d');A._corte.cerrar();if(A._corte.estado()!==null)throw new Error('el corte debería quedar apagado');if(A.list().length!==n0)throw new Error('el corte no debe crear objetos');frames(2)});
 await run('unidades y precisión',async()=>{const A=globalThis.App,eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(m+': se esperaba '+JSON.stringify(b)+' y hubo '+JSON.stringify(a))},lastO=()=>{const l=A.list();return A.get(l[l.length-1].split(' ')[0])};
  eq(A._unidades.estado(),{u:'mm',dec:0},'por defecto milímetros sin decimales');
  A.unidades('m');eq(A._unidades.estado(),{u:'m',dec:2},'metros con 2 decimales');eq(A._unidades.texto(2500),'2,5 m','2500 mm se muestran 2,5 m');eq(A._unidades.mm(2.5),2500,'2.5 escrito = 2500 mm');eq(A._unidades.mm(30,'cm'),300,'30cm = 300 mm');
  A.dibujar('line');A.entrada('#1,2');A.entrada('3');A.terminar();eq(lastO().p.pts,'1000,2000; 4000,2000','con metros, la línea escrita queda en mm');
  A.dibujar('line');A.entrada('#0,0');A.entrada('@50cm,0');A.terminar();eq(lastO().p.pts,'0,0; 500,0','una unidad pegada al número manda');
  A.unidades('in',3);eq(A._unidades.texto(25.4),'1 in','pulgadas');A.unidades('cm',1);eq(A._unidades.texto(1234),'123,4 cm','centímetros con 1 decimal');
  A.unidades('m');eq([A._unidades.prop('2,5',true),A._unidades.prop('2.5',true),A._unidades.prop('1.250,5',true),A._unidades.prop('30cm',true),A._unidades.prop('45',false)],[2500,2500,1250500,300,45],'números del panel en metros');
  eq(Number.isNaN(A._unidades.prop('30cm',false)),true,'una unidad en un campo que no es largo es inválida');
  eq([['Box','length'],['Box','rz'],['Sheet','px'],['Hatch','esc'],['Hatch','ang'],['Insert','esc'],['Pipe','dens']].map(([T,k])=>A._unidades.esLargo(T,k)),[true,false,true,true,false,false,false],'qué campos son largos');
  A.unidades('mm');eq(A._unidades.estado().u,'mm','vuelve a mm');A.accion('unidades');frames(2)});
 await run('versiones',async()=>{const A=globalThis.App;
  // IndexedDB y recargar la página se verifican en Chrome real (tests/navegador-versiones.test.mjs); acá, que sin IndexedDB nada se rompa
  const f1=A._versiones.firma();A.add('Box',{length:10});if(A._versiones.firma()===f1)throw new Error('la firma tiene que cambiar con el documento');
  let msg=null;try{await A._versiones.guardar('x')}catch(e){msg=e.message}if(typeof indexedDB==='undefined'&&!/IndexedDB/.test(msg||''))throw new Error('sin IndexedDB tiene que avisar: '+msg);
  await A._versiones.auto();A.accion('versiones');A.accion('verguardar');frames(2)});
 await run('consola',()=>{globalThis.App.add('Box',{length:'=Parametros.ancho'});globalThis.App.list()});frames(2);
 const log=String(el('log').textContent||'');if(/Error/.test(log))errors.push('consola de errores de WebCAD:\n'+log);
 if(errors.length){console.log('FALLAS:\n'+errors.join('\n---\n'));process.exit(1)}console.log('Interfaz: arranque, '+acts.length+' acciones, vistas y teclas sin errores');process.exit(0)})();
