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
 const acts=['box','cyl','sph','cone','torus','sketch','pad','pocket','rev','groove','fuse','cut','common','array','polar','mirror','params','wall','measure','measure','mclear','search','bom','undo','redo','sample','skedit','lib','edxf','stl','grid','cols','wall','open2','equip','textp','zone','linep','rectp','linep','to3d','dimc','layers','ai','del','new','sample'];
 for(const c of ['archivo','planta','modelado','ops','herr','editar','planta']){await run('menú '+c,()=>{const ce=el('cat-'+c);ce.dataset.cat=c;fire('#tb:click',{target:{closest:s=>s==='[data-cat]'?ce:null}});fire('#tb:click',{target:{closest:s=>s==='[data-cat]'?ce:null}});fire('#tb:mouseover',{target:{closest:s=>s==='[data-cat]'?ce:null}});fire('#tb:mouseleave',{})});frames(1)}
 for(const a of acts){await run('acción '+a,()=>fire('#tb:click',tb(a)));frames(2)}
 for(const v of ['full','full','mode','zin','zout','paper','paper','fit','iso','front','top','right','grid','grid','mode','search']){await run('vista '+v,()=>fire('.vb:click',{target:{closest:()=>({dataset:{v}})}}));frames(30)}
 for(const k of ['+','-','2','3','p','v','f','escape','m','escape','/']){await run('tecla '+k,()=>fire('document:keydown',{key:k,target:{closest:()=>null},preventDefault(){},stopImmediatePropagation(){}}));frames(2)}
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
 await run('consola',()=>{globalThis.App.add('Box',{length:'=Parametros.ancho'});globalThis.App.list()});frames(2);
 const log=String(el('log').textContent||'');if(/Error/.test(log))errors.push('consola de errores de WebCAD:\n'+log);
 if(errors.length){console.log('FALLAS:\n'+errors.join('\n---\n'));process.exit(1)}console.log('Interfaz: arranque, '+acts.length+' acciones, vistas y teclas sin errores');process.exit(0)})();
