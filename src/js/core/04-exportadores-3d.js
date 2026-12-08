/* ===== Exportadores 3D sin dependencias =====
   Entrada común: lista de mallas {name, c:[r,g,b] (0 a 1), op (opacidad 0 a 1), polys:[{v:[[x,y,z]…], n:[…]}]} en milímetros con Z hacia arriba.
   Cada formato sale en la unidad y el eje vertical que esperan los programas que lo usan. */
(function(G){
const C=G.Core;
const enc=new TextEncoder();
// vértices compartidos y caras (polígonos) por malla
function indexed(m){const V=[],map=new Map(),P=[];
 for(const p of m.polys){const f=[];for(const v of p.v){const k=v[0].toFixed(4)+','+v[1].toFixed(4)+','+v[2].toFixed(4);let i=map.get(k);if(i===undefined){i=V.length;map.set(k,i);V.push(v)}if(f[f.length-1]!==i)f.push(i)}
  if(f.length>2&&f[0]===f[f.length-1])f.pop();if(f.length>=3)P.push({f,n:p.n})}
 return {V,P}}
const triOf=f=>{const t=[];for(let i=1;i<f.length-1;i++)t.push([f[0],f[i],f[i+1]]);return t};
const num=v=>{const s=(+v).toFixed(5).replace(/\.?0+$/,'');return s==='-0'?'0':s};
const xml=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const hex2=v=>Math.round(Math.min(1,Math.max(0,v))*255).toString(16).padStart(2,'0');
const safeName=(s,i)=>(String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w\-]+/g,'_').replace(/^_+|_+$/g,'')||'objeto')+(i===undefined?'':'_'+(i+1));
const yUp=v=>[v[0],v[2],-v[1]];// Z arriba → Y arriba
// multiplica matrices 4×4 guardadas por columnas (como three.js)
function mul4(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}

/* OBJ + MTL (Y arriba, milímetros) */
function toOBJ(M,base='modelo'){let o=`# WebCAD · unidades: milímetros · Y hacia arriba\nmtllib ${base}.mtl\n`,mt='# WebCAD\n',off=1;
 M.forEach((m,k)=>{const {V,P}=indexed(m),mn='mat_'+safeName(m.name,k);
  mt+=`newmtl ${mn}\nKa ${m.c.map(x=>num(x*.25)).join(' ')}\nKd ${m.c.map(num).join(' ')}\nKs 0.1 0.1 0.1\nNs 30\nd ${num(m.op)}\nillum 2\n\n`;
  o+=`o ${safeName(m.name,k)}\nusemtl ${mn}\n`+V.map(v=>'v '+yUp(v).map(num).join(' ')).join('\n')+'\n'+P.map(p=>'f '+p.f.map(i=>i+off).join(' ')).join('\n')+'\n';off+=V.length});
 return {obj:o,mtl:mt}}

/* PLY binario con color por vértice (Z arriba, milímetros) */
function toPLY(M){const V=[],F=[];for(const m of M){const r=indexed(m),b=V.length,c=m.c.map(x=>Math.round(Math.min(1,Math.max(0,x))*255));for(const v of r.V)V.push([v,c]);for(const p of r.P)for(const t of triOf(p.f))F.push(t.map(i=>i+b))}
 const head=enc.encode(`ply\nformat binary_little_endian 1.0\ncomment WebCAD · milímetros · Z hacia arriba\nelement vertex ${V.length}\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nelement face ${F.length}\nproperty list uchar int vertex_indices\nend_header\n`);
 const buf=new ArrayBuffer(head.length+V.length*15+F.length*13),dv=new DataView(buf),u8=new Uint8Array(buf);u8.set(head);let o=head.length;
 for(const [v,c] of V){dv.setFloat32(o,v[0],true);dv.setFloat32(o+4,v[1],true);dv.setFloat32(o+8,v[2],true);u8[o+12]=c[0];u8[o+13]=c[1];u8[o+14]=c[2];o+=15}
 for(const t of F){u8[o]=3;dv.setInt32(o+1,t[0],true);dv.setInt32(o+5,t[1],true);dv.setInt32(o+9,t[2],true);o+=13}
 return u8}

/* 3MF (impresión 3D con colores; milímetros, Z arriba) → archivos del paquete ZIP */
function to3MF(M){let res=`<basematerials id="1">`+M.map((m,k)=>`<base name="${xml(m.name||'Material '+(k+1))}" displaycolor="#${m.c.map(hex2).join('')}${hex2(m.op)}"/>`).join('')+`</basematerials>`,items='';
 M.forEach((m,k)=>{const {V,P}=indexed(m),id=k+2;if(!P.length)return;
  res+=`<object id="${id}" type="model" name="${xml(m.name||'Objeto '+(k+1))}" pid="1" pindex="${k}"><mesh><vertices>`+V.map(v=>`<vertex x="${num(v[0])}" y="${num(v[1])}" z="${num(v[2])}"/>`).join('')+`</vertices><triangles>`+P.flatMap(p=>triOf(p.f)).map(t=>`<triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}"/>`).join('')+`</triangles></mesh></object>`;items+=`<item objectid="${id}"/>`});
 return [{name:'[Content_Types].xml',data:`<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`},
  {name:'_rels/.rels',data:`<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`},
  {name:'3D/3dmodel.model',data:`<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="es-AR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Application">WebCAD</metadata><resources>${res}</resources><build>${items}</build></model>`}]}

/* AMF (impresión 3D; milímetros, Z arriba) */
function toAMF(M){const n=M.length;let s=`<?xml version="1.0" encoding="UTF-8"?>\n<amf unit="millimeter" version="1.1"><metadata type="producer">WebCAD</metadata>`;
 M.forEach((m,k)=>{s+=`<material id="${k+1}"><metadata type="name">${xml(m.name||'Material '+(k+1))}</metadata><color><r>${num(m.c[0])}</r><g>${num(m.c[1])}</g><b>${num(m.c[2])}</b><a>${num(m.op)}</a></color></material>`});
 M.forEach((m,k)=>{const {V,P}=indexed(m);if(!P.length)return;s+=`<object id="${n+k+1}"><metadata type="name">${xml(m.name||'Objeto '+(k+1))}</metadata><mesh><vertices>`+V.map(v=>`<vertex><coordinates><x>${num(v[0])}</x><y>${num(v[1])}</y><z>${num(v[2])}</z></coordinates></vertex>`).join('')+`</vertices><volume materialid="${k+1}">`+P.flatMap(p=>triOf(p.f)).map(t=>`<triangle><v1>${t[0]}</v1><v2>${t[1]}</v2><v3>${t[2]}</v3></triangle>`).join('')+`</volume></mesh></object>`});
 return s+'</amf>'}

/* COLLADA (.dae) para SketchUp y Google Earth: milímetros, Z arriba, normales por cara */
function toDAE(M,date=new Date().toISOString()){let fx='',mats='',geo='',nodes='';
 M.forEach((m,k)=>{const {V,P}=indexed(m);if(!P.length)return;const id='o'+k,nm=xml(m.name||'Objeto '+(k+1));
  fx+=`<effect id="${id}-fx"><profile_COMMON><technique sid="common"><lambert><diffuse><color>${m.c.map(num).join(' ')} 1</color></diffuse>`+(m.op<1?`<transparent opaque="A_ONE"><color>1 1 1 ${num(m.op)}</color></transparent><transparency><float>1</float></transparency>`:'')+`</lambert></technique></profile_COMMON></effect>`;
  mats+=`<material id="${id}-mat" name="${nm}"><instance_effect url="#${id}-fx"/></material>`;
  const T=[],N=[];P.forEach((p,j)=>{N.push(p.n);for(const t of triOf(p.f))T.push(t[0],j,t[1],j,t[2],j)});
  geo+=`<geometry id="${id}-geo" name="${nm}"><mesh><source id="${id}-pos"><float_array id="${id}-pos-a" count="${V.length*3}">${V.map(v=>v.map(num).join(' ')).join(' ')}</float_array><technique_common><accessor source="#${id}-pos-a" count="${V.length}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>`+
   `<source id="${id}-nor"><float_array id="${id}-nor-a" count="${N.length*3}">${N.map(n=>n.map(num).join(' ')).join(' ')}</float_array><technique_common><accessor source="#${id}-nor-a" count="${N.length}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>`+
   `<vertices id="${id}-ver"><input semantic="POSITION" source="#${id}-pos"/></vertices><triangles material="mat" count="${T.length/6}"><input semantic="VERTEX" source="#${id}-ver" offset="0"/><input semantic="NORMAL" source="#${id}-nor" offset="1"/><p>${T.join(' ')}</p></triangles></mesh></geometry>`;
  nodes+=`<node id="${id}" name="${nm}" type="NODE"><instance_geometry url="#${id}-geo"><bind_material><technique_common><instance_material symbol="mat" target="#${id}-mat"/></technique_common></bind_material></instance_geometry></node>`});
 return `<?xml version="1.0" encoding="utf-8"?>\n<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1"><asset><contributor><authoring_tool>WebCAD</authoring_tool></contributor><created>${date}</created><modified>${date}</modified><unit name="millimeter" meter="0.001"/><up_axis>Z_UP</up_axis></asset>`+
  `<library_effects>${fx}</library_effects><library_materials>${mats}</library_materials><library_geometries>${geo}</library_geometries><library_visual_scenes><visual_scene id="escena" name="WebCAD">${nodes}</visual_scene></library_visual_scenes><scene><instance_visual_scene url="#escena"/></scene></COLLADA>`}
// KMZ: el mismo COLLADA dentro de un ZIP con su KML
function toKMZ(M,name='WebCAD'){return [{name:'doc.kml',data:`<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Placemark><name>${xml(name)}</name><Model><altitudeMode>relativeToGround</altitudeMode><Location><longitude>0</longitude><latitude>0</latitude><altitude>0</altitude></Location><Link><href>models/modelo.dae</href></Link></Model></Placemark></kml>`},{name:'models/modelo.dae',data:toDAE(M)}]}

/* VRML 2.0 (.wrl): metros, Y arriba (impresoras 3D a color y visores) */
function toVRML(M){let s='#VRML V2.0 utf8\n# WebCAD · metros · Y hacia arriba\nTransform { rotation 1 0 0 -1.5707963 scale 0.001 0.001 0.001 children [\n';
 for(const m of M){const {V,P}=indexed(m);if(!P.length)continue;
  s+=`Shape { appearance Appearance { material Material { diffuseColor ${m.c.map(num).join(' ')} transparency ${num(1-m.op)} } }\n geometry IndexedFaceSet { solid FALSE creaseAngle 0.5\n  coord Coordinate { point [ ${V.map(v=>v.map(num).join(' ')).join(', ')} ] }\n  coordIndex [ ${P.map(p=>p.f.join(' ')+' -1').join(', ')} ] } }\n`}
 return s+']}\n'}

/* STEP AP214 con sólidos facetados (FACETED_BREP) y colores: lo abren SolidWorks, Fusion 360, FreeCAD, Inventor, CATIA, Rhino. Milímetros, Z arriba. */
function toSTEP(M,name='WebCAD',date=new Date().toISOString().slice(0,19)){const L=[];let id=0;const E=s=>{L.push(`#${++id}=${s};`);return '#'+id};
 const r=v=>{let s=(+v).toFixed(6).replace(/0+$/,'');if(s.endsWith('.'))return s;if(!s.includes('.'))s+='.';return s==='-0.'?'0.':s};
 const st=s=>"'"+String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\x20-\x7e]/g,'_').replace(/'/g,"''")+"'";
 const ctx=E("APPLICATION_CONTEXT('automotive design')");E(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${ctx})`);
 const pc=E(`PRODUCT_CONTEXT('',${ctx},'mechanical')`),pr=E(`PRODUCT(${st(name)},${st(name)},'',(${pc}))`),pf=E(`PRODUCT_DEFINITION_FORMATION('','',${pr})`);
 const pdc=E(`PRODUCT_DEFINITION_CONTEXT('part definition',${ctx},'design')`),pd=E(`PRODUCT_DEFINITION('design','',${pf},${pdc})`),pds=E(`PRODUCT_DEFINITION_SHAPE('','',${pd})`);
 E(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${pr}))`);
 const lu=E('(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))'),au=E('(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))'),su=E('(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())');
 const unc=E(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-05),${lu},'distance_accuracy_value','confusion accuracy')`);
 const gc=E(`(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${unc}))GLOBAL_UNIT_ASSIGNED_CONTEXT((${lu},${au},${su}))REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY'))`);
 const o0=E("CARTESIAN_POINT('',(0.,0.,0.))"),dz=E("DIRECTION('',(0.,0.,1.))"),dx=E("DIRECTION('',(1.,0.,0.))"),ax=E(`AXIS2_PLACEMENT_3D('',${o0},${dz},${dx})`);
 const breps=[],styled=[];
 M.forEach((m,k)=>{const {V,P}=indexed(m);if(!P.length)return;const pts=V.map(v=>E(`CARTESIAN_POINT('',(${v.map(r).join(',')}))`)),faces=[];
  for(const p of P){const n=p.n,a=Math.abs(n[0])<.9?[1,0,0]:[0,1,0];let x=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]];const xl=Math.hypot(...x)||1;x=x.map(q=>q/xl);
   const loop=E(`POLY_LOOP('',(${p.f.map(i=>pts[i]).join(',')}))`),bnd=E(`FACE_OUTER_BOUND('',${loop},.T.)`),pl=E(`PLANE('',${E(`AXIS2_PLACEMENT_3D('',${pts[p.f[0]]},${E(`DIRECTION('',(${n.map(r).join(',')}))`)},${E(`DIRECTION('',(${x.map(r).join(',')}))`)})`)})`);
   faces.push(E(`FACE_SURFACE('',(${bnd}),${pl},.T.)`))}
  const b=E(`FACETED_BREP(${st(m.name||'Solido '+(k+1))},${E(`CLOSED_SHELL('',(${faces.join(',')}))`)})`);breps.push(b);
  const col=E(`COLOUR_RGB('',${m.c.map(r).join(',')})`),fill=E(`FILL_AREA_STYLE('',(${E(`FILL_AREA_STYLE_COLOUR('',${col})`)}))`),ss=E(`SURFACE_SIDE_STYLE('',(${E(`SURFACE_STYLE_FILL_AREA(${fill})`)}))`);
  styled.push(E(`STYLED_ITEM('color',(${E(`PRESENTATION_STYLE_ASSIGNMENT((${E(`SURFACE_STYLE_USAGE(.BOTH.,${ss})`)}))`)}),${b})`))});
 const rep=E(`FACETED_BREP_SHAPE_REPRESENTATION(${st(name)},(${[ax,...breps].join(',')}),${gc})`);E(`SHAPE_DEFINITION_REPRESENTATION(${pds},${rep})`);
 if(styled.length)E(`MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION('',(${styled.join(',')}),${gc})`);
 return `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('WebCAD'),'2;1');\nFILE_NAME(${st(name+'.step')},'${date}',(''),(''),'WebCAD','WebCAD','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\nENDSEC;\nDATA;\n${L.join('\n')}\nENDSEC;\nEND-ISO-10303-21;\n`}

/* 3DS (3D Studio): milímetros, Z arriba; cada objeto se parte cada 65.000 vértices */
function to3DS(M){const ch=(id,...parts)=>{const n=parts.reduce((a,p)=>a+p.length,6),o=new Uint8Array(n),dv=new DataView(o.buffer);dv.setUint16(0,id,true);dv.setUint32(2,n,true);let k=6;for(const p of parts){o.set(p,k);k+=p.length}return o};
 const cstr=s=>{const b=enc.encode(String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\x20-\x7e]/g,'_'));const o=new Uint8Array(b.length+1);o.set(b);return o};
 const u16=v=>{const o=new Uint8Array(2);new DataView(o.buffer).setUint16(0,v,true);return o},u32=v=>{const o=new Uint8Array(4);new DataView(o.buffer).setUint32(0,v,true);return o};
 const rgb=c=>ch(0x0011,new Uint8Array(c.map(x=>Math.round(Math.min(1,Math.max(0,x))*255))));
 const mats=[],objs=[],used=new Set();
 M.forEach((m,k)=>{const mn=('M'+(k+1)+'_'+safeName(m.name)).slice(0,16);
  mats.push(ch(0xAFFF,ch(0xA000,cstr(mn)),ch(0xA010,rgb(m.c.map(x=>x*.25))),ch(0xA020,rgb(m.c)),ch(0xA030,rgb([.2,.2,.2])),ch(0xA050,ch(0x0030,u16(Math.round((1-m.op)*100))))));
  const {V,P}=indexed(m),T=P.flatMap(p=>triOf(p.f));let part=0;
  for(let s=0;s<T.length;){const map=new Map(),vv=[],ff=[];while(s<T.length&&vv.length<=65000&&ff.length<65000){ff.push(T[s++].map(i=>{let j=map.get(i);if(j===undefined){j=vv.length;map.set(i,j);vv.push(V[i])}return j}))}
   const bn=safeName(m.name).slice(0,7);let on=bn+(part||''),q=0;while(used.has(on))on=bn.slice(0,5)+'_'+(++q);used.add(on);part++;
   const pa=new Uint8Array(2+vv.length*12),pd=new DataView(pa.buffer);pd.setUint16(0,vv.length,true);vv.forEach((v,i)=>{pd.setFloat32(2+i*12,v[0],true);pd.setFloat32(6+i*12,v[1],true);pd.setFloat32(10+i*12,v[2],true)});
   const fa=new Uint8Array(2+ff.length*8),fd=new DataView(fa.buffer);fd.setUint16(0,ff.length,true);ff.forEach((t,i)=>{fd.setUint16(2+i*8,t[0],true);fd.setUint16(4+i*8,t[1],true);fd.setUint16(6+i*8,t[2],true);fd.setUint16(8+i*8,7,true)});
   const ga=new Uint8Array(2+ff.length*2),gd=new DataView(ga.buffer);gd.setUint16(0,ff.length,true);for(let i=0;i<ff.length;i++)gd.setUint16(2+i*2,i,true);
   const mx=new Uint8Array(48),md=new DataView(mx.buffer);[1,0,0,0,1,0,0,0,1,0,0,0].forEach((v,i)=>md.setFloat32(i*4,v,true));
   objs.push(ch(0x4000,cstr(on),ch(0x4100,ch(0x4110,pa),ch(0x4120,fa,ch(0x4130,cstr(mn),ga)),ch(0x4160,mx))))}});
 return ch(0x4D4D,ch(0x0002,u32(3)),ch(0x3D3D,ch(0x3D3E,u32(3)),...mats,...objs))}

/* FBX binario 7.4 (3ds Max, Maya, Unity, Unreal, Blender): Z arriba, unidad milímetro (UnitScaleFactor 0,1 cm) */
function toFBX(M){const parts=[];let size=0;const push=b=>{parts.push(b);size+=b.length};
 const P={I:v=>{const o=new Uint8Array(5);o[0]=73;new DataView(o.buffer).setInt32(1,v,true);return o},D:v=>{const o=new Uint8Array(9);o[0]=68;new DataView(o.buffer).setFloat64(1,v,true);return o},
  L:v=>{const o=new Uint8Array(9);o[0]=76;new DataView(o.buffer).setBigInt64(1,BigInt(v),true);return o},C:v=>new Uint8Array([67,v?1:0]),
  S:v=>{const b=typeof v==='string'?enc.encode(v):v,o=new Uint8Array(5+b.length);o[0]=83;new DataView(o.buffer).setUint32(1,b.length,true);o.set(b,5);return o},
  d:a=>{const o=new Uint8Array(13+a.length*8),dv=new DataView(o.buffer);o[0]=100;dv.setUint32(1,a.length,true);dv.setUint32(5,0,true);dv.setUint32(9,a.length*8,true);a.forEach((v,i)=>dv.setFloat64(13+i*8,v,true));return o},
  i:a=>{const o=new Uint8Array(13+a.length*4),dv=new DataView(o.buffer);o[0]=105;dv.setUint32(1,a.length,true);dv.setUint32(5,0,true);dv.setUint32(9,a.length*4,true);a.forEach((v,i)=>dv.setInt32(13+i*4,v,true));return o}};
 // nodo: [nombre, [propiedades ya codificadas], [hijos]]
 const node=(n,props=[],kids=null)=>({n,props,kids});
 function write(nd){const name=enc.encode(nd.n),pl=nd.props.reduce((a,p)=>a+p.length,0),start=size,head=new Uint8Array(13+name.length),dv=new DataView(head.buffer);push(head);
  for(const p of nd.props)push(p);if(nd.kids&&nd.kids.length){for(const k of nd.kids)write(k);push(new Uint8Array(13))}
  dv.setUint32(0,size,true);dv.setUint32(4,nd.props.length,true);dv.setUint32(8,pl,true);head[12]=name.length;head.set(name,13)}
 const cls=(name,c)=>{const a=enc.encode(name),o=new Uint8Array(a.length+2+c.length);o.set(a);o[a.length]=0;o[a.length+1]=1;o.set(enc.encode(c),a.length+2);return o};
 const p70=(...ps)=>node('Properties70',[],ps.map(([n,t,l,f,...v])=>node('P',[P.S(n),P.S(t),P.S(l),P.S(f),...v])));
 const objs=[],conns=[];let uid=1000000;
 M.forEach((m,k)=>{const {V,P:F}=indexed(m);if(!F.length)return;const g=++uid,mo=++uid,ma=++uid,nm=safeName(m.name,k);
  const idx=[];for(const p of F)p.f.forEach((v,j)=>idx.push(j===p.f.length-1?~v:v));
  objs.push(node('Geometry',[P.L(g),P.S(cls(nm,'Geometry')),P.S('Mesh')],[node('GeometryVersion',[P.I(124)]),node('Vertices',[P.d(V.flat())]),node('PolygonVertexIndex',[P.i(idx)]),
   node('LayerElementMaterial',[P.I(0)],[node('Version',[P.I(101)]),node('Name',[P.S('')]),node('MappingInformationType',[P.S('AllSame')]),node('ReferenceInformationType',[P.S('IndexToDirect')]),node('Materials',[P.i([0])])]),
   node('Layer',[P.I(0)],[node('Version',[P.I(100)]),node('LayerElement',[],[node('Type',[P.S('LayerElementMaterial')]),node('TypedIndex',[P.I(0)])])])]));
  objs.push(node('Model',[P.L(mo),P.S(cls(nm,'Model')),P.S('Mesh')],[node('Version',[P.I(232)]),p70(['Lcl Translation','Lcl Translation','','A',P.D(0),P.D(0),P.D(0)]),node('Shading',[P.C(1)]),node('Culling',[P.S('CullingOff')])]));
  objs.push(node('Material',[P.L(ma),P.S(cls(nm,'Material')),P.S('')],[node('Version',[P.I(102)]),node('ShadingModel',[P.S('phong')]),node('MultiLayer',[P.I(0)]),
   p70(['DiffuseColor','Color','','A',...m.c.map(P.D)],['Diffuse','Vector3D','Vector','',...m.c.map(P.D)],['TransparencyFactor','Number','','A',P.D(1-m.op)],['Opacity','double','Number','',P.D(m.op)])]));
  conns.push(node('C',[P.S('OO'),P.L(mo),P.L(0)]),node('C',[P.S('OO'),P.L(g),P.L(mo)]),node('C',[P.S('OO'),P.L(ma),P.L(mo)]))});
 const n=objs.length/3,I=P.I,D=P.D;
 const top=[node('FBXHeaderExtension',[],[node('FBXHeaderVersion',[I(1003)]),node('FBXVersion',[I(7400)]),node('Creator',[P.S('WebCAD')])]),
  node('GlobalSettings',[],[node('Version',[I(1000)]),p70(['UpAxis','int','Integer','',I(2)],['UpAxisSign','int','Integer','',I(1)],['FrontAxis','int','Integer','',I(1)],['FrontAxisSign','int','Integer','',I(-1)],['CoordAxis','int','Integer','',I(0)],['CoordAxisSign','int','Integer','',I(1)],
   ['OriginalUpAxis','int','Integer','',I(2)],['OriginalUpAxisSign','int','Integer','',I(1)],['UnitScaleFactor','double','Number','',D(.1)],['OriginalUnitScaleFactor','double','Number','',D(.1)])]),
  node('Definitions',[],[node('Version',[I(100)]),node('Count',[I(3*n+1)]),node('ObjectType',[P.S('GlobalSettings')],[node('Count',[I(1)])]),node('ObjectType',[P.S('Model')],[node('Count',[I(n)])]),node('ObjectType',[P.S('Geometry')],[node('Count',[I(n)])]),node('ObjectType',[P.S('Material')],[node('Count',[I(n)])])]),
  node('Objects',[],objs),node('Connections',[],conns)];
 const hdr=new Uint8Array(27);hdr.set(enc.encode('Kaydara FBX Binary  '));hdr[20]=0;hdr[21]=0x1a;hdr[22]=0;new DataView(hdr.buffer).setUint32(23,7400,true);push(hdr);
 for(const t of top)write(t);push(new Uint8Array(13));
 // pie estándar: identificador, relleno a 16 bytes, versión, 120 ceros y la firma final
 push(new Uint8Array([0xfa,0xbc,0xab,0x09,0xd0,0xc8,0xd4,0x66,0xb1,0x76,0xfb,0x83,0x1c,0xf7,0x26,0x7e]));push(new Uint8Array(4));const pad=(16-size%16)%16;push(new Uint8Array(pad));
 push(new Uint8Array(new Uint32Array([7400]).buffer));push(new Uint8Array(120));push(new Uint8Array([0xf8,0x5a,0x8c,0x6a,0xde,0xf5,0xd9,0x7e,0xec,0xe9,0x0c,0xe3,0x75,0x8f,0x29,0x0b]));
 const out=new Uint8Array(size);let o=0;for(const p of parts){out.set(p,o);o+=p.length}return out}

Object.assign(C,{exp3D:{indexed,obj:toOBJ,ply:toPLY,tmf:to3MF,amf:toAMF,dae:toDAE,kmz:toKMZ,vrml:toVRML,step:toSTEP,tds:to3DS,fbx:toFBX,safeName},mul4});
})(typeof window!=='undefined'?window:globalThis);
