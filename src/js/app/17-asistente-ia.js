/* ======= Asistente de IA: traduce pedidos en palabras a comandos de WebCAD ======= */
let SAMPLE=null;setTimeout(async()=>{try{SAMPLE=window.claude?await window.claude.use('sample'):null}catch{SAMPLE=null}},0);
const AI_TYPES=['Grid','Columns','Wall','Opening','Equipo','Zona','Linea','Dim','Texto','Params','Box','Cylinder','Sketch','Pad','Pocket','Boolean','Array','Polar','Mirror'];
function aiTypesDoc(list=AI_TYPES){return list.map(k=>{const T=TYPES[k];return `- ${k} (${T.l}): `+T.P.filter(d=>d.t!=='hid'&&d.t!=='ro').map(d=>`${d.k}=${d.t==='sel'?d.o.map(o=>o[0]).join('|'):d.t==='ref'?'ref:'+d.kind:d.t==='layer'?'capa':d.t}${d.d!==''&&d.d!==undefined?' ('+JSON.stringify(d.d)+')':''}`).join(', ')}).join('\n')}
function aiDocSummary(){const L=doc.objects.slice(-120).map(o=>{const r=RT[o.id]||{},pp=Object.entries(o.p).filter(([k,v])=>k!=='blob'&&k!=='geo'&&k!=='hidden'&&(typeof v==='number'||(typeof v==='string'&&v.length<80))).map(([k,v])=>k+'='+JSON.stringify(v)).join(' ');
  let ex='';if(r.dxf){const b=r.dxf.bb,sc=r.scale||1,o2=r.dxf.off;ex=` [plano importado: X ${fmt((b[0]+o2[0])*sc,0)}…${fmt((b[3]+o2[0])*sc,0)}, Y ${fmt((b[1]+o2[1])*sc,0)}…${fmt((b[4]+o2[1])*sc,0)} mm antes de su ubicación]`}
  return `${o.id} (${o.type}, "${o.label}")${r.error?' ERROR':''}: ${pp}${ex}`});return L.length?L.join('\n'):'(vacío)'}
function aiPrompt(req){return `Sos el asistente de WebCAD, un CAD web paramétrico parecido a FreeCAD. Un ingeniero civil o industrial te pide un plano de planta. Respondé SOLO con un objeto JSON, sin texto alrededor:
{"explicacion":"2 a 4 oraciones en español con lo que hiciste y los supuestos que tomaste","comandos":[...]}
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
${req}`}
// nombre de tipo tal como lo escriba cualquier IA (Claude, ChatGPT, Gemini): en inglés o en español, con o sin mayúsculas
const AI_TALIAS={cubo:'Box',caja:'Box',prisma:'Box',cilindro:'Cylinder',cono:'Cone',esfera:'Sphere',elipsoide:'Ellipsoid',toroide:'Torus',toro:'Torus',croquis:'Sketch',boceto:'Sketch',extrusion:'Pad',vaciado:'Pocket',revolucion:'Revolution',booleana:'Boolean',booleano:'Boolean',matriz:'Array',polar:'Polar',simetria:'Mirror',muro:'Wall',linea:'Linea',cota:'Dim',texto:'Texto',zona:'Zona',equipo:'Equipo',ejes:'Grid',columnas:'Columns',abertura:'Opening'};
function aiType(t){if(!t)return '';t=String(t).trim();if(TYPES[t])return t;const k=t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();for(const n of Object.keys(TYPES))if(n.toLowerCase()===k)return n;return AI_TALIAS[k]||t}
// lee el JSON de una respuesta pegada: con bloque de código, texto alrededor, comas de más o comentarios
function aiParseLoose(t){t=String(t||'');const f=t.match(/```(?:json)?\s*([\s\S]*?)```/i);if(f)t=f[1];const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw new Error('sin JSON');t=t.slice(a,b+1);
 try{return JSON.parse(t)}catch{return JSON.parse(t.replace(/\/\/[^\n"]*$/gm,'').replace(/,\s*([}\]])/g,'$1'))}}
// zona del objeto → capa de WebCAD (se crea si no existe, con el color de la zona)
function aiLayer(name,color){name=String(name).trim().slice(0,60);if(!name)return '0';const L=layers();if(!L.some(x=>x.n===name))L.push({n:name,c:/^#[0-9a-f]{6}$/i.test(color||'')?color:'#e6e9f2',lt:'cont',vis:true});return name}
function aiApply(plan,opt={}){const cmds=Array.isArray(plan)?plan:plan&&(plan.comandos||plan.commands);if(!Array.isArray(cmds))throw new Error('La respuesta no trae una lista de comandos');
 if(!opt.noSnap){undo.push(snap());redo.length=0}const refs={},made=[],warn=[],rv=v=>typeof v==='string'&&v.startsWith('@')?(refs[v.slice(1)]||v):v;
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
 sel=made.slice(-1);recompute();const errs=made.filter(id=>RT[id]&&RT[id].error).map(id=>byId(id).label+': '+RT[id].error);return {made,warn:warn.concat(errs)}}
let AIPLAN=null,AICTL=null;
function aiDialog(){const ex=['Nave industrial de 48 × 24 m con ejes cada 6 m en X y 8 m en Y, columnas de 400 × 400 y muro perimetral de 200 mm','Agregá 2 portones de 4 m en el muro sur y una puerta peatonal cerca de la esquina','Ubicá 6 equipos de 3 × 2 m en dos filas con pasillo central de 4 m y acotalos','Dividí la planta en zona de producción, depósito y oficinas, con nombres y superficies'];
 modal(`<h2>Asistente de IA</h2><p class="msg">Describí lo que querés dibujar. El asistente arma los objetos de WebCAD (ejes, columnas, muros, aberturas, equipos, locales, cotas) y te los muestra antes de aplicarlos. Todo queda editable y se puede deshacer.</p>
 <textarea id="aiq" style="width:100%;min-height:110px;font:16px/1.45 Inter,sans-serif;padding:8px;border:1px solid var(--line);border-radius:6px;background:var(--bg)" placeholder="Por ejemplo: nave de 60 × 30 m con columnas cada 6 m…"></textarea>
 <div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">${ex.map((t,i)=>`<button type="button" class="btn g" data-ex="${i}" style="font-size:12.5px;min-height:32px;padding:4px 8px">${esc(t.length>48?t.slice(0,46)+'…':t)}</button>`).join('')}</div><div id="aio" class="msg" aria-live="polite"></div>`,
  [['Generar',()=>{aiRun();return false}],['Desde una foto…',()=>{setTimeout(photoDialog,0)}],['Copiar pedido para la IA',()=>{const q=$('aiq').value.trim();if(!q){say('Escribí el pedido primero');return false}try{navigator.clipboard.writeText(aiPrompt(q)).then(()=>{$('aio').textContent='Copiado. Pegalo en Claude, ChatGPT o Gemini y traé la respuesta completa con “Pegar respuesta”.'},()=>{$('aio').textContent='No se pudo copiar'})}catch{$('aio').textContent='No se pudo copiar'}return false}],['Pegar respuesta',()=>{aiPaste();return false}],['Cerrar',()=>{AICTL&&AICTL.abort()}]]);
 $('mbody').querySelector('[data-ex]')&&($('mbody').onclick=e=>{const b=e.target.closest('[data-ex]');if(b)$('aiq').value=ex[+b.dataset.ex]});if(!SAMPLE)$('aio').textContent='Para que el asistente responda solo, abrí WebCAD desde el link de Claude. Desde el archivo del escritorio podés usar “Copiar pedido para Claude” y “Pegar respuesta”.'}
function aiShow(plan){AIPLAN=plan;const cmds=(plan&&(plan.comandos||plan.commands))||[],cnt={};for(const c of cmds){const k=(c.accion||'')+' '+(c.tipo||'');cnt[k]=(cnt[k]||0)+1}
 $('aio').innerHTML=`<div style="background:var(--cobs);border-radius:6px;padding:10px;color:var(--ink)"><b>Propuesta</b><p style="margin:6px 0">${esc(plan.explicacion||'')}</p><p style="margin:0">${Object.entries(cnt).map(([k,v])=>esc(v+' × '+k)).join(' · ')}</p><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn" id="aiok">Aplicar al plano</button><button type="button" class="btn g" id="ainot">Descartar</button></div></div>`;
 $('aiok').onclick=()=>{let r;try{r=aiApply(AIPLAN)}catch(e){$('aio').textContent='No se pudo aplicar: '+e.message;return}$('modal').classList.remove('on');setMode(true);view('fit');log('Asistente: '+r.made.length+' objetos creados'+(r.warn.length?' · avisos: '+r.warn.join(' | '):''),1);say(`Asistente: ${r.made.length} objetos creados`+(r.warn.length?` · ${r.warn.length} avisos (ver consola)`:''))};$('ainot').onclick=()=>{AIPLAN=null;$('aio').textContent='Descartado.'}}
async function aiRun(){const q=$('aiq').value.trim();if(!q){$('aio').textContent='Escribí qué querés dibujar.';return}if(!SAMPLE){$('aio').textContent='El asistente automático funciona abriendo WebCAD desde el link de Claude. Desde acá usá “Copiar pedido para Claude”.';return}
 AICTL&&AICTL.abort();AICTL=new AbortController();const t0=performance.now();$('aio').textContent='Pensando… (puede tardar hasta un minuto)';const tick=setInterval(()=>{const e=$('aio');if(e&&/^Pensando/.test(e.textContent))e.textContent=`Pensando… ${Math.round((performance.now()-t0)/1000)} s`},1000);
 try{const plan=await SAMPLE.json(aiPrompt(q),{signal:AICTL.signal,cache:false});aiShow(plan)}catch(e){const m={not_granted:'No se dio permiso para usar Claude desde esta página.',sampling_disabled:'Claude no está disponible para esta cuenta.',rate_limited:'Demasiados pedidos seguidos. Probá en un rato.',invalid_json:'La respuesta no vino en el formato esperado. Probá de nuevo o reformulá el pedido.',cancelled:'Cancelado.',refused:'Claude no pudo responder ese pedido. Reformulalo.'}[e&&e.code]||('No se pudo completar ('+(e&&(e.code||e.message)||'error')+').');const el=$('aio');if(el)el.textContent=m}
 finally{clearInterval(tick)}}
function aiPaste(){modal(`<h2>Pegar respuesta</h2><p class="msg">Pegá la respuesta completa de Claude, ChatGPT o Gemini (puede traer texto o un bloque de código alrededor del JSON).</p><textarea id="aip" style="width:100%;min-height:200px;font:12px ui-monospace,Menlo,monospace;border:1px solid var(--line);border-radius:6px;background:var(--bg)"></textarea><div id="aio" class="msg"></div>`,
 [['Revisar',()=>{const t=$('aip').value;let j;try{j=aiParseLoose(t)}catch{$('aio').textContent='No encontré un JSON válido en lo que pegaste. Copiá la respuesta completa de la IA.';return false}aiShow(j);return false}],['Cerrar']])}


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
 "objeto": {"nombre": "", "tipo": "envase | pieza mecánica | equipo | mueble | parte del cuerpo | orgánico | otro", "material": "", "terminacion": "mate | satinado | brillante | metálico | translúcido"},
 "fotos": [{"foto": 1, "vista": "", "se_ve": "qué partes se ven y qué medís en esta foto"}],
 "medidas": {"alto": 0, "ancho": 0, "profundidad": 0, "referencia": "cómo escalaste"},
 "zonas": [{"zona": "Nombre corto (Tapa, Cuerpo, Palma, Pulgar…)", "forma": "revolución | prisma | orgánica | plana", "desde_z": 0, "hasta_z": 0, "silueta": [[z, ancho], …], "color": "#rrggbb", "terminacion": "mate | satinado | brillante | metálico | translúcido", "detalles": ["lo que se ve: uñas, nudillos, estrías, roscas, bordes…"]}],
 "articulaciones": [{"nombre": "muñeca", "p": [x, y, z]}],
 "textos": [{"texto": "TAL CUAL SE LEE", "zona": "", "cara": "frente | atrás | izquierda | derecha | arriba", "z": 0, "altura_letra": 0, "color": "#rrggbb"}],
 "explicacion": "2 a 4 oraciones en español: qué es, cómo lo armaste y qué supusiste",
 "comandos": [{"accion": "crear", "ref": "nombre_corto", "tipo": "<Tipo>", "zona": "la zona a la que pertenece", "etiqueta": "Nombre de la pieza", "props": {…}}]
}
REGLAS DE MEDICIÓN
- Milímetros y grados. Z hacia arriba. El objeto apoya en z=0 (o su base, por ejemplo la muñeca, queda cerca de z=0), centrado en x=0, y=0, con su frente mirando hacia −Y. Si en la foto está parado (una mano levantada), respetá esa postura.
- En "zonas", recorré cada parte de abajo hacia arriba y anotá en "silueta" cada cambio de ancho ([altura, ancho] en mm). Usá varias fotos para el fondo, los costados y la parte de arriba, y verificá que las medidas coincidan entre fotos.
- En "articulaciones" (solo para formas orgánicas o con partes articuladas) poné un punto 3D por cada articulación y cada punta, medido en la foto: muñeca, nudillos, cada articulación de cada dedo, puntas. Respetá la apertura y la inclinación reales de cada dedo o rama.
- En "textos", copiá letra por letra lo que se lee (marca, modelo, leyendas), con su tamaño y color.
REGLAS DE CONSTRUCCIÓN (cómo funciona WebCAD)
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
${refine?'Plantilla anterior (corregila y devolvela completa):\n'+JSON.stringify(refine.plan).slice(0,60000):''}
Tipos disponibles (propiedad=tipo (valor por defecto)):
${aiTypesDoc(PHOTO_TYPES)}`}
function phReset(){PH={files:[],views:[],plan:null,made:[],shot:null,shotURL:null,info:'',known:'',fine:PH.fine}}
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
function phShow(plan,refine){PH.plan=plan;const cmds=(plan&&(plan.comandos||plan.commands))||[],o=$('pho');if(!o)return;if(!cmds.length){o.textContent='La respuesta no trajo piezas. Probá con otra foto o agregá qué es el objeto.';return}
 o.innerHTML=`<div style="background:var(--cobs);border-radius:6px;padding:10px;color:var(--ink)"><b>${refine?'Corrección propuesta':'Propuesta'}</b><p style="margin:6px 0"></p><p style="margin:0" class="phm"></p><p style="margin:6px 0 0"><b>${cmds.length}</b> piezas y operaciones${Array.isArray(plan.zonas)?` · <b>${plan.zonas.length}</b> zonas (una capa cada una)`:''}${Array.isArray(plan.textos)&&plan.textos.length?` · <b>${plan.textos.length}</b> textos`:''}</p><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn" id="phok">${refine?'Reemplazar el modelo':'Crear en 3D'}</button><button type="button" class="btn g" id="phno">Descartar</button></div></div>`;
 o.querySelector('p').textContent=String(plan.explicacion||'');{const m=plan.medidas;o.querySelector('.phm').textContent=!m?'':typeof m==='string'?'Medidas: '+m:`Medidas: ${m.alto||'?'} alto × ${m.ancho||'?'} ancho × ${m.profundidad||'?'} prof. mm${m.referencia?' ('+m.referencia+')':''}`}
 $('phok').onclick=()=>phApply(plan,refine);$('phno').onclick=()=>{PH.plan=null;o.textContent='Descartado.'}}
// crea el modelo (o reemplaza el anterior) en un solo paso de Deshacer
function phApply(plan,replace){let r;try{const prefix=String(plan&&plan.objeto&&plan.objeto.nombre||'').trim().slice(0,30);if(replace&&PH.made.length){undo.push(snap());redo.length=0;const old=new Set(PH.made);doc.objects=doc.objects.filter(o=>!old.has(o.id));r=aiApply(plan,{noSnap:true,prefix})}else r=aiApply(plan,{prefix})}catch(e){const o=$('pho');if(o)o.textContent='No se pudo aplicar: '+e.message;return null}
 PH.made=r.made;$('modal').classList.remove('on');const sol=r.made.filter(id=>RT[id]&&RT[id].polys&&byId(id).vis);sel=[];render();renderTree();renderProps();if(typeof look3D==='function')look3D(sol.length?sol:r.made);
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
 [['Revisar',()=>{let j;try{j=aiParseLoose($('aip').value)}catch{$('pho').textContent='No encontré un JSON válido en lo que pegaste. Copiá la respuesta completa de la IA.';return false}phShow(j,PH.made.length>0);return false}],['Cerrar']])}
Object.assign(App,{_ia:{parse:aiParseLoose,type:aiType,reset:()=>phReset()},fotoA3D:{prompt:(info,medida)=>photoPrompt(info||'',medida||''),aplicar:plan=>{const r=phApply(plan,false);return r?r.made:[]},reemplazar:plan=>{const r=phApply(plan,true);return r?r.made:[]},piezas:()=>PH.made.slice()}});
