/* ======= Asistente de IA: traduce pedidos en palabras a comandos de WebCAD ======= */
let SAMPLE=null;setTimeout(async()=>{try{SAMPLE=window.claude?await window.claude.use('sample'):null}catch{SAMPLE=null}},0);
const AI_TYPES=['Grid','Columns','Wall','Opening','Equipo','Zona','Linea','Dim','Texto','Params','Box','Cylinder','Sketch','Pad','Pocket','Boolean','Array','Polar','Mirror'];
function aiTypesDoc(){return AI_TYPES.map(k=>{const T=TYPES[k];return `- ${k} (${T.l}): `+T.P.filter(d=>d.t!=='hid'&&d.t!=='ro').map(d=>`${d.k}=${d.t==='sel'?d.o.map(o=>o[0]).join('|'):d.t==='ref'?'ref:'+d.kind:d.t==='layer'?'capa':d.t}${d.d!==''&&d.d!==undefined?' ('+JSON.stringify(d.d)+')':''}`).join(', ')}).join('\n')}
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
function aiApply(plan){const cmds=Array.isArray(plan)?plan:plan&&(plan.comandos||plan.commands);if(!Array.isArray(cmds))throw new Error('La respuesta no trae una lista de comandos');
 undo.push(snap());redo.length=0;const refs={},made=[],warn=[],rv=v=>typeof v==='string'&&v.startsWith('@')?(refs[v.slice(1)]||v):v;
 for(const c of cmds.slice(0,300)){try{const ac=String(c.accion||c.action||'').toLowerCase(),tp=c.tipo||c.type;
  if(ac==='crear'||ac==='create'){const T=TYPES[tp];if(!T||tp==='DXF'||tp==='Mesh'||tp==='Lib'){warn.push('Tipo no disponible: '+tp);continue}const p={};for(const d of T.P)p[d.k]=d.d;
   for(const [k,v] of Object.entries(c.props||{})){const d=T.P.find(x=>x.k===k);if(!d){warn.push(`${tp}: propiedad “${k}” ignorada`);continue}let val=rv(v);if((d.t==='num'||d.t==='int')&&typeof val==='string'&&!val.startsWith('='))val=parseFloat(val.replace(',','.'));if(d.t==='bool')val=!!val;p[k]=val}
   const o={id:uniq(tp),type:tp,label:String(c.etiqueta||c.label||uniq(T.l.split(' ')[0])).slice(0,80),vis:true,p};doc.objects.push(o);if(c.ref)refs[c.ref]=o.id;made.push(o.id);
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
  [['Generar',()=>{aiRun();return false}],['Copiar pedido para Claude',async()=>{const q=$('aiq').value.trim();if(!q){say('Escribí el pedido primero');return false}try{await navigator.clipboard.writeText(aiPrompt(q));$('aio').textContent='Copiado. Pegalo en un chat de Claude y pegá acá su respuesta JSON con “Pegar respuesta”.'}catch{$('aio').textContent='No se pudo copiar'}return false}],['Pegar respuesta',()=>{aiPaste();return false}],['Cerrar',()=>{AICTL&&AICTL.abort()}]]);
 $('mbody').querySelector('[data-ex]')&&($('mbody').onclick=e=>{const b=e.target.closest('[data-ex]');if(b)$('aiq').value=ex[+b.dataset.ex]});if(!SAMPLE)$('aio').textContent='Para que el asistente responda solo, abrí WebCAD desde el link de Claude. Desde el archivo del escritorio podés usar “Copiar pedido para Claude” y “Pegar respuesta”.'}
function aiShow(plan){AIPLAN=plan;const cmds=(plan&&(plan.comandos||plan.commands))||[],cnt={};for(const c of cmds){const k=(c.accion||'')+' '+(c.tipo||'');cnt[k]=(cnt[k]||0)+1}
 $('aio').innerHTML=`<div style="background:var(--cobs);border-radius:6px;padding:10px;color:var(--ink)"><b>Propuesta</b><p style="margin:6px 0">${esc(plan.explicacion||'')}</p><p style="margin:0">${Object.entries(cnt).map(([k,v])=>esc(v+' × '+k)).join(' · ')}</p><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn" id="aiok">Aplicar al plano</button><button type="button" class="btn g" id="ainot">Descartar</button></div></div>`;
 $('aiok').onclick=()=>{let r;try{r=aiApply(AIPLAN)}catch(e){$('aio').textContent='No se pudo aplicar: '+e.message;return}$('modal').classList.remove('on');setMode(true);view('fit');log('Asistente: '+r.made.length+' objetos creados'+(r.warn.length?' · avisos: '+r.warn.join(' | '):''),1);say(`Asistente: ${r.made.length} objetos creados`+(r.warn.length?` · ${r.warn.length} avisos (ver consola)`:''))};$('ainot').onclick=()=>{AIPLAN=null;$('aio').textContent='Descartado.'}}
async function aiRun(){const q=$('aiq').value.trim();if(!q){$('aio').textContent='Escribí qué querés dibujar.';return}if(!SAMPLE){$('aio').textContent='El asistente automático funciona abriendo WebCAD desde el link de Claude. Desde acá usá “Copiar pedido para Claude”.';return}
 AICTL&&AICTL.abort();AICTL=new AbortController();const t0=performance.now();$('aio').textContent='Pensando… (puede tardar hasta un minuto)';const tick=setInterval(()=>{const e=$('aio');if(e&&/^Pensando/.test(e.textContent))e.textContent=`Pensando… ${Math.round((performance.now()-t0)/1000)} s`},1000);
 try{const plan=await SAMPLE.json(aiPrompt(q),{signal:AICTL.signal,cache:false});aiShow(plan)}catch(e){const m={not_granted:'No se dio permiso para usar Claude desde esta página.',sampling_disabled:'Claude no está disponible para esta cuenta.',rate_limited:'Demasiados pedidos seguidos. Probá en un rato.',invalid_json:'La respuesta no vino en el formato esperado. Probá de nuevo o reformulá el pedido.',cancelled:'Cancelado.',refused:'Claude no pudo responder ese pedido. Reformulalo.'}[e&&e.code]||('No se pudo completar ('+(e&&(e.code||e.message)||'error')+').');const el=$('aio');if(el)el.textContent=m}
 finally{clearInterval(tick)}}
function aiPaste(){modal(`<h2>Pegar respuesta de Claude</h2><p class="msg">Pegá el JSON que te dio Claude.</p><textarea id="aip" style="width:100%;min-height:200px;font:12px ui-monospace,Menlo,monospace;border:1px solid var(--line);border-radius:6px;background:var(--bg)"></textarea><div id="aio" class="msg"></div>`,
 [['Revisar',()=>{const t=$('aip').value;let j;try{const a=t.indexOf('{'),b=t.lastIndexOf('}');j=JSON.parse(t.slice(a,b+1))}catch{$('aio').textContent='No es un JSON válido.';return false}aiShow(j);return false}],['Cerrar']])}

