// Pruebas del núcleo de WebCAD (sin navegador). Uso: node tests/core.test.cjs
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','dist','index.html'),'utf8');
const core=html.split('<script id="core">')[1].split('</script>')[0];
new Function(core)();const C=globalThis.Core;
let ok=0,bad=0;const t=(name,cond,info)=>{if(cond){ok++}else{bad++;console.log('FALLA',name,info===undefined?'':info)}};
const near=(a,b,tol)=>Math.abs(a-b)<=tol;
// CSG
const A=C.box(10,10,10),B=C.xform(C.box(10,10,10),[1,0,0,0,0,1,0,0,0,0,1,0,5,5,5,1]);
t('volumen cubo',near(C.volume(A),1000,1e-6));t('unión',near(C.volume(C.union(A,B)),1875,1e-3));t('corte',near(C.volume(C.subtract(A,B)),875,1e-3));t('intersección',near(C.volume(C.intersect(A,B)),125,1e-3));
t('cilindro',near(C.volume(C.cone(5,5,10)),Math.PI*250,3));t('esfera',near(C.volume(C.sphere(5)),4/3*Math.PI*125,12));
// Regresión: las matrices de sólidos separados no fragmentan innecesariamente.
const trans=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
const rib=C.xform(C.cone(.65,.65,21.5),trans(35.35,0,113));
const matrices96=Array.from({length:96},(_,i)=>{const a=i*Math.PI*2/96,c=Math.cos(a),s=Math.sin(a);return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]});
const ribs=C.repeatUnion(rib,matrices96);
t('96 estrías separadas: se conservan todos los polígonos',ribs.length===96*rib.length,ribs.length);
t('96 estrías separadas: volumen conservado',near(C.volume(ribs),96*C.volume(rib),1e-5));
const merged=C.repeatUnion(A,[trans(0,0,0),trans(5,5,5),trans(30,0,0)]);
t('matriz con intersección real: unión CSG conservada',near(C.volume(merged),2875,1e-5));
const touching=C.repeatUnion(A,[trans(0,0,0),trans(10,0,0)]);
t('matriz con caras en contacto: unión CSG conservada',near(C.volume(touching),2000,1e-5));
let guarded=false;try{C.repeatUnion(Array(3000).fill(A[0]),matrices96)}catch(e){guarded=/demasiado grande/.test(e.message)}t('presupuesto rechaza antes de expandir',guarded);
// PERF-004: la esfera paramétrica debe cerrar costura y polos sin tolerancia
// artificial en la certificación de topología. Fixture exacto de la usuaria.
const succulent=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','suculenta.json'),'utf8'));
const succulentRefs=new Map(succulent.comandos.map(c=>[c.ref,c]));
t('suculenta fixture original 88 comandos',succulent.comandos.length===88);
const unitSphere=C.sphere(1,48,24);
const simpleSphere=C.repeatCompact(unitSphere,[[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],[1,0,0,0,0,1,0,0,0,0,1,0,3,0,0,1]]);
t('esfera cerrada certificada',C.isCompact(simpleSphere)&&simpleSphere.proof.components===1&&simpleSphere.length===2*unitSphere.length);
for(const cmd of succulent.comandos.filter(c=>c.tipo==='Polar')){
 const p=succulentRefs.get(cmd.props.src.slice(1)).props,R=C.rotZYX(p.rx,p.ry,p.rz),m=[R[0][0],R[1][0],R[2][0],0,R[0][1],R[1][1],R[2][1],0,R[0][2],R[1][2],R[2][2],0,p.px,p.py,p.pz,1],source=C.xform(C.xform(unitSphere,[p.a,0,0,0,0,p.b,0,0,0,0,p.c,0,0,0,0,1]),m);
 const matrices=Array.from({length:cmd.props.count},(_,i)=>{const a=2*Math.PI*i/cmd.props.count,c=Math.cos(a),s=Math.sin(a);return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]});
 try{const compact=C.repeatCompact(source,matrices);t('suculenta '+cmd.ref,C.isCompact(compact)&&compact.proof.components===1&&compact.proof.copies===cmd.props.count&&compact.proof.minGap>0&&compact.length===source.length*cmd.props.count&&near(C.volume(compact),C.volume(source)*cmd.props.count,1e-6))}catch(e){t('suculenta '+cmd.ref,false,e.message)}
}
// Prueba exacta de matrices compactas: separación, volumen, área, límites,
 // exportación de las pequeñas y rechazo de contacto/intersección.
const compactBox=C.repeatCompact(A,[trans(0,0,0),trans(30,0,0)]);
t('compacto conserva fuente y cantidad',C.isCompact(compactBox)&&compactBox.source===A&&compactBox.length===12);
t('compacto volumen y área',near(C.volume(compactBox),2000,1e-6)&&near(C.area(compactBox),1200,1e-6));
t('compacto límites exactos',JSON.stringify(C.bbox(compactBox))==='[0,0,0,40,10,10]');
t('compacto expansión pequeña',C.materialize(compactBox).length===12&&near(C.volume(C.materialize(compactBox)),2000,1e-6));
const cloned=C.reviveCompact(structuredClone(compactBox));t('compacto revive tras transferencia',C.isCompact(cloned)&&[...cloned].length===12);
for(const offset of [5,10]){let fail=false;try{C.repeatCompact(A,[trans(0,0,0),trans(offset,0,0)])}catch(e){fail=/contacto|intersección|separación/.test(e.message)}t('compacto rechaza contacto o intersección '+offset,fail)}
let open=false;try{C.repeatCompact(A.slice(0,5),[trans(0,0,0),trans(30,0,0)])}catch(e){open=/aristas cerradas/.test(e.message)}t('compacto rechaza malla abierta',open);
// DXF de ejemplo
const L=['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','TABLES','0','TABLE','2','LAYER','0','LAYER','2','CONTORNO','70','0','62','7','0','LAYER','2','APAGADA','70','0','62','-3','0','ENDTAB','0','ENDSEC','0','SECTION','2','BLOCKS','0','BLOCK','2','SQ','10','0','20','0','0','LWPOLYLINE','8','0','70','1','10','0','20','0','10','1','20','0','10','1','20','1','10','0','20','1','0','ENDBLK','0','ENDSEC','0','SECTION','2','ENTITIES'];
const b=0.41421356;L.push('0','LWPOLYLINE','8','CONTORNO','70','1');[[5,0,0],[75,0,b],[80,5,0],[80,45,b],[75,50,0],[5,50,b],[0,45,0],[0,5,b]].forEach(([x,y,g])=>L.push('10',x,'20',y,'42',g));
for(const [x,y] of [[10,10],[70,10]])L.push('0','CIRCLE','8','CONTORNO','10',x,'20',y,'40','3.5');
L.push('0','LINE','8','CONTORNO','10','30','20','30','11','50','21','30','0','ARC','8','CONTORNO','10','50','20','25','40','5','50','270','51','90','0','LINE','8','CONTORNO','10','50','20','20','11','30','21','20','0','ARC','8','CONTORNO','10','30','20','25','40','5','50','90','51','270');
L.push('0','INSERT','8','BLOQUES','2','SQ','10','100','20','0','41','10','42','10','50','90');
L.push('0','TEXT','8','TEXTOS','10','1','20','2','40','2.5','1','BOMBA 1');
L.push('0','MTEXT','8','TEXTOS','10','1','20','8','40','2','1','{\\fArial|b0;Motor}\\Plínea 3');
L.push('0','LINE','8','APAGADA','10','0','20','0','11','1','21','1');
L.push('0','HATCH','8','RAYADO','70','1','91','1','92','2','72','0','73','1','93','4','10','0','20','0','10','10','20','0','10','10','20','10','10','0','20','10','97','0');
L.push('0','ENDSEC','0','EOF');const txt=L.join('\n');
for(const src of [txt,new TextEncoder().encode(txt)]){const g=C.buildGeom(src);
 t('dxf entidades',g.stats.LWPOLYLINE===2&&g.stats.CIRCLE===2&&g.stats.INSERT===1,g.stats);
 t('dxf contornos',g.loops.length===5,g.loops.length);const ar=g.loops.map(l=>Math.abs(C.sarea(l)));t('dxf área placa',near(ar[0],3978.5,1),ar[0]);t('dxf ranura unida',ar.some(a=>near(a,278.5,1)),ar);
 t('dxf bloque rotado',ar.some(a=>near(a,100,0.01)));t('dxf textos',g.texts.length===2&&g.texts[0].s==='BOMBA 1'&&g.texts[1].s==='Motor\nlínea 3',g.texts);
 t('dxf capa apagada marcada',g.lnames.find(x=>x.n==='APAGADA').off===true);t('dxf rayado',g.hatches.length===1&&g.hatches[0].solid);t('dxf inserts',g.inserts.length===1&&g.inserts[0].n==='SQ');
 t('dxf entidades individuales',g.ents.length===12&&g.lb.every(x=>x.ei.length*6===x.pos.length),g.ents.length);
 t('dxf bloque es un elemento',(()=>{const ins=g.ents.findIndex(x=>x.t==='INSERT');return g.lb.some(b=>[...b.ei].includes(ins))})());
 t('dxf buckets por capa',g.lb.every(x=>x.pos instanceof Float32Array&&x.pos.length%6===0));t('dxf unidades',g.units===4)}
// rendimiento / memoria
{const P=['0','SECTION','2','BLOCKS','0','BLOCK','2','EQ','10','0','20','0'];for(let i=0;i<100;i++)P.push('0','LINE','8','0','10',String(i),'20','0','11',String(i),'21','50');for(let i=0;i<10;i++)P.push('0','CIRCLE','8','0','10',String(i*10),'20','25','40','3');
 P.push('0','ENDBLK','0','ENDSEC','0','SECTION','2','ENTITIES');for(let i=0;i<10000;i++)P.push('0','INSERT','8','EQ','2','EQ','10',String((i%100)*500),'20',String(Math.floor(i/100)*500));P.push('0','ENDSEC','0','EOF');
 const t0=Date.now(),g=C.buildGeom(new TextEncoder().encode(P.join('\n'))),ms=Date.now()-t0;t('plano grande sin recorte',!g.trunc&&g.nseg>1e6,g.nseg);t('plano grande rápido (<6 s)',ms<6000,ms)}
// Sketcher
{const S=C.skNew();S.P[2]=[43,22];S.K.push({t:'dist',e:[0],v:50},{t:'dist',e:[1],v:30});const r=C.skSolve(S);t('sketch resuelve',r.ok&&r.dof===0,r);t('sketch medidas',near(S.P[2][0],50,1e-6)&&near(S.P[2][1],30,1e-6),S.P);
 S.K.push({t:'dist',e:[0],v:60});t('sketch conflicto detectado',!C.skSolve(S).ok)}
{const T={P:[[0,0],[20,0],[20,10],[0,10],[20,5],[0,5]],E:[{t:'L',p:[0,1]},{t:'A',c:4,p:[1,2]},{t:'L',p:[2,3]},{t:'A',c:5,p:[3,0]}],K:[]};t('sketch ranura con arcos',near(Math.abs(C.sarea(C.skLoops(T)[0])),200+Math.PI*25,0.2))}
// Redondeos, desplazamientos, muros, G-code
{const R=[[0,0],[50,0],[50,30],[0,30]];t('redondeo',near(C.sarea(C.roundLoop(R,5)),1478.54,0.5));t('chaflán',near(C.sarea(C.roundLoop(R,5,'cha')),1450,1e-6));t('offset',near(C.sarea(C.offsetLoop(R,2)),1836,1e-6));
 const W=C.wallShapes([[0,0],[1000,0],[1000,500],[0,500]],true,200,'center');t('muro cerrado',near(Math.abs(C.sarea(W[0].outer))-Math.abs(C.sarea(W[0].holes[0])),1200*700-800*300,1));
 const G=C.gcode([{outer:R,holes:[]}],{tool:6,depth:6,step:2,feed:800,plunge:200,safe:5,rpm:12000,side:'out'});t('gcode pasadas',G.paths.length===3&&/M30/.test(G.code))}
{const D=['0','SECTION','2','TABLES','0','TABLE','2','LAYER','0','LAYER','2','L1','62','5','420','0','0','ENDTAB','0','ENDSEC','0','SECTION','2','ENTITIES','0','LINE','8','L1','62','3','420','0','10','0','20','0','11','1','21','1','0','LINE','8','L1','10','0','20','0','11','2','21','2','0','LINE','8','L1','420','16711680','10','0','20','0','11','3','21','3','0','ENDSEC','0','EOF'].join('\n');
 const g=C.buildGeom(D),cs=g.lb.map(b=>b.c).sort((a,b)=>a-b);t('color verdadero 0 se ignora (LibreDWG)',cs.includes(3)&&cs.includes(5)&&!cs.includes(0x1000000),cs);t('color verdadero rojo',cs.includes(0x1000000|16711680),cs)}
{const D=['0','SECTION','2','TABLES','0','TABLE','2','LAYER','0','LAYER','2','RARA','62','256','0','LAYER','2','CERO','62','0','0','ENDTAB','0','ENDSEC','0','SECTION','2','ENTITIES','0','LINE','8','RARA','10','0','20','0','11','1','21','1','0','LINE','8','CERO','10','0','20','0','11','2','21','2','0','LINE','8','SINTABLA','62','0','10','0','20','0','11','3','21','3','0','ENDSEC','0','EOF'].join('\n');
 const g=C.buildGeom(D),bad=g.lb.map(b=>C.colorRGB(b.c)).filter(v=>v.some(x=>!Number.isFinite(x)));t('colores inválidos de capa se corrigen',bad.length===0,g.lb.map(b=>b.c))}
for(const c of [0,256,257,-3,NaN,1,7,250])t('color válido '+c,C.colorRGB(c).every(x=>Number.isFinite(x)&&x>=0&&x<=255));
{const mk=(offAll)=>['0','SECTION','2','TABLES','0','TABLE','2','LAYER','0','LAYER','2','A','62',offAll?'-7':'7','0','LAYER','2','B','62','-3','0','ENDTAB','0','ENDSEC','0','SECTION','2','ENTITIES',
  ...Array.from({length:10},(_,i)=>['0','LINE','8','A','10',String(i),'20','0','11',String(i),'21','1']).flat(),'0','LINE','8','B','10','0','20','5','11','1','21','5','0','ENDSEC','0','EOF'].join('\n');
 let h=C.defaultHidden(C.buildGeom(mk(false)));t('capa apagada chica se oculta',h.hidden.length===1&&h.hidden[0]==='B'&&!h.ignored,h);
 h=C.defaultHidden(C.buildGeom(mk(true)));t('si casi todo figura apagado se muestra todo',h.hidden.length===0&&h.ignored,h)}
{const P=['0','SECTION','2','ENTITIES'];for(let i=0;i<500;i++)P.push('0','LINE','8','A','10',String(i),'20','0','11',String(i),'21','10');P.push('0','LINE','8','A','10','900000000','20','900000000','11','900000001','21','900000000','0','ENDSEC','0','EOF');
 const g=C.buildGeom(P.join('\n'));t('extensión ignora elementos lejanos',g.bbr[3]-g.bbr[0]<2000&&g.bb[3]>1e8,g.bbr)}
{const P=['0','SECTION','2','ENTITIES'];for(let i=0;i<20;i++)P.push('0','LINE','8','A','10',String(i),'20','0','11',String(i),'21','10');
 for(let i=0;i<3000;i++){const x=6000000+(i%60)*500,y=4000000+Math.floor(i/60)*400;P.push('0','LINE','8','B','10',String(x),'20',String(y),'11',String(x+300),'21',String(y+200))}P.push('0','ENDSEC','0','EOF');
 const g=C.buildGeom(P.join('\n'));t('zonas separadas detectadas',g.zones.length===2&&g.zones[0].frac>0.9,g.zones.length);t('encuadre en la zona principal',g.bbr[0]>5.9e6&&g.bbr[3]<6.1e6,g.bbr)}
{const out=C.writeDXF([[0,0,0,1000,0,0,'A-MUROS',7],[1000,0,0,1000,500,0,'COTAS',5]],[[500,250,0,100,0,'NAVE 1\nlínea 2','TEXTOS',2]]);const g=C.buildGeom(out);
 t('DXF exportado se vuelve a leer',g.stats.LINE===2&&g.stats.TEXT===2&&g.texts[0].s==='NAVE 1',g.stats);t('DXF exportado conserva capas',g.lnames.some(x=>x.n==='A-MUROS')&&g.lnames.some(x=>x.n==='TEXTOS'))}
{ // DXF con polilíneas con arcos, círculos, arcos sueltos, bloques e inserciones: se vuelve a leer con el mismo lector
 const sq=[[0,0],[1000,0],[1000,500],[0,500]],out=C.writeDXF([],[],{polys:[{P:sq,B:[0,1,0,0],closed:true,z:0,lay:'MUROS',c:7},{P:[[2000,0],[1800,0]],B:[1,1],closed:true,lay:'EQUIPOS',c:3},{P:[[3000,0],[3100,100]],B:[Math.tan(Math.PI/8)],closed:false,lay:'EQUIPOS',c:3}],
  blocks:[{name:'Bomba A',polys:[{P:[[0,0],[200,0],[200,100],[0,100]],B:[0,0,0,0],closed:true,lay:'EQUIPOS',c:2}],texts:[[100,50,0,20,0,'B','TEXTOS',2]]}],inserts:[{name:'Bomba A',x:5000,y:0,s:1,lay:'EQUIPOS',c:2},{name:'Bomba A',x:6000,y:0,s:2,rot:90,lay:'EQUIPOS',c:2}]});
 t('DXF R12 con POLYLINE (comba 42), CIRCLE, ARC, BLOCK e INSERT',/\nPOLYLINE\n/.test(out)&&/\n42\n1\n/.test(out)&&/\nCIRCLE\n/.test(out)&&/\nARC\n/.test(out)&&/\nBLOCK\n8\n0\n2\nBomba A\n/.test(out)&&(out.match(/\nINSERT\n/g)||[]).length===2);
 const g=C.buildGeom(out),xs=[],o0=g.off||[0,0,0];for(const b of g.lb)for(let i=0;i<b.pos.length;i+=3)xs.push([b.pos[i]+o0[0],b.pos[i+1]+o0[1]]);// el lector guarda las coordenadas respecto de g.off
const inR=(x0,x1,y0,y1)=>xs.filter(p=>p[0]>=x0-1e-6&&p[0]<=x1+1e-6&&p[1]>=y0-1e-6&&p[1]<=y1+1e-6);
 t('se relee: la polilínea curva su lado derecho (llega a x = 1250)',Math.abs(Math.max(...inR(0,1300,-1,501).map(p=>p[0]))-1250)<1,Math.max(...inR(0,1300,-1,501).map(p=>p[0])));
 t('se relee: el círculo de radio 100 centrado en (1900,0)',inR(1790,2010,-110,110).every(p=>Math.abs(Math.hypot(p[0]-1900,p[1])-100)<1e-3)&&inR(1790,2010,-110,110).length>20);
 t('se relee: las dos copias del bloque (la segunda girada 90° y al doble)',inR(5000,5200,0,100).length>=8&&inR(5800,6000,0,400).some(p=>Math.abs(p[0]-5800)<1e-6&&Math.abs(p[1]-400)<1e-6),inR(5800,6000,0,400).length);
}
{ // DWG dañado: lo que LibreDWG pudo leer (base de libredwg-web) se vuelve DXF y se lee con el lector de siempre
 const P3=(x,y,z=0)=>({x,y,z}),E=(type,o)=>Object.assign({type,layer:'MUROS',colorIndex:256},o);
 // dwgDbToDxf va soltando lo que escribe (para no duplicar la memoria): cada uso necesita su propia base
 const mkdb=()=>({header:{INSUNITS:4},tables:{LAYER:{entries:[{name:'MUROS',colorIndex:1},{name:'EQUIPOS',colorIndex:-3}]},BLOCK_RECORD:{entries:[{name:'*Model_Space',entities:[]},{name:'Bomba',basePoint:P3(0,0),entities:[E('CIRCLE',{center:P3(0,0),radius:50})]},{name:'*D1',basePoint:P3(0,0),entities:[E('LINE',{startPoint:P3(0,-500),endPoint:P3(1000,-500)})]}]}},
  entities:[E('LINE',{startPoint:P3(0,0),endPoint:P3(1000,0)}),E('LWPOLYLINE',{flag:512,elevation:0,vertices:[{x:0,y:100,bulge:0},{x:400,y:100,bulge:1},{x:400,y:300,bulge:0},{x:0,y:300,bulge:0}]}),
   E('CIRCLE',{center:P3(2000,0),radius:100}),E('ARC',{center:P3(3000,0),radius:100,startAngle:0,endAngle:Math.PI/2}),E('ELLIPSE',{center:P3(4000,0),majorAxisEndPoint:P3(200,0),axisRatio:.5,startAngle:0,endAngle:2*Math.PI}),
   E('SPLINE',{degree:3,knots:[0,0,0,0,1,1,1,1],controlPoints:[P3(5000,0),P3(5100,200),P3(5300,200),P3(5400,0)]}),E('TEXT',{text:'Sala de bombas',startPoint:{x:100,y:500},textHeight:50,rotation:0}),
   E('MTEXT',{text:'{\\fArial|b0;Línea 1}\\PLínea 2',insertionPoint:P3(100,700),textHeight:40,direction:P3(1,0)}),E('INSERT',{name:'Bomba',insertionPoint:P3(6000,0),xScale:1,yScale:1,zScale:1,rotation:0}),E('DIMENSION',{name:'*D1'}),
   E('HATCH',{}),E('LINE',{isInPaperSpace:true,startPoint:P3(0,0),endPoint:P3(1,1)})]});
 const db=mkdb(),R=C.dwgDbToDxf(db),g=C.buildGeom(R.text);
 t('base recuperada → DXF R12 que el lector de WebCAD lee (el círculo del bloque cuenta aparte)',R.n===10&&g.stats.LINE>=1&&g.stats.CIRCLE===2&&g.stats.ARC===1&&g.stats.INSERT===2&&g.stats.TEXT===3&&g.stats.POLYLINE===3,JSON.stringify(g.stats)+' '+JSON.stringify(R.skip));
 t('el espacio papel y los sombreados no se convierten (y se informan)',R.skip.HATCH===1&&!/\n1\n1\n/.test(''),JSON.stringify(R.skip));
 t('MTEXT sin códigos de formato y en dos líneas',g.texts.some(x=>x.s==='Línea 1')&&g.texts.some(x=>x.s==='Línea 2'),g.texts.map(x=>x.s).join('|'));
 const o0=g.off||[0,0,0],pts=[];for(const b of g.lb)for(let i=0;i<b.pos.length;i+=3)pts.push([b.pos[i]+o0[0],b.pos[i+1]+o0[1]]);
 t('la elipse llega a 200 × 100 y el spline pasa cerca de sus puntos',pts.some(p=>Math.abs(p[0]-4200)<1e-3&&Math.abs(p[1])<1e-3)&&pts.some(p=>Math.abs(p[0]-4000)<1&&Math.abs(Math.abs(p[1])-100)<1)&&pts.some(p=>p[0]>5190&&p[0]<5210&&p[1]>145&&p[1]<155));
 t('la cota sale por su bloque',pts.some(p=>Math.abs(p[1]+500)<1e-3));
 t('en bytes da lo mismo que en texto',new TextDecoder().decode(C.dwgDbToDxf(mkdb(),true).bytes)===C.dwgDbToDxf(mkdb()).text);
 t('memoria para recuperar: 50 MB → unos 3,5 GB',Math.abs(C.recoverCostMB(50*1048576)-3550)<1&&C.recoverCostMB(20000)<400);
 t('LWPOLYLINE cerrada por el bit 512 del DWG',/\nPOLYLINE\n8\nMUROS\n62\n256\n66\n1\n10\n0\n20\n0\n30\n0\n70\n1\n/.test(R.text));
 // con una librería falsa: dwg_read_data da datos aunque el código sea grave; si convert falla, no hay recuperación
 const fake={dwg_read_data:()=>7,convert:d=>d===7?mkdb():null,dwg_free:()=>{fake.freed=1}},rr=C.dwgRecover(fake,new Uint8Array([1,2,3]));
 t('dwgRecover arma el DXF y libera la memoria de LibreDWG',rr&&rr.n===10&&fake.freed===1&&new TextDecoder().decode(rr.out).startsWith('0\nSECTION'));
 t('sin convert (versión vieja del conversor) o si falla: null',C.dwgRecover({dwg_write_dxf(){}},new Uint8Array(1))===null&&C.dwgRecover({dwg_read_data:()=>1,convert:()=>{throw new Error('x')},dwg_free(){}},new Uint8Array(1))===null);
}
{ // DWG → DXF: los avisos de LibreDWG (código < 128) no descartan el DXF; sin salida sí es error; los archivos temporales se borran
 const mkLib=(code,write)=>{const files=new Map(),FS={writeFile:(n,d)=>files.set(n,d),readFile:n=>files.get(n),unlink:n=>files.delete(n),analyzePath:n=>({exists:files.has(n)})};
  return {files,wasmInstance:{FS,dwg_write_dxf:(i,o)=>{if(!files.has(i))throw new Error('sin entrada');if(write)files.set(o,new TextEncoder().encode('0\nSECTION\n0\nEOF\n'));return code}},dwg_write_dxf:()=>null}};
 let L=mkLib(0,true),r=C.dwgToDxf(L,new Uint8Array([1,2]));t('dwg→dxf sin avisos',r.out&&r.out.length>0&&r.code===0&&L.files.size===0);
 L=mkLib(4,true);r=C.dwgToDxf(L,new Uint8Array([1]));t('dwg→dxf con aviso (clases no reconocidas) igual sirve',r.out&&r.code===4&&/no reconocidas/.test(C.dwgErrText(4))&&L.files.size===0);
 L=mkLib(2048,false);r=C.dwgToDxf(L,new Uint8Array([1]));t('dwg→dxf sin salida es error',r.out===null&&r.code===2048&&/inválido/.test(C.dwgErrText(2048)));
 t('dwg→dxf con la API vieja',C.dwgToDxf({dwg_write_dxf:()=>new Uint8Array([48])},new Uint8Array([1])).code===0);
}
{ // de foto a 3D: el asa (manija menos hueco pasante) da el volumen esperado
 const T=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],man=C.xform(C.box(20,12,120),T(45,-6,80)),hue=C.xform(C.box(10,14,90),T(50,-7,95)),asa=C.subtract(man,hue);
 t('foto a 3D: corte del asa',Math.abs(C.volume(asa)-(28800-10800))<1);
}
{ // elipsoide: esfera unitaria escalada en tres ejes; volumen ≈ 4/3·π·a·b·c (la malla queda apenas por debajo)
 const e=C.xform(C.sphere(1,48,24),[30,0,0,0,0,20,0,0,0,0,10,0,0,0,0,1]),v=C.volume(e),ref=4/3*Math.PI*30*20*10;t('elipsoide: volumen',v>ref*.97&&v<ref*1.001);
}
{ // orgánico: una esfera implícita de radio 20 da ≈ su volumen real; dos cápsulas fundidas quedan cerradas y unidas
 const s=C.organic([{t:'esfera',c:[0,0,0],r:20}],1,48),v=C.volume(s),ref=4/3*Math.PI*8000;t('orgánico: volumen de una esfera',Math.abs(v-ref)/ref<.04);
 t('orgánico: normales suaves',s.every(p=>p.vn&&p.vn.length===3));
 const d=C.organic([{t:'capsula',a:[0,0,0],b:[0,0,60],r:[10,8]},{t:'capsula',a:[0,0,60],b:[30,0,80],r:[8,6]}],6,60),b=C.bbox(d);
 t('orgánico: dedo de dos falanges',C.volume(d)>0&&b[5]>75&&b[3]>30);
 const x=C.xform(s,[1,0,0,0,0,1,0,0,0,0,1,0,100,0,0,1]);t('orgánico: conserva normales al ubicarlo',x.every(p=>p.vn));
 let err='';try{C.organic([],5,40)}catch(e){err=e.message}t('orgánico: avisa si no hay esqueleto',/no tiene elementos/.test(err));
}
{ // mano anatómica desde los 21 puntos estándar (MediaPipe / MANO): cerrada, del tamaño correcto; con 20 puntos avisa
 const P=[[0,0,0],[-22,-6,18],[-45,-12,45],[-64,-15,70],[-80,-16,92],[-26,0,95],[-32,-2,137],[-36,-3,162],[-39,-3,182],[-6,0,100],[-7,-2,146],[-8,-3,174],[-8,-3,196],[14,0,97],[19,-2,140],[22,-3,166],[25,-3,186],[32,0,88],[42,-2,121],[47,-3,141],[51,-3,158]];
 const M=C.organic([{t:'mano',p:P}],6,56),v=C.volume(M)/1000,b=C.bbox(M);t('mano por 21 puntos: volumen de una mano',v>300&&v<600,v);t('mano: llega a la punta del dedo medio',b[5]>190&&b[5]<202,b[5]);
 let err='';try{C.organic([{t:'mano',p:P.slice(0,20)}],6,40)}catch(e){err=e.message}t('mano: pide los 21 puntos',/21 puntos/.test(err));
}
{ // modelos 3D de otros programas: triángulos con su ubicación, espejo que invierte el orden, caja completa aunque se corte, unidades
 const q={pos:[0,0,0,10,0,0,10,10,0,0,10,0],idx:[0,1,2,0,2,3]},T=C.meshTris([{...q,m:[1,0,0,0,0,1,0,0,0,0,1,0,5,0,7,1]}]);
 t('modelo: dos triángulos de un cuadrado indexado',T.n===2&&near(C.area(T.polys),100,1e-9));t('modelo: se ubica con su matriz',T.bb.join()==='5,0,7,15,10,7');
 t('modelo: normal hacia arriba',T.polys[0].n[2]>.99);const Mi=C.meshTris([{...q,m:[-1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}]);t('modelo: un espejo no da vuelta las caras',Mi.polys[0].n[2]>.99);
 const N=C.meshTris([{pos:[0,0,0,1,0,0,0,1,0,0,0,0,1,0,0,0,0,5],idx:null}],1);t('modelo: corta en el máximo pero la caja abarca todo',N.n===1&&N.cut&&N.bb[5]===5);
 t('modelo: líneas y puntos cuentan para la caja pero no son caras',(r=>r.n===0&&r.bb[3]===3)(C.meshTris([{pos:[0,0,0,3,0,0,0,3,0],idx:null,pts:true}])));
 t('modelo: caja Y-arriba vista con Z arriba',C.upBox([0,0,0,1,2,3],'y').join()==='0,-3,0,1,0,2');
 t('modelo: glTF en metros',C.modelUnit(1000,1.8)===1000);t('modelo: OBJ chico → metros',C.modelUnit(0,2.4)===1000);t('modelo: OBJ grande → mm',C.modelUnit(0,900)===1);
 t('modelo: FBX en centímetros',C.modelUnit(10,180)===10);t('modelo: unidad absurda se corrige',C.modelUnit(1000,5e4)===1&&C.modelUnit(10,5e4)===1);
 for(const e of ['glb','gltf','fbx','obj','dae','kmz','3ds','3mf','ply','usdz','3dm'])t('modelo: formato '+e,!!C.MODEL_FMT[e]);
}
{ // exportadores 3D: dos piezas con color, nombres con acentos; cada formato con su estructura, unidades y caras completas
 const T=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],X=C.exp3D,M=[{name:'Placa ñ',c:[.85,.1,.1],op:1,polys:C.box(100,60,40)},{name:'Cilindro',c:[.1,.3,.9],op:.5,polys:C.xform(C.cone(15,15,50,24),T(160,30,0))}];
 const tris=M.reduce((a,m)=>a+X.indexed(m).P.reduce((b,p)=>b+p.f.length-2,0),0);
 const st=X.step(M,'Pieza'),def=new Set([...st.matchAll(/^#(\d+)=/gm)].map(m=>m[1])),used=[...st.replace(/'[^']*'/g,'').matchAll(/#(\d+)/g)].map(m=>m[1]);
 t('STEP: todas las referencias existen',used.every(u=>def.has(u))&&/^ISO-10303-21;/.test(st)&&/END-ISO-10303-21;\n$/.test(st));t('STEP: dos sólidos con color, en milímetros',(st.match(/FACETED_BREP\(/g)||[]).length===2&&(st.match(/COLOUR_RGB/g)||[]).length===2&&st.includes('SI_UNIT(.MILLI.,.METRE.)'));
 t('STEP: solo ASCII',/^[\n\x20-\x7e]*$/.test(st));
 const o=X.obj(M,'p');t('OBJ: caras y materiales',(o.obj.match(/^f /gm)||[]).length===X.indexed(M[0]).P.length+X.indexed(M[1]).P.length&&(o.mtl.match(/^newmtl/gm)||[]).length===2&&/d 0.5/.test(o.mtl));
 const ply=C.exp3D.ply(M),ph=new TextDecoder().decode(ply.subarray(0,400));t('PLY: cabecera binaria con color',/binary_little_endian/.test(ph)&&new RegExp('element face '+tris+'\\n').test(ph));
 const fbx=X.fbx(M),fh=new TextDecoder().decode(fbx.subarray(0,20));t('FBX: cabecera y versión 7400',fh==='Kaydara FBX Binary  '&&new DataView(fbx.buffer).getUint32(23,true)===7400&&fbx[fbx.length-1]===0x0b);
 const tds=X.tds(M),dv=new DataView(tds.buffer);t('3DS: bloque principal con su largo',dv.getUint16(0,true)===0x4D4D&&dv.getUint32(2,true)===tds.length);
 const dae=X.dae(M);t('DAE: milímetros y Z arriba',dae.includes('meter="0.001"')&&dae.includes('<up_axis>Z_UP</up_axis>')&&(dae.match(/<triangles /g)||[]).length===2);
 const tm=X.tmf(M);t('3MF: paquete con modelo en milímetros',tm.length===3&&tm[2].data.includes('unit="millimeter"')&&(tm[2].data.match(/<triangle /g)||[]).length===tris);
 t('AMF y VRML',X.amf(M).includes('<amf unit="millimeter"')&&/^#VRML V2.0 utf8/.test(X.vrml(M)));
 t('matriz 4×4: producto',C.mul4(T(1,2,3),T(10,20,30)).slice(12,15).join()==='11,22,33');
}
{ // unir líneas (JOIN): una U más su base cierra un rectángulo de 4 vértices; da igual el sentido; tramos alineados se funden; otro nivel o un hueco no se unen
 const U={pts:[[0,0],[0,1000],[2000,1000],[2000,0]],closed:false,z:0},B={pts:[[2000,0],[0,0]],closed:false,z:0},Bi={pts:[[0,0],[2000,0]],closed:false,z:0};
 let r=C.joinChains([U,B]);t('unir: U + base → rectángulo cerrado',r.length===1&&r[0].closed&&r[0].pts.length===4&&r[0].src.join()==='0,1');
 r=C.joinChains([Bi,U]);t('unir: base dibujada al revés',r.length===1&&r[0].closed&&r[0].pts.length===4);
 r=C.joinChains([{pts:[[0,0],[500,0]]},{pts:[[500,0],[1200,0]]},{pts:[[1200,0],[1200,300]]}]);t('unir: tramos alineados quedan en uno',r.length===1&&!r[0].closed&&JSON.stringify(r[0].pts)==='[[0,0],[1200,0],[1200,300]]');
 r=C.joinChains([U,{...B,z:3000}]);t('unir: otro nivel Z no se une',r.length===2);
 r=C.joinChains([U,{pts:[[2000,2],[0,0]]}],.5);t('unir: se une por el extremo que toca, pero un hueco de 2 mm no cierra',r.length===1&&!r[0].closed&&r[0].pts.length===5);
 r=C.joinChains([U,{pts:[[2000,2],[100,0]]}],.5);t('unir: sin extremos en común no se une',r.length===2);
 r=C.joinChains([U,{pts:[[2000,0.3],[0,0]]}],.5);t('unir: dentro de la tolerancia sí',r.length===1&&r[0].closed);
 r=C.joinChains([{pts:[[0,0],[10,0],[10,10],[0,10]],closed:true},B]);t('unir: una línea ya cerrada queda igual',r.length===2&&r[0].closed&&r[0].src.join()==='0');
}
{ // Empujar / Tirar: qué medida cambia cada cara
 const R=C.rotZYX(0,0,90);t('rotación ZYX: 90° en Z lleva X a Y',Math.abs(R[1][0]-1)<1e-12&&Math.abs(R[0][1]+1)<1e-12);
 const box={length:100,width:60,height:40,px:0,py:0,pz:0,rx:0,ry:0,rz:0};
 let pl=C.ppPlan('Box',box,[0,0,1],[50,30,40]);t('caja: arriba → alto',pl&&pl.label==='Alto'&&JSON.stringify(pl.f(25))==='{"height":65}');
 pl=C.ppPlan('Box',box,[-1,0,0],[0,30,20]);let o=pl.f(10);t('caja: cara −X alarga y corre el origen',o.length===110&&o.px===-10&&o.py===0);
 pl=C.ppPlan('Box',{...box,rz:90},[0,1,0],[-30,100,20]);t('caja girada 90°: cara +Y del mundo es el largo',pl&&JSON.stringify(pl.f(5))==='{"length":105}');
 t('caja: cara inclinada no tiene medida',C.ppPlan('Box',box,[.7071,0,.7071],[100,0,40])===null);
 pl=C.ppPlan('Cylinder',{radius:10,height:30},[1,0,0],[10,0,15]);t('cilindro: costado → radio',JSON.stringify(pl.f(2))==='{"radius":12}');
 pl=C.ppPlan('Cylinder',{radius:10,height:30},[0,0,-1],[0,0,0]);o=pl.f(5);t('cilindro: base → alto y baja',o.height===35&&o.pz===-5);
 const V={h:500,px:0,py:0,pz:0},pts=[[0,0],[2000,0],[2000,1000],[0,1000]];
 pl=C.ppPlan('Volumen',V,[0,0,1],[1000,500,500],{pts,z:0});t('volumen: arriba → altura',JSON.stringify(pl.f(100))==='{"h":600}');
 pl=C.ppPlan('Volumen',V,[0,0,-1],[1000,500,0],{pts,z:0});t('volumen: abajo → altura y nivel de la línea',JSON.stringify(pl.f(100))==='{"h":600,"_z":-100}');
 pl=C.ppPlan('Volumen',V,[1,0,0],[2000,500,250],{pts,z:0});t('volumen: costado corre ese lado del contorno',JSON.stringify(pl.f(300)._pts)==='[[0,0],[2300,0],[2300,1000],[0,1000]]');
 pl=C.ppPlan('Volumen',V,[0,-1,0],[700,0,250],{pts:[[0,0],[2000,0],[1500,1000],[0,1000]],z:0});t('volumen: lado con vecino inclinado se desliza por él',JSON.stringify(pl.f(100)._pts)==='[[0,-100],[2050,-100],[1500,1000],[0,1000]]');
 pl=C.ppPlan('Pad',{length:10,mode:'one'},[0,0,1],[0,0,10],{skN:[0,0,1],skO:[0,0,0]});t('pad: cara lejana → longitud',JSON.stringify(pl.f(5))==='{"length":15}');
 t('pad: la cara del sketch no se empuja',C.ppPlan('Pad',{length:10,mode:'one'},[0,0,-1],[0,0,0],{skN:[0,0,1],skO:[0,0,0]})===null);
 t('sólido sin medida directa',C.ppPlan('Boolean',{},[0,0,1],[0,0,0])===null);
}
{ // plano liviano (.wcplano): simplificar el trazo sin cortar curvas, empaquetar y volver idéntico, estimar memoria
 const seg=(pts,e)=>{const P=[],E=[];for(let i=0;i<pts.length-1;i++){P.push(...pts[i],...pts[i+1]);E.push(e)}return {P,E}};
 const arc=[];for(let i=0;i<=400;i++){const a=Math.PI*i/400;arc.push([Math.cos(a)*100,Math.sin(a)*100,0])}// media circunferencia en 400 tramos
 const A=seg(arc,0),Ln=seg([[0,-50,0],[100,-50,0]],1),Tiny=seg([[500,500,0],[500.001,500,0]],2);
 const lb=[{l:0,c:7,pos:new Float32Array([...A.P,...Ln.P,...Tiny.P]),ei:new Uint32Array([...A.E,...Ln.E,...Tiny.E])}];
 const g={lb,fb:[],nseg:402,ntri:0,bb:[-100,-50,0,500,500,0],bbr:[-100,-50,0,500,500,0],texts:[{t:'A'}],lnames:[{n:'0'}],units:4};
 t('liviano: si entra no se toca',C.geomThin(g,1000).cut===0);
 const T=C.geomThin(g,60),P=T.g.lb[0].pos,E=T.g.lb[0].ei;t('liviano: respeta el máximo',T.g.nseg<=60&&T.g.nseg>=30,T.g.nseg);
 const arcS=[];for(let i=0;i<E.length;i++)if(E[i]===0)arcS.push(i);
 t('liviano: la curva sigue entera (empieza y termina igual, tramos encadenados)',Math.abs(P[arcS[0]*6]-100)<1e-4&&Math.abs(P[arcS[arcS.length-1]*6+3]+100)<1e-3&&arcS.every((s,k)=>k===0||Math.hypot(P[s*6]-P[arcS[k-1]*6+3],P[s*6+1]-P[arcS[k-1]*6+4])<1e-6));
 t('liviano: la línea larga queda',[...E].includes(1));t('liviano: lo menor que la tolerancia/4 se va',![...E].includes(2));
 t('liviano: los puntos están sobre la curva (error menor que la tolerancia)',arcS.every(s=>Math.abs(Math.hypot(P[s*6],P[s*6+1])-100)<T.eps+1e-3));
 const pk=C.packGeom({...T.g,wc:{file:'a.dwg',scale:1,hidden:[3]}}),U=C.unpackGeom(pk);
 t('liviano: ida y vuelta idéntica',U.lb.length===1&&U.lb[0].pos.length===P.length&&U.lb[0].pos.every((v,i)=>v===P[i])&&U.lb[0].ei.every((v,i)=>v===E[i])&&U.texts[0].t==='A'&&U.wc.hidden[0]===3&&U.lite.seg===402);
 const odd=new Uint8Array(pk.length+1);odd.set(pk,1);t('liviano: también desde un buffer desalineado',C.unpackGeom(odd.subarray(1)).lb[0].ei.length===E.length);
 let bad='';try{C.unpackGeom(new Uint8Array(20))}catch(e){bad=e.message}t('liviano: rechaza lo que no es un plano liviano',/no es un plano liviano/.test(bad));
 t('memoria: DWG de 50 MB ≈ 2,5 GB (medido 2,3 GB)',Math.abs(C.openCostMB('dwg',50.7*1048576)-2584)<5&&C.openCostMB('dwg',3.5*1048576)<400);
}
{ // referencias 3D: un cubo tiene 8 vértices, 12 aristas y 6 caras; las aristas internas de caras partidas no cuentan; plano de un sketch sobre una cara
 const S=C.snapCands(C.box(100,60,40));t('cubo: 8 vértices, 12 medios, 6 centros',S.v.length===8&&S.m.length===12&&S.f.length===6,[S.v.length,S.m.length,S.f.length].join());
 const top=S.f.find(f=>f.n[2]>.99);t('centro de la tapa',top&&Math.abs(top.c[0]-50)<1e-9&&Math.abs(top.c[1]-30)<1e-9&&Math.abs(top.c[2]-40)<1e-9);
 const U=C.union(C.box(100,60,40),C.xform(C.box(100,60,40),[1,0,0,0,0,1,0,0,0,0,1,0,100,0,0,1])),S2=C.snapCands(U);t('dos cubos unidos: 8 vértices y 6 caras (sin la costura del medio)',S2.v.length===8&&S2.f.length===6,[S2.v.length,S2.m.length,S2.f.length].join());
 const cy=C.snapCands(C.cone(10,10,30,24)),tc=cy.f.find(f=>f.n[2]>.99);t('cilindro: el centro de la tapa es el centro del círculo',tc&&Math.hypot(tc.c[0],tc.c[1])<1e-9&&Math.abs(tc.c[2]-30)<1e-9);
 for(const n of [[0,0,1],[1,0,0],[0,-1,0],[0,0,-1],[.6,0,.8]]){const f=C.faceFrame([1,2,3],n),R=C.rotZYX(f.rx,f.ry,f.rz),zl=[R[0][2],R[1][2],R[2][2]];t('sketch sobre cara con normal '+n.join(','),zl.every((v,i)=>Math.abs(v-n[i])<1e-6)&&(Math.abs(n[2])>.999||Math.abs(R[2][0])<1e-6),zl.map(v=>v.toFixed(3)).join())}
}
{ // modelado 3D: redondeo y chaflán de aristas, vaciado y barrido (volúmenes exactos o con la tolerancia del arco)
 const B=C.box(100,60,40),V=C.volume(B),r=10,arc=(16/2)*r*r*Math.sin(Math.PI/2/16)*Math.cos(Math.PI/2/16)*2/2;
 const K=C.snapCands(B);t('la caja da 12 aristas con sus dos caras',K.e.length===12&&K.e.every(e=>e.f.length===2),K.e.length);
 const ch=C.filletEdges(B,[[50,0,40]],10,'chamfer');t('chaflán de 10 en la arista de arriba adelante: −5000',ch.count===1&&Math.abs(C.volume(ch.polys)-(V-5000))<1e-6,C.volume(ch.polys));
 const fi=C.filletEdges(B,[[50,0,40]],r);const sect=r*r-(Math.PI*r*r/4),dv=V-C.volume(fi.polys);t('redondeo de 10: quita el borde (≈ 100·(r²−πr²/4))',fi.count===1&&Math.abs(dv-100*sect)<100*sect*.03,dv.toFixed(2)+' vs '+(100*sect).toFixed(2));
 t('el redondeo deja la pieza dentro de su caja',C.bbox(fi.polys).every((v,i)=>Math.abs(v-[0,0,0,100,60,40][i])<1e-6));
 const four=C.filletEdges(B,[[0,30,40],[100,30,40],[50,0,40],[50,60,40]],5);t('las cuatro aristas de la tapa a la vez',four.count===4&&C.volume(four.polys)<V&&C.volume(four.polys)>V-4*100*30,C.volume(four.polys));
 t('arista que no existe: se informa',C.filletEdges(B,[[50,30,40]],5).missing.length===1);
 // rincón: una L (dos cajas) tiene una arista cóncava; redondearla agrega material
 const Lsh=C.union(C.box(100,60,20),C.box(100,20,60)),VL=C.volume(Lsh),cv=C.filletEdges(Lsh,[[50,20,20]],8);t('redondeo en un rincón agrega material',cv.count===1&&Math.abs(C.volume(cv.polys)-VL-100*(64-Math.PI*16))<100*(64-Math.PI*16)*.05,(C.volume(cv.polys)-VL).toFixed(2));
 const sh=C.shell(B,5);t('vaciado cerrado de 5: 240000 − 90·50·30',Math.abs(C.volume(sh)-(V-135000))<1e-3,C.volume(sh));
 const so=C.shell(B,5,[0,0,1]);t('vaciado abierto arriba: 240000 − 90·50·35',Math.abs(C.volume(so)-(V-157500))<1e-3,C.volume(so));
 let big=null;try{C.shell(B,25)}catch(e){big=e.message}t('espesor mayor que media pared: error claro',/demasiado grande/.test(big||''),big);
 const cy=C.shell(C.cone(20,20,50,48),3,[0,0,1]),cyV=C.volume(cy),out=C.volume(C.cone(20,20,50,48)),inn=C.volume(C.cone(20,20,50,48))*Math.pow(17/20,2)*47/50;t('vaso: cilindro vaciado y abierto arriba',Math.abs(cyV-(out-inn))<(out-inn)*.02,cyV.toFixed(1)+' vs '+(out-inn).toFixed(1));
 const sq=[[-5,-5],[5,-5],[5,5],[-5,5]],sw=C.sweep(sq,[[0,0,0],[100,0,0],[100,100,0]]);t('barrido de un cuadrado de 10 por una L de 200: 20000',Math.abs(C.volume(sw)-20000)<1e-6,C.volume(sw));
 t('el barrido sale de pie (la v del perfil va hacia arriba)',Math.abs(C.bbox(sw)[2]+5)<1e-9&&Math.abs(C.bbox(sw)[5]-5)<1e-9,C.bbox(sw).join());
 const ring=C.sweep(sq,[[0,0,0],[100,0,0],[100,100,0],[0,100,0]],true);t('barrido cerrado (marco cuadrado de 100): 10·10·400',Math.abs(C.volume(ring)-40000)<1e-6,C.volume(ring));
 const hole=C.sweepShapes([{outer:[[-10,-10],[10,-10],[10,10],[-10,10]],holes:[[[-5,-5],[5,-5],[5,5],[-5,5]]]}],[[0,0,0],[50,0,0]]);t('barrido de un perfil con agujero (tubo)',Math.abs(C.volume(hole)-50*300)<1e-6,C.volume(hole));
 t('triangulación de un contorno en L',C.earcut2([[0,0],[2,0],[2,1],[1,1],[1,2],[0,2]]).length===4);
 let back=null;try{C.sweep(sq,[[0,0,0],[100,0,0],[0,0,0]])}catch(e){back=e.message}t('un recorrido que vuelve sobre sí mismo avisa',!!back,back);
}
{ // dibujo 2D: arcos por comba, desfase, recortar, alargar, empalme y polígono
 const nr=(a,b,e=1e-6)=>Math.abs(a-b)<=e,np=(p,q,e=1e-6)=>nr(p[0],q[0],e)&&nr(p[1],q[1],e);
 const A=C.bulgeArc([10,0],[-10,0],1);t('comba 1: semicírculo antihorario de radio 10 con centro en el origen',np(A.c,[0,0])&&nr(A.r,10)&&nr(A.th,Math.PI),JSON.stringify(A));
 t('punto medio del semicírculo de arriba',np(C.segPt([[10,0],[-10,0]],[1,1],true,0,.5),[0,10]));
 t('círculo de radio 10: largo 2πr',nr(C.pathLen([[10,0],[-10,0]],[1,1],true),20*Math.PI));
 const tes=C.bulgeTess([[10,0],[-10,0]],[1,1],true);t('el círculo se dibuja con puntos sobre la circunferencia',tes.length>60&&tes.every(q=>nr(Math.hypot(...q),10)),tes.length);
 t('arco por tres puntos',nr(C.bulgeFrom3([10,0],[0,10],[-10,0]),1)&&nr(C.bulgeFrom3([10,0],[0,-10],[-10,0]),-1)&&nr(C.bulgeFrom3([0,0],[Math.SQRT1_2*10-10+10,0],[20,0]),0));
 t('arco tangente: horizontal hacia la derecha, llega arriba → cuarto de vuelta',nr(C.tangentBulge([1,0],[0,0],[10,10]),Math.tan(Math.PI/8)));
 // desfase
 const sq=[[0,0],[100,0],[100,100],[0,100]],o1=C.offsetPath(sq,[0,0,0,0],true,10);t('desfase hacia adentro de un cuadrado antihorario',o1.P.length===4&&np(o1.P[0],[10,10])&&np(o1.P[2],[90,90]),JSON.stringify(o1.P));
 const o2=C.offsetPath([[0,0],[100,0],[100,50]],[0,0],false,-5);t('desfase de una polilínea abierta (esquina a inglete)',np(o2.P[0],[0,-5])&&np(o2.P[1],[105,-5])&&np(o2.P[2],[105,50]),JSON.stringify(o2.P));
 const oc=C.offsetPath([[10,0],[-10,0]],[1,1],true,3);t('desfase de un círculo: radio 7, mismas combas',np(oc.P[0],[7,0])&&oc.B.join()==='1,1',JSON.stringify(oc));
 let big=null;try{C.offsetPath([[10,0],[-10,0]],[1,1],true,12)}catch(e){big=e.message}t('desfase mayor que el radio: error claro',/radio/.test(big||''));
 // recortar
 const cut=[[50,-10,50,10]],tr=C.trimPath([[0,0],[100,0]],[0],false,{k:0,t:.8},cut);t('recortar el lado derecho de una línea cruzada',tr&&tr.length===1&&np(tr[0].P[0],[0,0])&&np(tr[0].P[1],[50,0]),JSON.stringify(tr));
 const tr2=C.trimPath([[0,0],[100,0]],[0],false,{k:0,t:.5},[[30,-1,30,1],[70,-1,70,1]]);t('recortar el medio entre dos cortes deja dos partes',tr2.length===2&&np(tr2[0].P[1],[30,0])&&np(tr2[1].P[0],[70,0]));
 t('sin cortes no recorta',C.trimPath([[0,0],[100,0]],[0],false,{k:0,t:.5},[[200,0,200,10]])===null);
 const trc=C.trimPath([[10,0],[-10,0]],[1,1],true,{k:0,t:.5},[[-20,5,20,5]]);t('recortar un círculo con una recta: queda el arco de abajo',trc&&trc.length===1&&trc[0].P.every(q=>q[1]<=5+1e-6)&&nr(C.pathLen(trc[0].P,trc[0].B,false),20*Math.PI-2*10*Math.acos(.5)*1,1e-6),trc&&C.pathLen(trc[0].P,trc[0].B,false));
 // alargar
 const ex=C.extendPath([[0,0],[40,0]],[0],1,[[100,-10,100,10],[60,-10,60,10]]);t('alargar hasta el borde más cercano',ex&&np(ex.P[1],[60,0])&&nr(ex.d,20));
 t('alargar el inicio',np(C.extendPath([[0,0],[40,0]],[0],0,[[-30,-5,-30,5]]).P[0],[-30,0]));t('sin borde adelante no alarga',C.extendPath([[0,0],[40,0]],[0],1,[[-30,-5,-30,5]])===null);
 // empalme
 const f=C.filletCorner([[0,0],[100,0],[100,100]],[0,0],false,1,20);t('empalme de 20 en una esquina recta: dos tangentes y un cuarto de arco',f.P.length===4&&np(f.P[1],[80,0])&&np(f.P[2],[100,20])&&nr(f.B[1],Math.tan(Math.PI/8))&&f.B[0]===0&&f.B[2]===0,JSON.stringify(f));
 t('el arco del empalme tiene radio 20 y centro en (80,20)',(()=>{const a=C.bulgeArc(f.P[1],f.P[2],f.B[1]);return np(a.c,[80,20])&&nr(a.r,20)})());
 const fc=C.filletCorner(sq,[0,0,0,0],true,0,10);t('empalme en la esquina 0 de un contorno cerrado',fc.P.length===5&&fc.closed&&np(fc.P[0],[0,10])&&np(fc.P[1],[10,0])&&nr(fc.B[0],Math.tan(Math.PI/8))&&fc.B.slice(1).every(b=>b===0),JSON.stringify(fc));
 let fr=null;try{C.filletCorner([[0,0],[10,0],[10,10]],[0,0],false,1,50)}catch(e){fr=e.message}t('radio demasiado grande: error claro',/demasiado grande/.test(fr||''));
 const nq=C.nearestOnPath([[10,0],[-10,0]],[1,1],true,[0,20]);t('punto más cercano sobre un círculo',nq&&nq.k===0&&Math.abs(nq.t-.5)<1e-9&&Math.abs(nq.d-10)<1e-9,JSON.stringify(nq));
 const nl=C.nearestOnPath([[0,0],[100,0],[100,100]],[0,0],false,[50,-7]);t('punto más cercano sobre un tramo recto',nl.k===0&&Math.abs(nl.t-.5)<1e-9&&Math.abs(nl.d-7)<1e-9);
 { // sombreado: cuadrado de 100 con hueco de 40; rayas horizontales cada 10
  const sqL=[[0,0],[100,0],[100,100],[0,100]],ho=[[30,30],[70,30],[70,70],[30,70]],H0=C.hatchLines([sqL],0,10),H1=C.hatchLines([sqL,ho],0,10),len=H=>H.reduce((a,s)=>a+Math.hypot(s[2]-s[0],s[3]-s[1]),0);
  t('rayado horizontal de un cuadrado: 9 rayas interiores (y = 10…90) más los bordes',H0.length>=9&&Math.abs(len(H0.filter(s=>s[1]>1e-9&&s[1]<100-1e-9))-900)<1e-6,H0.length+' '+len(H0));
  t('el hueco no se raya (4 rayas cortadas en 40: 900 − 160)',Math.abs(len(H1.filter(s=>s[1]>1e-9&&s[1]<100-1e-9))-740)<1e-6&&H1.every(s=>!(s[1]>30&&s[1]<70&&Math.min(s[0],s[2])<50&&Math.max(s[0],s[2])>50)),len(H1));
  const D=C.hatchLines([sqL],45,10);t('rayado a 45°: todas las rayas dentro del cuadrado',D.length>10&&D.every(s=>[s[0],s[1],s[2],s[3]].every(v=>v>-1e-6&&v<100+1e-6)));
  t('punto dentro y fuera',C.inLoop([50,50],sqL)&&!C.inLoop([150,50],sqL)&&C.loopArea(sqL)===10000);
  let e=null;try{C.hatchLines([sqL],0,1e-6)}catch(x){e=x.message}t('separación demasiado chica: error claro',/separación/.test(e||''));
 }
 { // chaflán, empalme entre dos líneas y elipse
  const nr=(a,b,e=1e-6)=>Math.abs(a-b)<=e,np=(p,q,e=1e-6)=>nr(p[0],q[0],e)&&nr(p[1],q[1],e);
  const ch=C.chamferCorner([[0,0],[100,0],[100,100]],[0,0],false,1,20,30);t('chaflán 20 × 30 en una esquina',ch.P.length===4&&np(ch.P[1],[80,0])&&np(ch.P[2],[100,30])&&ch.B.every(b=>b===0),JSON.stringify(ch.P));
  let e1=null;try{C.chamferCorner([[0,0],[10,0],[10,10]],[0,0],false,1,50)}catch(e){e1=e.message}t('chaflán más largo que el tramo: error claro',/más grande/.test(e1||''));
  // dos líneas que no se tocan: una horizontal que termina antes del cruce y una vertical que lo pasa
  const A={P:[[0,0],[80,0]],B:[0],k:0,at:[20,0]},Bv={P:[[100,-50],[100,100]],B:[0],k:0,at:[100,80]};
  const F=C.joinCorner(A,Bv,20);t('empalme entre dos líneas: alarga una, recorta la otra y agrega el arco',np(F.A.P[1],[80,0])&&np(F.B.P[0],[100,20])&&np(F.B.P[1],[100,100])&&np(F.join.P[0],[80,0])&&np(F.join.P[1],[100,20])&&nr(F.join.B[0],Math.tan(Math.PI/8)),JSON.stringify(F));
  t('el arco tiene radio 20 y centro en (80,20)',(()=>{const a=C.bulgeArc(F.join.P[0],F.join.P[1],F.join.B[0]);return np(a.c,[80,20])&&nr(a.r,20)})());
  const Z=C.joinCorner(A,Bv,0);t('radio 0: esquina viva en el cruce',np(Z.A.P[1],[100,0])&&np(Z.B.P[0],[100,0])&&Z.join===null);
  const K=C.joinCorner(A,Bv,10,'chamfer',15);t('chaflán entre dos líneas',np(K.A.P[1],[90,0])&&np(K.B.P[0],[100,15])&&np(K.join.P[0],[90,0])&&np(K.join.P[1],[100,15]));
  let e2=null;try{C.joinCorner({P:[[0,0],[10,0]],B:[0],k:0,at:[5,0]},{P:[[0,5],[10,5]],B:[0],k:0,at:[5,5]},5)}catch(e){e2=e.message}t('líneas paralelas: error claro',/paralelas/.test(e2||''));
  const E=C.ellipsePts([10,20],50,20,Math.PI/2);t('elipse girada 90°: el eje mayor queda vertical',E.length===96&&np(E[0],[10,70])&&E.every(q=>nr(((q[0]-10)/20)**2+((q[1]-20)/50)**2,1,1e-9)));
 }
 const pg=C.polygonPts([0,0],[10,0],6);t('hexágono regular',pg.length===6&&pg.every(q=>nr(Math.hypot(...q),10))&&np(pg[1],[5,Math.sqrt(75)]));
}
{ // vistas y cortes desde el 3D
 const len=S=>S.reduce((a,s)=>a+Math.hypot(s[2]-s[0],s[3]-s[1]),0),B=C.box(100,60,40);
 const F=C.viewEdges(B,'frente');t('frente de una caja: el rectángulo de 100 × 40 visible, las aristas de atrás quedan detrás',Math.abs(len(F.vis)-280)<1e-6&&Math.abs(len(F.hid)-280)<1e-6,len(F.vis)+' / '+len(F.hid));
 const Pl=C.viewEdges(B,'planta');t('planta: 100 × 60',Math.abs(len(Pl.vis)-320)<1e-6,len(Pl.vis));
 // un bloque chico detrás de uno grande: en el frente, sus aristas quedan ocultas
 const two=C.union(C.box(100,20,100),C.xform(C.box(40,40,40),[1,0,0,0,0,1,0,0,0,0,1,0,30,40,0,1])),F2=C.viewEdges(two,'frente');
 t('lo que está detrás de otra pieza sale como oculto',F2.vis.every(s=>!(Math.abs(s[1]-40)<1e-6&&Math.abs(s[3]-40)<1e-6&&Math.min(s[0],s[2])>=30-1e-6&&Math.max(s[0],s[2])<=70+1e-6))&&F2.hid.some(s=>Math.abs(s[1]-40)<1e-6&&Math.abs(s[3]-40)<1e-6),F2.hid.length);
 const cy=C.cone(20,20,50,48),Fc=C.viewEdges(cy,'frente'),vert=Fc.vis.filter(s=>Math.abs(s[0]-s[2])<1e-6);t('cilindro de frente: dos líneas de contorno, no cada faceta',vert.length===2&&vert.every(s=>Math.abs(Math.abs(s[0])-20)<.2),vert.map(s=>s[0].toFixed(2)).join());
 const Tc=C.viewEdges(cy,'planta');t('cilindro en planta: el círculo (sin las aristas de las facetas)',Tc.vis.length===48&&Math.abs(len(Tc.vis)-2*48*20*Math.sin(Math.PI/48))<1e-6,Tc.vis.length);
 const S=C.section(B,[50,30,20],[0,-1,0]);t('corte por el medio: queda la mitad de atrás',Math.abs(C.volume(S.polys)-120000)<1e-6,C.volume(S.polys));
 const ca=S.cut.reduce((a,p)=>{let s=0;const b=C.viewBasis('frente');const Q=p.v.map(q=>[q[0]*b.u[0]+q[1]*b.u[1]+q[2]*b.u[2],q[0]*b.v[0]+q[1]*b.v[1]+q[2]*b.v[2]]);for(let i=0;i<Q.length;i++){const a=Q[i],c=Q[(i+1)%Q.length];s+=a[0]*c[1]-c[0]*a[1]}return a+Math.abs(s)/2},0);
 t('la cara del corte mide 100 × 40',Math.abs(ca-4000)<1e-6,ca);
 const iso=C.viewEdges(B,'iso');t('isométrica: 9 aristas visibles y 3 ocultas',iso.vis.length===9&&iso.hid.length===3,iso.vis.length+'/'+iso.hid.length);
}
{ // PDF vectorial: tamaño de página, offsets de la tabla xref, línea a escala, texto con tilde
 const P=C.pdfPage(...C.PAPER.A3);P.line(10,10,110,10,{lw:.5});P.text('Planta · Ñandú',20,20,3.5);P.fill([[0,0],[10,0],[10,10],[0,10]],[[[2,2],[2,8],[8,8],[8,2]]]);
 const s=C.pdfDoc([P],{title:'Prueba'});t('PDF: cabecera y página A3 (1190,55 × 841,89 pt)',s.startsWith('%PDF-1.4')&&s.includes('/MediaBox [0 0 1190.55 841.89]'));
 const x=+s.match(/startxref\n(\d+)/)[1],tab=s.slice(x).split('\n'),n=+tab[1].split(' ')[1];let okx=s.slice(x,x+4)==='xref';for(let i=1;i<n;i++){const o=+tab[2+i].slice(0,10);if(!s.startsWith(i+' 0 obj',o))okx=false}t('PDF: cada objeto está donde dice la tabla xref',okx);
 t('PDF: una línea de 100 mm mide 283,46 pt',s.includes('28.35 28.35 m 311.81 28.35 l'));t('PDF: texto en latin1 (Ñ y ú como un byte)',s.includes('(Planta \xb7 \xd1and\xfa) Tj')&&[...s].every(c=>c.charCodeAt(0)<256));
 {const Q=C.pdfPage(...C.PAPER.A4);Q.text('Proyecto — WebCAD™ «1:50» 20 €',0,0,3);const q=C.pdfDoc([Q]);t('PDF: raya, ™ y € en WinAnsi',q.includes('(Proyecto \x97 WebCAD\x99 \xab1:50\xbb 20 \x80) Tj'))}
 t('PDF: relleno con hueco (par-impar)',/ h .* h f\*/.test(s));
}
t('dwg versión',C.dwgVersion(new Uint8Array([65,67,49,48,51,50])).name==='AutoCAD 2018');
console.log(`Núcleo: ${ok} correctas, ${bad} fallas`);process.exit(bad?1:0);
