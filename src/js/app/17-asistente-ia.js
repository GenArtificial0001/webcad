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
function aiApply(plan,opt={}){const cmds=Array.isArray(plan)?plan:plan&&(plan.comandos||plan.commands);if(!Array.isArray(cmds))throw new Error('La respuesta no trae una lista de comandos');
 if(!opt.noSnap){undo.push(snap());redo.length=0}const refs={},made=[],warn=[],rv=v=>typeof v==='string'&&v.startsWith('@')?(refs[v.slice(1)]||v):v;
 for(const c of cmds.slice(0,300)){try{const tp=aiType(c.tipo||c.type||c.tipo_objeto),ac=String(c.accion||c.action||(tp?'crear':'')).toLowerCase();
  if(ac==='crear'||ac==='create'){const T=TYPES[tp];if(!T||tp==='DXF'||tp==='Mesh'||tp==='Lib'){warn.push('Tipo no disponible: '+tp);continue}const p={};for(const d of T.P)p[d.k]=d.d;
   for(const [k,v] of Object.entries(c.props||c.properties||c.propiedades||c.params||c.parametros||{})){const d=T.P.find(x=>x.k===k);if(!d){warn.push(`${tp}: propiedad “${k}” ignorada`);continue}let val=rv(v);if(d.t==='ref'&&typeof val==='string'&&refs[val.replace(/^@/,'')])val=refs[val.replace(/^@/,'')];if((d.t==='num'||d.t==='int')&&typeof val==='string'&&!val.startsWith('='))val=parseFloat(val.replace(',','.'));if(d.t==='bool')val=!(val===false||val===0||/^(false|no|0)$/i.test(String(val)));p[k]=val}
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
const PHOTO_TYPES=['Box','Cylinder','Cone','Sphere','Ellipsoid','Torus','Sketch','Pad','Pocket','Revolution','Boolean','Array','Polar','Mirror'];
let PH={files:[],plan:null,made:[],shot:null,info:'',known:'',fine:false};
function photoPrompt(info,known,refine){const nf=refine?refine.n:PH.files.length;return `Sos el asistente de WebCAD, un CAD paramétrico web parecido a FreeCAD. ${refine
 ?`Las primeras ${nf} imágenes son fotos de un objeto real; la última es una captura del modelo 3D que armaste antes en WebCAD (vista en perspectiva desde adelante, a la derecha y arriba, fondo oscuro, cada pieza con su color). Compará la captura con las fotos punto por punto —silueta, proporciones, partes que faltan o sobran, posiciones, curvas y colores— y devolvé el plan COMPLETO corregido.`
 :`Te paso ${nf>1?nf+' fotos de un mismo objeto real, desde distintos lados':'una foto de un objeto real'}. Reconstruilo como un modelo 3D paramétrico y editable, armado con piezas de WebCAD.`}
${info?'Qué es, según el usuario: '+info:''}
TRABAJÁ EN DOS PASOS, en este orden dentro del JSON:
1) "analisis": mirá las fotos y MEDÍ antes de construir. Elegí la foto más de perfil y recorré la silueta de abajo hacia arriba. Anotá cada cambio de forma como [altura, ancho] en mm (para piezas redondas, el ancho es el diámetro), escalados con la medida conocida. Indicá qué es redondo (de revolución), qué es plano o prismático y qué es orgánico. Si hay varias fotos, usalas para entender el fondo y la parte de arriba, y verificá que las medidas sean coherentes entre ellas.
2) "comandos": construí respetando EXACTAMENTE esas medidas.
Respondé SOLO con este objeto JSON, sin texto alrededor:
{"analisis":{"vista_de_perfil":"qué foto usaste","silueta":[[0,ancho],[altura,ancho],…],"partes":["nombre: forma, medidas, color"]},"explicacion":"2 a 4 oraciones en español","medidas":"largo × ancho × alto total en mm y en qué te basaste","comandos":[...]}
Cada comando: {"accion":"crear","ref":"nombre_corto","tipo":"<Tipo>","etiqueta":"Nombre de la pieza en español","props":{...}}
Cómo funciona WebCAD (respetalo exactamente):
- Milímetros y grados. Z hacia arriba. El objeto apoya sobre z=0, centrado en x=0, y=0, con su frente mirando hacia −Y.
- Box: length (X) × width (Y) × height (Z) desde su esquina mínima; px, py, pz ubican esa esquina.
- Cylinder y Cone: la base es un círculo centrado en px, py, pz y la pieza crece hacia +Z; Cone tiene r1 abajo y r2 arriba (r2=0 es una punta).
- Sphere: centro en px, py, pz. Ellipsoid: centro en px, py, pz, con radios a (X), b (Y), c (Z); sirve para volúmenes redondeados y orgánicos (talones, dedos, almohadillas, perillas, bordes abombados). Torus: acostado en XY, R radio mayor y r del tubo.
- rx, ry, rz giran la pieza en grados alrededor de su propio origen. Cilindro acostado a lo largo de X: ry=90 (crece hacia +X); a lo largo de Y: rx=-90 (crece hacia +Y).
- TODO LO REDONDO VISTO DE COSTADO (frascos, botellas, tapas, tanques, perillas, ruedas, poleas, mangos) va como UNA Revolution de su perfil real, no como cilindros apilados: Sketch con plane="XZ", prof="pts" y pts "u,v; u,v; …" con u = radio (≥ 0) y v = altura, empezando y terminando sobre el eje (u=0). Seguí la silueta medida en el paso 1. Para cada curva (hombros, cúpulas, tapas abombadas, bordes redondeados) poné al menos 6 puntos que la sigan. Después Revolution con sketch="@ese_sketch", axis="v", angle=360. Gira alrededor de un eje vertical que pasa por px, py del sketch. Si dos partes tienen distinto color (por ejemplo cuerpo y tapa), hacé una Revolution para cada una, con su propio perfil.
- Perfiles extruidos: Sketch plane="XY" (prof rect, circle, ring, poly, slot o pts; fil redondea esquinas) y Pad con length (sube en +Z desde pz del sketch).
- Agujeros y vaciados: Boolean op="cut" con a="@pieza" y b="@herramienta" (la herramienta deja de verse). Unir: op="fuse". Repeticiones: Array (count, dx, dy, dz) o Polar (count, angle, cx, cy, cz).
- COLOR OBLIGATORIO: cada sólido visible lleva color="#rrggbb" con el color real que se ve en la foto (blanco #f2f2f0, piel, azul de la tapa, metal…). Si reconocés el material, agregá mat (steel, inox, al, cu, brass, pla, abs…).
- Usá las piezas necesarias, normalmente entre 4 y 40. La silueta, las proporciones y los colores importan más que los detalles chicos; no agregues detalles que no se vean en la foto.
- Escala: ${known?'el usuario dice “'+known+'”. Todas las medidas salen de esa referencia.':'si no hay referencia, estimá el tamaño real habitual de ese tipo de objeto y decilo en "medidas".'}
- Antes de responder, revisá que la altura total y el ancho máximo de los comandos coincidan con tu análisis.
${refine?'Plan anterior (corregilo y devolvelo completo, en el mismo formato):\n'+JSON.stringify(refine.plan.comandos||[]).slice(0,60000):''}
Tipos disponibles (propiedad=tipo (valor por defecto)):
${aiTypesDoc(PHOTO_TYPES)}`}
async function phLimits(){try{return SAMPLE&&SAMPLE.limits?await SAMPLE.limits():null}catch{return null}}
async function photoDialog(){const lim=await phLimits(),img=lim&&lim.images,types=img?img.mediaTypes.join(','):'image/jpeg,image/png,image/webp',max=img?img.maxCount:4;
 modal(`<h2>De foto a 3D</h2><p class="msg">Subí una o varias fotos del mismo objeto, mejor desde distintos lados. Claude lo reconstruye con piezas de WebCAD (cubos, cilindros, revoluciones, cortes) que después podés editar, medir y exportar. Funciona mejor con formas geométricas: equipos, tanques, piezas mecánicas, muebles.</p>
 <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="btn" id="phb">Elegir fotos</button><span class="msg" id="phn" style="margin:0">Hasta ${max} fotos</span><input type="file" id="phf" accept="${esc(types)}" multiple hidden></div>
 <div id="phv" style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"></div>
 <div class="props" style="padding:0"><div class="row"><label for="phd">Qué es (opcional)</label><input id="phd" placeholder="Bomba centrífuga, tablero…" value="${esc(PH.info)}"></div>
 <div class="row"><label for="phm">Una medida conocida</label><input id="phm" placeholder="Alto total 1200 mm" value="${esc(PH.known)}"></div>
 <div class="row"><label for="phx">Más preciso (tarda más)</label><input type="checkbox" id="phx" ${PH.fine?'checked':''}></div></div>
 ${PH_AIS}<div id="pho" class="msg" aria-live="polite"></div>`,[...(SAMPLE?[['Generar 3D',()=>{phRun();return false}]]:[]),['Compartir con una IA',()=>{phRead();if(!PH.files.length){phMsg('Elegí al menos una foto del objeto.');return false}phShareAI(false);return false}],['Copiar pedido',()=>{phRead();try{navigator.clipboard.writeText(photoPrompt(PH.info,PH.known)).then(()=>phMsg('Pedido copiado. Pegalo en Claude, ChatGPT o Gemini junto con las fotos y traé la respuesta con “Pegar respuesta”.'),()=>phMsg('No se pudo copiar'))}catch{phMsg('No se pudo copiar')}return false}],['Pegar respuesta',()=>{phPaste();return false}],['Cerrar',()=>{AICTL&&AICTL.abort()}]]);
 $('phb').onclick=()=>$('phf').click();$('phf').onchange=e=>{PH.files=[...e.target.files].slice(0,max);phThumbs();if(e.target.files.length>max)$('pho').textContent=`Se usan las primeras ${max} fotos.`};phThumbs();
 if(!SAMPLE)$('pho').textContent='Funciona con Claude, ChatGPT o Gemini: “Compartir con una IA” manda las fotos y el pedido a la app que elijas; o “Copiar pedido” y adjuntá las fotos a mano. Después, “Pegar respuesta”. (Desde el link de Claude también está “Generar 3D”, que lo hace solo.)';
 else if(!img)$('pho').textContent='Esta vista no puede mandar imágenes a Claude. Usá “Compartir con una IA” o “Copiar pedido”.'}
function phThumbs(){const v=$('phv');if(!v)return;v.innerHTML='';for(const f of PH.files){const im=document.createElement('img');im.src=URL.createObjectURL(f);im.alt=f.name;im.style.cssText='width:84px;height:84px;object-fit:cover;border-radius:6px;border:1px solid var(--line)';v.appendChild(im)}
 const n=$('phn');if(n&&PH.files.length)n.textContent=PH.files.length===1?'1 foto':PH.files.length+' fotos'}
function phRead(){const d=$('phd'),m=$('phm'),x=$('phx');if(d)PH.info=d.value.trim().slice(0,300);if(m)PH.known=m.value.trim().slice(0,200);if(x)PH.fine=x.checked}
const phErr=e=>({not_granted:'No se dio permiso para usar Claude desde esta página.',sampling_disabled:'Claude no está disponible para esta cuenta.',rate_limited:'Demasiados pedidos seguidos. Probá en un rato.',invalid_json:'La respuesta no vino en el formato esperado. Probá de nuevo.',cancelled:'Cancelado.',refused:'Claude no pudo responder con esas fotos. Probá con otras.',images_unavailable:'Esta vista no puede mandar imágenes a Claude. Usá “Compartir con una IA” o “Copiar pedido”.',image_rejected:'Alguna foto no se pudo usar (formato o tamaño). Probá con JPG o PNG más livianos.'}[e&&e.code]||('No se pudo completar ('+(e&&(e.code||e.message)||'error')+').'));
async function phCall(input,images,out){AICTL&&AICTL.abort();AICTL=new AbortController();const t0=performance.now(),tick=setInterval(()=>{const e=$(out);if(e&&/^Mirando/.test(e.textContent))e.textContent=`Mirando ${images.length>1?'las fotos':'la foto'} y armando las piezas… ${Math.round((performance.now()-t0)/1000)} s`},1000);
 $(out).textContent='Mirando las fotos y armando las piezas… (puede tardar uno o dos minutos)';
 try{return await SAMPLE.json(input,{images,signal:AICTL.signal,cache:false,modelTier:PH.fine?'complex':'default'})}finally{clearInterval(tick)}}
async function phRun(){phRead();const o=$('pho');if(!PH.files.length){o.textContent='Elegí al menos una foto del objeto.';return}if(!SAMPLE){o.textContent='Desde esta vista usá “Compartir con una IA” o “Copiar pedido”.';return}
 try{const plan=await phCall(photoPrompt(PH.info,PH.known),PH.files,'pho');phShow(plan,false)}catch(e){const el=$('pho');if(el)el.textContent=phErr(e)}}
function phShow(plan,refine){PH.plan=plan;const cmds=(plan&&(plan.comandos||plan.commands))||[],o=$('pho');if(!o)return;if(!cmds.length){o.textContent='La respuesta no trajo piezas. Probá con otra foto o agregá qué es el objeto.';return}
 o.innerHTML=`<div style="background:var(--cobs);border-radius:6px;padding:10px;color:var(--ink)"><b>${refine?'Corrección propuesta':'Propuesta'}</b><p style="margin:6px 0"></p><p style="margin:0" class="phm"></p><p style="margin:6px 0 0"><b>${cmds.length}</b> piezas y operaciones</p><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn" id="phok">${refine?'Reemplazar el modelo':'Crear en 3D'}</button><button type="button" class="btn g" id="phno">Descartar</button></div></div>`;
 o.querySelector('p').textContent=String(plan.explicacion||'');o.querySelector('.phm').textContent=plan.medidas?'Medidas: '+plan.medidas:'';
 $('phok').onclick=()=>phApply(plan,refine);$('phno').onclick=()=>{PH.plan=null;o.textContent='Descartado.'}}
// crea el modelo (o reemplaza el anterior) en un solo paso de Deshacer
function phApply(plan,replace){let r;try{if(replace&&PH.made.length){undo.push(snap());redo.length=0;const old=new Set(PH.made);doc.objects=doc.objects.filter(o=>!old.has(o.id));r=aiApply(plan,{noSnap:true})}else r=aiApply(plan)}catch(e){const o=$('pho');if(o)o.textContent='No se pudo aplicar: '+e.message;return null}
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
Object.assign(App,{_ia:{parse:aiParseLoose,type:aiType},fotoA3D:{prompt:(info,medida)=>photoPrompt(info||'',medida||''),aplicar:plan=>{const r=phApply(plan,false);return r?r.made:[]},reemplazar:plan=>{const r=phApply(plan,true);return r?r.made:[]},piezas:()=>PH.made.slice()}});
