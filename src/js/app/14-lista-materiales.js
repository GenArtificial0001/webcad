/* ======= Lista de materiales (Assembly · BOM) ======= */
function bom(){const S=doc.objects.filter(o=>o.vis&&kindOf(o)==='solid'&&RT[o.id]?.polys);if(!S.length)return say('No hay piezas visibles');const G=new Map();
 for(const o of S){const v=Math.abs(C.volume(RT[o.id].polys))/1000,de=o.p.mat==='custom'?+RT[o.id].rp?.dens:(MATS[o.p.mat]||[0,0])[1],name=String(o.label).replace(/\s*\d{3}$/,''),mat=o.p.mat==='custom'?'Densidad '+fmt(de):(MATS[o.p.mat]||['—'])[0],k=name+'|'+mat+'|'+v.toFixed(2);
  if(!G.has(k))G.set(k,{name,mat,v,m:de>0?v*de:null,n:0});G.get(k).n++}
 const R=[...G.values()].sort((a,b)=>a.name.localeCompare(b.name)),tm=R.reduce((a,r)=>a+(r.m||0)*r.n,0);
 const csv='Cant.;Pieza;Material;Volumen c/u (cm3);Masa c/u (g);Masa total (g)\n'+R.map(r=>[r.n,r.name,r.mat,fmt(r.v,2),r.m!=null?fmt(r.m,1):'',r.m!=null?fmt(r.m*r.n,1):''].map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(';')).join('\n')+'\n';
 modal(`<h2>Lista de materiales</h2><div class="scroll"><table><tr><td><b>Cant.</b></td><td><b>Pieza</b></td><td><b>Material</b></td><td style="text-align:right"><b>Vol. c/u</b></td><td style="text-align:right"><b>Masa total</b></td></tr>${R.map(r=>`<tr><td>${r.n}</td><td>${esc(r.name)}</td><td>${esc(r.mat)}</td><td style="text-align:right;white-space:nowrap">${fmt(r.v,2)} cm³</td><td style="text-align:right;white-space:nowrap">${r.m!=null?(r.m*r.n>=1000?fmt(r.m*r.n/1000,3)+' kg':fmt(r.m*r.n,1)+' g'):'—'}</td></tr>`).join('')}</table></div><p class="msg">${S.length} piezas visibles · masa total ${tm>=1000?fmt(tm/1000,3)+' kg':fmt(tm,1)+' g'} (solo las que tienen material).</p>`,
  [['Descargar CSV',async()=>{await offer('lista de materiales.csv',csv,'Lista de materiales');return false}],['Cerrar']])}

