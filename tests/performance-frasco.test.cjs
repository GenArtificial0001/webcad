// Reproducción acotada del incidente PERF-001. Usa la geometría del fixture original y
// mide cada matriz en un proceso independiente. No confundir RSS de Node con RAM del móvil.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const jar=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','frasco-entrenuts.json'),'utf8'));
const refs=new Map(jar.comandos.map(c=>[c.ref,c]));
const operations=['distribucion_cristales_01','distribucion_cristales_02','estrias_tapa'];
if(!process.argv[2]){
 for(const op of operations){
  const r=spawnSync(process.execPath,[__filename,op],{encoding:'utf8',timeout:30000,maxBuffer:1024*1024});
  process.stdout.write(r.stdout||'');process.stderr.write(r.stderr||'');
  if(r.error||r.status!==0)throw new Error('Benchmark '+op+': '+(r.error?.message||r.status));
 }
 console.log('PERF-001: benchmark acotado y protección OK');
}else{
 const command=refs.get(process.argv[2]);assert(command);
 const p=command.props,source=refs.get(p.src.slice(1)),v=source.props;
 const html=fs.readFileSync(path.join(root,'dist','index.html'),'utf8');
 let core=html.split('<script id="core">')[1].split('</script>')[0];
 const guard={splits:0,deadline:Infinity,on:false};
 const anchor='function split(pl,p,cf,cb,f,b){';
 assert(core.includes(anchor));
 // Solo en la reproducción del algoritmo previo, no en el código productivo.
 core=core.replace(anchor,anchor+"if(guard.on&&((++guard.splits>5000000)||((guard.splits&4095)===0&&Date.now()>guard.deadline)))throw new Error('limite de diagnostico');");
 const env={};new Function('window','guard',core)(env,guard);const C=env.Core;
 const translate=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
 const measure=(fn)=>{const t=performance.now(),cpu=process.cpuUsage();let result,error;try{result=fn()}catch(e){error=e.message}const usage=process.cpuUsage(cpu);return {result,error,ms:Math.round(performance.now()-t),cpuMs:Math.round((usage.user+usage.system)/1000),rssMiB:Math.round(process.memoryUsage().rss/1048576*10)/10,peakRssMiB:Math.round(process.resourceUsage().maxRSS/1024*10)/10}};
 const src=measure(()=>source.tipo==='Organico'?C.organic(v.elems,v.suave,v.res):C.xform(C.cone(v.radius,v.radius,v.height),translate(v.px||0,v.py||0,v.pz||0)));
 assert(!src.error,src.error);const S=src.result;
 const matrices=Array.from({length:p.count},(_,i)=>{const a=i*2*Math.PI/p.count,c=Math.cos(a),s=Math.sin(a);return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]});
 let oldDone=0,oldPolys=0;guard.deadline=Date.now()+2500;guard.on=true;
 const old=measure(()=>{let r=[];for(const m of matrices){r=C.union(r,C.xform(S,m));oldDone++;oldPolys=r.length;}});
 guard.on=false;
 const next=measure(()=>C.repeatUnion(S,matrices));
 const strip=({result,...rest})=>rest;
 console.log(JSON.stringify({op:command.ref,source:{polygons:S.length,...strip(src)},previous:{completed:oldDone,requested:p.count,polygons:oldPolys,splits:guard.splits,...strip(old)},optimized:{polygons:next.result?.length||0,...strip(next)}}));
 if(command.ref==='estrias_tapa'){assert(!next.error,next.error);assert.equal(next.result.length,S.length*96);assert(Math.abs(C.volume(next.result)-C.volume(S)*96)<1e-5);}
 else assert.match(next.error||'',/demasiado grande/);
 if(command.ref!=='estrias_tapa'){
  const compact=measure(()=>C.repeatCompact(S,matrices));assert(!compact.error,compact.error);
  const P=compact.result;assert(C.isCompact(P));assert.equal(P.length,S.length*p.count);assert.equal(P.source,S);
  assert(Math.abs(C.volume(P)-C.volume(S)*p.count)<1e-7);assert.equal(P.proof.copies,p.count);
  let blocked=false;try{C.materialize(P)}catch(e){blocked=/presupuesto seguro/.test(e.message)}assert(blocked);
  console.log(JSON.stringify({op:command.ref,compact:{logicalPolygons:P.length,storedPolygons:S.length,proof:P.proof,volume:C.volume(P),...strip(compact)}}));
 }
}
