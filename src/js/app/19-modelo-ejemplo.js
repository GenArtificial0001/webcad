/* ======= modelo de ejemplo ======= */
function sampleDXF(){const L=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1015','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','TABLES','0','TABLE','2','LAYER','0','LAYER','2','CONTORNO','70','0','62','7','0','LAYER','2','AGUJEROS','70','0','62','4','0','ENDTAB','0','ENDSEC','0','SECTION','2','ENTITIES'];
 const b=0.41421356;L.push('0','LWPOLYLINE','8','CONTORNO','90','8','70','1');[[5,0,0],[75,0,b],[80,5,0],[80,45,b],[75,50,0],[5,50,b],[0,45,0],[0,5,b]].forEach(([x,y,g])=>L.push('10',x,'20',y,'42',g));
 for(const [x,y] of [[10,10],[70,10],[10,40],[70,40]])L.push('0','CIRCLE','8','AGUJEROS','10',x,'20',y,'30','0','40','3.5');
 L.push('0','LINE','8','AGUJEROS','10','30','20','30','11','50','21','30','0','ARC','8','AGUJEROS','10','50','20','25','40','5','50','270','51','90','0','LINE','8','AGUJEROS','10','50','20','20','11','30','21','20','0','ARC','8','AGUJEROS','10','30','20','25','40','5','50','90','51','270');
 L.push('0','ENDSEC','0','EOF');return L.join('\n')}
function loadSample(){DXFC.clear();doc={objects:[],blobs:{bsample:sampleDXF()}};const O=(id,type,label,p,vis=true)=>{const q={};for(const d of TYPES[type].P)q[d.k]=d.d;doc.objects.push({id,type,label,vis,p:Object.assign(q,p)})};
 O('Box','Box','Bloque',{length:40,width:30,height:16},false);O('Sketch','Sketch','Sketch agujero',{prof:'circle',a:8,cx:20,cy:15,pz:16},false);O('Pocket','Pocket','Vaciado',{base:'Box',sketch:'Sketch',depth:10});
 O('Sketch001','Sketch','Sketch perfil',{plane:'XZ',prof:'pts',pts:'6,0; 14,0; 14,4; 10,6; 10,24; 13,28; 6,28',px:-40,py:15},false);O('Revolution','Revolution','Columna torneada',{sketch:'Sketch001',angle:360});
 O('DXF','DXF','placa.dxf',{blob:'bsample',file:'placa.dxf (ejemplo)',scale:1,px:60,py:-10});O('Sketch002','Sketch','Sketch de la placa',{prof:'dxf',dxf:'DXF',loop:-1,px:60,py:-10},false);O('Pad','Pad','Placa extruida',{sketch:'Sketch002',length:5});sel=['Pad']}

