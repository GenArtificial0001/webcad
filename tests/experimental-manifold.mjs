// Experimento PERF-003. No altera el motor de producción ni el JSON.
// Ejecutar con manifold-3d@3.5.5 disponible. Mantener la prueba fuera de la suite
// de aceptación hasta decidir si esta dependencia es apropiada para WebCAD.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const fixture=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/frasco-entrenuts.json'),'utf8'));
const refs=new Map(fixture.comandos.map(c=>[c.ref,c]));
const names=['distribucion_cristales_01','distribucion_cristales_02'];
if(!process.argv[2]){
 for(const name of names){
  const r=spawnSync(process.execPath,['--max-old-space-size=1024',fileURLToPath(import.meta.url),name],{encoding:'utf8',timeout:150000,maxBuffer:2*1024*1024});
  process.stdout.write(r.stdout||'');process.stderr.write(r.stderr||'');
  if(r.error||r.status!==0)throw Error('Experimento '+name+': '+(r.error?.message||r.status));
 }
 console.log('PERF-003: dos matrices procesadas y verificadas; no es todavía una importación completa.');
}else{
 const op=refs.get(process.argv[2]);assert(op);
 const p=op.props,source=refs.get(p.src.slice(1)).props;
 const core=fs.readFileSync(path.join(root,'dist/index.html'),'utf8').split('<script id="core">')[1].split('</script>')[0];
 const env={};new Function('window',core)(env);const C=env.Core;
 const Module=(await import('manifold-3d')).default,wasm=await Module();wasm.setup();
 const {Manifold,Mesh}=wasm;
 const elapsed=(t,c)=>{const cpu=process.cpuUsage(c);return {ms:Math.round(performance.now()-t),cpuMs:Math.round((cpu.user+cpu.system)/1000),rssMiB:Math.round(process.memoryUsage().rss/1048576),peakRssMiB:Math.round(process.resourceUsage().maxRSS/1024)}};
 let t=performance.now(),cpu=process.cpuUsage();
 const sourcePolys=C.organic(source.elems,source.suave,source.res),sourceStats=elapsed(t,cpu);
 const verts=[],tri=[],indices=new Map(),edges=new Map();
 function index(v,n){
  // Usar posiciones y normales float32 de la representación de Mesh. Los
  // vértices de surface nets ya coinciden; no soldar con tolerancia arbitraria.
  const pos=v.map(Math.fround),key=pos.join(',');
  if(indices.has(key))return indices.get(key);
  const i=verts.length/6;indices.set(key,i);verts.push(...pos,...n.map(Math.fround));return i;
 }
 for(const poly of sourcePolys){
  const ids=poly.v.map((v,i)=>index(v,poly.vn?.[i]||poly.n));
  for(let i=1;i<ids.length-1;i++){
   const triangle=[ids[0],ids[i],ids[i+1]];tri.push(...triangle);
   for(let j=0;j<3;j++){const a=triangle[j],b=triangle[(j+1)%3],key=a<b?a+','+b:b+','+a;let n=edges.get(key);if(!n)edges.set(key,n=[0,0]);n[a<b?0:1]++}
  }
 }
 let bad=0;for(const e of edges.values())if(e[0]!==1||e[1]!==1)bad++;
 assert.equal(bad,0,'la malla fuente tiene aristas no manifold');
 let original,out,items=[];
 try{
  t=performance.now();cpu=process.cpuUsage();
  original=Manifold.ofMesh(new Mesh({numProp:6,vertProperties:new Float32Array(verts),triVerts:new Uint32Array(tri)}));
  const sourceVolume=C.volume(sourcePolys),meshVolume=original.volume();
  assert(Math.abs(meshVolume-sourceVolume)<Math.max(.001,Math.abs(sourceVolume)*1e-5),'volumen de malla fuente');
  const meshStats=elapsed(t,cpu);
  t=performance.now();cpu=process.cpuUsage();
  for(let i=0;i<p.count;i++){const a=2*Math.PI*i/p.count,co=Math.cos(a),si=Math.sin(a);items.push(original.transform([co,si,0,0,-si,co,0,0,0,0,1,0,0,0,0,1]))}
  out=Manifold.union(items);
  const vol=out.volume(),bounds=out.boundingBox(),status=out.status(),unionStats=elapsed(t,cpu);
  assert(!out.isEmpty(),'unión vacía');assert(Number.isFinite(vol)&&vol>0,'volumen inválido');
  assert(vol<=meshVolume*p.count+Math.max(.01,meshVolume*p.count*1e-5),'unión crea volumen');
  if(op.ref==='distribucion_cristales_02')assert(Math.abs(vol-meshVolume*p.count)<Math.max(.01,meshVolume*p.count*1e-5),'B: volumen de todas las copias disjuntas');
  t=performance.now();cpu=process.cpuUsage();
  const mesh=out.getMesh(3);const meshOutStats=elapsed(t,cpu);
  assert.equal(mesh.numProp,6,'canales de normales retenidos');
  assert(mesh.triVerts.length>0&&mesh.triVerts.length%3===0,'índices de triángulo');
  assert(mesh.vertProperties.every(Number.isFinite),'vértices y normales finitos');
  const expected=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(let i=0;i<p.count;i++){const a=i*2*Math.PI/p.count,co=Math.cos(a),si=Math.sin(a);for(let j=0;j<verts.length;j+=6){
   const x=verts[j],y=verts[j+1],z=verts[j+2],q=[co*x-si*y,si*x+co*y,z];for(let k=0;k<3;k++){expected[k]=Math.min(expected[k],q[k]);expected[k+3]=Math.max(expected[k+3],q[k]);}
  }}
  const actual=[...bounds.min,...bounds.max];assert(actual.every((v,i)=>Math.abs(v-expected[i])<.005),'límites de la matriz alterados');
  console.log(JSON.stringify({op:op.ref,source:{polygons:sourcePolys.length,vertices:verts.length/6,nonManifoldEdges:bad,volume:sourceVolume,...sourceStats},indexed:meshStats,union:{copies:p.count,status,volume:vol,sumVolume:meshVolume*p.count,triangles:mesh.triVerts.length/3,bounds:actual,...unionStats},packed:{bytes:mesh.triVerts.byteLength+mesh.vertProperties.byteLength,...meshOutStats}}));
 }finally{out?.delete();for(const m of items)m.delete();original?.delete()}
}
