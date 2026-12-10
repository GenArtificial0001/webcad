/* ======= Láminas y PDF a escala =======
   Lámina: hoja A4…A0 con marco y rótulo (empresa, proyecto, plano, escala, dibujó, fecha, número) dibujada en el
   espacio del modelo a su escala; lo que queda adentro del marco es lo que se imprime.
   PDF a escala: vectorial, con la medida real del papel (una línea de 5 m a 1:50 mide 100 mm en el PDF),
   tipos de línea (trazos, eje), grosores (marco 0,5; piezas 0,35; dibujo 0,25; cotas 0,18; rayados 0,13) y textos. */
function contentBox(skip){let b=null;const grow=(x,y)=>{if(!isFinite(x)||!isFinite(y))return;if(!b)b=[x,y,x,y];else{b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}};
 for(const o of doc.objects){if(!o.vis||o.type==='Sheet'||(skip&&skip.has(o.id)))continue;const LO=LAY(o.p.layer);if(LO&&LO.vis===false)continue;const r=RT[o.id];if(!r||r.error)continue;
  if(r.polys&&r.polys.length){const q=C.bbox(r.polys);grow(q[0],q[1]);grow(q[3],q[4]);continue}if(r.ann){const L=objSegs(r).L;for(let i=0;i<L.length;i+=2)grow(L[i],L[i+1])}}
 return b}
// escala normal más chica que hace entrar el dibujo en la hoja (arriba del rótulo)
function sheetFit(b,formato='A3',orient='h'){let [W,H]=C.PAPER[formato];if(orient==='v')[W,H]=[H,W];const aw=W-30,ah=H-20-50,bw=Math.max(b[2]-b[0],1),bh=Math.max(b[3]-b[1],1);
 const n=SHEET_SC.find(k=>bw/k<=aw&&bh/k<=ah)||SHEET_SC[SHEET_SC.length-1],cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,ya=(10+40+H-10)/2;return {n,px:cx-W/2*n,py:cy-ya*n,W,H}}
function sheetMake(){const b=contentBox();if(!b)return say('No hay nada visible para poner en la lámina');const F=sheetFit(b),n0=doc.objects.filter(o=>o.type==='Sheet').length+1;let o;
 mut(()=>{o=add('Sheet',{formato:'A3',orient:'h',escala:String(F.n),px:+fmtN(F.px),py:+fmtN(F.py),numero:String(n0).padStart(2,'0'),titulo:'Plano '+n0},'Lámina '+n0);sel=[o.id]});
 say(`Lámina A3 a escala 1:${F.n} alrededor del dibujo · formato, escala y rótulo en Propiedades · «PDF a escala» la exporta`);return o.id}
const LW={marco:.5,pieza:.35,dibujo:.25,cota:.18,rayado:.13},DASH={trazos:[3,1.5],eje:[8,1.5,1.5,1.5]};
function sheetPdf(id){const o=byId(id),r=RT[id];if(!o||!r||!r.sheet)throw new Error('Elegí una lámina');const S=r.sheet,P=C.pdfPage(S.W,S.H),tp=(x,y)=>[(x-S.x0)/S.n,(y-S.y0)/S.n];
 const inPage=(a,b)=>!((a[0]<0&&b[0]<0)||(a[1]<0&&b[1]<0)||(a[0]>S.W&&b[0]>S.W)||(a[1]>S.H&&b[1]>S.H));let nL=0,nT=0;
 P.clip(10,10,S.W-20,S.H-20);
 for(const x of doc.objects){if(!x.vis||x.type==='Sheet')continue;const LO=LAY(x.p.layer);if(LO&&LO.vis===false)continue;const q=RT[x.id];if(!q||q.error)continue;
  if(q.polys&&q.polys.length&&kindOf(x)==='solid'){if(q.polys.length>20000)continue;for(const s of C.viewEdges(q.polys,'planta',{hidden:false}).vis){const a=tp(s[0],s[1]),b=tp(s[2],s[3]);if(inPage(a,b)){P.line(a[0],a[1],b[0],b[1],{lw:LW.pieza});nL++}}continue}
  if(!q.ann)continue;const e=(q.annM||q.M||new THREE.Matrix4()).elements,T=(u,v)=>tp(e[0]*u+e[4]*v+e[12],e[1]*u+e[5]*v+e[13]),sc=Math.hypot(e[0],e[1])||1,rot=Math.atan2(e[1],e[0]);
  const base=x.type==='Hatch'?LW.rayado:/^Dim/.test(x.type)?LW.cota:LW.dibujo,lt0=(LO&&LO.lt)||'cont';
  for(const f of q.ann.F){const L=f.P.map(p=>T(p[0],p[1]));P.fill(L,(f.H||[]).map(h=>h.map(p=>T(p[0],p[1]))),x.type==='Hatch'?.7:.88)}
  for(const l of q.ann.L){const a=T(l.p[0],l.p[1]),b=T(l.p[3],l.p[4]);if(!inPage(a,b))continue;const lt=l.lt||lt0;P.line(a[0],a[1],b[0],b[1],{lw:l.w||(l.c&&x.type==='View'?LW.rayado:base),dash:DASH[lt]||null});nL++}
  for(const t of q.ann.T){const a=T(t.x,t.y);if(a[0]<-50||a[1]<-50||a[0]>S.W+50||a[1]>S.H+50)continue;P.text(t.s,a[0],a[1],t.h*sc/S.n,{r:(t.r||0)+rot,ha:t.ha??1,va:t.va??1});nT++}}
 P.unclip();
 for(const l of r.ann.L){const a=tp(l.p[0],l.p[1]),b=tp(l.p[3],l.p[4]);P.line(a[0],a[1],b[0],b[1],{lw:l.w||LW.dibujo})}
 for(const t of r.ann.T){const a=tp(t.x,t.y);P.text(t.s,a[0],a[1],t.h/S.n,{ha:t.ha??0,va:t.va??0})}
 return {pdf:C.pdfDoc([P],{title:(o.p.titulo||o.label)+' · 1:'+S.n}),lineas:nL,textos:nT,W:S.W,H:S.H,n:S.n}}
async function pdfCmd(){let s=sel.map(byId).find(o=>o&&o.type==='Sheet');if(!s){const all=doc.objects.filter(o=>o.type==='Sheet');if(all.length===1)s=all[0];else if(!all.length){const id=sheetMake();if(!id)return;s=byId(id)}else return say('Seleccioná la lámina que querés exportar')}
 let R;try{R=sheetPdf(s.id)}catch(e){return say('No se pudo: '+e.message)}const bytes=new Uint8Array(R.pdf.length);for(let i=0;i<R.pdf.length;i++)bytes[i]=R.pdf.charCodeAt(i);
 const name=String(s.p.titulo||s.label).replace(/[^\w\- áéíóúñÁÉÍÓÚÑ]/g,'_')+' 1-'+R.n+'.pdf';await offer(name,new Blob([bytes],{type:'application/pdf'}),'PDF');say(`PDF ${s.p.formato} a escala 1:${R.n}: ${R.lineas} líneas y ${R.textos} textos · imprimilo al 100 % (sin «ajustar a la página»)`)}
Object.assign(App,{_dxfTexto:dxfTexto,_lamina:{crear:sheetMake,pdf:id=>sheetPdf(id),ajuste:(b,f,o)=>sheetFit(b,f,o)}});
