/* ===== Plano 2D (TechDraw básico): vistas ISO E con cotas generales y rótulo ===== */
function drawing(){const S=targets('solid');if(!S.length)return say('No hay sólidos visibles para el plano');if(!cadFlatBudget(S,'Plano 2D'))return;const E=[];
 for(const o of S){const m=meshOf(C.materialize(RT[o.id].polys),o.id,false);const a=m.children[1].geometry.attributes.position.array;for(let i=0;i<a.length;i+=6)E.push([a[i],a[i+1],a[i+2],a[i+3],a[i+4],a[i+5]]);dispose(m)}
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const e of E)for(let k=0;k<6;k++){const q=k%3;if(e[k]<b[q])b[q]=e[k];if(e[k]>b[q+3])b[q+3]=e[k]}
 const W=b[3]-b[0],D=b[4]-b[1],H=b[5]-b[2],gap=22,AW=250,AH=140,SC=[10,5,2,1,.5,.2,.1,.05,.02,.01,.005,.002,.001];const sc=SC.find(k=>(W+D)*k+gap<=AW&&(H+D)*k+gap<=AH)||.0005;
 const ox=20+(AW-((W+D)*sc+gap))/2,oy=14+(AH-((H+D)*sc+gap))/2+H*sc,f=x=>x.toFixed(2),seg=(x1,y1,x2,y2)=>`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
 const V={front:(x,y,z)=>[ox+(x-b[0])*sc,oy-(z-b[2])*sc],top:(x,y,z)=>[ox+(x-b[0])*sc,oy+gap+(b[4]-y)*sc],left:(x,y,z)=>[ox+W*sc+gap+(b[4]-y)*sc,oy-(z-b[2])*sc]};
 let paths='';for(const pj of Object.values(V)){const ks=new Set();let d='';for(const e of E){const [x1,y1]=pj(e[0],e[1],e[2]),[x2,y2]=pj(e[3],e[4],e[5]);if(Math.hypot(x2-x1,y2-y1)<.05)continue;const k=[f(x1),f(y1),f(x2),f(y2)].join(),k2=[f(x2),f(y2),f(x1),f(y1)].join();if(ks.has(k)||ks.has(k2))continue;ks.add(k);d+=seg(x1,y1,x2,y2)}paths+=`<path d="${d}"/>`}
 const dim=(x1,y1,x2,y2,val,vert)=>{const t=fmt(val,1),mx=(x1+x2)/2,my=(y1+y2)/2,ar=1.6;return `<path d="${seg(x1,y1,x2,y2)}" class="dm"/>`+(vert?`<path d="M${f(x1-ar/2)} ${f(y1+ar*1.5)}L${f(x1)} ${f(y1)}L${f(x1+ar/2)} ${f(y1+ar*1.5)}M${f(x2-ar/2)} ${f(y2-ar*1.5)}L${f(x2)} ${f(y2)}L${f(x2+ar/2)} ${f(y2-ar*1.5)}" class="dm"/><text x="${f(mx-1.2)}" y="${f(my)}" transform="rotate(-90 ${f(mx-1.2)} ${f(my)})" text-anchor="middle">${t}</text>`:`<path d="M${f(x1+ar*1.5)} ${f(y1-ar/2)}L${f(x1)} ${f(y1)}L${f(x1+ar*1.5)} ${f(y1+ar/2)}M${f(x2-ar*1.5)} ${f(y2-ar/2)}L${f(x2)} ${f(y2)}L${f(x2-ar*1.5)} ${f(y2+ar/2)}" class="dm"/><text x="${f(mx)}" y="${f(my-1.2)}" text-anchor="middle">${t}</text>`)};
 const fy=oy+6,lx=ox-6;let dims=dim(ox,fy+gap-12,ox+W*sc,fy+gap-12,W,false)+dim(lx,oy,lx,oy-H*sc,H,true)+dim(lx,oy+gap,lx,oy+gap+D*sc,D,true);
 const now=new Date(),fecha=`${String(now.getDate()).padStart(2,'0')}/${String(now.getMonth()+1).padStart(2,'0')}/${now.getFullYear()}`,esc2=t=>esc(t),title=S.length===1?S[0].label:'Conjunto ('+S.length+' piezas)';
 const scs=sc>=1?sc+':1':'1:'+Math.round(1/sc),lb=(x,y,t,sz)=>`<text x="${x}" y="${y}" style="font-size:${sz||2.6}px">${t}</text>`;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" viewBox="0 0 297 210"><style>path{fill:none;stroke:#000;stroke-width:.35;stroke-linecap:round}.dm{stroke-width:.18}text{font-family:Arial,sans-serif;font-size:3px;fill:#000}.fr{stroke-width:.5}</style><rect width="297" height="210" fill="#fff"/>
<path class="fr" d="M10 10H287V200H10Z M197 200V172H287 M197 186H287 M242 172V200"/>${paths}${dims}
${lb(200,177,'Pieza',2.2)}${lb(200,183,esc2(title).slice(0,32),3.6)}${lb(245,177,'Escala',2.2)}${lb(245,183,scs,3.6)}${lb(200,191,'Fecha',2.2)}${lb(200,197,fecha,3)}${lb(245,191,'Unidad · Método',2.2)}${lb(245,197,'mm · ISO E',3)}
${lb(ox,oy+3.5,'Frente',2.4)}${lb(ox,oy+gap+D*sc+3.5,'Planta',2.4)}${lb(ox+W*sc+gap,oy+3.5,'Lateral izquierda',2.4)}${lb(14,206,'WebCAD · aristas ocultas dibujadas con trazo continuo',2)}</svg>`;
 modal(`<h2>Plano 2D · escala ${scs}</h2><div style="background:#fff;border:1px solid var(--line);border-radius:6px;overflow:hidden">${svg.replace('width="297mm" height="210mm"','width="100%"')}</div><p class="msg">Vistas en sistema ISO E (frente, planta debajo y lateral izquierda a la derecha) con cotas generales. Todavía no oculta aristas no visibles.</p>`,
  [['Descargar SVG',async()=>{await offer(title.replace(/[^\w\- ]/g,'_')+' plano.svg',svg,'Plano');return false}],['Cerrar']])}
// Los formatos planos antiguos expanden polígonos en el hilo de interfaz.
 // No omitir matrices grandes ni generar archivos incompletos silenciosamente.
function cadFlatBudget(objects,label){const compact=objects.map(o=>RT[o.id]?.polys).filter(C.isCompact);if(compact.reduce((n,p)=>n+p.length,0)>250000){say(label+': la matriz compacta requiere expansión por etapas. Guardá el proyecto o exportá GLB; no se generó un archivo incompleto.');return false}return true}
function targets(kind){const s=selOf(kind);return s.length?s:doc.objects.filter(o=>o.vis&&kindOf(o)===kind&&!RT[o.id]?.error)}
function exportSTL(){const S=targets('solid');if(!S.length)return say('No hay sólidos visibles para exportar');if(!cadFlatBudget(S,'STL'))return;const o=[];
 for(const x of S){o.push('solid '+x.id);for(const p of RT[x.id].polys){const a=p.v[0];for(let i=1;i<p.v.length-1;i++){o.push(` facet normal ${p.n.map(n=>n.toFixed(6)).join(' ')}`,'  outer loop',...[a,p.v[i],p.v[i+1]].map(v=>'   vertex '+v.map(n=>n.toFixed(5)).join(' ')),'  endloop',' endfacet')}}o.push('endsolid '+x.id)}
 offer((S.length===1?S[0].label:'modelo').replace(/[^\w\- ]/g,'_')+'.stl',o.join('\n')+'\n','STL')}
function exportDXF(withPlans){if(!cadFlatBudget(doc.objects.filter(o=>o.vis&&!RT[o.id]?.error),'DXF'))return;const plans=doc.objects.filter(o=>o.vis&&RT[o.id]&&RT[o.id].dxf);
 if(withPlans===undefined&&plans.length){const n=plans.reduce((a,o)=>a+RT[o.id].dxf.nseg,0);return modal(`<h2>Exportar DXF</h2><p>El modelo incluye ${plans.length===1?'un plano importado':plans.length+' planos importados'} con ${n.toLocaleString('es-AR')} segmentos.</p><p class="msg">Para tener el plano de AutoCAD completo, con sus capas, bloques y textos, usá <b>Descargar como DXF</b> en las propiedades del plano: es el archivo original convertido. Acá se exporta lo que dibujaste en WebCAD.</p>`,
  [['Exportar solo lo dibujado',()=>{setTimeout(()=>exportDXF(false),0)}],['Incluir los planos (más pesado)',()=>{setTimeout(()=>exportDXF(true),0)}],['Cancelar']]);}
 const L=[],T=[],ap=(m,p)=>new THREE.Vector3(...p).applyMatrix4(m).toArray(),push=(a,b,lay,c)=>L.push([...a,...b,lay,c]),I=new THREE.Matrix4(),hex2aci=h=>{const v=parseInt(String(h||'#ffffff').slice(1),16),r=(v>>16)&255,g=(v>>8)&255,b=v&255;let best=7,bd=1e9;for(let i=1;i<=9;i++){const q=C.colorRGB(i),d=(q[0]-r)**2+(q[1]-g)**2+(q[2]-b)**2;if(d<bd){bd=d;best=i}}return best};
 const MAXL=1500000,PL=[],INS=[],BKS=new Set();let cut=false;
 for(const o of doc.objects){const r=RT[o.id];if(!o.vis||!r||r.error)continue;const LO=LAY(o.p.layer);if(LO&&LO.vis===false)continue;const lay=o.p.layer||String(o.label).replace(/[^\w\-]/g,'_').slice(0,30)||'0',lc=LO?hex2aci(LO.c):7;
  // líneas de WebCAD: polilínea con sus arcos (o CIRCLE / ARC); copias de bloque: INSERT con su definición en BLOCKS
  if(o.type==='Linea'&&r.path){PL.push({P:r.path.pts,B:r.path.bul||[],closed:r.path.closed,z:r.path.z||0,lay,c:lc});continue}
  if(o.type==='Insert'){const B=byId(o.p.bloque);if(B&&RT[B.id]&&!RT[B.id].error){INS.push({name:blkDxfName(B),x:+o.p.px||0,y:+o.p.py||0,z:+o.p.pz||0,s:+o.p.esc||1,rot:+o.p.rz||0,lay,c:lc});BKS.add(B.id);continue}}
  if(r.ann){const M=r.annM||r.M||I,z=r.annZ||0;for(const s2 of r.ann.L)push(ap(M,[s2.p[0],s2.p[1],z]),ap(M,[s2.p[3],s2.p[4],z]),lay,s2.c?hex2aci(s2.c):lc);
   for(const t of r.ann.T){const P=ap(M,[t.x,t.y,(t.z||0)+z]);T.push([P[0],P[1],P[2],t.h,(t.r||0)/D2R+Math.atan2(M.elements[1],M.elements[0])/D2R,t.s,lay,t.c?hex2aci(t.c):lc])}}
  if(r.shapes){for(const s2 of r.shapes)for(const Lp of [s2.outer,...s2.holes])for(let i=0;i<Lp.length;i++){const a=Lp[i],b=Lp[(i+1)%Lp.length];push(ap(r.M,[a[0],a[1],0]),ap(r.M,[b[0],b[1],0]),lay,3)}}
  else if(r.lib){for(const pt of r.lib){const q=pt.pos;for(let i=0;i<q.length;i+=6)push(ap(r.M,[q[i],q[i+1],q[i+2]]),ap(r.M,[q[i+3],q[i+4],q[i+5]]),lay,pt.c<256?pt.c:7)}}
  else if(r.dxf){if(!withPlans)continue;const H=hidSet(o);for(const b of r.dxf.lb){const ln=r.dxf.lnames[b.l].n;if(H.has(ln))continue;const s2=b.pos,cc=b.c<256?b.c:7;for(let i=0;i<s2.length;i+=6){if(L.length>=MAXL){cut=true;break}push(ap(r.M,[s2[i],s2[i+1],s2[i+2]]),ap(r.M,[s2[i+3],s2[i+4],s2[i+5]]),ln,cc)}}
   if(withPlans)for(const t of r.dxf.texts){if(T.length>200000||H.has(r.dxf.lnames[t.l].n))continue;const P=ap(r.M,t.p);T.push([P[0],P[1],P[2],t.h*(r.scale||1),t.r/D2R,t.s,r.dxf.lnames[t.l].n,t.c<256?t.c:7])}}
  else if(r.polys){const mm=meshOf(C.materialize(r.polys),o.id,false),m=mm.children[1].geometry.attributes.position.array;for(let i=0;i<m.length;i+=6)push(ap(I,[m[i],m[i+1],m[i+2]]),ap(I,[m[i+3],m[i+4],m[i+5]]),lay,o.p.color?hex2aci(o.p.color):5);dispose(mm)}}
 if(!L.length&&!T.length&&!PL.length&&!INS.length)return say('No hay nada visible para exportar');const txt=C.writeDXF(L,T,{polys:PL,inserts:INS,blocks:[...BKS].map(id=>blkDxf(byId(id),hex2aci))});if(DXFCAP){DXFCAP(txt);return}offer('modelo.dxf',txt,'DXF');
 say(`DXF: ${L.length.toLocaleString('es-AR')} líneas, ${T.length.toLocaleString('es-AR')} textos, ${fmt(txt.length/1048576,1)} MB`+(cut?' · recortado a 1,5 millones de líneas: para el plano completo usá Descargar como DXF':''))}


// nombre de bloque para DXF (único aunque dos bloques se llamen igual)
function blkDxfName(B){const base=String(B.p.nombre||B.label||'Bloque').replace(/[<>\/\\":;?*|=',]/g,'_').slice(0,50)||'Bloque',same=doc.objects.filter(o=>o.type==='Block'&&String(o.p.nombre||o.label)===String(B.p.nombre||B.label));return same.length>1?base+'_'+B.id:base}
// contenido de una definición de bloque, relativo a su punto base
function blkDxf(B,hex2aci){const bx=+B.p.bx||0,by=+B.p.by||0,polys=[],lines=[],texts=[],v=new THREE.Vector3();
 for(const id of String(B.p.miembros||'').split(/[,;\s]+/).filter(Boolean)){const m=byId(id),r=RT[id];if(!m||!r||r.error)continue;const LO=LAY(m.p.layer),lay=m.p.layer||'0',lc=LO?hex2aci(LO.c):7;
  if(m.type==='Linea'&&r.path){polys.push({P:r.path.pts.map(q=>[q[0]-bx,q[1]-by]),B:r.path.bul||[],closed:r.path.closed,z:0,lay,c:lc});continue}
  if(!r.ann)continue;const M=r.annM||r.M||new THREE.Matrix4();
  for(const l of r.ann.L){v.set(l.p[0],l.p[1],0).applyMatrix4(M);const a=[v.x-bx,v.y-by,0];v.set(l.p[3],l.p[4],0).applyMatrix4(M);lines.push([...a,v.x-bx,v.y-by,0,lay,l.c?hex2aci(l.c):lc])}
  for(const t of r.ann.T){v.set(t.x,t.y,0).applyMatrix4(M);texts.push([v.x-bx,v.y-by,0,t.h,(t.r||0)*180/Math.PI,t.s,lay,t.c?hex2aci(t.c):lc])}}
 return {name:blkDxfName(B),polys,lines,texts}}

// para pruebas: el texto del DXF sin descargarlo (App._dxfTexto se arma en 35-laminas-pdf.js, cuando App ya existe)
let DXFCAP=null;function dxfTexto(){let t=null;DXFCAP=x=>{t=x};try{exportDXF(false)}finally{DXFCAP=null}return t}
