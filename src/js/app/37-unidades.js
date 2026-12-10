/* ======= Unidades y precisión (como UNITS de AutoCAD) =======
   El modelo guarda siempre milímetros. La unidad de trabajo cambia cómo se muestran las medidas
   (en las ayudas del cursor, mensajes, mediciones y la esquina del visor) y cómo se interpreta lo que
   se escribe: con metros, «2.5» es 2500 mm. Cualquier número escrito puede llevar su unidad: 2.5m, 30cm, 120mm, 4in.
   Se guarda con el proyecto y en el navegador. Las cotas nuevas usan la unidad de trabajo.
   El panel Propiedades muestra y recibe los largos en la unidad de trabajo (las expresiones «=…» siguen en mm). */
function unitsSet(v,silent){const u=v&&UF[v.u]?v.u:'mm',d=Math.max(0,Math.min(4,v&&Number.isFinite(+v.dec)?Math.round(+v.dec):(u==='m'?2:u==='in'?2:0)));UNI={u,dec:d};
 const a=$('axU');if(a)a.textContent=u;if(!silent){save();render();renderProps();say(`Unidades: ${UNAME[u].toLowerCase()} con ${d} decimal${d===1?'':'es'} · lo que escribas se toma en ${u}`)}return UNI}
function unitsDlg(){const opt=Object.keys(UF).map(k=>`<option value="${k}"${k===UNI.u?' selected':''}>${UNAME[k]} (${k})</option>`).join(''),dop=[0,1,2,3,4].map(k=>`<option value="${k}"${k===UNI.dec?' selected':''}>${k}</option>`).join('');
 modal(`<h2>Unidades y precisión</h2><p class="msg">El modelo se guarda en milímetros; esto cambia cómo ves y escribís las medidas.</p><label style="display:flex;gap:8px;align-items:center;margin:10px 0">Unidad de trabajo <select id="unU">${opt}</select></label><label style="display:flex;gap:8px;align-items:center;margin:10px 0">Decimales <select id="unD">${dop}</select></label><p class="msg">Siempre podés escribir otra unidad pegada al número: 2.5m, 30cm, 120mm, 4in.</p>`,
  [['Aplicar',()=>{unitsSet({u:$('unU').value,dec:+$('unD').value});return true}],['Cancelar']])}
Object.assign(App,{unidades:(u,dec)=>unitsSet({u,dec:dec==null?undefined:dec}),_unidades:{estado:()=>({...UNI}),mm:(v,u)=>toMM(v,u),texto:mm=>fmtL(mm),dialogo:unitsDlg,prop:(s,len)=>propNum(s,len),esLargo:(T,k)=>{const d=(TYPES[T]?.P||[]).find(x=>x.k===k);return !!d&&isLenP(d)}}});
