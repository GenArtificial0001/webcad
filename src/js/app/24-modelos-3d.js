/* ======= Modelos 3D de otros programas =======
   GLB/glTF, FBX, OBJ (+MTL), COLLADA y KMZ (SketchUp), 3DS, 3MF, AMF, PLY, VRML, USDZ y Rhino 3DM, con sus colores y texturas.
   Se leen con los lectores oficiales de three.js, se muestran tal cual vienen y además se pasan a triángulos de WebCAD
   para medir, seleccionar, cortar con booleanas y exportar. Un .zip con el modelo y sus texturas se abre directo.
   SketchUp (.skp) es un formato cerrado: se explica cómo exportarlo. */
const MODELC=new Map(),MODELP=new Map(),MODELERR=new Map(),MODELF=new Map();
const MODEL_MAX=250000,MODEL_SAVE=8e6;
const MODEL_AUX=/\.(bin|mtl|png|jpe?g|webp|gif|bmp|tga|dds|ktx2?|tiff?|hdr|exr|basis|avif)$/i;
const MODEL_ORDER=['glb','gltf','fbx','dae','kmz','obj','3ds','3mf','amf','usdz','wrl','vrml','3dm','ply'];
const MODEL_UNITS=[['1','Milímetros'],['10','Centímetros'],['1000','Metros'],['25.4','Pulgadas'],['304.8','Pies']];
const CDN3=(()=>{try{const m=JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports['three/addons/'];if(typeof m==='string'&&m)return m}catch{}return 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/'})();
const extOf=n=>String(n).split('.').pop().toLowerCase();
const baseO=u=>{let b=String(u).split(/[?#]/)[0].split(/[\\/]/).pop();try{b=decodeURIComponent(b)}catch{}return b},baseN=u=>baseO(u).toLowerCase();
const unitName=u=>(MODEL_UNITS.find(x=>+x[0]===+u)||[0,u+' mm'])[1].toLowerCase();

TYPES.Modelo={l:'Modelo 3D importado',cat:'part',b:'M3',kind:'solid',P:[{k:'file',l:'Archivo',t:'ro',d:''},{k:'info',l:'Contenido',t:'ro',d:''},
 {k:'unit',l:'Unidades del archivo',t:'sel',o:MODEL_UNITS,d:'1'},{k:'up',l:'Eje vertical del archivo',t:'sel',o:[['y','Y (glTF, FBX, OBJ, SketchUp)'],['z','Z (CAD, 3DS, 3MF, Rhino)']],d:'y'},
 {k:'scale',l:'Escala',t:'num',d:1},{k:'piso',l:'Centrado y apoyado en el piso',t:'bool',d:true},{k:'look',l:'Aspecto',t:'sel',o:[['orig','Colores y texturas del archivo'],['color','Un solo color (el de abajo)']],d:'orig'},...PL,...MATP],
 build:p=>{const E=MODELC.get(p.blob);if(!E){modelLoad(p.blob);throw new Error(MODELERR.get(p.blob)||'Cargando el modelo 3D…')}
  const s=pos(p.scale,'Escala')*(+p.unit||1),b=C.upBox(E.bb,p.up),M=placeM(p).multiply(new THREE.Matrix4().makeScale(s,s,s));
  if(p.piso!==false)M.multiply(new THREE.Matrix4().makeTranslation(-(b[0]+b[3])/2,-(b[1]+b[4])/2,-b[2]));
  if(p.up==='y')M.multiply(new THREE.Matrix4().makeRotationX(Math.PI/2));
  const key=M.elements.join(',');if(!E.last||E.last.key!==key)E.last={key,polys:C.xform(E.polys,M.elements)};// sin cambios de ubicación no se recalculan los triángulos
  return {polys:E.last.polys,model:E,M}}};
XLEN.Modelo=['scale'];

/* ----- lectura ----- */
function modelFiles(blob){if(MODELF.has(blob))return MODELF.get(blob);const t=doc.blobs[blob];
 if(t==null)throw new Error('el archivo era grande y no quedó guardado en el navegador. Volvé a abrirlo con Archivo → Abrir');
 const d=JSON.parse(t.slice(t.indexOf(':')+1)),files=new Map();for(const [n,b] of Object.entries(d.files||{}))files.set(n,b64d(b));
 const F={main:d.main,files};MODELF.set(blob,F);return F}
function modelLoad(blob){if(MODELP.has(blob))return MODELP.get(blob);
 const pr=(async()=>{try{const E=await modelParse(modelFiles(blob));MODELC.set(blob,E);MODELERR.delete(blob);return E}
  catch(e){MODELERR.set(blob,'No se pudo leer el modelo 3D: '+modelErr(e));throw e}
  finally{if(doc.objects.some(o=>o.type==='Modelo'&&o.p.blob===blob))setTimeout(recompute,0)}})();
 MODELP.set(blob,pr);pr.catch(()=>{});return pr}
function modelErr(e){const m=String(e&&e.message||e);return /dynamically imported|import|Failed to fetch|NetworkError|module specifier|Cannot find (package|module)/i.test(m)?'no se pudo descargar el lector desde cdn.jsdelivr.net (sin conexión o la red lo bloquea)':m}
let ENV=null,ENVP=null;
function modelEnv(){if(ENVP)return ENVP;ENVP=(async()=>{try{const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js'),pm=new THREE.PMREMGenerator(renderer);ENV=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose()}catch{}})();return ENVP}
async function modelParse(F){if(!THREE)throw new Error('three.js no está cargado');
 const ext=extOf(F.main),fm=C.MODEL_FMT[ext];if(!fm)throw new Error('el formato .'+ext+' no es compatible');
 const urls=new Map(),made=new Set(),miss=new Set();
 for(const [n,u8] of F.files){const u=URL.createObjectURL(new Blob([u8]));urls.set(baseN(n),u);made.add(u)}
 setTimeout(()=>{for(const u of made)URL.revokeObjectURL(u)},300000);
 const mgr=new THREE.LoadingManager();
 mgr.setURLModifier(u=>{if(made.has(u)||/^data:/.test(u))return u;const b=baseN(u);if(urls.has(b))return urls.get(b);if(b)miss.add(baseO(u));return u});
 const imp=p=>import('three/addons/'+p),url=urls.get(baseN(F.main)),L=fm.l,note=[];let root=null;
 try{
 if(L==='gltf'){const {GLTFLoader}=await imp('loaders/GLTFLoader.js'),ld=new GLTFLoader(mgr);
  try{const {DRACOLoader}=await imp('loaders/DRACOLoader.js'),d=new DRACOLoader();d.setDecoderPath(CDN3+'libs/draco/gltf/');ld.setDRACOLoader(d)}catch{}
  try{const {MeshoptDecoder}=await imp('libs/meshopt_decoder.module.js');ld.setMeshoptDecoder(MeshoptDecoder)}catch{}
  try{const {KTX2Loader}=await imp('loaders/KTX2Loader.js'),k=new KTX2Loader(mgr);k.setTranscoderPath(CDN3+'libs/basis/');k.detectSupport(renderer);ld.setKTX2Loader(k)}catch{}
  const g=await ld.loadAsync(url);root=g.scene||(g.scenes&&g.scenes[0]);if(g.animations&&g.animations.length)note.push(`trae ${g.animations.length} ${g.animations.length>1?'animaciones':'animación'}: se muestra la pose inicial`)}
 else if(L==='fbx'){const {FBXLoader}=await imp('loaders/FBXLoader.js');root=await new FBXLoader(mgr).loadAsync(url)}
 else if(L==='obj'){const {OBJLoader}=await imp('loaders/OBJLoader.js'),ld=new OBJLoader(mgr),mt=[...F.files.keys()].find(n=>/\.mtl$/i.test(n));
  if(mt){try{const {MTLLoader}=await imp('loaders/MTLLoader.js'),m=await new MTLLoader(mgr).loadAsync(urls.get(baseN(mt)));m.preload();ld.setMaterials(m)}catch(e){note.push('no se pudieron leer los colores de '+mt)}}
  else if(/^\s*mtllib\s/m.test(new TextDecoder().decode(F.files.get(F.main).subarray(0,20000))))note.push('el OBJ usa un archivo .mtl con los colores: abrilo junto con el OBJ (seleccioná los dos a la vez)');
  root=await ld.loadAsync(url)}
 else if(L==='dae'){const {ColladaLoader}=await imp('loaders/ColladaLoader.js'),r=await new ColladaLoader(mgr).loadAsync(url);root=r&&r.scene}
 else if(L==='kmz'){const {KMZLoader}=await imp('loaders/KMZLoader.js'),r=await new KMZLoader(mgr).loadAsync(url);root=r&&r.scene}
 else if(L==='3ds'){const {TDSLoader}=await imp('loaders/TDSLoader.js');root=await new TDSLoader(mgr).loadAsync(url)}
 else if(L==='3mf'){const {ThreeMFLoader}=await imp('loaders/3MFLoader.js');root=await new ThreeMFLoader(mgr).loadAsync(url)}
 else if(L==='amf'){const {AMFLoader}=await imp('loaders/AMFLoader.js');root=await new AMFLoader(mgr).loadAsync(url)}
 else if(L==='ply'){const {PLYLoader}=await imp('loaders/PLYLoader.js'),g=await new PLYLoader(mgr).loadAsync(url),vc=!!g.attributes.color;
  if(g.index){if(!g.attributes.normal)g.computeVertexNormals();root=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:vc?0xffffff:0xcfd4dc,vertexColors:vc,roughness:.7}))}
  else{root=new THREE.Points(g,new THREE.PointsMaterial({size:2,sizeAttenuation:false,vertexColors:vc,color:vc?0xffffff:0x5b7cfa}));note.push('es una nube de puntos (sin caras): se ve, pero no se puede medir ni cortar')}}
 else if(L==='wrl'){const {VRMLLoader}=await imp('loaders/VRMLLoader.js');root=await new VRMLLoader(mgr).loadAsync(url)}
 else if(L==='usdz'){const {USDZLoader}=await imp('loaders/USDZLoader.js');root=await new USDZLoader(mgr).loadAsync(url)}
 else if(L==='3dm'){const {Rhino3dmLoader}=await imp('loaders/3DMLoader.js'),ld=new Rhino3dmLoader(mgr);ld.setLibraryPath(CDN3+'libs/rhino3dm/');try{root=await ld.loadAsync(url)}finally{try{ld.dispose()}catch{}}}
 }catch(e){if(miss.size)throw new Error(`le ${miss.size>1?'faltan':'falta'} ${[...miss].slice(0,6).join(', ')}. Abrí el modelo junto con ${miss.size>1?'esos archivos':'ese archivo'} (seleccioná todos a la vez) o arrastrá el .zip`);throw e}
 if(!root)throw new Error('el archivo no trae ninguna escena 3D');
 // fondos de cielo y suelo (VRML): esferas gigantes que no son parte del objeto
 const bg=[];root.traverse(x=>{const m=x.material;if(x.isMesh&&m&&!Array.isArray(m)&&m.side===THREE.BackSide&&m.depthTest===false)bg.push(x)});for(const x of bg)x.parent&&x.parent.remove(x);
 await modelEnv();root.updateMatrixWorld(true);
 const list=[],M4=new THREE.Matrix4(),texs=new Set(),mats=new Set();let skin=false;
 const arr=a=>{if(!a.isInterleavedBufferAttribute)return a.array;const o=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){o[3*i]=a.getX(i);o[3*i+1]=a.getY(i);o[3*i+2]=a.getZ(i)}return o};
 root.traverse(x=>{if(x.material)for(const m of [].concat(x.material)){if(!m||mats.has(m))continue;mats.add(m);if(x.isMesh)m.side=THREE.DoubleSide;if(ENV&&m.isMeshStandardMaterial&&!m.envMap){m.envMap=ENV;m.envMapIntensity=.9}if(m.map)texs.add(m.map)}
  if(x.isSkinnedMesh)skin=true;const g=x.geometry,a=g&&g.attributes&&g.attributes.position;if(!a||a.itemSize!==3)return;
  const P=arr(a),I=g.index?g.index.array:null;
  const mt=[].concat(x.material||[])[0],h=mt&&mt.color?mt.color.getHex():0xcfd4dc,c=[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],op=mt&&mt.transparent?+mt.opacity:1;
  if(x.isInstancedMesh){for(let i=0;i<x.count;i++){x.getMatrixAt(i,M4);M4.premultiply(x.matrixWorld);list.push({pos:P,idx:I,m:M4.elements.slice(),c,op})}}
  else if(x.isMesh)list.push({pos:P,idx:I,m:x.matrixWorld.elements.slice(),c,op});
  else if(x.isLine||x.isPoints)list.push({pos:P,idx:null,m:x.matrixWorld.elements.slice(),pts:true})});
 const T=C.meshTris(list,MODEL_MAX),E={root,fmt:fm,ext,file:F.main,n:T.n,bb:T.bb,heavy:T.cut,polys:T.polys,parts:list.filter(q=>!q.pts),miss,note,tex:texs.size,mats:mats.size,sel:new Map(),flat:new Map()};
 if(T.cut){const b=T.bb;E.polys=C.xform(C.box(Math.max(b[3]-b[0],1e-6),Math.max(b[4]-b[1],1e-6),Math.max(b[5]-b[2],1e-6)),[1,0,0,0,0,1,0,0,0,0,1,0,b[0],b[1],b[2],1]);E.n=Math.round(list.reduce((s,m)=>s+(m.pts?0:(m.idx?m.idx.length:m.pos.length/3)/3),0))}
 if(skin){try{const {clone}=await imp('utils/SkeletonUtils.js');E.clone=clone}catch{}}
 return E}
function modelInfo(E){return `${E.fmt.n} · ${E.n.toLocaleString('es-AR')} triángulos`+(E.tex?` · ${E.tex} ${E.tex>1?'texturas':'textura'}`:'')+(E.mats?` · ${E.mats} ${E.mats>1?'materiales':'material'}`:'')}

/* ----- dibujo: el modelo original (con sus materiales) dentro de la ubicación de WebCAD ----- */
function modelTint(E,m){if(!m)return m;let c=E.sel.get(m);if(c)return c;c=m.clone();const S=new THREE.Color(SEL);if(c.emissive){c.emissive.copy(S);c.emissiveIntensity=.3}else if(c.color)c.color.lerp(S,.45);E.sel.set(m,c);return c}
function modelFlat(E,col,acab,on){const k=col+'|'+acab+'|'+(on?1:0);let m=E.flat.get(k);
 if(!m){m=new THREE.MeshStandardMaterial({color:on?new THREE.Color(col||0xcfd4dc).lerp(new THREE.Color(SEL),.45):(col||0xcfd4dc),metalness:.08,roughness:.55,...(ACAB[acab]||{}),side:THREE.DoubleSide});E.flat.set(k,m)}return m}
function modelObj(r,o,on){const E=r.model,G=new THREE.Group(),inner=E.clone?E.clone(E.root):E.root.clone(true),flat=o.p.look==='color'?modelFlat(E,o.p.color,o.p.acab,on):null;
 inner.traverse(x=>{if(!(x.isMesh||x.isLine||x.isPoints))return;x.userData={id:o.id};
  if(x.isMesh&&flat)x.material=flat;else if(on&&x.material)x.material=Array.isArray(x.material)?x.material.map(m=>modelTint(E,m)):modelTint(E,x.material)});
 const W=new THREE.Group();W.add(inner);G.add(W);G.matrixAutoUpdate=false;G.matrix.copy(r.M);G.userData.keep=true;G.userData._xid=o.id;return G}

/* ----- importar: archivos sueltos, varios juntos (modelo + texturas) o un .zip ----- */
async function importFiles(list){list=[...list];const mains=list.filter(f=>C.MODEL_FMT[extOf(f.name)]),aux=list.filter(f=>MODEL_AUX.test(f.name));
 for(const f of list){const e=extOf(f.name);if(C.MODEL_FMT[e]||MODEL_AUX.test(f.name))continue;
  if(e==='skp'){skpDialog(f.name);continue}if(e==='zip'){await importZip(f);continue}await importFile(f)}
 if(mains.length){const ax=new Map();for(const f of aux)ax.set(f.name,new Uint8Array(await f.arrayBuffer()));
  for(const f of mains){const files=new Map(ax);files.set(f.name,new Uint8Array(await f.arrayBuffer()));await importModel(f.name,files)}}
 else if(aux.length)say(`${aux.map(f=>f.name).join(', ')}: son texturas o datos de un modelo. Abrilos junto con el modelo (.gltf, .obj, .dae…) seleccionando todos a la vez, o arrastrá el .zip`)}
async function importZip(f){say('Descomprimiendo '+f.name+'…');let Z;
 try{const {unzipSync}=await import('three/addons/libs/fflate.module.js');Z=unzipSync(new Uint8Array(await f.arrayBuffer()))}catch(e){return say('No se pudo descomprimir '+f.name+': '+modelErr(e))}
 const files=new Map();for(const [n,u] of Object.entries(Z))if(u&&u.length&&!/(^|\/)(__MACOSX\/|\.)/.test(n))files.set(n.split('/').pop(),u);
 const mains=[...files.keys()].filter(n=>C.MODEL_FMT[extOf(n)]).sort((a,b)=>MODEL_ORDER.indexOf(extOf(a))-MODEL_ORDER.indexOf(extOf(b)));
 const other=[...files.keys()].filter(n=>/\.(dxf|dwg|step|stp|iges|igs|brep|stl|json|wcplano)$/i.test(n));
 if(mains.length){const best=extOf(mains[0]),aux=new Map([...files].filter(([n])=>MODEL_AUX.test(n)));
  for(const m of mains.filter(n=>extOf(n)===best)){const fs=new Map(aux);fs.set(m,files.get(m));await importModel(m,fs)}}
 for(const n of other)await importFile(new File([files.get(n)],n));
 if(!mains.length&&!other.length){if([...files.keys()].some(n=>/\.skp$/i.test(n)))skpDialog(f.name);else say(f.name+': no trae modelos 3D ni planos que WebCAD pueda abrir')}}
async function importModel(main,files){const fm=C.MODEL_FMT[extOf(main)],t0=performance.now(),blob='g'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
 try{say(`Abriendo ${main} (${fm.n})…`);MODELF.set(blob,{main,files});const E=await modelLoad(blob);
  const tot=[...files.values()].reduce((a,u)=>a+u.length,0);
  if(tot<MODEL_SAVE){const d={main,files:{}};for(const [n,u] of files)d.files[n]=b64e(u);doc.blobs[blob]='mdl:'+JSON.stringify(d)}
  const b=E.bb,d=Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2]),unit=C.modelUnit(fm.u,d);
  add('Modelo',{blob,file:main,info:modelInfo(E),unit:String(unit),up:fm.up,scale:1},main.replace(/\.[^.]+$/,''));view('iso');
  const ub=C.upBox(b,fm.up),dims=[0,1,2].map(i=>(ub[i+3]-ub[i])*unit),big=Math.max(...dims),sz=big>=1e4?dims.map(v=>fmt2(v/1000)).join(' × ')+' m':dims.map(v=>fmt2(v)).join(' × ')+' mm';
  say(`${main}: ${modelInfo(E)} · ${sz} · ${fmt2((performance.now()-t0)/1000)} s`);
  if(fm.u&&unit===fm.u&&(big>5e4||big<5))log(`${main} mide ${sz}. Si no es su tamaño real, cambiá Propiedades → Unidades del archivo o Escala.`,1);
  if(!fm.u||unit!==fm.u)log(`${main}: ${fm.u?'con las unidades de su formato daba un tamaño fuera de lo normal':'el archivo no dice en qué unidades está'}; por su tamaño se tomó ${unitName(unit)}. Si quedó muy grande o muy chico, cambialo en Propiedades → Unidades del archivo.`,1);
  if(E.heavy)log(`${main} tiene ${E.n.toLocaleString('es-AR')} triángulos: se muestra completo, pero para medir, seleccionar y cortar se usa su caja.`,1);
  for(const n of E.note)log(`${main}: ${n}.`,1);
  if(tot>=MODEL_SAVE)log(`${main} pesa ${fmt2(tot/1048576)} MB: se ve ahora, pero no se guarda dentro del proyecto. Al volver a abrir WebCAD hay que abrirlo de nuevo.`,1);
  setTimeout(()=>{if(E.miss.size)log(`${main}: faltan ${[...E.miss].slice(0,8).join(', ')}${E.miss.size>8?'…':''}. Abrí el modelo junto con esos archivos (seleccioná todos a la vez) o arrastrá el .zip.`,1)},2500)}
 catch(e){MODELF.delete(blob);MODELP.delete(blob);delete doc.blobs[blob];say('No se pudo abrir '+main+': '+modelErr(e))}}
const fmt2=v=>fmt(v,Math.abs(v)<10?1:0);
function skpDialog(name){modal(`<h2>${esc(name)} es de SketchUp</h2><p>El formato <b>.skp</b> es cerrado: Trimble no publica un lector libre, así que ningún programa web gratuito lo abre directo. Exportalo desde SketchUp a un formato abierto y abrilo acá con colores y texturas:</p>
 <ul><li><b>SketchUp Pro:</b> Archivo → Exportar → Modelo 3D → <b>glTF (.glb)</b>, COLLADA (.dae), FBX u OBJ.</li><li><b>SketchUp para Web (Go):</b> Exportar → <b>DAE</b>, KMZ, FBX, OBJ o 3DS. La versión gratuita solo exporta STL, sin colores.</li><li><b>3D Warehouse:</b> en Descargar, elegí <b>Collada (.dae)</b> si aparece.</li></ul>
 <p>Si el modelo tiene texturas, SketchUp las guarda en una carpeta aparte: seleccioná todos los archivos juntos, o comprimilos en un .zip y arrastralo.</p>`,[['Abrir el archivo exportado',()=>{$('file').click()}],['Entendido']])}

/* ----- exportar GLB: los sólidos visibles con sus colores, en metros y con Y hacia arriba (lo que esperan SketchUp, Blender y la web) ----- */
async function exportGLB(){const S=targets('solid');if(!S.length)return say('No hay sólidos visibles para exportar');
 try{say('Preparando GLB…');const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js'),root=new THREE.Group();root.rotation.x=-Math.PI/2;root.scale.setScalar(.001);
  for(const o of S){const r=RT[o.id];if(!r||!r.polys)continue;const c=r.model?modelObj(r,o,false):meshOf(r.polys,o.id,false,o.p.color,o.p.acab);if(C.isCompact(r.polys)&&c.children[1]){const edges=c.children[1];c.remove(edges);dispose(edges)}c.name=o.label||o.id;root.add(c)}
  const glb=await new GLTFExporter().parseAsync(root,{binary:true});
  offer((S.length===1?S[0].label:'modelo').replace(/[^\w\- ]/g,'_')+'.glb',new Uint8Array(glb),'GLB')}
 catch(e){say('No se pudo exportar el GLB: '+modelErr(e))}}

/* ----- exportar a otros formatos 3D ----- */
const EXP3D=[['step','STEP (.step)','SolidWorks, Fusion 360, FreeCAD, Inventor, CATIA, Rhino'],['glb','GLB (.glb)','Blender, SketchUp Pro, la web y Windows; con texturas'],['fbx','FBX (.fbx)','3ds Max, Maya, Unity, Unreal, Blender'],
 ['obj','OBJ + MTL (.zip)','Casi cualquier programa 3D, con colores'],['dae','COLLADA (.dae)','SketchUp, Google Earth, Cinema 4D'],['kmz','KMZ (.kmz)','SketchUp y Google Earth'],['tds','3DS (.3ds)','3ds Max y programas clásicos'],
 ['3dm','Rhino (.3dm)','Rhino y Grasshopper'],['usdz','USDZ (.usdz)','Realidad aumentada en iPhone y iPad'],['tmf','3MF (.3mf)','Impresión 3D a color: Cura, PrusaSlicer, Bambu Studio'],
 ['stl','STL (.stl)','Impresión 3D, sin colores'],['amf','AMF (.amf)','Impresión 3D'],['ply','PLY (.ply)','MeshLab y escaneo 3D, con colores'],['wrl','VRML (.wrl)','Impresoras 3D a color y visores']];
const hexRGB=h=>{const n=parseInt(String(h||'').replace('#','').slice(0,6),16);return isNaN(n)?[.81,.83,.86]:[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
// mallas a exportar, en mm con Z arriba: los sólidos con su color; un modelo importado, parte por parte con los colores del archivo
function expMeshes(S){const out=[];
 for(const o of S){const r=RT[o.id];if(!r||!r.polys||!r.polys.length)continue;const nm=o.label||o.id,E=r.model;
  if(E&&o.p.look!=='color'&&E.parts&&E.parts.length){const Me=Array.from(r.M.elements);E.parts.forEach((q,i)=>{const T=C.meshTris([{pos:q.pos,idx:q.idx,m:C.mul4(Me,q.m)}]);if(T.n)out.push({name:E.parts.length>1?nm+' '+(i+1):nm,c:q.c,op:q.op,polys:T.polys})})}
  else out.push({name:nm,c:hexRGB(o.p.color||'#cfd4dc'),op:o.p.acab==='trans'?.55:1,polys:r.polys})}
 return out}
function expDialog(){const n=sel.filter(id=>byId(id)&&kindOf(byId(id))==='solid').length;
 modal(`<h2>Exportar en 3D</h2><p>${n?`Se exporta${n>1?'n':''} ${n>1?'los '+n+' sólidos seleccionados':'el sólido seleccionado'}`:'Se exportan todos los sólidos visibles'}, con sus colores. GLB lleva además las texturas.</p><div id="e3list" style="display:grid;gap:6px;max-height:55vh;overflow:auto">${EXP3D.map(([k,t,d])=>`<button type="button" class="btn" data-e3="${k}" style="text-align:left;display:block;width:100%"><b>${t}</b><span style="display:block;font-size:12px;opacity:.75">${d}</span></button>`).join('')}</div><p class="msg">IGES no está: para SolidWorks, Fusion o FreeCAD usá STEP, que es más completo.</p>`,[['Cerrar']]);
 const L=$('e3list');if(L)L.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-e3]');if(b)export3D(b.dataset.e3)})}
async function export3D(k){const S=targets('solid');if(!S.length)return say('No hay sólidos visibles para exportar');
 const base=(S.length===1?S[0].label:'modelo').replace(/[^\w\- ]/g,'_'),X=C.exp3D,F=EXP3D.find(e=>e[0]===k),what=F?F[1].replace(/ \(.*$/,''):k;
 try{if(k==='glb')return await exportGLB();if(k==='stl')return exportSTL();if(!cadFlatBudget(S,what))return;
  const M=expMeshes(S);if(!M.length)return say('Los sólidos no tienen caras para exportar');say('Preparando '+what+'…');
  if(k==='step')return offer(base+'.step',X.step(M,base),what);
  if(k==='obj'){const r=X.obj(M,base);return offer(base+'.zip',C.zip([{name:base+'.obj',data:r.obj},{name:base+'.mtl',data:r.mtl}]),what)}
  if(k==='dae')return offer(base+'.dae',X.dae(M),what);
  if(k==='kmz')return offer(base+'.kmz',C.zip(X.kmz(M,base)),what);
  if(k==='fbx')return offer(base+'.fbx',X.fbx(M),what);
  if(k==='tds')return offer(base+'.3ds',X.tds(M),what);
  if(k==='tmf')return offer(base+'.3mf',C.zip(X.tmf(M)),what);
  if(k==='amf')return offer(base+'.amf',X.amf(M),what);
  if(k==='ply')return offer(base+'.ply',X.ply(M),what);
  if(k==='wrl')return offer(base+'.wrl',X.vrml(M),what);
  if(k==='usdz'){const {USDZExporter}=await import('three/addons/exporters/USDZExporter.js'),sc=new THREE.Scene(),root=new THREE.Group();root.rotation.x=-Math.PI/2;root.scale.setScalar(.001);sc.add(root);
   for(const m of M){const P=[],N=[];for(const p of m.polys)for(let i=1;i<p.v.length-1;i++){P.push(...p.v[0],...p.v[i],...p.v[i+1]);N.push(...p.n,...p.n,...p.n)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
    const ms=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(m.c[0],m.c[1],m.c[2],THREE.SRGBColorSpace),roughness:.6,metalness:.05,transparent:m.op<1,opacity:m.op}));ms.name=m.name;root.add(ms)}
   sc.updateMatrixWorld(true);return offer(base+'.usdz',await new USDZExporter().parseAsync(sc),what)}
  if(k==='3dm'){const mod=await import(CDN3+'libs/rhino3dm/rhino3dm.module.js'),rh=await mod.default({locateFile:f=>CDN3+'libs/rhino3dm/'+f});return offer(base+'.3dm',to3DM(rh,M),what)}
  say('Formato desconocido: '+k)}
 catch(e){say('No se pudo exportar '+what+': '+modelErr(e))}}
// Rhino (.3dm) con la biblioteca oficial rhino3dm de McNeel: mallas con nombre y color, en milímetros
function to3DM(rh,M){const f=new rh.File3dm();try{f.settings().modelUnitSystem=rh.UnitSystem.Millimeters}catch{}
 for(const m of M){const {V,P}=C.exp3D.indexed(m),me=new rh.Mesh(),vs=me.vertices(),fs=me.faces();for(const v of V)vs.add(v[0],v[1],v[2]);for(const p of P)for(let i=1;i<p.f.length-1;i++)fs.addTriFace(p.f[0],p.f[i],p.f[i+1]);
  try{me.normals().computeNormals()}catch{}try{me.compact()}catch{}const at=new rh.ObjectAttributes();at.name=m.name;at.objectColor={r:Math.round(m.c[0]*255),g:Math.round(m.c[1]*255),b:Math.round(m.c[2]*255),a:255};at.colorSource=rh.ObjectColorSource.ColorFromObject;f.objects().add(me,at)}
 return f.toByteArray()}

App._modelos={estado:id=>RT[id]?RT[id].error||'ok':null,cache:MODELC,archivos:MODELF,leer:modelLoad,importar:importModel,abrir:importFiles,glb:exportGLB,info:modelInfo,exportar:export3D,mallas:expMeshes,formatos:EXP3D,rhino:to3DM};
App.importarModelo=(nombre,bytes)=>importModel(nombre,new Map([[nombre,bytes instanceof Uint8Array?bytes:new Uint8Array(bytes)]]));
