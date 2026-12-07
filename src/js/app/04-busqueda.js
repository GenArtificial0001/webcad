/* ===== Búsqueda en el plano y en el modelo, con filtros y etiquetas ===== */
let SIDX=null,SRES=[],SACT=-1;HL=THREE?new THREE.Group():null;if(HL)scene.add(HL);
const norm=t=>String(t).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function sIndex(){if(SIDX&&SIDX.rt===RT)return SIDX.list;const L=[];
 for(const o of doc.objects){const r=RT[o.id];if(!r||r.error)continue;
  if(r.dxf){const g=r.dxf,M=r.M,sc=r.scale||1;g.texts.forEach((t,i)=>L.push({k:o.id+'|t|'+i,s:t.s.replace(/\n/g,' '),kind:'Texto',layer:g.lnames[t.l].n,o,p:t.p,M,size:Math.max(t.h*sc*30,1)}));
   (g.inserts||[]).forEach((b,i)=>L.push({k:o.id+'|b|'+i,s:b.n,kind:'Bloque',layer:g.lnames[b.l].n,o,p:b.p,M,size:null}))}
  L.push({k:o.id+'|o',s:o.label+' ('+TYPES[o.type].l+')',kind:'Modelo',layer:'',o})}
 for(const x of L)x.n=norm(x.s);SIDX={rt:RT,list:L};return L}
const tagsOf=k=>(doc.tags&&doc.tags[k])||[];
function fillFilters(){const L=sIndex(),ls=[...new Set(L.map(x=>x.layer).filter(Boolean))].sort((a,b)=>a.localeCompare(b)),tg=[...new Set(Object.values(doc.tags||{}).flat())].sort();
 const ql=$('ql'),qg=$('qg'),v1=ql.value,v2=qg.value;ql.innerHTML='<option value="">Todas las capas</option>'+ls.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');qg.innerHTML='<option value="">Sin filtro de etiqueta</option>'+tg.map(x=>`<option value="${esc(x)}">#${esc(x)}</option>`).join('');ql.value=v1;qg.value=v2}
function openSearch(){$('sp').classList.add('on');fillFilters();runSearch();setTimeout(()=>{$('q').focus();$('q').select()},20)}
function closeSearch(){$('sp').classList.remove('on');for(const c of [...HL.children]){HL.remove(c);dispose(c)}}
function runSearch(){const q=norm($('q').value.trim()),T=$('qt').value,Ly=$('ql').value,Tg=$('qg').value,terms=q.split(/\s+/).filter(Boolean);
 if(!terms.length&&!Tg&&!Ly){SRES=[];$('qn').textContent='Escribí una palabra, o elegí una capa o una etiqueta.';$('qr').innerHTML='';return}
 const L=sIndex();let R=L.filter(x=>(!T||x.kind===T)&&(!Ly||x.layer===Ly)&&(!Tg||tagsOf(x.k).includes(Tg))&&terms.every(t=>x.n.includes(t)));
 if(terms.length){const q0=terms.join(' ');R.sort((a,b)=>(b.n===q0)-(a.n===q0)||(b.n.startsWith(q0))-(a.n.startsWith(q0))||a.n.length-b.n.length)}
 SRES=R;SACT=-1;const show=R.slice(0,300),mk=s2=>{let h=esc(s2);if(terms[0]){const i=norm(s2).indexOf(terms[0]);if(i>=0)h=esc(s2.slice(0,i))+'<mark>'+esc(s2.slice(i,i+terms[0].length))+'</mark>'+esc(s2.slice(i+terms[0].length))}return h};
 $('qn').textContent=R.length?`${R.length.toLocaleString('es-AR')} resultado${R.length>1?'s':''}`+(R.length>300?' · se muestran 300, refiná la búsqueda':'')+' · Enter va al siguiente':'Sin resultados';
 $('qr').innerHTML=show.map((x,i)=>`<div class="qrw" data-i="${i}"><b>${mk(x.s.slice(0,140))}${tagsOf(x.k).map(t=>`<span class="tg">#${esc(t)}</span>`).join('')}</b><small>${x.kind}${x.layer?' · '+esc(x.layer):''} · ${esc(x.o.label)}${x.layer&&hidSet(x.o).has(x.layer)?' · capa apagada':''}</small><button type="button" data-tag="${i}">Etiqueta</button></div>`).join('')}
function goRes(i){const x=SRES[i];if(!x)return;SACT=i;for(const r of $('qr').querySelectorAll('.qrw'))r.classList.toggle('on',+r.dataset.i===i);$('qr').querySelector(`.qrw[data-i="${i}"]`)?.scrollIntoView({block:'nearest'});
 for(const c of [...HL.children]){HL.remove(c);dispose(c)}let pt,size;
 if(x.kind==='Modelo'){pick(x.o.id);const b=new THREE.Box3();group.updateMatrixWorld(true);group.traverse(c=>{if(c.userData.id===x.o.id&&(c.isMesh||c.isLine))b.expandByObject(c)});if(b.isEmpty())return say('Ese objeto está oculto o tiene error');pt=b.getCenter(new THREE.Vector3());size=b.getSize(new THREE.Vector3()).length()*1.3}
 else{pt=new THREE.Vector3(...x.p).applyMatrix4(x.M);size=x.size||(()=>{const b=x.o&&RT[x.o.id].dxf.bb;return Math.max(b[3]-b[0],b[4]-b[1])*(RT[x.o.id].scale||1)*0.03})();
  const H=hidSet(x.o);if(H.has(x.layer)){H.delete(x.layer);x.o.p.hidden=JSON.stringify([...H]);render();save();say('Encendí la capa '+x.layer+' para mostrar el resultado')}}
 const rr=size*0.09,ring=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length:64},(_,k)=>new THREE.Vector3(Math.cos(k/64*2*Math.PI)*rr,Math.sin(k/64*2*Math.PI)*rr,0))),new THREE.LineBasicMaterial({color:0xffd23f,depthTest:false}));
 ring.renderOrder=11;const G=new THREE.Group();G.add(ring,ring.clone());G.children[1].scale.setScalar(1.25);G.position.copy(pt);G.userData.t0=performance.now();HL.add(G);flyTo(pt,size);
 if(x.kind!=='Modelo')say(`${x.kind}: ${x.s.slice(0,80)} · capa ${x.layer}`)}
function tagDialog(i){const x=SRES[i];if(!x)return;const all=[...new Set(Object.values(doc.tags||{}).flat())].sort(),cur=tagsOf(x.k);
 modal(`<h2>Etiquetas</h2><p class="msg">${esc(x.s.slice(0,120))}</p><div class="props" style="padding:0"><div class="row"><label for="tgn">Nueva etiqueta</label><input id="tgn" placeholder="por ejemplo revisar"></div></div>
  <p class="msg">Tocá una etiqueta para ponerla o quitarla:</p><div id="tgl" style="display:flex;flex-wrap:wrap;gap:6px">${all.map(t=>`<button type="button" class="btn ${cur.includes(t)?'':'g'}" data-t="${esc(t)}">#${esc(t)}</button>`).join('')||'<span class="msg">Todavía no hay etiquetas.</span>'}</div>`,
  [['Agregar',()=>{const v=$('tgn').value.trim().replace(/^#/,'');if(!v)return false;setTag(x.k,v,true);tagDialog(i);return false}],['Listo',()=>{fillFilters();runSearch()}]]);
 $('tgl').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;const t=b.dataset.t;setTag(x.k,t,!tagsOf(x.k).includes(t));tagDialog(i)}}
function setTag(k,t,on){doc.tags=doc.tags||{};const a=new Set(doc.tags[k]||[]);on?a.add(t):a.delete(t);if(a.size)doc.tags[k]=[...a];else delete doc.tags[k];save()}
$('q').addEventListener('input',()=>{clearTimeout(window.__qt);window.__qt=setTimeout(runSearch,160)});
['qt','ql','qg'].forEach(id=>$(id).addEventListener('change',runSearch));
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(SRES.length)goRes((SACT+(e.shiftKey?-1:1)+Math.min(SRES.length,300))%Math.min(SRES.length,300))}else if(e.key==='ArrowDown'){e.preventDefault();goRes(Math.min(SACT+1,Math.min(SRES.length,300)-1))}else if(e.key==='ArrowUp'){e.preventDefault();goRes(Math.max(SACT-1,0))}else if(e.key==='Escape'){closeSearch()}});
$('qr').addEventListener('click',e=>{const tb=e.target.closest('[data-tag]');if(tb)return tagDialog(+tb.dataset.tag);const r=e.target.closest('.qrw');if(r)goRes(+r.dataset.i)});
$('qx').onclick=closeSearch;$('bExitFull').onclick=()=>setFocus(false);
cv.addEventListener('pointerdown',e=>{const B=document.body;if(!B.classList.contains('focus')||e.pointerType!=='touch')return;const r=cv.getBoundingClientRect();if(e.clientY-r.top<44)B.classList.toggle('show-top');else if(e.clientX>r.right-28)B.classList.toggle('show-side')});
document.querySelector('.vb').addEventListener('click',e=>{const v=e.target.closest('button');if(v)view(v.dataset.v)});
