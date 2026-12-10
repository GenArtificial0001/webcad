/* ======= arranque ======= */
if(THREE){let saved=null;try{saved=JSON.parse(localStorage.getItem('webcad-doc')||'null')}catch{}
 if(saved&&Array.isArray(saved.objects)&&saved.objects.length){doc={objects:saved.objects,blobs:saved.blobs||{},tags:saved.tags||{},layers:saved.layers||null};unitsSet(saved.units,true)}else loadSample();
 let crashed=null;try{crashed=JSON.parse(localStorage.getItem('webcad-stage')||'null');localStorage.removeItem('webcad-stage')}catch{}
 recompute();view('iso');updConv();if(crashed)modal(`<h2>La página se cerró al abrir ${esc(crashed.file||'un archivo')}</h2><p>Se interrumpió en la etapa: <b>${esc(crashed.stage||'—')}</b>. Lo más probable es que el navegador se haya quedado sin memoria con un plano muy grande.</p><p>Probá cerrar otras pestañas y volver a abrirlo. Si se repite, contame en qué etapa se cortó.</p>${isPhone()?'<p><b>En el celular:</b> los planos muy pesados conviene abrirlos en la PC y exportarlos con <b>Archivo → Exportar → Plano liviano para el celular</b>; ese archivo .wcplano se abre acá en segundos.</p>':''}`,[['Entendido']]);$('sideTab').onclick=()=>setSide(false);try{if(localStorage.getItem('webcad.noside'))setSide(true)}catch(_){}
 log('Listo. Probá: App.add("Cylinder",{radius:4,height:30,px:20,py:15})',1)}
}

