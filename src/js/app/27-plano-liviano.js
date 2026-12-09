/* ======= Planos pesados en el celular =======
   Un DWG de 50 MB necesita unos 2,3 GB de memoria para convertirse (medido con LibreDWG): en la PC entra, en el celular
   el navegador cierra la página. Por eso:
   - Antes de convertir en un celular, se estima la memoria; si no alcanza, se avisa en lugar de romperse (se puede intentar igual).
   - En la PC, Archivo → Exportar → Plano liviano para el celular guarda el plano ya leído como .wcplano (comprimido),
     con el trazo simplificado solo lo justo para entrar en la memoria de un teléfono.
   - El celular abre el .wcplano directo, sin LibreDWG ni DXF intermedio. */
let PHONE_FORCE=null,LITE_LAST='',LITE_TRY=false;
const LITE_SEG=2.5e6,LITE_TRI=1.5e6;
function isPhone(){if(PHONE_FORCE!==null)return PHONE_FORCE;const u=navigator.userAgent||'';return /iPhone|iPad|iPod|Android|Mobile/i.test(u)||(navigator.maxTouchPoints>1&&/Macintosh/.test(u))}
// memoria que el navegador del celular tolera antes de cerrar la página (MB); en iOS no hay forma de consultarla
function phoneBudgetMB(){const dm=+navigator.deviceMemory;return dm>0?Math.min(1500,Math.max(500,dm*1024*.3)):900}
function liteGuard(f,ext){if(!isPhone())return false;const need=C.openCostMB(ext,f.size),bud=phoneBudgetMB();if(need<=bud)return false;
 const gb=need>=1024?fmt(need/1024,1)+' GB':fmt(need,0)+' MB',sure=need>bud*1.5;LITE_LAST=f.name;LITE_TRY=!sure;
 modal(`<h2>Plano demasiado pesado para el celular</h2><p><b>${esc(f.name)}</b> pesa ${fmt(f.size/1e6,1)} MB. Para convertirlo hacen falta unos <b>${gb}</b> de memoria y el navegador del celular cierra la página antes de llegar (en la PC sí entra).</p>
  <p><b>Para verlo en el celular:</b></p><ol><li>Abrilo en la PC con WebCAD.</li><li>Elegí <b>Archivo → Exportar → Plano liviano para el celular</b>.</li><li>Mandate el archivo <b>.wcplano</b> (WhatsApp, mail o Drive) y abrilo acá con Archivo → Abrir.</li></ol>
  <p>Trae todo el dibujo, capas y textos; el trazo se simplifica solo lo necesario y a la vista no cambia. Se abre en segundos.</p>${sure?`<p>En este celular no conviene intentarlo: necesita unas ${fmt(need/bud,1)} veces la memoria que el navegador permite, así que la página se cerraría siempre.</p>`:''}`,
  sure?[['Entendido']]:[['Intentar igual (puede cerrarse)',()=>{f._force=true;importFile(f)}],['Entendido']]);
 say(`${f.name}: necesita unos ${gb} de memoria; en el celular conviene abrir el plano liviano exportado desde la PC`);return true}
function liteTarget(){const s=sel.map(byId).find(o=>o&&o.type==='DXF'&&DXFC.get(o.p.blob));if(s)return s;return doc.objects.find(o=>o.type==='DXF'&&o.vis&&DXFC.get(o.p.blob))||doc.objects.find(o=>o.type==='DXF'&&DXFC.get(o.p.blob))}
async function exportLite(){const o=liteTarget();if(!o)return say('Abrí primero el plano DWG o DXF (en la PC) y después exportalo como plano liviano');
 const g=DXFC.get(o.p.blob);say(`Preparando el plano liviano de ${o.label}… (con planos muy grandes tarda unos segundos)`);await new Promise(r=>setTimeout(r,60));
 try{const t0=performance.now(),T=C.geomThin(g,LITE_SEG,LITE_TRI),g2={...T.g,wc:{file:o.p.file,scale:o.p.scale,hidden:(()=>{try{return JSON.parse(o.p.hidden||'[]')}catch{return []}})()}};
  const raw=C.packGeom(g2),{gzipSync}=await import('three/addons/libs/fflate.module.js'),z=gzipSync(raw,{level:6}),name=String(o.p.file||o.label||'plano').replace(/\.(dwg|dxf)$/i,'').replace(/[^\w\- ]/g,'_')+'.wcplano';
  await offer(name,z,'Plano liviano');
  say(`${name}: ${fmt(z.length/1048576,1)} MB · ${g2.nseg.toLocaleString('es-AR')} segmentos`+(T.cut?` (de ${g.nseg.toLocaleString('es-AR')}; tramos de menos de ${fmt(T.eps,4)} unidades unidos)`:' (sin simplificar)')+` · ${fmt((performance.now()-t0)/1000,1)} s. Mandalo al celular y abrilo con Archivo → Abrir`)}
 catch(e){say('No se pudo preparar el plano liviano: '+(e.message||e))}}
App._dwg={estado:()=>({state:conv.state,once:!!conv.once,cached:!!conv.cached,fromCache:!!conv.fromCache})};
App._liviano={forzarCelular:v=>{PHONE_FORCE=v==null?null:!!v},celular:isPhone,presupuesto:phoneBudgetMB,ultimoAviso:()=>LITE_LAST,permiteIntentar:()=>LITE_TRY,exportar:exportLite,
 abrir:async(nombre,bytes)=>importFile(new File([bytes],nombre))};
