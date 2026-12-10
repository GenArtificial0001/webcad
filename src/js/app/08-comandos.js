/* ======= comandos (Gui::Command) ======= */
const last=(kind,before)=>{const l=doc.objects.filter(o=>kindOf(o)===kind&&!RT[o.id]?.error&&(before==null||doc.objects.indexOf(o)<before));return l.length?l[l.length-1]:null};
const selOf=kind=>sel.map(byId).filter(o=>o&&kindOf(o)===kind);
function need(x,msg){if(!x){say(msg);throw 0}return x}
function act(k){try{if(XF&&!/^x/.test(k))xfEnd();if(SB)selCancel();if(DRAW&&k!=='linep'&&k!=='rectp'&&k!=='to3d'){if(k==='undo')return drawUndo();drawFinish(false)}switch(k){
 case 'box':return add('Box',{length:20,width:20,height:20});
 case 'cyl':return add('Cylinder',{radius:8,height:20});
 case 'sph':return add('Sphere',{radius:10});case 'ellip':return add('Ellipsoid',{a:20,b:10,c:8});case 'organic':return add('Organico',{});case 'label3d':return add('Rotulo',{texto:'TEXTO',h:10});
 case 'cone':return add('Cone',{r1:10,r2:0,height:20});
 case 'torus':return add('Torus',{R:15,r:4});
 case 'sketch':{const d=selOf('dxf')[0];if(d)return add('Sketch',{prof:'dxf',dxf:d.id,loop:-1,px:d.p.px,py:d.p.py,pz:d.p.pz,rx:d.p.rx,ry:d.p.ry,rz:d.p.rz});return add('Sketch',{prof:'rect',a:20,b:10})}
 case 'pushpull':return ppToggle();
 case 'gizmo':return gzToggle();
 case 'pad':{if(padOrPull())return;const s=need(selOf('sketch')[0]||last('sketch'),'Primero creá un Sketch');const b=selOf('solid')[0];return add('Pad',{sketch:s.id,length:10,base:b?b.id:''},null,[s.id,...(b?[b.id]:[])])}
 case 'pocket':{const s=need(selOf('sketch')[0]||last('sketch'),'Primero creá un Sketch');const b=need(selOf('solid')[0]||last('solid',doc.objects.indexOf(s)+1)||last('solid'),'Pocket necesita un sólido base');return add('Pocket',{base:b.id,sketch:s.id,depth:5},null,[s.id,b.id])}
 case 'rev':{const s=need(selOf('sketch')[0]||last('sketch'),'Primero creá un Sketch (con el perfil del lado positivo del eje)');return add('Revolution',{sketch:s.id,angle:360},null,[s.id])}
 case 'fuse':case 'cut':case 'common':{let s=selOf('solid');if(s.length<2){const l=doc.objects.filter(o=>kindOf(o)==='solid'&&o.vis&&!RT[o.id]?.error);s=l.slice(-2)}need(s.length>=2,'Seleccioná dos sólidos');return add('Boolean',{op:k,a:s[0].id,b:s[1].id},null,[s[0].id,s[1].id])}
 case 'array':{const s=need(selOf('solid')[0]||last('solid'),'Seleccioná un sólido');return add('Array',{src:s.id,count:3,dx:30,dy:0,dz:0},null,[s.id])}
 case 'mirror':{const s=need(selOf('solid')[0]||last('solid'),'Seleccioná un sólido');return add('Mirror',{src:s.id,plane:'YZ',off:0,keep:true},null,[s.id])}
 case 'del':{if(!sel.length)return say('Nada seleccionado');const lkd=sel.filter(id=>isLocked(byId(id)));if(lkd.length===sel.length)return say('Lo seleccionado está bloqueado: desbloquealo (B) para borrarlo');if(lkd.length)say(lkd.length+' objeto(s) bloqueado(s) no se borraron');const ids=new Set(sel.filter(id=>!lkd.includes(id)));const dep=doc.objects.filter(o=>!ids.has(o.id)&&TYPES[o.type].P.some(d=>d.t==='ref'&&ids.has(o.p[d.k])));
  mut(()=>{doc.objects=doc.objects.filter(o=>!ids.has(o.id));sel=[]});if(dep.length)say('Atención: '+dep.map(o=>o.label).join(', ')+' dependía de lo eliminado. Deshacer lo recupera.');return}
 case 'undo':if(undo.length){redo.push(snap());doc.objects=JSON.parse(undo.pop());sel=sel.filter(byId);recompute()}return;
 case 'redo':if(redo.length){undo.push(snap());doc.objects=JSON.parse(redo.pop());recompute()}return;
 case 'open':$('file').click();return;
 case 'search':return openSearch();
 case 'ai':return aiDialog();
 case 'photo3d':return photoDialog();
 case 'layers':return layersDialog();
 case 'grid':return add('Grid',{});
 case 'cols':{const g2=selOf('draft').find(o=>o.type==='Grid')||[...doc.objects].reverse().find(o=>o.type==='Grid');need(g2,'Primero creá unos Ejes');return add('Columns',{grid:g2.id})}
 case 'open2':{const w2=sel.map(byId).find(o=>o&&(o.type==='Wall'||o.type==='Opening'))||[...doc.objects].reverse().find(o=>o.type==='Wall');need(w2,'Seleccioná un Muro');const wall=w2.type==='Wall'?w2.id:w2.p.wall;const chain=[...doc.objects].reverse().find(o=>o.type==='Opening'&&o.p.wall===wall);const base=chain?chain.id:wall;return add('Opening',{base,wall},null,[base])}
 case 'equip':{const t2=controls?controls.target:{x:0,y:0};return add('Equipo',{px:Math.round(t2.x-1500),py:Math.round(t2.y-1000),color:'#f2c94c'})}
 case 'dimc':MDIM=true;setMeasure(true);return say('Cota: tocá los dos puntos a acotar. Esc para salir.');
 case 'textp':{const t2=controls?controls.target:{x:0,y:0};return add('Texto',{x:Math.round(t2.x),y:Math.round(t2.y)})}
 case 'zone':{const t2=controls?controls.target:{x:0,y:0},x0=Math.round(t2.x-5000),y0=Math.round(t2.y-3000);return add('Zona',{pts:`${x0},${y0}; ${x0+10000},${y0}; ${x0+10000},${y0+6000}; ${x0},${y0+6000}`})}
 case 'linep':return drawStart('line');
 case 'rectp':return drawStart('rect');
 case 'versiones':return verDialog();
 case 'verguardar':return verSave('manual','',true).then(id=>say(id?'Versión guardada · Archivo → Versiones para verlas':'No se pudo guardar')).catch(e=>say('No se pudo guardar: '+e.message));
 case 'unidades':return unitsDlg();
 case 'corte3d':return SEC?secStop():secStart('z');
 case 'lamina':return sheetMake();
 case 'pdfesc':return pdfCmd();
 case 'vistas3':return viewsMake();
 case 'corte2d':return sectionMake();
 case 'dimang':return DA&&DA.kind==='ang'?daStop():daStart('ang');
 case 'dimrad':return DA&&DA.kind==='rad'?daStop():daStart('rad');
 case 'dimdia':return DA&&DA.kind==='dia'?daStop():daStart('dia');
 case 'hatch2d':return HT?htStop():htStart();
 case 'blockmake':return blkMake();
 case 'blockins':return BI?biStop():biStart();
 case 'blockedit':return beToggle();
 case 'offset2d':return E2&&E2.op==='offset'?e2Stop(true):e2Start('offset');
 case 'trim2d':return E2&&E2.op==='trim'?e2Stop(true):e2Start('trim');
 case 'extend2d':return E2&&E2.op==='extend'?e2Stop(true):e2Start('extend');
 case 'chamfer2d':return E2&&E2.op==='chamfer'?e2Stop(true):e2Start('chamfer');
 case 'fillet2d':return E2&&E2.op==='fillet'?e2Stop(true):e2Start('fillet');
 case 'circlep':return drawStart('circle');
 case 'ellipsep':return drawStart('ellipse');
 case 'arcp':return drawStart('arc');
 case 'polyp':return drawStart('poly');
 case 'to3d':return to3D();
 case 'xmove':return xfStart('move');case 'xcopy':return xfStart('copy');case 'xrot':return xfStart('rotate');case 'xscale':return xfStart('scale');case 'xbox':return xfBoxToggle();case 'xpaste':return xfPaste();case 'xclip':return xfClip();
 case 'selbox':return selMode(SELMODE===1?0:1);case 'selfence':return selMode(SELMODE===2?0:2);case 'selmulti':{const m=$('multi');m.checked=!m.checked;return say(m.checked?'Selección múltiple activada: cada clic suma o quita (también con Ctrl+clic)':'Selección múltiple desactivada')}
 case 'selall':return selAll();case 'selinv':return selInv();case 'selnone':return selNone();case 'lock':return lockToggle();case 'unlockall':return unlockAll();
 case 'lib':return libDialog();
 case 'fillet3d':return ED&&ED.kind==='fillet'?edStop(true):edStart('fillet');
 case 'chamfer3d':return ED&&ED.kind==='chamfer'?edStop(true):edStart('chamfer');
 case 'shell3d':return SHM?shStop():shStart();
 case 'sweep3d':return sweepCmd();
 case 'skface':return SKF?skfStop():skfStart();
 case 'skedit':{const o2=selOf('sketch')[0];if(o2)return openSketch(o2);const n=add('Sketch',{prof:'draw',geo:JSON.stringify(C.skNew())});return openSketch(byId(n.id))}
 case 'wall':{const s2=selOf('sketch')[0];return add('Wall',s2?{src:s2.id}:{},null,s2?[s2.id]:[])}
 case 'cnc':return camDialog();
 case 'bom':return bom();
 case 'measure':return setMeasure(!measuring);
 case 'mclear':clearMeasures();return say('Medidas borradas');
 case 'draw':return drawing();
 case 'params':return add('Params',{},'Parametros');
 case 'polar':{const s2=need(selOf('solid')[0]||last('solid'),'Seleccioná un sólido');return add('Polar',{src:s2.id,count:6,angle:360,axis:'z'},null,[s2.id])}
 case 'groove':{const s2=need(selOf('sketch')[0]||last('sketch'),'Primero creá un Sketch con el perfil a quitar');const b2=need(selOf('solid')[0]||last('solid'),'La ranura necesita un sólido base');return add('Groove',{base:b2.id,sketch:s2.id,angle:360},null,[s2.id,b2.id])}
 case 'loft':{let sk=selOf('sketch');if(sk.length<2)sk=doc.objects.filter(o=>kindOf(o)==='sketch'&&!RT[o.id]?.error).slice(-2);need(sk.length>=2,'Loft necesita dos Sketches (por ejemplo, uno abajo y otro más arriba)');return add('Loft',{s1:sk[0].id,s2:sk[1].id},null,[sk[0].id,sk[1].id])}
 case 'conv':if(conv.state==='ready')return say('El conversor DWG ya está listo: abrí tu archivo .dwg');if(conv.state==='error'){conv.state='none'}modal(`<h2>Preparando el conversor DWG…</h2><p id="convp">Conectando…</p><p>Te aviso cuando esté listo.</p>`,[['Seguir trabajando']]);prepareDWG().then(()=>{say('Conversor DWG listo: ya podés abrir archivos de AutoCAD');modal('<h2>Conversor DWG listo</h2><p>Ya podés abrir archivos .dwg de AutoCAD.</p>',[['Abrir archivo',()=>{$('file').click()}],['Más tarde']])},e=>dwgDialog('el conversor',{},e.message));return;
 case 'save':return offer('proyecto.webcad.json',JSON.stringify({format:'webcad',version:1,objects:doc.objects,blobs:doc.blobs,tags:doc.tags||{},layers:doc.layers||null,units:UNI,lib:LIB.filter(it=>doc.objects.some(o=>o.type==='Lib'&&o.p.item===it.id))}),'Proyecto');
 case 'new':verAuto('antes de nuevo');mut(()=>{doc.objects=[];sel=[]});phReset();return;
 case 'sample':verAuto('antes de ejemplo');mut(()=>loadSample());view('iso');return;
 case 'stl':return exportSTL();
 case 'eglb':return exportGLB();
 case 'about':return aboutDialog();
 case 'elite':return exportLite();
 case 'joinl':return joinLines(sel);
 case 'solidify':return solidDialog();
 case 'exp3d':return expDialog();
 case 'imp3d':return $('file').click();
 case 'edxf':return exportDXF();
 case 'fit':return view('fit');
}}catch(e){if(e!==0)say('Error: '+(e.message||e))}}

