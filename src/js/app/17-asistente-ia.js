/* ======= Asistente de IA: traduce pedidos en palabras a comandos de WebCAD ======= */
let SAMPLE=null;setTimeout(async()=>{try{SAMPLE=window.claude?await window.claude.use('sample'):null}catch{SAMPLE=null}},0);
const AI_TYPES=['Grid','Columns','Wall','Opening','Equipo','Zona','Linea','Dim','Texto','Params','Box','Cylinder','Cone','Sphere','Ellipsoid','Torus','Organico','Rotulo','Sketch','Pad','Pocket','Revolution','Boolean','Array','Polar','Mirror'];
function aiTypesDoc(list=AI_TYPES){return list.map(k=>{const T=TYPES[k];return `- ${k} (${T.l}): `+T.P.filter(d=>d.t!=='hid'&&d.t!=='ro').map(d=>`${d.k}=${d.t==='sel'?d.o.map(o=>o[0]).join('|'):d.t==='ref'?'ref:'+d.kind:d.t==='layer'?'capa':d.t}${d.d!==''&&d.d!==undefined?' ('+JSON.stringify(d.d)+')':''}`).join(', ')}).join('\n')}
function aiDocSummary(){const L=doc.objects.slice(-120).map(o=>{const r=RT[o.id]||{},pp=Object.entries(o.p).filter(([k,v])=>k!=='blob'&&k!=='geo'&&k!=='hidden'&&(typeof v==='number'||(typeof v==='string'&&v.length<80))).map(([k,v])=>k+'='+JSON.stringify(v)).join(' ');
  let ex='';if(r.dxf){const b=r.dxf.bb,sc=r.scale||1,o2=r.dxf.off;ex=` [plano importado: X ${fmt((b[0]+o2[0])*sc,0)}…${fmt((b[3]+o2[0])*sc,0)}, Y ${fmt((b[1]+o2[1])*sc,0)}…${fmt((b[4]+o2[1])*sc,0)} mm antes de su ubicación]`}
  return `${o.id} (${o.type}, "${o.label}")${r.error?' ERROR':''}: ${pp}${ex}`});return L.length?L.join('\n'):'(vacío)'}
// Modelos semánticos: la IA elige dimensiones, posición y orientación; el motor genera
// anatomía y detalles deterministas en piezas nativas. El registro es ampliable por categoría.
const AI_ASSETS=Object.freeze({
 vaca:{altura:1500,build(b,p){
  const E=[b.ell([0,0,1050],[765,325,355]),b.ell([-570,0,1060],[350,315,355]),b.ell([520,0,1050],[350,295,365]),b.ell([0,0,885],[570,300,235]),
   b.cap([570,0,1110],[850,0,1240],240,170),b.cap([850,0,1240],[1060,0,1170],170,130),b.ell([1115,0,1115],[215,135,165])];
  for(const y of [-180,180]){
   E.push(b.cap([520,y,950],[550,y,480],113,69),b.cap([550,y,480],[560,y,105],67,49),b.cap([-580,y,960],[-490,y,550],168,90),b.cap([-490,y,550],[-620,y,105],80,52));
  }
  b.org('Cuerpo y cuatro patas',E,43,88,p.color||'#b6804b');
  b.primitive('Hocico','Ellipsoid',[1270,0,1045],{a:115,b:128,c:82,color:'#a68a79'});
  for(const sign of [-1,1]){
   b.primitive('Oreja '+sign,'Ellipsoid',[923,sign*172,1270],{a:82,b:137,c:47,rx:sign*22,color:'#925e38'});
   b.primitive('Interior oreja '+sign,'Ellipsoid',[930,sign*212,1278],{a:58,b:85,c:23,rx:sign*22,color:'#b98478'});
   b.primitive('Ojo '+sign,'Ellipsoid',[1080,sign*128,1205],{a:30,b:13,c:24,color:'#241d1b',acab:'brillo'});
   b.primitive('Brillo ojo '+sign,'Sphere',[1090,sign*139,1212],{radius:7,color:'#f8f3e9',acab:'brillo'});
   b.primitive('Fosa nasal '+sign,'Ellipsoid',[1356,sign*61,1062],{a:11,b:26,c:15,color:'#3b302b'});
   if(p.cuernos!==false)b.org('Cuerno '+sign,[b.cap([910,sign*105,1360],[875,sign*164,1450],37,22),b.cap([875,sign*164,1450],[900,sign*180,1490],22,5)],8,42,'#d9c8a4');
   for(const x of [560,-620])for(const dx of [-25,25]){
    b.primitive('Pezuña '+x+' '+sign+' '+dx,'Ellipsoid',[x+17,sign*180+dx,52],{a:77,b:25,c:52,color:'#3b3430'});
   }
  }
  b.org('Cola',[b.cap([-835,0,1190],[-960,0,1050],32,23),b.cap([-960,0,1050],[-1015,0,820],23,17),b.cap([-1015,0,820],[-1040,10,650],17,13)],7,52,'#9a693e');
  b.primitive('Mechón cola','Ellipsoid',[-1040,10,615],{a:34,b:31,c:74,color:'#52392c'});
  b.primitive('Ubre','Ellipsoid',[-320,0,665],{a:164,b:138,c:95,color:'#c58e85'});
  for(const x of [-380,-260])for(const y of [-74,74])b.primitive('Pezón '+x+' '+y,'Ellipsoid',[x,y,580],{a:23,b:23,c:47,color:'#b98279'});
 }},
 arbol_frondoso:{altura:6300,build(b,p){
  const trunk=[b.cap([0,0,180],[0,0,1700],310,235),b.cap([0,0,1700],[80,60,3300],235,130),b.cap([80,60,3300],[230,40,4550],130,45)];
  for(let i=0;i<7;i++){
   const a=i*2*Math.PI/7+.2,cs=Math.cos(a),sn=Math.sin(a),z=1800+(i%3)*350;
   trunk.push(b.cap([0,0,z],[cs*950,sn*950,z+1150],125,73),b.cap([cs*950,sn*950,z+1150],[cs*2200,sn*2200,4100+(i%2)*300],73,18));
   b.org('Raíz '+(i+1),[b.cap([0,0,170],[cs*530,sn*530,70],150,64),b.cap([cs*530,sn*530,70],[cs*940,sn*940,25],64,8)],22,32,'#72513a');
  }
  b.org('Tronco y ramificación',trunk,95,72,p.color_tronco||'#775439');
  const greens=['#436d32','#527f38','#608d40','#769e48','#3e682e'];
  for(let i=0;i<9;i++){
   const a=i*2*Math.PI/9+.35,x=Math.cos(a)*1750,y=Math.sin(a)*1750,z=4400+(i%3)*190;
   const E=[b.ell([x,y,z],[1350,1120,950]),b.ell([x*.77,y*.77,z+560],[940,820,810]),b.ell([x*1.18-190,y*1.18+150,z-180],[780,740,640]),b.ell([x*1.1+270,y*1.1-200,z+220],[720,800,680])];
   b.org('Follaje '+(i+1),E,175,40,p.color||greens[i%greens.length]);
  }
  b.org('Copa superior',[b.ell([100,0,5310],[1450,1350,880]),b.ell([-600,400,5350],[950,1000,760]),b.ell([650,-340,5500],[920,830,780])],190,48,p.color||'#608d40');
 }},
 suelo:{altura:1,build(b,p){const w=aiAssetNum(p.ancho,9000,100,100000),l=aiAssetNum(p.largo,10000,100,100000);b.primitive('Terreno','Box',[-l/2,-w/2,-25],{length:l,width:w,height:25,color:p.color||'#79944b'})}},
 sombra:{altura:1,build(b,p){const w=aiAssetNum(p.ancho,5900,100,100000),l=aiAssetNum(p.largo,6900,100,100000);b.primitive('Sombra aproximada','Ellipsoid',[0,0,1],{a:l/2,b:w/2,c:2,color:p.color||'#526e39'})}}
});
function aiAssetNum(v,d,min,max){if(v===undefined||v===null)return d;if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw new Error('Parámetro de modelo fuera de rango: '+v);return v}
function aiAssetExpand(c,index){
 const name=String(c.modelo||c.asset||'').toLowerCase(),asset=Object.hasOwn(AI_ASSETS,name)?AI_ASSETS[name]:null;
 if(!asset)throw new Error('Modelo no disponible: '+name);
 const p=c.props||{},s=aiAssetNum(p.altura,asset.altura,asset.altura===1?1:100,asset.altura===1?1:30000)/asset.altura;
 const xyz=[p.px,p.py,p.pz].map(v=>aiAssetNum(v,0,-1e7,1e7)),rz=aiAssetNum(p.rz,0,-3600,3600),a=rz*Math.PI/180,co=Math.cos(a),si=Math.sin(a);
 const root=String(c.ref||'modelo'+index).replace(/^@/,'')+'_'+index,zone=String(c.zona||c.etiqueta||name),out=[];
 const scale=v=>v.map(n=>n*s),point=v=>[xyz[0]+s*(co*v[0]-si*v[1]),xyz[1]+s*(si*v[0]+co*v[1]),xyz[2]+s*v[2]];
 const add=(label,t,props)=>out.push({accion:'crear',ref:root+'_'+out.length,tipo:t,etiqueta:zone+' · '+label,zona:zone+' · '+label,props:{acab:'mate',...props}});
 const b={ell:(c,r)=>({t:'elipsoide',c:scale(c),r:scale(r)}),cap:(a,b,r1,r2)=>({t:'capsula',a:scale(a),b:scale(b),r:[r1*s,r2*s]}),
 org:(label,E,smooth,res,color)=>add(label,'Organico',{elems:E,suave:smooth*s,res,color,px:xyz[0],py:xyz[1],pz:xyz[2],rz}),
 primitive:(label,t,pos,props)=>{const q={...props};for(const k of ['a','b','c','radius','length','width','height'])if(typeof q[k]==='number')q[k]*=s;const [px,py,pz]=point(pos);add(label,t,{...q,px,py,pz,rz:rz+(q.rz||0)})}};
 asset.build(b,p);return out;
}
function aiExpandAssets(plan){
 if(plan&&plan.schema_version!==undefined)aiCheckContract(plan);
 const cmds=Array.isArray(plan)?plan:plan&&(plan.comandos||plan.commands);if(!Array.isArray(cmds))throw new Error('La respuesta no trae una lista de comandos');
 if(cmds.length>300)throw new Error('El plan supera los 300 comandos');
 const out=cmds.flatMap((c,i)=>{if(!c||typeof c!=='object'||Array.isArray(c))throw new Error('Comando inválido en posición '+(i+1));return ['modelo','asset'].includes(String(c.accion||c.action||'').toLowerCase())?aiAssetExpand(c,i):[c]});
 if(out.length>300)throw new Error('El modelo expandido supera las 300 piezas; dividí la escena');
 return Array.isArray(plan)?out:{...plan,comandos:out};
}

// Contrato canónico v1 generado a partir de las propiedades editables del motor.
// Los alias antiguos siguen admitidos por el importador, no forman parte del contrato.
const AI_CATEGORIES=Object.freeze(['dibujo_tecnico','mecanico','arquitectonico','industrial','organico','producto','electrico','ensamblaje','escena','general']);
function aiRepresentation(plan){
 const rep=plan?.proyecto?.representacion;if(rep==='2D'||rep==='3D'||rep==='mixta')return rep;
 const mode=String(plan?.modo||'').toLowerCase();if(mode==='planta')return '2D';if(mode.startsWith('modelo')||plan?.objeto)return '3D';return null;
}
function aiSchema(list=AI_TYPES,version=1){
 const variants=list.filter(k=>Object.hasOwn(TYPES,k)).map(k=>{
  const properties=Object.create(null);
  for(const d of TYPES[k].P){if(['hid','ro'].includes(d.t))continue;
   let v={type:'string'};
   if(d.t==='num'||d.t==='int')v={type:d.t==='int'?'integer':'number'};
   else if(d.t==='bool')v={type:'boolean'};
   else if(d.t==='sel')v={enum:d.o.map(x=>x[0])};
   else if(d.t==='color')v={type:'string',pattern:'^#[0-9a-fA-F]{6}$'};
   if(k==='Organico'&&d.k==='elems')v={type:'array',minItems:1,items:{type:'object',required:['t'],properties:{t:{enum:['capsula','elipsoide','esfera','caja','mano']}}}};
   properties[d.k]=v;
  }
  return {type:'object',required:['accion','tipo','ref','props'],properties:{accion:{const:'crear'},tipo:{const:k},ref:{type:'string',minLength:1},zona:{type:'string'},etiqueta:{type:'string'},props:{type:'object',properties,additionalProperties:false}},additionalProperties:false};
 });
 const target={type:'string',minLength:1};
 variants.push({type:'object',required:['accion','id','props'],properties:{accion:{const:'modificar'},id:target,props:{type:'object'},etiqueta:{type:'string'}},additionalProperties:false},
 {type:'object',required:['accion','id'],properties:{accion:{const:'borrar'},id:target},additionalProperties:false},
 {type:'object',required:['accion','nombre'],properties:{accion:{const:'capa'},nombre:target,color:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'},tipo_linea:{enum:['cont','trazos','eje']}},additionalProperties:false},
 {type:'object',required:['accion','modelo','ref','props'],properties:{accion:{const:'modelo'},modelo:{enum:Object.keys(AI_ASSETS)},ref:target,zona:{type:'string'},props:{type:'object'}},additionalProperties:false});
 if(version!==1&&version!==2)throw new Error('Versión de contrato no soportada');
 const schema={$schema:'https://json-schema.org/draft/2020-12/schema',title:'WebCAD AI v'+version,type:'object',required:['schema_version','comandos'],properties:{schema_version:{const:version},modo:{enum:['planta','modelo3d']},comandos:{type:'array',maxItems:300,items:{oneOf:variants}}}};
 if(version===2){schema.required.push('proyecto');schema.properties.proyecto={type:'object',required:['nombre','categoria','representacion','origen','unidades'],additionalProperties:false,properties:{nombre:target,categoria:{enum:AI_CATEGORIES.slice()},subcategoria:{type:'string'},representacion:{enum:['2D','3D','mixta']},origen:{enum:['texto','fotografia','importacion','edicion']},unidades:{const:'mm'}}};}
 return schema;
}
// Valida el subconjunto de JSON Schema usado por aiSchema, sin dependencias externas.
function aiCheckContract(plan){
 const schema=aiSchema(AI_TYPES,plan.schema_version);
 function check(v,s,path){
  const bad=m=>{throw new Error(path+': '+m)};
  if(s.oneOf){const options=s.oneOf.filter(x=>x.properties.accion.const===v?.accion&&(!x.properties.tipo||x.properties.tipo.const===v?.tipo));if(options.length!==1)bad('acción o tipo fuera del contrato v1');return check(v,options[0],path);}
  if(Object.hasOwn(s,'const')&&v!==s.const)bad('se esperaba '+s.const);
  if(s.enum&&!s.enum.includes(v))bad('opción no admitida');
  if(s.type==='object'&&(!v||typeof v!=='object'||Array.isArray(v)))bad('se esperaba objeto');
  if(s.type==='array'&&!Array.isArray(v))bad('se esperaba lista');
  if(s.type==='string'&&typeof v!=='string')bad('se esperaba texto');
  if(s.type==='boolean'&&typeof v!=='boolean')bad('se esperaba booleano');
  if(s.type==='number'&&(typeof v!=='number'||!Number.isFinite(v)))bad('se esperaba número finito');
  if(s.type==='integer'&&!Number.isInteger(v))bad('se esperaba entero');
  if(s.pattern&&!new RegExp(s.pattern).test(v))bad('formato inválido');
  if(s.minLength&&v.length<s.minLength)bad('texto vacío');
  if(s.minItems&&v.length<s.minItems)bad('lista vacía');
  if(s.maxItems&&v.length>s.maxItems)bad('demasiados elementos');
  if(s.type==='object'){for(const k of s.required||[])if(!Object.hasOwn(v,k))bad('falta '+k);
   for(const k of Object.keys(v)){if(s.properties&&Object.hasOwn(s.properties,k))check(v[k],s.properties[k],path+'.'+k);else if(s.additionalProperties===false)bad('propiedad no admitida '+k);}}
  if(s.type==='array'&&s.items)v.forEach((x,i)=>check(x,s.items,path+'['+i+']'));
 }
 check(plan,schema,'plan');
 if(plan.schema_version===2&&plan.modo&&((plan.modo==='planta')!==(plan.proyecto.representacion==='2D')))throw new Error('modo heredado contradice proyecto.representacion');
}
function aiGeometrySummary(parts,bounds,medidas){
 const size=bounds?{ancho:bounds[3]-bounds[0],profundidad:bounds[4]-bounds[1],alto:bounds[5]-bounds[2]}:null,desviaciones=[],solapamientos=[];
 if(size&&medidas&&typeof medidas==='object')for(const k of Object.keys(size)){const expected=medidas[k];if(typeof expected==='number'&&expected>0&&Math.abs(size[k]-expected)>Math.max(2,expected*.05))desviaciones.push({eje:k,declarado:expected,real:Math.round(size[k]*100)/100});}
 let total=0;for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){const a=parts[i].limites,b=parts[j].limites,over=[0,1,2].map(k=>Math.min(a[k+3],b[k+3])-Math.max(a[k],b[k]));if(over.every(x=>x>0.5)){total++;if(solapamientos.length<30)solapamientos.push({a:parts[i].nombre,b:parts[j].nombre,interseccionAABB:over.map(x=>Math.round(x*100)/100)});}}
 return {medidasReales:size,desviaciones,solapamientosAABB:solapamientos,totalSolapamientosAABB:total,nota:'AABB: posibles solapamientos, no colisiones confirmadas; la ropa, uniones y detalles pueden solaparse intencionalmente.'};
}
// Revisión estructural previa: no confundir un JSON válido con un modelo ejecutable.
function aiValidate3D(plan){
 if(!plan)throw new Error('Plan vacío');
 if(Array.isArray(plan))plan={comandos:plan};
 const photo=!!plan.objeto;
 if(plan.schema_version!==undefined&&![1,2].includes(plan.schema_version))throw new Error('Versión de contrato no soportada');
 if(plan.schema_version!==undefined)aiCheckContract(plan);
 if(!photo&&plan.schema_version===undefined&&String(plan.modo||'').toLowerCase()!=='modelo3d')return [];
 if(!Array.isArray(plan.comandos||plan.commands))throw new Error('Falta la lista de comandos');
 const refs=new Map(),notes=[],cmds=plan.comandos||plan.commands||[];let creates=0,solids=0;
 for(const [i,c] of cmds.entries()){
  const tp=aiType(c.tipo||c.type||c.tipo_objeto),ac=String(c.accion||c.action||(tp?'crear':'')).toLowerCase();
  if(!['crear','create','modificar','update','borrar','delete','capa','layer','modelo','asset'].includes(ac))throw new Error('Acción no soportada en comando '+(i+1)+': '+ac);
  if(photo&&!['crear','create'].includes(ac))throw new Error('Una reconstrucción de foto solo admite crear piezas');
  if(ac==='modelo'||ac==='asset')continue;
  if(['modificar','update','borrar','delete'].includes(ac)&&plan.schema_version!==undefined){const target=refs.get(String(c.id).replace(/^@/,''))||TYPES[byId(c.id)?.type];if(!target)throw new Error('Objeto de edición inexistente: '+c.id);if(ac==='modificar'||ac==='update'){for(const k of Object.keys(c.props||{})){const d=target.P.find(x=>x.k===k);if(!d||['hid','ro'].includes(d.t))throw new Error('Propiedad de edición no admitida: '+k);}}else refs.delete(String(c.id).replace(/^@/,''));}
  if(ac!=='crear'&&ac!=='create')continue;
  creates++;const T=TYPES[tp];if(!Object.hasOwn(TYPES,tp)||!T||['DXF','Mesh','Lib'].includes(tp))throw new Error('Tipo 3D no disponible: '+tp);
  if(T.kind==='solid')solids++;
  const props=c.props||c.properties||c.propiedades||c.params||c.parametros||{};
  if(!props||typeof props!=='object'||Array.isArray(props))throw new Error(tp+': props debe ser un objeto');
  for(const [k,v] of Object.entries(props)){
   const d=T.P.find(x=>x.k===k);if(!d)throw new Error(tp+': propiedad desconocida '+k);
   if(d.t==='num'||d.t==='int'){if(!(typeof v==='string'&&v.startsWith('='))&&!(typeof v==='number'&&Number.isFinite(v))&&!(typeof v==='string'&&v.trim()&&Number.isFinite(Number(v.replace(',','.')))))throw new Error(tp+': valor numérico inválido para '+k)}
   if(d.t==='ref'&&v){const target=refs.get(String(v).replace(/^@/,''))||(!photo&&TYPES[byId(v)?.type]);if(!target)throw new Error(tp+': referencia no encontrada o todavía no creada: '+v);if(d.kind&&target.kind!==d.kind&&!(d.kind==='linea'&&target===TYPES.Linea))throw new Error(tp+': tipo de referencia incompatible para '+k);}
   if(d.t==='sel'&&!d.o.some(x=>String(x[0])===String(v)))throw new Error(tp+': opción inválida para '+k);
   if(d.t==='bool'&&![true,false,0,1,'true','false','no','si','sí','0','1'].includes(v))throw new Error(tp+': booleano inválido para '+k);
   if(d.t==='hid'||d.t==='ro')throw new Error(tp+': propiedad no editable '+k);
   if(tp==='Organico'&&k==='elems'){let e=v;if(typeof e==='string'){try{e=JSON.parse(e)}catch{throw new Error('Organico: elems no es JSON válido')}}if(!Array.isArray(e)||!e.length)throw new Error('Organico: elems debe ser una lista no vacía');}
   if(k==='color'&&!/^#[0-9a-f]{6}$/i.test(String(v)))throw new Error(tp+': color inválido');
  }
  const ref=c.ref||c.nombre||c.name;if(ref){const key=String(ref).replace(/^@/,'');if(refs.has(key))throw new Error('Referencia repetida: '+key);refs.set(key,T)}
  if(['Dim','Texto','Linea','Zona','Grid'].includes(tp))notes.push('Hay elementos de plano en la escena: '+(c.etiqueta||tp));
 }
 if(creates&&!solids)notes.push('No se detectaron sólidos 3D; revisá si faltan volúmenes.');
 return [...new Set(notes)];
}
function aiDemoScene(){return {modo:'modelo3d',explicacion:'Escena de demostración generada localmente, sin depender de una IA externa. Vaca anatómica bajo un árbol ramificado, sobre terreno con sombra geométrica aproximada. Las dimensiones son nominales y todas las piezas son editables.',comandos:[
 {accion:'modelo',modelo:'suelo',ref:'terreno',zona:'Terreno',props:{largo:9200,ancho:7600}},
 {accion:'modelo',modelo:'sombra',ref:'sombra',zona:'Sombra',props:{px:-650,py:50,largo:6800,ancho:6100}},
 {accion:'modelo',modelo:'arbol_frondoso',ref:'arbol',zona:'Árbol',props:{px:-1100,py:500,altura:6300}},
 {accion:'modelo',modelo:'vaca',ref:'vaca',zona:'Vaca',props:{px:650,py:-650,altura:1500,rz:180}}
]}}

// Generación → construcción provisional → inspección → corrección. El documento
// original no cambia hasta que el usuario aplica la propuesta.
function aiCanInspect(plan){
 const cmds=plan&&(plan.comandos||plan.commands);
 return !!(plan&&(['3D','mixta'].includes(aiRepresentation(plan)))&&Array.isArray(cmds)&&cmds.length&&cmds.every(c=>{
  const a=String(c.accion||c.action||'crear').toLowerCase();
  return ['crear','create','modelo','asset'].includes(a)&&aiType(c.tipo||c.type||c.tipo_objeto)!=='Params'&&
   !Object.values(c.props||c.properties||c.propiedades||c.params||c.parametros||{}).some(v=>typeof v==='string'&&v.startsWith('='));
 }));
}
function aiInspect(plan,visual=false){
 if(!aiCanInspect(plan))throw new Error('La evaluación provisional admite modelos nuevos sin expresiones ejecutables.');
 const original=doc;let result;
 try{
  // Aislado también de las expresiones y objetos existentes: un diseño generativo nuevo es autónomo.
  doc={objects:[],blobs:{},layers:[]};
  const r=aiApply(plan,{noSnap:true,preview:true}),parts=[],errors=[...r.warn],bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  let triangles=0;
  for(const id of r.made){
   const o=byId(id),g=r.runtime[id];if(!o||!g||g.error||!o.vis)continue;
   if(!g.polys){if(TYPES[o.type].kind==='solid')errors.push(o.label+': sin geometría');continue}
   if(!g.polys.length){errors.push(o.label+': sólido vacío');continue}
   const bb=C.bbox(g.polys);if(!bb.every(Number.isFinite)){errors.push(o.label+': límites no finitos');continue}
   const n=C.triangleCount(g.polys);triangles+=n;
   for(let k=0;k<3;k++){bounds[k]=Math.min(bounds[k],bb[k]);bounds[k+3]=Math.max(bounds[k+3],bb[k+3])}
   parts.push({id,tipo:o.type,zona:o.p.layer,nombre:o.label,limites:bb.map(x=>Math.round(x*100)/100),triangulos:n});
  }
  if(!parts.length)errors.push('No hay sólidos visibles válidos.');
  const report={piezas:parts.length,triangulos:triangles,limites:bounds.every(Number.isFinite)?bounds.map(x=>Math.round(x*100)/100):null,errores:[...new Set(errors)],partes:parts};
  Object.assign(report,aiGeometrySummary(parts,report.limites,plan.medidas));
  result={report,images:visual&&parts.length?aiInspectViews(parts,r.runtime):[]};
 }finally{doc=original}
 return result;
}
function aiInspectViews(parts,rt){
 if(!THREE||!renderer)return [];
 const temp=new THREE.Scene(),images=[],all=new THREE.Box3(),v=new THREE.Vector3();
 try{
  temp.background=new THREE.Color(0x303846);
  const hemi=new THREE.HemisphereLight(0xffffff,0x667788,1.65);temp.add(hemi);
  const light=new THREE.DirectionalLight(0xffffff,2.1);light.position.set(2,-3,5);temp.add(light);
  for(const p of parts){const o=byId(p.id);temp.add(meshOf(rt[p.id].polys,p.id,false,o.p.color,o.p.acab));const bb=C.bbox(rt[p.id].polys);all.expandByPoint(v.set(...bb.slice(0,3)));all.expandByPoint(v.set(...bb.slice(3,6)))}
  if(all.isEmpty())return [];
  const center=all.getCenter(new THREE.Vector3()),size=Math.max(...all.getSize(new THREE.Vector3()).toArray(),1);
  const cam=new THREE.PerspectiveCamera(40,1,Math.max(.01,size/10000),size*20);cam.up.set(0,0,1);
  const src=renderer.domElement,aspect=src.width/Math.max(1,src.height);cam.aspect=aspect;cam.updateProjectionMatrix();
  for(const direction of [[1,-1,.8],[0,-1,0],[1,0,0],[0,-.001,1]]){
   cam.position.copy(center).addScaledVector(new THREE.Vector3(...direction).normalize(),size*1.9/Math.min(1,aspect));cam.lookAt(center);renderer.render(temp,cam);
   const cv=document.createElement('canvas'),k=Math.min(1,800/Math.max(src.width,src.height));cv.width=Math.max(1,Math.round(src.width*k));cv.height=Math.max(1,Math.round(src.height*k));cv.getContext('2d').drawImage(src,0,0,cv.width,cv.height);
   images.push(cv.toDataURL('image/jpeg',.82));
  }
 }catch(e){return []}finally{try{dispose(temp);renderer.render(scene,camera)}catch{}}
 return images;
}
function aiReviewPrompt(q,plan,report,visual){return aiPrompt(q)+'\nREVISIÓN DE TU PROPUESTA ANTERIOR. '+(visual?'Se adjuntan vistas: isométrica, frente, lateral y superior. ':'No hay imágenes; evaluá los límites y la geometría reportada. ')+'Compará contra el pedido: elementos ausentes, silueta, escala, orientación, apoyo y detalles. Si está bien, devolvé el plan completo sin cambiarlo. Si hay defectos, devolvé el plan completo corregido, sin acciones modificar/borrar ni expresiones ejecutables. No agregues texto fuera del JSON.\nPLAN ANTERIOR:\n'+JSON.stringify(plan)+'\nINFORME GEOMÉTRICO:\n'+JSON.stringify(report)}
async function aiRefineGenerated(q,initial,signal,onProgress){
 let current=initial,inspection=null,reviewed=false,attempts=0,notice='';
 if(!aiCanInspect(current))return {plan:current,inspection,reviewed,attempts,notice:'Evaluación automática no aplicable a ediciones o expresiones.'};
 for(let step=0;step<3;step++){
  if(signal.aborted)throw new Error('Cancelado');
  onProgress('Construyendo y evaluando propuesta '+(step+1)+'…');
  try{inspection=aiInspect(current,true)}catch(e){inspection={report:{piezas:0,errores:[String(e.message||e)]},images:[]}}
  if(step===2)break;
  // Una revisión visual incluso si la geometría no tiene errores; una segunda solo si hay fallas.
  if(step===1&&!inspection.report.errores.length)break;
  onProgress('IA revisando geometría y detalles…');
  try{
   const images=inspection.images.map(u=>{const raw=atob(u.split(',')[1]),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));return new File([bytes],'vista.jpg',{type:'image/jpeg'})});
   const limits=SAMPLE.limits?await SAMPLE.limits():null,max=limits&&limits.images?limits.images.maxCount:0;
   const sent=images.slice(0,Math.max(0,max));
   const candidate=await SAMPLE.json(aiReviewPrompt(q,current,inspection.report,sent.length>0),{...(sent.length?{images:sent}:{}),signal,cache:false,modelTier:'complex'});
   if(!aiCanInspect(candidate))throw new Error('La corrección no es un diseño nuevo autónomo');
   // Nunca sustituir una versión válida por una versión que tenga más errores.
   const check=aiInspect(candidate,false);attempts++;
   if(check.report.errores.length>inspection.report.errores.length||(!check.report.piezas&&inspection.report.piezas)){notice='Se descartó una corrección que empeoraba la geometría.';break}
   reviewed=reviewed||sent.length>0;current=candidate;
  }catch(e){if(signal.aborted)throw e;notice='Revisión IA incompleta: '+String(e.message||e);break}
 }
 return {plan:current,inspection,reviewed,attempts,notice};
}

function aiAssetDoc(){return `
MODELOS SEMÁNTICOS DE ALTA CALIDAD (solo modelo3d): cuando el objeto coincide, usá el comando
{"accion":"modelo","modelo":"vaca | arbol_frondoso | suelo | sombra","ref":"nombre_unico","zona":"Nombre","props":{"px":0,"py":0,"pz":0,"rz":0}}
El motor los convierte en piezas CAD editables con detalles. No dupliques sus partes con primitivas.
vaca: altura nominal 1500 mm, cabeza hacia +X; props opcionales altura, color, cuernos (booleano).
arbol_frondoso: altura nominal 6300 mm, ramas y follaje de varios tonos; props altura, color, color_tronco.
suelo: props largo, ancho, color; dejar rz=0. sombra: props largo, ancho, color; es aproximación geométrica.
Colocá vaca y árbol sin atravesarse, con la vaca dentro de la sombra; elegí suelo y sombra coherentes con la copa.
Para otros objetos usá los tipos CAD disponibles: descomponé por anatomía/estructura, articulaciones, detalles, material y silueta. Nunca sustituyas un objeto reconocible por una caja o cilindro simbólico.
Antes de devolver el JSON, comprobá todas las partes esenciales, posición relativa, escala, apoyo, intersecciones no deseadas y aspecto desde frente, perfil y arriba. Cada objeto necesita los rasgos que lo hacen reconocible. No agregues texto, cotas ni líneas 2D si no se piden.
`}

function aiPrompt(req){return `Sos el asistente de WebCAD, un CAD web paramétrico parecido a FreeCAD. Clasificá el dominio independientemente de la representación:
- categoria: ${AI_CATEGORIES.join(' | ')}. Ejemplo: una nave puede ser industrial y 2D o 3D; un árbol es organico y 3D; un plano eléctrico es electrico y 2D.
- representacion: "2D" para dibujos, "3D" para sólidos, "mixta" si se piden ambos. No confundas el dominio con la vista.
- origen: "texto", "fotografia", "importacion" o "edicion".
Respondé SOLO con un objeto JSON en un bloque de código copiable, sin texto alrededor. Contrato v2: números y booleanos nativos, tipos y propiedades exactos, ref único en cada creación; Organico.elems es una lista JSON, no un texto escapado.
{"schema_version":2,"proyecto":{"nombre":"Nombre del diseño","categoria":"general","subcategoria":"","representacion":"3D","origen":"texto","unidades":"mm"},"explicacion":"2 a 4 oraciones en español con lo que hiciste y los supuestos que tomaste","zonas":["cada objeto y sus zonas con color"],"comandos":[...]}
Elegí los valores reales del proyecto, no copies los valores del ejemplo. Los formatos antiguos con "modo":"planta" o "modelo3d" siguen siendo compatibles, pero no incluyas modo en v2.
REGLAS PARA DIBUJO, BIM Y COMANDOS GENERALES:
Cada comando es uno de:
{"accion":"crear","ref":"nombre_corto","tipo":"<Tipo>","etiqueta":"Nombre visible","props":{...}}
{"accion":"modificar","id":"<id existente o @ref>","props":{...},"etiqueta":"opcional"}
{"accion":"borrar","id":"<id existente>"}
{"accion":"capa","nombre":"NOMBRE","color":"#rrggbb","tipo_linea":"cont|trazos|eje"}
Reglas:
- Unidades en milímetros. Planta en el plano XY (X a la derecha, Y hacia arriba), Z hacia arriba. Rotaciones en grados.
- Para referirte a un objeto creado en esta misma respuesta usá "@ref" en una propiedad de tipo ref. Para objetos existentes usá su id.
- Las listas de puntos van como texto "x,y; x,y; …". Las separaciones de ejes como "6000*4" (4 vanos de 6000) o "6000,8000,6000".
- Las aberturas se encadenan: la primera usa base=@muro y wall=@muro; la segunda en el mismo muro usa base=@abertura1 y wall=@muro, y así. "at" se mide en mm desde el primer punto del muro a lo largo de su recorrido, y la abertura debe entrar en un solo tramo recto.
- Columns se ubica en todos los cruces de un Grid (usá skip para omitir cruces como "A1, C3").
- Poné cada cosa en una capa adecuada (S-EJES, S-COLUMNAS, A-MUROS, A-ABERTURAS, E-EQUIPOS, C-CIRCULACION, Z-LOCALES, COTAS, TEXTOS) y agregá cotas generales y nombres de locales cuando sea un plano nuevo.
- Usá medidas habituales de la práctica cuando el pedido no las diga y mencionalo en la explicación. No inventes normas.
- No repitas objetos que ya existen salvo que te lo pidan. Máximo 150 comandos.
Tipos disponibles (propiedad=tipo (valor por defecto)); además todos los sólidos aceptan color="#rrggbb" y mat:
${aiTypesDoc()}
Objetos que ya hay en el documento:
${aiDocSummary()}
Pedido del ingeniero:
${req}
REGLAS 3D (representación "3D" o "mixta"; antes "modelo3d"): Z hacia arriba, milímetros, todo apoyado en z=0. Medidas reales del mundo (una vaca mide unos 2,2 m de largo y 1,4 m de alto a la cruz; un árbol de sombra, 5 a 8 m). Cada comando lleva "zona" ("Objeto · Parte"), que WebCAD convierte en capa.
${rules3D()}
${aiAssetDoc()}`}
// nombre de tipo tal como lo escriba cualquier IA (Claude, ChatGPT, Gemini): en inglés o en español, con o sin mayúsculas
const AI_TALIAS={cubo:'Box',caja:'Box',prisma:'Box',cilindro:'Cylinder',cono:'Cone',esfera:'Sphere',elipsoide:'Ellipsoid',toroide:'Torus',toro:'Torus',croquis:'Sketch',boceto:'Sketch',extrusion:'Pad',vaciado:'Pocket',revolucion:'Revolution',booleana:'Boolean',booleano:'Boolean',matriz:'Array',polar:'Polar',simetria:'Mirror',muro:'Wall',linea:'Linea',cota:'Dim',texto:'Texto',zona:'Zona',equipo:'Equipo',ejes:'Grid',columnas:'Columns',abertura:'Opening'};
function aiType(t){if(!t)return '';t=String(t).trim();if(Object.hasOwn(TYPES,t))return t;const k=t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();for(const n of Object.keys(TYPES))if(n.toLowerCase()===k)return n;return Object.hasOwn(AI_TALIAS,k)?AI_TALIAS[k]:t}
// lee el JSON de una respuesta pegada: con bloque de código, texto alrededor, comas de más o comentarios
function aiParseLoose(t){
 // Conservar primero cualquier JSON válido: no alterar entidades o escapes que sean datos.
 if(String(t??'').length>2000000)throw new Error('Respuesta demasiado grande (máximo 2 MB)');
 t=String(t??'').replace(/^\uFEFF/,'').trim();
 // Markdown copiado como texto: ChatGPT puede exportar la sangría como &#x20;
 // y un salto de línea duro como una barra invertida al final de cada línea.
 const deMarkdown=s=>s.replace(/\\(?=\r?$)/gm,'').replace(/^[ \t]*(?:(?:&#x(?:20|a0);|&#(?:32|160);|&nbsp;)[ \t]*)+/gim,m=>m.replace(/&#x(?:20|a0);|&#(?:32|160);|&nbsp;/gi,' '));
 const extract=s=>{const fence=s.match(/```(?:json)?[ \t]*\r?\n([\s\S]*?)```/i);if(fence)s=fence[1];const a=s.indexOf('{'),b=s.lastIndexOf('}');return a>=0&&b>=a?s.slice(a,b+1):s.trim()};
 // Quitar comentarios y comas finales únicamente fuera de las cadenas JSON.
 const tidy=s=>{let out='',quoted=false,escaped=false;for(let i=0;i<s.length;i++){
  const c=s[i],n=s[i+1];
  if(quoted){out+=c;if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')quoted=false;continue}
  if(c==='"'){quoted=true;out+=c;continue}
  if(c==='/'&&n==='/'){while(i+1<s.length&&!/[\r\n]/.test(s[i+1]))i++;continue}
  if(c==='/'&&n==='*'){const j=s.indexOf('*/',i+2);if(j<0)return s;out+=' ';i=j+1;continue}
  out+=c;
 }let clean='',inside=false,escp=false;for(let i=0;i<out.length;i++){
  const c=out[i];if(inside){clean+=c;if(escp)escp=false;else if(c==='\\')escp=true;else if(c==='"')inside=false;continue}
  if(c==='"'){inside=true;clean+=c;continue}
  if(c===','&&/^\s*[}\]]/.test(out.slice(i+1)))continue;
  clean+=c;
 }return clean};
 // Primero JSON estricto, incluso si viene serializado como una cadena JSON.
 const read=s=>{let v=JSON.parse(s);for(let i=0;i<2&&typeof v==='string';i++)v=JSON.parse(v);if(!v||typeof v!=='object')throw new Error('Se esperaba un objeto o una lista JSON');return v};
 let error;
 const strict=[t,extract(t)];for(const s of new Set(strict)){try{return read(s)}catch(e){error=e}}
 const markdown=deMarkdown(t),clean=[...new Set([markdown,extract(markdown)])];
 for(const s of clean){try{return read(s)}catch(e){error=e}}
 for(const s of new Set([...strict,...clean])){try{return read(tidy(s))}catch(e){error=e}}
 // Solo revertir una capa de escape Markdown cuando hay dos señales independientes
 // del copiado y TODAS las secuencias de barras están duplicadas. No adivinar
 // comillas, cadenas truncadas ni mezclar escapes normales con duplicados.
 if(/&#x20;|&#32;|&nbsp;|&#xA0;|&#160;/i.test(t)&&/\\\r?\n/.test(t)){
  const candidates=[];
  for(const s of clean){const runs=s.match(/\\+/g)||[];if(!runs.length||runs.some(r=>r.length%2))continue;
   try{const v=read(s.replace(/\\\\/g,'\\')),cs=Array.isArray(v)?v:v.comandos||v.commands;
    if(!Array.isArray(cs))continue;
    for(const c of cs){const p=c.props||c.properties||c.propiedades||{};if(typeof p.elems==='string'&&!Array.isArray(JSON.parse(p.elems)))throw new Error('Esqueleto inválido')}
    candidates.push(v);
   }catch(e){error=e}
  }
  const unique=new Map(candidates.map(v=>[JSON.stringify(v),v]));if(unique.size===1)return unique.values().next().value;if(unique.size>1)throw new Error('Respuesta ambigua; copiá el bloque JSON original');
 }
 throw new Error(error?.message||'sin JSON');
}
// zona del objeto → capa de WebCAD (se crea si no existe, con el color de la zona)
function aiLayer(name,color){name=String(name).trim().slice(0,60);if(!name)return '0';const L=layers();if(!L.some(x=>x.n===name))L.push({n:name,c:/^#[0-9a-f]{6}$/i.test(color||'')?color:'#e6e9f2',lt:'cont',vis:true});return name}
// Preflight conservador: evita materializar matrices orgánicas muy densas en
// el hilo de interfaz. Unidades de trabajo heurísticas, no polígonos medidos.
// Conserva el JSON y todas sus resoluciones, sin simplificar ni omitir piezas.
function aiPreflight(plan){
 const cmds=Array.isArray(plan)?plan:(plan?.comandos||plan?.commands||[]),refs=new Map(),risks=[];
 for(const c of cmds){
  const tp=aiType(c.tipo||c.type||c.tipo_objeto),p=c.props||c.properties||c.propiedades||c.params||c.parametros||{};let cost=0;
  if(tp==='Organico'){
   let e=p.elems;if(typeof e==='string'){try{e=JSON.parse(e)}catch{e=[]}}
   const n=Array.isArray(e)?Math.max(1,e.length):1,r=Math.max(16,Math.min(140,Number(p.res)||72));
   cost=r*r*n;
  }else if(tp==='Array'||tp==='Polar'){
   const n=Number(p.count??(tp==='Array'?3:6)),source=refs.get(String(p.src||'').replace(/^@/,''))||0;cost=source*Math.max(1,n||1);
   if(cost>400000)risks.push({ref:c.ref||c.etiqueta||tp,tipo:tp,estimacion:Math.round(cost),count:n});
  }
  const ref=c.ref||c.nombre||c.name;if(ref)refs.set(String(ref).replace(/^@/,''),cost);
 }
 return {ok:risks.length===0,risks};
}
function aiRequireBudget(plan){
 const r=aiPreflight(plan);if(!r.ok)throw new Error('Modelo complejo: '+r.risks.map(x=>x.ref+' ('+x.count+' copias)').join(', ')+'. El JSON queda intacto; se necesita un motor por etapas para importar estos detalles sin bloquear la interfaz.');return r;
}
function aiApply(plan,opt={}){plan=aiExpandAssets(plan);aiValidate3D(plan);if(!(opt.prepare&&opt.compact))aiRequireBudget(plan);const cmds=Array.isArray(plan)?plan:plan&&(plan.comandos||plan.commands);if(!Array.isArray(cmds))throw new Error('La respuesta no trae una lista de comandos');
 if(!opt.noSnap){undo.push(snap());redo.length=0}const refs=Object.create(null),made=[],warn=[],rv=v=>typeof v==='string'&&v.startsWith('@')?(refs[v.slice(1)]||v):v;
 for(const c of cmds.slice(0,300)){try{const tp=aiType(c.tipo||c.type||c.tipo_objeto),ac=String(c.accion||c.action||(tp?'crear':'')).toLowerCase();
  if(ac==='crear'||ac==='create'){const T=TYPES[tp];if(!T||tp==='DXF'||tp==='Mesh'||tp==='Lib'){warn.push('Tipo no disponible: '+tp);continue}const p={};for(const d of T.P)p[d.k]=d.d;
   for(const [k,v] of Object.entries(c.props||c.properties||c.propiedades||c.params||c.parametros||{})){const d=T.P.find(x=>x.k===k);if(!d){warn.push(`${tp}: propiedad “${k}” ignorada`);continue}let val=rv(v);if(d.t==='ref'&&typeof val==='string'&&refs[val.replace(/^@/,'')])val=refs[val.replace(/^@/,'')];if((d.t==='num'||d.t==='int')&&typeof val==='string'&&!val.startsWith('='))val=parseFloat(val.replace(',','.'));if(d.t==='bool')val=!(val===false||val===0||/^(false|no|0)$/i.test(String(val)));if(d.t==='area'&&val&&typeof val==='object')val=JSON.stringify(val);p[k]=val}
   {const zn=c.zona||c.capa||c.zone||c.layer;if(T.P.some(d=>d.k==='layer')){if(zn)p.layer=aiLayer((opt.prefix?opt.prefix+' · ':'')+zn,p.color);else if(tp==='Rotulo')p.layer=aiLayer((opt.prefix?opt.prefix+' · ':'')+'Textos','#ffd23f')}}
   const o={id:uniq(tp),type:tp,label:String(c.etiqueta||c.label||uniq(T.l.split(' ')[0])).slice(0,80),vis:true,p};doc.objects.push(o);const rk=c.ref||c.nombre||c.name;if(rk)refs[String(rk).replace(/^@/,'')]=o.id;made.push(o.id);
   for(const k of ['base','src','a','b','sketch','s1','s2']){if(typeof p[k]==='string'&&p[k]){const x=byId(p[k]);if(x)x.vis=false}}}
  else if(ac==='modificar'||ac==='update'){const o=byId(rv(c.id));if(!o){warn.push('No existe '+c.id);continue}for(const [k,v] of Object.entries(c.props||{}))if(TYPES[o.type].P.some(d=>d.k===k))o.p[k]=rv(v);if(c.etiqueta)o.label=String(c.etiqueta).slice(0,80)}
  else if(ac==='borrar'||ac==='delete'){const id=rv(c.id);doc.objects=doc.objects.filter(o=>o.id!==id)}
  else if(ac==='capa'||ac==='layer'){const L=layers(),x=L.find(y=>y.n===c.nombre);if(x){if(c.color)x.c=c.color;if(c.tipo_linea)x.lt=c.tipo_linea}else L.push({n:String(c.nombre||'CAPA'),c:c.color||'#e6e9f2',lt:c.tipo_linea||'cont',vis:true})}
  else warn.push('Acción desconocida: '+ac)}catch(e){warn.push(String(e.message||e))}}
 if(opt.prepare)return {made,warn};
 const runtime=opt.preview?recompute({preview:true}):(sel=made.slice(-1),recompute(),RT);const errs=made.filter(id=>runtime[id]&&runtime[id].error).map(id=>byId(id).label+': '+runtime[id].error);return {made,warn:warn.concat(errs),...(opt.preview?{runtime}:{})}}
// PERF-001: cálculo cancelable y transaccional de nuevos modelos autónomos.
// No usa un segundo motor: toma las mismas definiciones de documento/TYPES de
// la página, el mismo Core y la misma versión de three.js del importmap.
const CAD_WORKER_TYPES=new Set(['Box','Cylinder','Sphere','Cone','Torus','Ellipsoid','Organico','Rotulo','Sketch','Pad','Pocket','Revolution','Boolean','Array','Polar','Mirror','Loft','Groove']);
let CAD_JOB=null;
function aiWorkerEligible(plan){
 if(!aiCanInspect(plan))return false;
 const refs=new Set();
 for(const c of plan.comandos||plan.commands||[]){
  const tp=aiType(c.tipo||c.type||c.tipo_objeto),T=TYPES[tp],p=c.props||c.properties||c.propiedades||c.params||c.parametros||{};
  if(!CAD_WORKER_TYPES.has(tp)||!T)return false;
  for(const d of T.P)if(d.t==='ref'&&p[d.k]&&!refs.has(String(p[d.k]).replace(/^@/,'')))return false;
  if(tp==='Sketch'&&p.prof==='dxf')return false;
  const ref=c.ref||c.nombre||c.name;if(ref)refs.add(String(ref).replace(/^@/,''));
 }
 return true;
}
function cadWorkerSource(){
 const script=document.querySelector('script[type="module"]').textContent;
 const begin='/* CAD_WORKER_MODEL_'+'START */',end='/* CAD_WORKER_MODEL_'+'END */';
 const a=script.indexOf(begin),b=script.indexOf(end);
 if(a<0||b<=a)throw new Error('No se encontró el módulo de geometría del Worker');
 const imports=JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports;
 const three=new URL(imports.three,document.baseURI).href;
 const model=script.slice(a+begin.length,b);
 return 'import * as THREE from '+JSON.stringify(three)+';\n'+$('core').textContent+'\nconst C=globalThis.Core,D2R=Math.PI/180;\n'+model+'\n'+
 '('+function(){
  self.onmessage=e=>{
   const started=performance.now();
   try{
    doc={objects:e.data.objects,blobs:{},layers:[]};
    const rt=Object.create(null),E=engine(),stats=[],storage=new Set();let polys=0,logicalPolys=0;
    const get=id=>{if(!id||!rt[id]||rt[id].error)throw new Error('Referencia de geometría no disponible: '+id);return rt[id]};
    for(const [i,o] of doc.objects.entries()){
     self.postMessage({kind:'progress',done:i,total:doc.objects.length,label:o.label});
     const t=performance.now(),rp=resolve(o,E),r=TYPES[o.type].build(rp,get,o,E);
     if(!r||r.error||r.polys&&!r.polys.length)throw new Error(o.label+': geometría vacía o inválida');
     const P=r.polys,stored=C.isCompact(P)?P.source:P;if(stored&&!storage.has(stored)){storage.add(stored);polys+=stored.length}logicalPolys+=P?.length||0;
     if(logicalPolys>2500000)throw new Error('Presupuesto de 2.500.000 caras lógicas superado');
     if(polys>250000)throw new Error('Presupuesto total de 250.000 polígonos superado; no se redujo la resolución.');
     r.rp=rp;rt[o.id]=r;stats.push({id:o.id,label:o.label,polygons:r.polys?.length||0,compact:C.isCompact(r.polys),ms:Math.round(performance.now()-t)});
    }
    self.postMessage({kind:'progress',done:doc.objects.length,total:doc.objects.length,label:'Transfiriendo geometría'});
    self.postMessage({kind:'result',rt,stats,polys,logicalPolys,ms:Math.round(performance.now()-started)});
   }catch(err){self.postMessage({kind:'error',message:String(err.message||err)})}
  };
 }.toString()+')();';
}
function cadJobProgress(p){
 const bar=$('cadjob');bar.hidden=false;$('cadjobprogress').max=Math.max(1,p.total);$('cadjobprogress').value=p.done;
 $('cadjobtext').textContent=p.done+'/'+p.total+' · '+p.label;
}
function cadCancelJob(){if(!CAD_JOB)return false;CAD_JOB.cancel();return true}
function cadBuildInWorker(objects,onProgress){
 if(CAD_JOB)return Promise.reject(new Error('Ya hay una construcción en curso'));
 if(typeof Worker!=='function')return Promise.reject(new Error('Este navegador no admite Web Workers; no se inició el cálculo.'));
 return new Promise((resolve,reject)=>{
  let w,url,timer,settled=false;
  const finish=(err,data)=>{if(settled)return;settled=true;clearTimeout(timer);try{w?.terminate()}catch{}if(url)URL.revokeObjectURL(url);CAD_JOB=null;$('cadjob').hidden=true;err?reject(err):resolve(data)};
  try{
   url=URL.createObjectURL(new Blob([cadWorkerSource()],{type:'text/javascript'}));w=new Worker(url,{type:'module'});
   CAD_JOB={cancel:()=>finish(new Error('Construcción cancelada; el proyecto no cambió.'))};
   $('cadjobcancel').onclick=cadCancelJob;
   const progress=p=>{cadJobProgress(p);if(onProgress)onProgress({done:p.done,total:p.total,label:p.label})};
   w.onmessage=e=>{const p=e.data;if(p.kind==='progress'){try{progress(p)}catch(err){finish(err)}}else if(p.kind==='result')finish(null,p);else if(p.kind==='error')finish(new Error(p.message));};
   w.onerror=e=>{e.preventDefault();finish(new Error('Worker: '+(e.message||'no se pudo iniciar el motor')))};
   w.onmessageerror=()=>finish(new Error('No se pudo transferir la geometría del Worker'));
   timer=setTimeout(()=>finish(new Error('Tiempo máximo de construcción (90 s). El proyecto no cambió.')),90000);
   progress({done:0,total:objects.length,label:'Iniciando motor de geometría'});
   if(!settled)w.postMessage({objects});
  }catch(e){finish(e)}
 });
}
async function aiApplyAsync(plan,opt={}){
 if(CAD_JOB)throw new Error('Ya hay una construcción en curso');
 let expanded=aiExpandAssets(plan);aiValidate3D(expanded);
 if(!opt.compact)aiRequireBudget(expanded);
 else{
  // No tocar el JSON original. Sólo habilitar compactación en las matrices
  // identificadas como costosas; el Worker exige prueba exacta de separación.
  const risks=new Set(aiPreflight(expanded).risks.map(x=>x.ref));
  expanded=JSON.parse(JSON.stringify(expanded));
  for(const c of expanded.comandos||expanded.commands||[]){const tp=aiType(c.tipo||c.type||c.tipo_objeto);if((tp==='Array'||tp==='Polar')&&risks.has(c.ref||c.etiqueta||tp)){const p=c.props||c.properties||c.propiedades||c.params||c.parametros||(c.props={});p.compacto=true}}
 }
 if(!aiWorkerEligible(expanded))throw new Error('El Worker admite modelos 3D nuevos, autónomos y sin expresiones; no se modificó el proyecto.');
 const original=doc,signature=JSON.stringify([doc.objects,doc.layers]);
 const remove=new Set(opt.replaceIds||[]);
 for(const o of doc.objects)if(!remove.has(o.id)&&TYPES[o.type].P.some(d=>d.t==='ref'&&remove.has(o.p[d.k])))throw new Error('El modelo tiene referencias externas; no se puede reemplazar de forma aislada.');
 const draft={...doc,objects:JSON.parse(JSON.stringify(doc.objects)).filter(o=>!remove.has(o.id)),layers:doc.layers?JSON.parse(JSON.stringify(doc.layers)):undefined};
 let staged;
 try{doc=draft;staged=aiApply(expanded,{noSnap:true,prepare:true,compact:!!opt.compact,prefix:opt.prefix||''})}finally{doc=original}
 if(staged.warn.length)throw new Error(staged.warn.join(' · '));
 const ids=new Set(staged.made),objects=draft.objects.filter(o=>ids.has(o.id));
 if(!objects.length)throw new Error('El modelo no contiene objetos nuevos');
 const built=await cadBuildInWorker(objects,opt.onProgress);
 if(doc!==original||JSON.stringify([doc.objects,doc.layers])!==signature)throw new Error('El documento cambió durante la construcción; no se aplicó el modelo.');
 // Reusar geometría existente, incluyendo archivos importados y sus prototipos.
 const rt={};for(const o of draft.objects){
  if(ids.has(o.id)){
   const g=built.rt[o.id];if(!g||g.error)throw new Error('Resultado incompleto del Worker: '+o.label);
   if(g.M)g.M=new THREE.Matrix4().fromArray(g.M.elements);if(C.isCompact(g.polys))C.reviveCompact(g.polys);
   CAD_WORKER_CACHE.set(g,{type:o.type,key:JSON.stringify(g.rp)});rt[o.id]=g;
  }else if(RT[o.id])rt[o.id]=RT[o.id];
 }
 const oldSel=sel,priorRT=RT,priorUndo=undo.slice(),priorRedo=redo.slice();
 try{
  undo.push(snap());if(undo.length>60)undo.shift();redo.length=0;doc=draft;RT=rt;sel=[];
  render();renderTree();renderProps();save();
 }catch(err){doc=original;RT=priorRT;sel=oldSel;undo.splice(0,undo.length,...priorUndo);redo.splice(0,redo.length,...priorRedo);try{render();renderTree();renderProps()}catch{}throw err}
 return {...staged,stats:built.stats,polys:built.polys,logicalPolys:built.logicalPolys,ms:built.ms};
}

function aiCompactOffer(el,plan,photo,replace,error){
 if(!el)return;el.textContent='No se inició la construcción: '+error.message;
 let eligible=false;try{eligible=aiWorkerEligible(aiExpandAssets(plan))}catch{}
 if(!eligible)return;
 const p=document.createElement('p');p.textContent='Podés intentar la construcción con matrices compactas. Conserva todas las copias, medidas y resolución. Sólo se aplica si el motor certifica que los componentes son sólidos cerrados separados; si no, se cancela sin cambiar el proyecto.';
 const b=document.createElement('button');b.type='button';b.className='btn';b.id=photo?'phcompact':'aicompact';b.textContent='Crear con matrices compactas (sin reducir detalle)';
 b.onclick=async()=>{try{$('modal').classList.remove('on');if(photo)await phApplyAsync(plan,replace,null,true);else{const r=await aiApplyAsync(plan,{compact:true});look3D(r.made.filter(id=>RT[id]?.polys&&byId(id)?.vis));say('Asistente: '+r.made.length+' objetos creados con matrices compactas')}}catch(e){say('No se pudo aplicar: '+e.message);el.textContent='No se pudo aplicar: '+e.message}};
 el.append(p,b);
}
function aiCompactStats(id){const P=RT[id]?.polys;if(!P)return null;return {compact:C.isCompact(P),polygons:P.length,sourcePolygons:C.isCompact(P)?P.source.length:P.length,triangles:C.triangleCount(P),bounds:C.bbox(P),volume:C.volume(P),proof:C.isCompact(P)?{...P.proof}:null}}
let AIPLAN=null,AICTL=null;
function aiDialog(){const ex=['Una vaca bajo la sombra de un árbol frondoso, escena 3D detallada','Nave industrial de 48 × 24 m con ejes cada 6 m en X y 8 m en Y, columnas de 400 × 400 y muro perimetral de 200 mm','Agregá 2 portones de 4 m en el muro sur y una puerta peatonal cerca de la esquina','Ubicá 6 equipos de 3 × 2 m en dos filas con pasillo central de 4 m y acotalos','Dividí la planta en zona de producción, depósito y oficinas, con nombres y superficies'];
 modal(`<h2>Asistente de IA</h2><p class="msg">Describí lo que querés dibujar. El asistente arma planos técnicos o modelos 3D detallados y editables. Revisá la propuesta antes de aplicarla. Todo queda editable y se puede deshacer.</p>
 <textarea id="aiq" style="width:100%;min-height:110px;font:16px/1.45 Inter,sans-serif;padding:8px;border:1px solid var(--line);border-radius:6px;background:var(--bg)" placeholder="Por ejemplo: nave de 60 × 30 m con columnas cada 6 m…"></textarea>
 <div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">${ex.map((t,i)=>`<button type="button" class="btn g" data-ex="${i}" style="font-size:12.5px;min-height:32px;padding:4px 8px">${esc(t.length>48?t.slice(0,46)+'…':t)}</button>`).join('')}</div><div id="aio" class="msg" aria-live="polite"></div>`,
  [['Generar',()=>{aiRun();return false}],['Probar escena 3D',()=>{aiShow(aiDemoScene());return false}],['Desde una foto…',()=>{setTimeout(photoDialog,0)}],['Copiar pedido para la IA',()=>{const q=$('aiq').value.trim();if(!q){say('Escribí el pedido primero');return false}try{navigator.clipboard.writeText(aiPrompt(q)).then(()=>{$('aio').textContent='Copiado. Pegalo en Claude, ChatGPT o Gemini y traé la respuesta completa con “Pegar respuesta”.'},()=>{$('aio').textContent='No se pudo copiar'})}catch{$('aio').textContent='No se pudo copiar'}return false}],['Pegar respuesta',()=>{aiPaste();return false}],['Cerrar',()=>{AICTL&&AICTL.abort()}]]);
 $('mbody').querySelector('[data-ex]')&&($('mbody').onclick=e=>{const b=e.target.closest('[data-ex]');if(b)$('aiq').value=ex[+b.dataset.ex]});if(!SAMPLE)$('aio').textContent='Para que el asistente responda solo, abrí WebCAD desde el link de Claude. Desde el archivo del escritorio podés usar “Copiar pedido para Claude” y “Pegar respuesta”.'}
// ¿el resultado es un modelo 3D (objeto, animal, escena) y no un plano de planta?
function aiIs3D(plan,r){const rep=aiRepresentation(plan);if(rep)return rep!=='2D';const PL=new Set(['Grid','Columns','Wall','Opening','Equipo','Zona','Linea','Dim','Texto']);const ts=(r?r.made:[]).map(id=>byId(id)&&byId(id).type);return ts.length>0&&!ts.some(t=>PL.has(t))}
function aiShow(plan,quality=null){let notes=[];try{plan=aiExpandAssets(plan);if(Array.isArray(plan))plan={comandos:plan};notes=aiValidate3D(plan);if(quality){const r=quality.inspection&&quality.inspection.report;if(r)notes.push('Evaluación: '+r.piezas+' sólidos; '+r.errores.length+' errores geométricos.',...r.errores);if(quality.reviewed)notes.push('Revisión visual por IA realizada.');if(quality.notice)notes.push(quality.notice)}}catch(e){$('aio').textContent='Propuesta inválida: '+e.message;return}AIPLAN=plan;try{aiRequireBudget(plan)}catch(e){aiCompactOffer($('aio'),plan,false,false,e);return}const cmds=(plan&&(plan.comandos||plan.commands))||[],cnt={};for(const c of cmds){const k=(c.accion||'')+' '+(c.tipo||'');cnt[k]=(cnt[k]||0)+1}
 $('aio').innerHTML=`<div style="background:var(--cobs);border-radius:6px;padding:10px;color:var(--ink)"><b>Propuesta</b><p style="margin:6px 0">${esc(plan.explicacion||'')}</p><p style="margin:0">${Object.entries(cnt).map(([k,v])=>esc(v+' × '+k)).join(' · ')}</p>${notes.length?'<p>'+esc(notes.join(' · '))+'</p>':''}<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn" id="aiok">${aiIs3D(plan)?'Crear en 3D':'Aplicar al plano'}</button><button type="button" class="btn g" id="ainot">Descartar</button></div></div>`;
 $('aiok').onclick=async()=>{let r,asyncBuild=false;const plan=AIPLAN;try{asyncBuild=aiWorkerEligible(plan);if(asyncBuild){$('modal').classList.remove('on');r=await aiApplyAsync(plan)}else r=aiApply(plan)}catch(e){$('aio').textContent='No se pudo aplicar: '+e.message;say('No se pudo aplicar: '+e.message);return}$('modal').classList.remove('on');if(aiIs3D(plan,r)){const sol=r.made.filter(id=>RT[id]&&(RT[id].polys||RT[id].label)&&byId(id).vis);if(!asyncBuild){sel=[];render();renderTree();renderProps()}look3D(sol.length?sol:r.made)}else{setMode(true);view('fit')}log('Asistente: '+r.made.length+' objetos creados'+(r.warn.length?' · avisos: '+r.warn.join(' | '):''),1);say(`Asistente: ${r.made.length} objetos creados`+(r.warn.length?` · ${r.warn.length} avisos (ver consola)`:''))};$('ainot').onclick=()=>{AIPLAN=null;$('aio').textContent='Descartado.'}}
async function aiRun(){const q=$('aiq').value.trim();if(!q){$('aio').textContent='Escribí qué querés dibujar.';return}if(!SAMPLE){$('aio').textContent='El asistente automático funciona abriendo WebCAD desde el link de Claude. Desde acá usá “Copiar pedido para Claude”.';return}
 AICTL&&AICTL.abort();AICTL=new AbortController();const t0=performance.now();$('aio').textContent='Pensando… (puede tardar hasta un minuto)';const tick=setInterval(()=>{const e=$('aio');if(e&&/^Pensando/.test(e.textContent))e.textContent=`Pensando… ${Math.round((performance.now()-t0)/1000)} s`},1000);
 try{const signal=AICTL.signal,plan=await SAMPLE.json(aiPrompt(q),{signal,cache:false,modelTier:'complex'});const quality=await aiRefineGenerated(q,plan,signal,t=>{const el=$('aio');if(el)el.textContent=t});if(!signal.aborted)aiShow(quality.plan,quality)}catch(e){const m={not_granted:'No se dio permiso para usar Claude desde esta página.',sampling_disabled:'Claude no está disponible para esta cuenta.',rate_limited:'Demasiados pedidos seguidos. Probá en un rato.',invalid_json:'La respuesta no vino en el formato esperado. Probá de nuevo o reformulá el pedido.',cancelled:'Cancelado.',refused:'Claude no pudo responder ese pedido. Reformulalo.'}[e&&e.code]||('No se pudo completar ('+(e&&(e.code||e.message)||'error')+').');const el=$('aio');if(el)el.textContent=m}
 finally{clearInterval(tick)}}
function aiPaste(){modal(`<h2>Pegar respuesta</h2><p class="msg">Pegá la respuesta completa de Claude, ChatGPT o Gemini (puede traer texto o un bloque de código alrededor del JSON).</p><textarea id="aip" style="width:100%;min-height:200px;font:12px ui-monospace,Menlo,monospace;border:1px solid var(--line);border-radius:6px;background:var(--bg)"></textarea><div id="aio" class="msg"></div>`,
 [['Revisar',()=>{const t=$('aip').value;let j;try{j=aiParseLoose(t)}catch(e){$('aio').textContent='No encontré un JSON válido. Verificá que esté completo. Detalle: '+e.message;return false}aiShow(j);return false}],['Cerrar']])}


/* ======= De foto a 3D =======
   Como CAD-Coder (MIT) y los sistemas de imagen → código CAD: Claude mira las fotos y arma el objeto con piezas paramétricas
   de WebCAD (no una malla), así queda editable. Después WebCAD captura el modelo y Claude lo compara con la foto para
   corregirlo, la vuelta de verificación que usan Zero-to-CAD y GIFT. */
const PHOTO_TYPES=['Organico','Rotulo','Box','Cylinder','Cone','Sphere','Ellipsoid','Torus','Sketch','Pad','Pocket','Revolution','Boolean','Array','Polar','Mirror'];
let PH={files:[],views:[],plan:null,made:[],shot:null,info:'',known:'',fine:false};
const PH_VIEWS=['Sin indicar','Frente','Dorso / atrás','Costado izquierdo','Costado derecho','Arriba','Abajo','Detalle'];
const PH_EX="{\"t\":\"mano\",\"p\":[[0,0,0],[-22,-6,18],[-45,-12,45],[-64,-15,70],[-80,-16,92],[-26,0,95],[-32,-2,137],[-36,-3,162],[-39,-3,182],[-6,0,100],[-7,-2,146],[-8,-3,174],[-8,-3,196],[14,0,97],[19,-2,140],[22,-3,166],[25,-3,186],[32,0,88],[42,-2,121],[47,-3,141],[51,-3,158]]}";
function photoPrompt(info,known,refine){const nf=refine?refine.n:PH.files.length,vl=PH.files.slice(0,nf).map((f,i)=>`Foto ${i+1}: ${PH.views[i]&&PH.views[i]!=='Sin indicar'?PH.views[i].toLowerCase():'vista sin indicar'}`).join(' · ');
 return `Sos el asistente de WebCAD, un CAD paramétrico web parecido a FreeCAD. ${refine
 ?`Te paso ${nf} foto(s) de un objeto real y, como última imagen, una captura del modelo 3D que armaste antes en WebCAD (perspectiva desde adelante, a la derecha y arriba, fondo oscuro, cada pieza con su color). Compará la captura con las fotos zona por zona —silueta, proporciones, posición de cada parte, curvas, colores y textos— y devolvé la plantilla COMPLETA corregida.`
 :`Te paso ${nf>1?nf+' fotos de un mismo objeto real':'una foto de un objeto real'} junto con este pedido. Reconstruilo en 3D con el mayor realismo posible, armado con piezas editables de WebCAD.`}
Las imágenes, en orden: ${vl||'(sin fotos)'}.
${info?'Qué es, según el usuario: '+info+'.':''} ${known?'Medida conocida: '+known+'. Todas las medidas salen de esa referencia.':'No hay medida de referencia: estimá el tamaño real habitual de ese tipo de objeto y decilo en "medidas.referencia".'}

COMPLETÁ ESTA PLANTILLA EN ORDEN (primero observar y medir, al final construir). Respondé SOLO con el objeto JSON, sin texto alrededor:
{
 "schema_version": 2,
 "proyecto": {"nombre": "Nombre del objeto", "categoria": "elegí una de ${AI_CATEGORIES.join(" | ")}", "subcategoria": "", "representacion": "3D", "origen": "fotografia", "unidades": "mm"},
 "objeto": {"nombre": "", "tipo": "envase | pieza mecánica | equipo | mueble | parte del cuerpo | orgánico | otro", "material": "", "terminacion": "mate | satinado | brillante | metálico | translúcido"},
 "fotos": [{"foto": 1, "vista": "", "se_ve": "qué partes se ven y qué medís en esta foto"}],
 "medidas": {"alto": 0, "ancho": 0, "profundidad": 0, "referencia": "cómo escalaste"},
 "zonas": [{"zona": "Nombre corto (Tapa, Cuerpo, Palma, Pulgar…)", "forma": "revolución | prisma | orgánica | plana", "desde_z": 0, "hasta_z": 0, "silueta": [[z, ancho], …], "color": "#rrggbb", "terminacion": "mate | satinado | brillante | metálico | translúcido", "detalles": ["lo que se ve: uñas, nudillos, estrías, roscas, bordes…"]}],
 "articulaciones": [{"nombre": "muñeca", "p": [x, y, z]}],
 "textos": [{"texto": "TAL CUAL SE LEE", "zona": "", "cara": "frente | atrás | izquierda | derecha | arriba", "z": 0, "altura_letra": 0, "color": "#rrggbb"}],
 "explicacion": "2 a 4 oraciones en español: qué es, cómo lo armaste y qué supusiste",
 "comandos": [{"accion": "crear", "ref": "nombre_corto", "tipo": "<Tipo>", "zona": "la zona a la que pertenece", "etiqueta": "Nombre de la pieza", "props": {…}}]
}
CONTRATO v2: elegí un único valor válido de categoria. Enviá JSON en un bloque de código copiable. Para Organico, elems debe ser una lista JSON, no un texto con JSON escapado.
REGLAS DE MEDICIÓN
- Milímetros y grados. Z hacia arriba. El objeto apoya en z=0 (o su base, por ejemplo la muñeca, queda cerca de z=0), centrado en x=0, y=0, con su frente mirando hacia −Y. Si en la foto está parado (una mano levantada), respetá esa postura.
- En "zonas", recorré cada parte de abajo hacia arriba y anotá en "silueta" cada cambio de ancho ([altura, ancho] en mm). Usá varias fotos para el fondo, los costados y la parte de arriba, y verificá que las medidas coincidan entre fotos.
- En "articulaciones" (solo para formas orgánicas o con partes articuladas) poné un punto 3D por cada articulación y cada punta, medido en la foto: muñeca, nudillos, cada articulación de cada dedo, puntas. Respetá la apertura y la inclinación reales de cada dedo o rama.
- En "textos", copiá letra por letra lo que se lee (marca, modelo, leyendas), con su tamaño y color.
${rules3D()}
${refine?'Plantilla anterior (corregila y devolvela completa):\n'+JSON.stringify(refine.plan).slice(0,60000):''}
Tipos disponibles (propiedad=tipo (valor por defecto)):
${aiTypesDoc(PHOTO_TYPES)}`}
function phReset(){cadCancelJob();PH.report=null;PH={files:[],views:[],plan:null,made:[],shot:null,shotURL:null,info:'',known:'',fine:PH.fine}}
const PH_COW="[{\"t\":\"elipsoide\",\"c\":[0,0,1050],\"r\":[800,330,380]},{\"t\":\"elipsoide\",\"c\":[560,0,1010],\"r\":[380,290,380]},{\"t\":\"elipsoide\",\"c\":[-600,0,1080],\"r\":[380,320,360]},{\"t\":\"elipsoide\",\"c\":[0,0,880],\"r\":[620,310,240]},{\"t\":\"capsula\",\"a\":[650,0,1100],\"b\":[950,0,1230],\"r\":[250,180]},{\"t\":\"capsula\",\"a\":[960,0,1240],\"b\":[1260,0,1060],\"r\":[150,110]},{\"t\":\"elipsoide\",\"c\":[1290,0,1030],\"r\":[110,100,90]},{\"t\":\"elipsoide\",\"c\":[-350,0,700],\"r\":[170,140,110]},{\"t\":\"capsula\",\"a\":[-960,0,1250],\"b\":[-1010,0,700],\"r\":[35,22]},{\"t\":\"capsula\",\"a\":[560,-170,900],\"b\":[570,-180,470],\"r\":[115,72]},{\"t\":\"capsula\",\"a\":[570,-180,470],\"b\":[580,-180,70],\"r\":[66,56]},{\"t\":\"capsula\",\"a\":[-620,-175,960],\"b\":[-560,-190,520],\"r\":[175,82]},{\"t\":\"capsula\",\"a\":[-560,-190,520],\"b\":[-600,-190,70],\"r\":[66,56]},{\"t\":\"elipsoide\",\"c\":[1000,-170,1250],\"r\":[40,110,70],\"rot\":[-20,0,0]},{\"t\":\"capsula\",\"a\":[560,170,900],\"b\":[570,180,470],\"r\":[115,72]},{\"t\":\"capsula\",\"a\":[570,180,470],\"b\":[580,180,70],\"r\":[66,56]},{\"t\":\"capsula\",\"a\":[-620,175,960],\"b\":[-560,190,520],\"r\":[175,82]},{\"t\":\"capsula\",\"a\":[-560,190,520],\"b\":[-600,190,70],\"r\":[66,56]},{\"t\":\"elipsoide\",\"c\":[1000,170,1250],\"r\":[40,110,70],\"rot\":[20,0,0]}]";
function rules3D(){return `REGLAS DE CONSTRUCCIÓN (cómo funciona WebCAD)
- Cada comando lleva "zona": WebCAD crea una capa por zona, así se pueden ocultar o bloquear por separado. Los textos van a la capa de textos automáticamente.
- MANOS: no dibujes la mano pieza por pieza. Usá UN Organico con elems=[{"t":"mano","p":[21 puntos],"grosor":1}] y suave=6, res=90. WebCAD le pone la anatomía (palma, tenar, nudillos, dedos que se afinan, muñeca); vos solo das la POSE, como hacen los modelos de reconstrucción de manos (HaMeR con MANO). Los 21 puntos [x,y,z] van en el orden estándar de MediaPipe: 0 muñeca; pulgar 1 base (CMC), 2 nudillo (MCP), 3 articulación (IP), 4 punta; índice 5 nudillo, 6 PIP, 7 DIP, 8 punta; medio 9-12; anular 13-16; meñique 17-20, en ese mismo orden. Medí cada punto en las fotos: largo de cada falange, apertura entre dedos, flexión, de qué lado queda el pulgar. Usá "grosor" (0.8 a 1.3) si la mano es más fina o más gruesa que lo normal. Las uñas van aparte: un Ellipsoid fino de color uña sobre el dorso de cada punta. Ejemplo SOLO DE FORMATO, una mano derecha vista desde la palma (palma hacia −Y, dedos hacia +Z, pulgar hacia −X): ${PH_EX}
- OTRAS FORMAS ORGÁNICAS (pies, cuerpos, frutas, formas libres): usá UN tipo Organico por cada piel continua. Su "elems" es la lista del esqueleto, que WebCAD funde en una sola superficie suave:
  {"t":"capsula","a":[x,y,z],"b":[x,y,z],"r":[radio en a, radio en b]} para cada hueso o segmento, de articulación a articulación;
  {"t":"elipsoide","c":[x,y,z],"r":[rx,ry,rz],"rot":[gx,gy,gz]} para masas redondeadas (palma, talón, tenar, músculos);
  {"t":"caja","c":[x,y,z],"s":[lx,ly,lz],"r":redondeo,"rot":[gx,gy,gz]} para volúmenes planos (palma, planta); {"t":"esfera","c":[x,y,z],"r":radio}.
  Agregá "resta":true a un elemento para tallar un hueco. "suave" (mm) define cuánto se funden: 4 a 6 para pies y formas chicas; las partes que deben quedar separadas (dedos del pie) tienen que estar más lejos que "suave" o se pegan. "res" de 72 a 100.
- REVOLUCIÓN para todo lo redondo visto de costado (frascos, tapas, tanques, perillas, ruedas): Sketch con plane="XZ", prof="pts", pts "u,v; …" con u = radio (≥ 0) y v = altura, empezando y terminando sobre el eje (u=0), siguiendo la silueta medida, con al menos 6 puntos en cada curva. Después Revolution con sketch="@ese_sketch", axis="v", angle=360; gira alrededor de un eje vertical que pasa por px, py del sketch. Si dos partes tienen distinto color, hacé una Revolution para cada una.
- PRISMAS: Box (length en X, width en Y, height en Z desde su esquina mínima; px, py, pz ubican esa esquina) o Sketch plane="XY" (rect, circle, ring, poly, slot o pts; fil redondea esquinas) + Pad con length.
- Cylinder y Cone: base centrada en px, py, pz y crecen hacia +Z (Cone: r1 abajo, r2 arriba). Sphere y Ellipsoid (a, b, c): centro en px, py, pz. rx, ry, rz giran cada pieza alrededor de su propio origen (cilindro a lo largo de X: ry=90).
- Huecos: Boolean op="cut" con a="@pieza" y b="@herramienta". Repeticiones: Array o Polar.
- TEXTOS: cada texto es un Rotulo (texto, h = altura de letra, color, negrita), pegado a la superficie y mirando hacia afuera. En una cara al frente de un cuerpo redondo de radio R: px=0, py=−(R+0.3), pz = altura del centro del texto, curva=R. En una cara plana al frente: py = posición de la cara − 0.3, curva=0. En la cara de atrás: rz=180 y py=+(R+0.3).
- COLOR Y TERMINACIÓN OBLIGATORIOS en cada sólido: color="#rrggbb" del color real de la foto (piel, blanco, azul…) y acab = mate | satin | brillo | metal | trans. mat si se reconoce el material.
- Antes de responder, verificá que el alto, el ancho y la profundidad que dan los comandos coincidan con "medidas", y que toda zona y todo texto tengan sus comandos.
- ANIMALES (vaca, caballo, perro…): UN Organico para el cuerpo entero: elipsoides para torso, pecho, cuartos traseros y vientre; cápsulas para cuello, cabeza y cada segmento de pata (muslo, caña) y la cola; suave proporcional al tamaño (40 a 60 para una vaca). Aparte: manchas (Ellipsoid finos de otro color apoyados en la piel), ojos, hocico, cuernos (Cone), pezuñas. Medidas reales de la especie. Ejemplo SOLO DE FORMATO, el cuerpo de una vaca de 2,2 m de largo (cabeza hacia +X), suave=55: ${PH_COW}
- ÁRBOLES Y PLANTAS: tronco y ramas como un Organico de cápsulas (color corteza, mate); la copa como otro Organico de 6 a 10 esferas superpuestas con suave grande (150 a 250), verde, mate.
- ESCENAS (varios objetos): cada objeto con sus zonas ("Vaca · Cuerpo", "Árbol · Copa"); ubicalos con medidas reales y distancias creíbles entre ellos; agregá el suelo (Box fino, color del terreno, z de −20 a 0). WebCAD no proyecta sombras: si el pedido habla de sombra, poné un Ellipsoid muy chato y oscuro sobre el suelo, bajo lo que da sombra, y lo que está "a la sombra" dentro de esa mancha.`}
async function phLimits(){try{return SAMPLE&&SAMPLE.limits?await SAMPLE.limits():null}catch{return null}}
async function photoDialog(){const lim=await phLimits(),img=lim&&lim.images,types=img?img.mediaTypes.join(','):'image/jpeg,image/png,image/webp',max=img?img.maxCount:4;
 modal(`<h2>De foto a 3D</h2><p class="msg">Subí una o varias fotos del mismo objeto, mejor desde distintos lados. Claude lo reconstruye con piezas de WebCAD (cubos, cilindros, revoluciones, cortes) que después podés editar, medir y exportar. Funciona mejor con formas geométricas: equipos, tanques, piezas mecánicas, muebles.</p>
 <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="btn" id="phb">Elegir fotos</button><span class="msg" id="phn" style="margin:0">Hasta ${max} fotos</span><input type="file" id="phf" accept="${esc(types)}" multiple hidden></div>
 <div id="phv" style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"></div>
 <div class="props" style="padding:0"><div class="row"><label for="phd">Qué es (opcional)</label><input id="phd" placeholder="Bomba centrífuga, tablero…" value="${esc(PH.info)}"></div>
 <div class="row"><label for="phm">Una medida conocida</label><input id="phm" placeholder="Alto total 1200 mm" value="${esc(PH.known)}"></div>
 <div class="row"><label for="phx">Más preciso (tarda más)</label><input type="checkbox" id="phx" ${PH.fine?'checked':''}></div></div>
 ${PH_AIS}<div id="pho" class="msg" aria-live="polite"></div>`,[...(SAMPLE?[['Generar 3D',()=>{phRun();return false}]]:[]),['Compartir con una IA',()=>{phRead();if(!PH.files.length){phMsg('Elegí al menos una foto del objeto.');return false}phShareAI(false);return false}],['Copiar pedido',()=>{phRead();try{navigator.clipboard.writeText(photoPrompt(PH.info,PH.known)).then(()=>phMsg('Pedido copiado. Pegalo en Claude, ChatGPT o Gemini junto con las fotos y traé la respuesta con “Pegar respuesta”.'),()=>phMsg('No se pudo copiar'))}catch{phMsg('No se pudo copiar')}return false}],['Pegar respuesta',()=>{phPaste();return false}],['Nuevo pedido',()=>{AICTL&&AICTL.abort();phReset();setTimeout(photoDialog,0)}],['Cerrar',()=>{AICTL&&AICTL.abort()}]]);
 $('phb').onclick=()=>$('phf').click();$('phf').onchange=e=>{PH.files=[...e.target.files].slice(0,max);PH.views=PH.files.map((f,i)=>PH.views[i]||'Sin indicar');phThumbs();if(e.target.files.length>max)$('pho').textContent=`Se usan las primeras ${max} fotos.`};phThumbs();
 if(!SAMPLE)$('pho').textContent='Funciona con Claude, ChatGPT o Gemini: “Compartir con una IA” manda las fotos y el pedido a la app que elijas; o “Copiar pedido” y adjuntá las fotos a mano. Después, “Pegar respuesta”. (Desde el link de Claude también está “Generar 3D”, que lo hace solo.)';
 else if(!img)$('pho').textContent='Esta vista no puede mandar imágenes a Claude. Usá “Compartir con una IA” o “Copiar pedido”.'}
function phThumbs(){const v=$('phv');if(!v)return;v.innerHTML='';PH.files.forEach((f,i)=>{const w=document.createElement('div');w.style.cssText='display:flex;flex-direction:column;gap:3px;width:96px';const im=document.createElement('img');im.src=URL.createObjectURL(f);im.alt='Foto '+(i+1);im.style.cssText='width:96px;height:96px;object-fit:cover;border-radius:6px;border:1px solid var(--line)';
  const se=document.createElement('select');se.setAttribute('aria-label','Vista de la foto '+(i+1));se.style.cssText='font-size:12px;max-width:96px';se.innerHTML=PH_VIEWS.map(x=>`<option${(PH.views[i]||'Sin indicar')===x?' selected':''}>${x}</option>`).join('');se.onchange=()=>{PH.views[i]=se.value};w.append(im,se);v.appendChild(w)})
 const n=$('phn');if(n&&PH.files.length)n.textContent=PH.files.length===1?'1 foto':PH.files.length+' fotos'}
function phRead(){const d=$('phd'),m=$('phm'),x=$('phx');if(d)PH.info=d.value.trim().slice(0,300);if(m)PH.known=m.value.trim().slice(0,200);if(x)PH.fine=x.checked}
const phErr=e=>({not_granted:'No se dio permiso para usar Claude desde esta página.',sampling_disabled:'Claude no está disponible para esta cuenta.',rate_limited:'Demasiados pedidos seguidos. Probá en un rato.',invalid_json:'La respuesta no vino en el formato esperado. Probá de nuevo.',cancelled:'Cancelado.',refused:'Claude no pudo responder con esas fotos. Probá con otras.',images_unavailable:'Esta vista no puede mandar imágenes a Claude. Usá “Compartir con una IA” o “Copiar pedido”.',image_rejected:'Alguna foto no se pudo usar (formato o tamaño). Probá con JPG o PNG más livianos.'}[e&&e.code]||('No se pudo completar ('+(e&&(e.code||e.message)||'error')+').'));
async function phCall(input,images,out){AICTL&&AICTL.abort();AICTL=new AbortController();const t0=performance.now(),tick=setInterval(()=>{const e=$(out);if(e&&/^Mirando/.test(e.textContent))e.textContent=`Mirando ${images.length>1?'las fotos':'la foto'} y armando las piezas… ${Math.round((performance.now()-t0)/1000)} s`},1000);
 $(out).textContent='Mirando las fotos y armando las piezas… (puede tardar uno o dos minutos)';
 try{return await SAMPLE.json(input,{images,signal:AICTL.signal,cache:false,modelTier:PH.fine?'complex':'default'})}finally{clearInterval(tick)}}
async function phRun(){phRead();const o=$('pho');if(!PH.files.length){o.textContent='Elegí al menos una foto del objeto.';return}if(!SAMPLE){o.textContent='Desde esta vista usá “Compartir con una IA” o “Copiar pedido”.';return}
 try{const plan=await phCall(photoPrompt(PH.info,PH.known),PH.files,'pho');phShow(plan,false)}catch(e){const el=$('pho');if(el)el.textContent=phErr(e)}}
function phShow(plan,refine){try{aiValidate3D(plan)}catch(e){phMsg('Propuesta inválida: '+e.message);return}PH.plan=plan;try{aiRequireBudget(aiExpandAssets(plan))}catch(e){aiCompactOffer($('pho'),plan,true,refine,e);return}const cmds=(plan&&(plan.comandos||plan.commands))||[],o=$('pho');if(!o)return;if(!cmds.length){o.textContent='La respuesta no trajo piezas. Probá con otra foto o agregá qué es el objeto.';return}
 o.innerHTML=`<div style="background:var(--cobs);border-radius:6px;padding:10px;color:var(--ink)"><b>${refine?'Corrección propuesta':'Propuesta'}</b><p style="margin:6px 0"></p><p style="margin:0" class="phm"></p><p style="margin:6px 0 0"><b>${cmds.length}</b> piezas y operaciones${Array.isArray(plan.zonas)?` · <b>${plan.zonas.length}</b> zonas (una capa cada una)`:''}${Array.isArray(plan.textos)&&plan.textos.length?` · <b>${plan.textos.length}</b> textos`:''}</p><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn" id="phok">${refine?'Reemplazar el modelo':'Crear en 3D'}</button><button type="button" class="btn g" id="phno">Descartar</button></div></div>`;
 o.querySelector('p').textContent=String(plan.explicacion||'');{const m=plan.medidas;o.querySelector('.phm').textContent=!m?'':typeof m==='string'?'Medidas: '+m:`Medidas: ${m.alto||'?'} alto × ${m.ancho||'?'} ancho × ${m.profundidad||'?'} prof. mm${m.referencia?' ('+m.referencia+')':''}`}
 $('phok').onclick=async()=>{try{$('modal').classList.remove('on');await phApplyAsync(plan,refine)}catch(e){phMsg('No se pudo aplicar: '+e.message);say('No se pudo aplicar: '+e.message)}};$('phno').onclick=()=>{PH.plan=null;o.textContent='Descartado.'}}
// crea el modelo (o reemplaza el anterior) en un solo paso de Deshacer
function phApply(plan,replace){let r;try{const expanded=aiExpandAssets(plan);aiValidate3D(expanded);aiRequireBudget(expanded);const prefix=String(plan?.objeto?.nombre||plan?.proyecto?.nombre||'').trim().slice(0,30);if(replace&&PH.made.length){undo.push(snap());redo.length=0;const old=new Set(PH.made);doc.objects=doc.objects.filter(o=>!old.has(o.id));r=aiApply(plan,{noSnap:true,prefix})}else r=aiApply(plan,{prefix})}catch(e){const o=$('pho');if(o)o.textContent='No se pudo aplicar: '+e.message;return null}
 return phComplete(plan,r,false)}
async function phApplyAsync(plan,replace,onProgress,compact=false){const prefix=String(plan?.objeto?.nombre||plan?.proyecto?.nombre||'').trim().slice(0,30);const r=await aiApplyAsync(plan,{prefix,replaceIds:replace?PH.made.slice():[],onProgress,compact});return phComplete(plan,r,true)}
function phComplete(plan,r,alreadyRendered){
 PH.made=r.made;const parts=[],bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const id of r.made){const o=byId(id),g=RT[id];if(!o?.vis||!g?.polys?.length||g.error)continue;const bb=C.bbox(g.polys);if(!bb.every(Number.isFinite))continue;parts.push({nombre:o.label,limites:bb});for(let k=0;k<3;k++){bounds[k]=Math.min(bounds[k],bb[k]);bounds[k+3]=Math.max(bounds[k+3],bb[k+3]);}}
 PH.report=aiGeometrySummary(parts,parts.length?bounds:null,plan.medidas);if(PH.report.medidasReales){log('Informe de foto a 3D: '+JSON.stringify(PH.report),1);}
 $('modal').classList.remove('on');const sol=r.made.filter(id=>RT[id]&&RT[id].polys&&byId(id).vis);sel=[];if(!alreadyRendered){render();renderTree();renderProps()}if(typeof look3D==='function')look3D(sol.length?sol:r.made);
 log('De foto a 3D: '+r.made.length+' objetos'+(r.warn.length?' · avisos: '+r.warn.join(' | '):''),1);say(`De foto a 3D: ${r.made.length} piezas creadas`+(r.warn.length?` · ${r.warn.length} avisos (ver consola)`:'')+' · podés compararlo con la foto y corregirlo');
 if(THREE&&PH.files.length)setTimeout(phCompare,1000);return r}
// captura del visor tal como se ve
function phShot(){return new Promise(res=>{try{renderer.render(scene,camera);const src=renderer.domElement,k=Math.min(1,1600/Math.max(src.width,src.height)),c=document.createElement('canvas');c.width=Math.round(src.width*k);c.height=Math.round(src.height*k);
  const g=c.getContext('2d');g.fillStyle='#1b2130';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);PH.shotURL=c.toDataURL('image/png');c.toBlob(b=>res(b),'image/png')}catch{res(null)}})}
const phMob=()=>matchMedia('(pointer:coarse)').matches;
const phFile=(b,n)=>b instanceof File?b:new File([b],n,{type:b.type||'image/png'});
const phMsg=t=>{const e=$('pho');if(e)e.textContent=t;else say(t)};
// guardar la captura: en el celular, el menú de compartir (Guardar imagen); en la computadora, la descarga del PNG
function phSave(){const b=PH.shot;if(!b)return phMsg('No hay captura todavía');const f=phFile(b,'modelo-webcad.png');
 if(phMob()&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:'Modelo de WebCAD'}).catch(e=>{if(!e||e.name!=='AbortError')phMsg('No se pudo compartir: mantené apretada la imagen del modelo y elegí “Guardar imagen”.')});return}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download='modelo-webcad.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),8000)}catch{}
 phMsg('Si no se descargó, hacé clic derecho (o mantené apretada) la imagen del modelo y elegí “Guardar imagen”.')}
// copiar la captura para pegarla en el chat de cualquier IA
function phCopyShot(){if(!PH.shot)return phMsg('No hay captura todavía');try{navigator.clipboard.write([new ClipboardItem({'image/png':PH.shot})]).then(()=>phMsg('Captura copiada: pegala en el chat de Claude, ChatGPT o Gemini.'),()=>phMsg('Este navegador no deja copiar imágenes: usá Guardar captura.'))}catch{phMsg('Este navegador no deja copiar imágenes: usá Guardar captura.')}}
// mandar fotos (y la captura al corregir) con el pedido a la app de IA que elijas, por el menú de compartir
function phShareAI(refine){const txt=photoPrompt(PH.info,PH.known,refine?{n:PH.files.length,plan:PH.plan}:null);try{navigator.clipboard.writeText(txt).catch(()=>{})}catch{}
 const files=[...PH.files.map((f,i)=>phFile(f,'foto'+(i+1)+'.jpg')),...(refine&&PH.shot?[phFile(PH.shot,'modelo-webcad.png')]:[])];
 if(navigator.canShare&&files.length&&navigator.canShare({files})){navigator.share({files,text:txt}).then(()=>phMsg('Listo. Si la app recibió solo las imágenes, pegá el pedido en el chat: ya está copiado. Después traé la respuesta con “Pegar respuesta”.'),e=>{if(!e||e.name!=='AbortError')phMsg('No se pudo compartir. El pedido quedó copiado: abrí la IA, adjuntá las imágenes y pegalo.')});return}
 phMsg(`El pedido quedó copiado. Abrí Claude, ChatGPT o Gemini, adjuntá ${refine?'tus fotos y la captura (Guardar o Copiar captura)':'las fotos'}, pegá el pedido y traé la respuesta con “Pegar respuesta”.`)}
const PH_AIS=`<div style="display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 0;font-size:13px"><span class="msg" style="margin:0">Abrir:</span><a href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a><a href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a><a href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini</a></div>`;
async function phCompare(){PH.shot=await phShot();if(!PH.shot)return;
 modal(`<h2>Comparar con la foto</h2><p class="msg">Así quedó el modelo. Si algo no se parece, una IA lo compara con tu foto y corrige silueta, proporciones, piezas que faltan, posiciones y colores. Podés repetirlo; todo queda editable y se deshace con Ctrl+Z.</p>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><figure style="margin:0"><img id="phc1" alt="Tu foto" style="width:100%;aspect-ratio:1;object-fit:contain;background:#000;border-radius:6px"><figcaption class="msg">Tu foto</figcaption></figure><figure style="margin:0"><img id="phc2" alt="Captura del modelo en WebCAD" style="width:100%;aspect-ratio:1;object-fit:contain;background:#000;border-radius:6px"><figcaption class="msg">El modelo en WebCAD</figcaption></figure></div>${PH_AIS}<div id="pho" class="msg" aria-live="polite"></div>`,
  [...(SAMPLE?[['Corregir comparando',()=>{phRefine();return false}]]:[]),['Compartir con una IA',()=>{phShareAI(true);return false}],['Copiar pedido de corrección',()=>{try{navigator.clipboard.writeText(photoPrompt(PH.info,PH.known,{n:PH.files.length,plan:PH.plan})).then(()=>phMsg('Pedido copiado. En el mismo chat de la IA adjuntá tus fotos y la captura, pegá el pedido y traé la respuesta con “Pegar respuesta”.'),()=>phMsg('No se pudo copiar'))}catch{phMsg('No se pudo copiar')}return false}],
   ['Guardar captura',()=>{phSave();return false}],['Copiar captura',()=>{phCopyShot();return false}],['Pegar respuesta',()=>{phPaste();return false}],['Listo']]);
 $('phc2').src=PH.shotURL||URL.createObjectURL(PH.shot);if(PH.files[0])$('phc1').src=URL.createObjectURL(PH.files[0])}
async function phRefine(){if(!PH.plan||!PH.files.length)return;const lim=await phLimits(),max=lim&&lim.images?lim.images.maxCount:4,photos=PH.files.slice(0,Math.max(1,max-1));
 if(!PH.shot)PH.shot=await phShot();try{const plan=await phCall(photoPrompt(PH.info,PH.known,{n:photos.length,plan:PH.plan}),[...photos,PH.shot],'pho');phShow(plan,true)}catch(e){const el=$('pho');if(el)el.textContent=phErr(e)}}
function phPaste(){modal(`<h2>Pegar respuesta</h2><p class="msg">Pegá la respuesta completa de Claude, ChatGPT o Gemini (puede traer texto o un bloque de código alrededor del JSON).</p><textarea id="aip" style="width:100%;min-height:200px;font:12px ui-monospace,Menlo,monospace;border:1px solid var(--line);border-radius:6px;background:var(--bg)"></textarea><div id="pho" class="msg"></div>`,
 [['Revisar',()=>{let j;try{j=aiParseLoose($('aip').value)}catch(e){$('pho').textContent='No encontré un JSON válido. Verificá que esté completo. Detalle: '+e.message;return false}phShow(j,PH.made.length>0);return false}],['Cerrar']])}
Object.assign(App,{_ia:{compactStats:aiCompactStats,applyAsync:aiApplyAsync,cancel:cadCancelJob,workerEligible:aiWorkerEligible,preflight:aiPreflight,schema:aiSchema, schemaV2:()=>aiSchema(AI_TYPES,2),representation:aiRepresentation,geometrySummary:aiGeometrySummary,parse:aiParseLoose,type:aiType,reset:()=>phReset(),prompt:q=>aiPrompt(q),expand:aiExpandAssets,validate:aiValidate3D,demo:aiDemoScene,inspect:aiInspect,canInspect:aiCanInspect,is3D:(plan,made)=>aiIs3D(plan,{made:made||[]})},fotoA3D:{aplicarCompactoAsync:async(plan,onProgress)=>(await phApplyAsync(plan,false,onProgress,true)).made,aplicarAsync:async(plan,onProgress)=>(await phApplyAsync(plan,false,onProgress)).made,reemplazarAsync:async(plan,onProgress)=>(await phApplyAsync(plan,true,onProgress)).made,cancelar:cadCancelJob,prompt:(info,medida)=>photoPrompt(info||'',medida||''),aplicar:plan=>{const r=phApply(plan,false);return r?r.made:[]},reemplazar:plan=>{const r=phApply(plan,true);return r?r.made:[]},piezas:()=>PH.made.slice(),informe:()=>PH.report||null}});
