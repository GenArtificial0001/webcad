/* ======= Editor de Sketch con restricciones (Mod/Sketcher) ======= */
const SK={o:null,S:null,tool:'sel',sp:new Set(),se:new Set(),z:4,ox:0,oy:0,pend:[],hov:null,labels:[],hist:[],res:null,ptrs:new Map(),pinch:null};
const skc=$('skcv'),sx=skc.getContext('2d');
const SKT=[['Dibujar',[['sel','Seleccionar'],['line','Línea'],['rect','Rectángulo'],['circle','Círculo'],['arc','Arco'],['cons','Construcción'],['del','Borrar']]],
 ['Restricciones',[['coin','Coincidente'],['hor','Horizontal'],['ver','Vertical'],['par','Paralela'],['perp','Perpendicular'],['eq','Igual'],['tan','Tangente'],['on','Punto sobre'],['fix','Fijar']]],
 ['Cotas',[['dist','Distancia'],['dx','Horiz.'],['dy','Vert.'],['rad','Radio'],['ang','Ángulo']]],
 ['',[['undo','Deshacer'],['fit','Ajustar'],['cancel','Cancelar'],['done','Cerrar y guardar']]]];
$('sket').innerHTML=SKT.map(([g,bs])=>`<div class="g">${bs.map(([k,l])=>`<button type="button" data-sk="${k}" class="${k==='done'?'ok':''}">${l}</button>`).join('')}</div>`).join('');
const skSay=t=>{$('skst').textContent=t};
function skFrom(o){const p=o.p,a=+p.a||10,b=+p.b||5,cx=+p.cx||0,cy=+p.cy||0;
 if(p.prof==='rect'){const S={P:[[cx-a/2,cy-b/2],[cx+a/2,cy-b/2],[cx+a/2,cy+b/2],[cx-a/2,cy+b/2]],E:[{t:'L',p:[0,1]},{t:'L',p:[1,2]},{t:'L',p:[2,3]},{t:'L',p:[3,0]}],K:[{t:'hor',e:[0]},{t:'hor',e:[2]},{t:'ver',e:[1]},{t:'ver',e:[3]},{t:'dist',e:[0],v:a},{t:'dist',e:[1],v:b}]};return S}
 if(p.prof==='circle')return {P:[[cx,cy]],E:[{t:'C',c:0,r:a}],K:[{t:'rad',e:[0],v:a}]};
 const r=RT[o.id];if(r&&r.shapes&&r.shapes.length){const S={P:[],E:[],K:[]};for(const sh of r.shapes)for(const L of [sh.outer,...sh.holes]){if(L.length>400)continue;const b0=S.P.length;L.forEach(q=>S.P.push([q[0],q[1]]));for(let i=0;i<L.length;i++)S.E.push({t:'L',p:[b0+i,b0+(i+1)%L.length]})}if(S.E.length)return S}
 return C.skNew()}
function openSketch(o){if(!o||o.type!=='Sketch')return say('Seleccioná un Sketch');let S=null;if(o.p.prof==='draw'){try{S=JSON.parse(o.p.geo)}catch{}}if(!S||!S.P)S=skFrom(o);
 SK.o=o;SK.S=S;SK.sp.clear();SK.se.clear();SK.pend=[];SK.hist=[];SK.tool='sel';$('ske').classList.add('on');skTool('sel');requestAnimationFrame(()=>{skResize();skFit();skSolveNow()})}
function skResize(){const r=skc.getBoundingClientRect(),d=Math.min(2,devicePixelRatio);skc.width=r.width*d;skc.height=r.height*d;sx.setTransform(d,0,0,d,0,0);skDraw()}
new ResizeObserver(()=>requestAnimationFrame(()=>{if(SK.o)skResize()})).observe($('skc'));
const w2s=(x,y)=>[SK.ox+x*SK.z,SK.oy-y*SK.z],s2w=(X,Y)=>[(X-SK.ox)/SK.z,(SK.oy-Y)/SK.z];
function skFit(){const S=SK.S,r=skc.getBoundingClientRect();let b=[Infinity,Infinity,-Infinity,-Infinity];const ex=(x,y)=>{b=[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)]};
 S.P.forEach(q=>ex(q[0],q[1]));S.E.forEach(e=>{if(e.t==='C'){const c=S.P[e.c];ex(c[0]-e.r,c[1]-e.r);ex(c[0]+e.r,c[1]+e.r)}});if(!isFinite(b[0]))b=[-50,-50,50,50];
 const w=Math.max(b[2]-b[0],1),h=Math.max(b[3]-b[1],1);SK.z=Math.min(r.width/w,r.height/h)*0.7;SK.ox=r.width/2-(b[0]+w/2)*SK.z;SK.oy=r.height/2+(b[1]+h/2)*SK.z;skDraw()}
function skSnap(){SK.hist.push(JSON.stringify(SK.S));if(SK.hist.length>80)SK.hist.shift()}
function skSolveNow(drag){const r=C.skSolve(SK.S,drag);SK.res=r;const d=$('skdof');d.textContent=!r.ok?'Restricciones en conflicto':r.dof===0?'Totalmente restringido':'Grados de libertad: '+r.dof;d.style.color=!r.ok?'#ff7b7b':r.dof===0?'#6be37a':'#ffd23f';skDraw();return r}
function skHitP(X,Y){let best=-1,bd=10;SK.S.P.forEach((q,i)=>{const [a,b]=w2s(q[0],q[1]),d=Math.hypot(a-X,b-Y);if(d<bd&&skUsed(i)){bd=d;best=i}});return best}
function skUsed(i){return SK.S.E.some(e=>(e.p&&e.p.includes(i))||e.c===i)}
function skHitE(X,Y){const S=SK.S,[x,y]=s2w(X,Y),tol=8/SK.z;let best=-1,bd=tol;S.E.forEach((e,i)=>{let d=Infinity;
  if(e.t==='L'){const a=S.P[e.p[0]],b=S.P[e.p[1]],vx=b[0]-a[0],vy=b[1]-a[1],L2=vx*vx+vy*vy||1e-12,t=Math.max(0,Math.min(1,((x-a[0])*vx+(y-a[1])*vy)/L2));d=Math.hypot(a[0]+vx*t-x,a[1]+vy*t-y)}
  else{const c=S.P[e.c],r=C.skRad(S,i);d=Math.abs(Math.hypot(x-c[0],y-c[1])-r);if(e.t==='A'){const a=S.P[e.p[0]],b=S.P[e.p[1]];let a1=Math.atan2(a[1]-c[1],a[0]-c[0]),a2=Math.atan2(b[1]-c[1],b[0]-c[0]),t=Math.atan2(y-c[1],x-c[0]);if(a2<a1)a2+=2*Math.PI;if(t<a1)t+=2*Math.PI;if(t>a2)d=Infinity}}
  if(d<bd){bd=d;best=i}});return best}
function skPt(X,Y){const h=skHitP(X,Y);if(h>=0)return h;const [x,y]=s2w(X,Y);SK.S.P.push([x,y]);return SK.S.P.length-1}
function skDraw(){if(!SK.o)return;const r=skc.getBoundingClientRect(),W=r.width,H=r.height,S=SK.S;sx.clearRect(0,0,W,H);sx.fillStyle='#0f141d';sx.fillRect(0,0,W,H);
 let st=Math.pow(10,Math.ceil(Math.log10(24/SK.z)));if(st*SK.z>120)st/=5;else if(st*SK.z>60)st/=2;const [x0,y1]=s2w(0,0),[x1,y0]=s2w(W,H);sx.lineWidth=1;sx.strokeStyle='#1b2435';sx.beginPath();
 for(let x=Math.floor(x0/st)*st;x<=x1;x+=st){const [X]=w2s(x,0);sx.moveTo(X,0);sx.lineTo(X,H)}for(let y=Math.floor(y0/st)*st;y<=y1;y+=st){const [,Y]=w2s(0,y);sx.moveTo(0,Y);sx.lineTo(W,Y)}sx.stroke();
 const [OX,OY]=w2s(0,0);sx.strokeStyle='rgba(255,107,107,.5)';sx.beginPath();sx.moveTo(0,OY);sx.lineTo(W,OY);sx.stroke();sx.strokeStyle='rgba(107,227,122,.5)';sx.beginPath();sx.moveTo(OX,0);sx.lineTo(OX,H);sx.stroke();
 S.E.forEach((e,i)=>{const on=SK.se.has(i);sx.strokeStyle=on?'#ffd23f':e.cons?'#6ba6ff':'#e6e9f2';sx.lineWidth=on?2.5:1.6;sx.setLineDash(e.cons?[6,5]:[]);sx.beginPath();
  if(e.t==='L'){const [a,b]=w2s(...S.P[e.p[0]]),[c,d]=w2s(...S.P[e.p[1]]);sx.moveTo(a,b);sx.lineTo(c,d)}
  else{const [X,Y]=w2s(...S.P[e.c]),R=C.skRad(S,i)*SK.z;if(e.t==='C')sx.arc(X,Y,R,0,2*Math.PI);else{const c=S.P[e.c],a=S.P[e.p[0]],b=S.P[e.p[1]];sx.arc(X,Y,R,-Math.atan2(a[1]-c[1],a[0]-c[0]),-Math.atan2(b[1]-c[1],b[0]-c[0]),true)}}sx.stroke()});sx.setLineDash([]);
 const fx=new Set();S.K.forEach(k=>{if(k.t==='fix')k.p.forEach(i=>fx.add(i))});
 S.P.forEach((q,i)=>{if(!skUsed(i))return;const [X,Y]=w2s(q[0],q[1]);sx.fillStyle=SK.sp.has(i)?'#ffd23f':fx.has(i)?'#ff6b6b':i===SK.hov?'#9fd0ff':'#8cf0a8';sx.fillRect(X-3.5,Y-3.5,7,7)});
 SK.labels=[];sx.font='12px Inter, sans-serif';sx.textAlign='center';sx.textBaseline='middle';
 const mid=ei=>{const e=S.E[ei];if(e.t==='L'){const a=S.P[e.p[0]],b=S.P[e.p[1]];return [(a[0]+b[0])/2,(a[1]+b[1])/2,b[0]-a[0],b[1]-a[1]]}const c=S.P[e.c],r=C.skRad(S,ei);return [c[0]+r*0.71,c[1]+r*0.71,1,-1]};
 const cnt=new Map();S.K.forEach((k,ki)=>{let pos,txt,dim=false;const G={hor:'H',ver:'V',par:'∥',perp:'⊥',eq:'=',tan:'T',on:'•',coin:'◦'};
  if(k.t==='fix')return;
  if(k.e&&(G[k.t]||k.t==='dist'||k.t==='rad'||k.t==='ang')){const m=mid(k.e[0]);const L=Math.hypot(m[2],m[3])||1,n=[-m[3]/L,m[2]/L];const key=k.e[0];const c=(cnt.get(key)||0);cnt.set(key,c+1);const off=(16+c*16)/SK.z;pos=[m[0]+n[0]*off,m[1]+n[1]*off]}
  else if(k.p){const a=S.P[k.p[0]],b=S.P[k.p[1]]||a;pos=[(a[0]+b[0])/2,(a[1]+b[1])/2+14/SK.z]}
  if(!pos)return;if(G[k.t])txt=G[k.t];else{dim=true;txt=k.t==='rad'?'R'+fmt(k.v):k.t==='ang'?fmt(k.v)+'°':(k.t==='dx'?'↔ ':k.t==='dy'?'↕ ':'')+fmt(k.v)}
  const [X,Y]=w2s(pos[0],pos[1]),w=sx.measureText(txt).width+10;sx.fillStyle=dim?'#1240e0':'#2a3550';sx.fillRect(X-w/2,Y-9,w,18);sx.fillStyle='#fff';sx.fillText(txt,X,Y);SK.labels.push({ki,X,Y,w,dim})});
 if(SK.pend.length&&SK.mouse){const q=S.P[SK.pend[SK.pend.length-1]],[a,b]=w2s(q[0],q[1]);sx.strokeStyle='#ffd23f';sx.setLineDash([4,4]);sx.beginPath();
  if(SK.tool==='circle'){sx.arc(a,b,Math.hypot(SK.mouse[0]-a,SK.mouse[1]-b),0,2*Math.PI)}else if(SK.tool==='rect'){sx.rect(a,b,SK.mouse[0]-a,SK.mouse[1]-b)}else{sx.moveTo(a,b);sx.lineTo(...SK.mouse)}sx.stroke();sx.setLineDash([])}}
function skTool(t){SK.tool=t;SK.pend=[];for(const b of document.querySelectorAll('[data-sk]'))b.classList.toggle('act',b.dataset.sk===t);
 skSay({sel:'Tocá puntos o líneas para seleccionar; arrastrá un punto para moverlo; arrastrá el fondo para desplazarte.',line:'Tocá puntos sucesivos. Tocá el último punto otra vez para terminar.',rect:'Tocá dos esquinas opuestas.',circle:'Tocá el centro y luego un punto del borde.',arc:'Tocá el centro, el inicio y el final (sentido antihorario).'}[t]||'');skDraw()}
let skInCb=null;function skAsk(label,val,cb){$('skinl').textContent=label;$('skinv').value=String(+(+val).toFixed(4)).replace('.',',');$('skin').classList.add('on');skInCb=cb;setTimeout(()=>{$('skinv').focus();$('skinv').select()},30)}
$('skin').addEventListener('submit',e=>{e.preventDefault();const v=parseFloat(String($('skinv').value).replace(',','.'));$('skin').classList.remove('on');if(Number.isFinite(v)&&skInCb)skInCb(v);skInCb=null});
$('skinx').onclick=()=>{$('skin').classList.remove('on');skInCb=null};
function skCompact(){const S=SK.S,used=new Set();S.E.forEach(e=>{if(e.p)e.p.forEach(i=>used.add(i));if(e.c!=null)used.add(e.c)});const map=new Map(),P=[];S.P.forEach((q,i)=>{if(used.has(i)){map.set(i,P.length);P.push(q)}});
 S.E.forEach(e=>{if(e.p)e.p=e.p.map(i=>map.get(i));if(e.c!=null)e.c=map.get(e.c)});S.K=S.K.filter(k=>!k.p||k.p.every(i=>map.has(i)));S.K.forEach(k=>{if(k.p)k.p=k.p.map(i=>map.get(i))});S.P=P;SK.sp.clear()}
function skApply(k){const S=SK.S,ps=[...SK.sp],es=[...SK.se],T=i=>S.E[i].t,lines=es.filter(i=>T(i)==='L'),circ=es.filter(i=>T(i)!=='L');let add=[],ask=null;
 const need=(c,m)=>{if(!c){skSay(m);throw 0}};
 try{switch(k){
  case 'hor':case 'ver':if(lines.length)add=lines.map(i=>({t:k,e:[i]}));else{need(ps.length===2,'Elegí una línea o dos puntos');add=[{t:k==='hor'?'dy':'dx',p:ps,v:0}]}break;
  case 'par':case 'perp':need(lines.length===2,'Elegí dos líneas');add=[{t:k,e:lines}];break;
  case 'eq':need(lines.length===2||circ.length===2,'Elegí dos líneas o dos círculos/arcos');add=[{t:'eq',e:lines.length===2?lines:circ}];break;
  case 'tan':need(lines.length===1&&circ.length===1,'Elegí una línea y un círculo o arco');add=[{t:'tan',e:[lines[0],circ[0]]}];break;
  case 'on':need(ps.length===1&&es.length===1,'Elegí un punto y una línea o círculo');add=[{t:'on',p:ps,e:es}];break;
  case 'coin':need(ps.length===2,'Elegí dos puntos');{const [a,b]=ps;skSnap();S.E.forEach(e=>{if(e.p)e.p=e.p.map(i=>i===b?a:i);if(e.c===b)e.c=a});S.K.forEach(q=>{if(q.p)q.p=q.p.map(i=>i===b?a:i)});skCompact();SK.se.clear();const r=skSolveNow();if(!r.ok){SK.S=JSON.parse(SK.hist.pop());skSolveNow();skSay('Esa unión entra en conflicto')}return}
  case 'fix':need(ps.length,'Elegí uno o más puntos');{const ex=S.K.find(q=>q.t==='fix'&&ps.every(i=>q.p.includes(i)));skSnap();if(ex)S.K=S.K.filter(q=>q!==ex);else S.K.push({t:'fix',p:ps});skSolveNow();return}
  case 'dist':if(lines.length===1&&!ps.length){const e=S.E[lines[0]],a=S.P[e.p[0]],b=S.P[e.p[1]];add=[{t:'dist',e:lines,v:Math.hypot(b[0]-a[0],b[1]-a[1])}]}else{need(ps.length===2,'Elegí una línea o dos puntos');const a=S.P[ps[0]],b=S.P[ps[1]];add=[{t:'dist',p:ps,v:Math.hypot(b[0]-a[0],b[1]-a[1])}]}ask='Distancia (mm)';break;
  case 'dx':case 'dy':{let pp=ps;if(lines.length===1&&!ps.length)pp=S.E[lines[0]].p.slice();need(pp.length===2,'Elegí una línea o dos puntos');const j=k==='dx'?0:1;add=[{t:k,p:pp,v:S.P[pp[1]][j]-S.P[pp[0]][j]}];ask=k==='dx'?'Distancia horizontal':'Distancia vertical';break}
  case 'rad':need(circ.length===1,'Elegí un círculo o arco');add=[{t:'rad',e:circ,v:C.skRad(S,circ[0])}];ask='Radio';break;
  case 'ang':need(lines.length===2,'Elegí dos líneas');{const d=i=>{const e=S.E[i],a=S.P[e.p[0]],b=S.P[e.p[1]];return [b[0]-a[0],b[1]-a[1]]},a=d(lines[0]),b=d(lines[1]);add=[{t:'ang',e:lines,v:Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1])/D2R}];ask='Ángulo (°)';break}
 }}catch(e){if(e===0)return;throw e}
 skSnap();S.K.push(...add);let r=skSolveNow();if(!r.ok){SK.S=JSON.parse(SK.hist.pop());skSolveNow();skSay('Esa restricción entra en conflicto con las existentes o ya está definida');return}
 SK.sp.clear();SK.se.clear();skDraw();if(ask){const kk=add[add.length-1];skAsk(ask,kk.v,v=>skSetDim(kk,v))}}
function skSetDim(k,v){skSnap();const old=k.v;k.v=v;const r=skSolveNow();if(!r.ok){SK.S=JSON.parse(SK.hist.pop());skSolveNow();skSay('Ese valor no se puede cumplir con las demás restricciones')}}
function skDelete(){const S=SK.S;if(!SK.sp.size&&!SK.se.size)return skSay('Seleccioná algo para borrar');skSnap();const de=new Set(SK.se),dp=new Set(SK.sp);
 S.E.forEach((e,i)=>{if((e.p&&e.p.some(j=>dp.has(j)))||dp.has(e.c))de.add(i)});const map=new Map(),E=[];S.E.forEach((e,i)=>{if(!de.has(i)){map.set(i,E.length);E.push(e)}});
 S.K=S.K.filter(k=>(!k.e||k.e.every(i=>map.has(i)))&&(!k.p||k.p.every(i=>!dp.has(i))));S.K.forEach(k=>{if(k.e)k.e=k.e.map(i=>map.get(i))});S.E=E;SK.se.clear();skCompact();skSolveNow()}
function skClose(save){if(save){const o=SK.o,S=SK.S;if(SK.res&&!SK.res.ok)return skSay('Resolvé el conflicto antes de guardar (Deshacer)');mut(()=>{o.p.geo=JSON.stringify(S);o.p.prof='draw';o.p.cx=0;o.p.cy=0});log(`Sketch ${o.id}: ${S.E.length} elementos, ${S.K.length} restricciones`,1)}$('ske').classList.remove('on');$('skin').classList.remove('on');SK.o=null}
$('sket').addEventListener('click',e=>{const b=e.target.closest('[data-sk]');if(!b)return;const k=b.dataset.sk;
 if(['sel','line','rect','circle','arc'].includes(k))return skTool(k);
 if(k==='del')return skDelete();if(k==='cons'){if(!SK.se.size)return skSay('Elegí elementos para pasar a construcción (no forman perfil)');skSnap();for(const i of SK.se)SK.S.E[i].cons=!SK.S.E[i].cons;SK.se.clear();return skDraw()}
 if(k==='undo'){if(SK.hist.length){SK.S=JSON.parse(SK.hist.pop());SK.sp.clear();SK.se.clear();skSolveNow()}return}
 if(k==='fit')return skFit();if(k==='cancel')return skClose(false);if(k==='done')return skClose(true);skApply(k)});
skc.addEventListener('wheel',e=>{e.preventDefault();const r=skc.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top,[x,y]=s2w(X,Y),f=Math.exp(-e.deltaY*0.0015);SK.z*=f;SK.ox=X-x*SK.z;SK.oy=Y+y*SK.z;skDraw()},{passive:false});
skc.addEventListener('pointerdown',e=>{skc.setPointerCapture(e.pointerId);const r=skc.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top;SK.ptrs.set(e.pointerId,[X,Y]);
 if(SK.ptrs.size===2){const [a,b]=[...SK.ptrs.values()];SK.pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2],z:SK.z,ox:SK.ox,oy:SK.oy};SK.down=null;return}
 const lab=SK.labels.find(l=>Math.abs(l.X-X)<l.w/2&&Math.abs(l.Y-Y)<10);SK.down={X,Y,moved:false,pt:SK.tool==='sel'?skHitP(X,Y):-1,lab,ox:SK.ox,oy:SK.oy}});
skc.addEventListener('pointermove',e=>{const r=skc.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top;if(SK.ptrs.has(e.pointerId))SK.ptrs.set(e.pointerId,[X,Y]);
 if(SK.pinch&&SK.ptrs.size===2){const [a,b]=[...SK.ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],P=SK.pinch,f=d/P.d;SK.z=P.z*f;SK.ox=m[0]-(P.m[0]-P.ox)*f;SK.oy=m[1]-(P.m[1]-P.oy)*f;return skDraw()}
 SK.mouse=[X,Y];const h=skHitP(X,Y);SK.hov=h;const D=SK.down;
 if(D){if(Math.hypot(X-D.X,Y-D.Y)>4)D.moved=true;if(D.moved){if(D.pt>=0){if(!D.snap){skSnap();D.snap=1}const [x,y]=s2w(X,Y);const r2=C.skSolve(SK.S,{i:D.pt,x,y});SK.res=r2;$('skdof').textContent=r2.ok?(r2.dof===0?'Totalmente restringido':'Grados de libertad: '+r2.dof):'Restricciones en conflicto'}else if(SK.tool==='sel'||!SK.pend.length){SK.ox=D.ox+X-D.X;SK.oy=D.oy+Y-D.Y}}}skDraw()});
skc.addEventListener('pointerup',e=>{SK.ptrs.delete(e.pointerId);if(SK.pinch){if(SK.ptrs.size<2)SK.pinch=null;return}const D=SK.down;SK.down=null;if(!D)return;const r=skc.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top;
 if(D.moved){if(D.pt>=0){const fx=SK.S.K.some(k=>k.t==='fix'&&k.p.includes(D.pt));if(fx){SK.S=JSON.parse(SK.hist.pop())}skSolveNow()}return}
 const S=SK.S,t=SK.tool;
 if(D.lab){const k=S.K[D.lab.ki];if(D.lab.dim)return skAsk('Nuevo valor',k.v,v=>skSetDim(k,v));skSnap();S.K.splice(D.lab.ki,1);skSolveNow();return skSay('Restricción quitada (Deshacer para recuperarla)')}
 if(t==='sel'){const p=skHitP(X,Y);if(p>=0){SK.sp.has(p)?SK.sp.delete(p):SK.sp.add(p);return skDraw()}const el=skHitE(X,Y);if(el>=0){SK.se.has(el)?SK.se.delete(el):SK.se.add(el);return skDraw()}SK.sp.clear();SK.se.clear();return skDraw()}
 if(!SK.pend.length)skSnap();
 if(t==='line'){const p=skPt(X,Y);if(SK.pend.length){const a=SK.pend[SK.pend.length-1];if(a===p){SK.pend=[];skSolveNow();return skSay('Línea terminada')}S.E.push({t:'L',p:[a,p]});const A=S.P[a],B=S.P[p],dx=Math.abs(B[0]-A[0]),dy=Math.abs(B[1]-A[1]);if(dy<dx*0.04)S.K.push({t:'hor',e:[S.E.length-1]});else if(dx<dy*0.04)S.K.push({t:'ver',e:[S.E.length-1]});
   if(p===SK.pend[0]){SK.pend=[];skSolveNow();return skSay('Contorno cerrado')}SK.pend.push(p)}else SK.pend=[p];skSolveNow();return}
 if(t==='rect'){if(!SK.pend.length){SK.pend=[skPt(X,Y)];return skDraw()}const a=S.P[SK.pend[0]],[x,y]=s2w(X,Y),i0=SK.pend[0],b=S.P.length;S.P.push([x,a[1]],[x,y],[a[0],y]);const n=S.E.length;
  S.E.push({t:'L',p:[i0,b]},{t:'L',p:[b,b+1]},{t:'L',p:[b+1,b+2]},{t:'L',p:[b+2,i0]});S.K.push({t:'hor',e:[n]},{t:'hor',e:[n+2]},{t:'ver',e:[n+1]},{t:'ver',e:[n+3]});SK.pend=[];return skSolveNow()}
 if(t==='circle'){if(!SK.pend.length){SK.pend=[skPt(X,Y)];return skDraw()}const c=S.P[SK.pend[0]],[x,y]=s2w(X,Y);S.E.push({t:'C',c:SK.pend[0],r:Math.max(Math.hypot(x-c[0],y-c[1]),1e-3)});SK.pend=[];return skSolveNow()}
 if(t==='arc'){SK.pend.push(SK.pend.length===2?-1:skPt(X,Y));if(SK.pend.length<3)return skDraw();const c=S.P[SK.pend[0]],s0=S.P[SK.pend[1]],r0=Math.hypot(s0[0]-c[0],s0[1]-c[1]),[x,y]=s2w(X,Y),a=Math.atan2(y-c[1],x-c[0]);let ei=skHitP(X,Y);if(ei<0){S.P.push([c[0]+r0*Math.cos(a),c[1]+r0*Math.sin(a)]);ei=S.P.length-1}
  S.E.push({t:'A',c:SK.pend[0],p:[SK.pend[1],ei]});SK.pend=[];return skSolveNow()}});
document.addEventListener('keydown',e=>{if(!SK.o)return;if(e.target.closest('input'))return;e.stopImmediatePropagation();const k=e.key.toLowerCase();if(k==='escape'){if(SK.pend.length){SK.pend=[];skDraw()}else{SK.sp.clear();SK.se.clear();skTool('sel')}}else if(k==='delete'||k==='backspace')skDelete();else if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();$('sket').querySelector('[data-sk="undo"]').click()}else if(k==='l')skTool('line');else if(k==='r')skTool('rect');else if(k==='c')skTool('circle');else if(k==='h')skApply('hor');else if(k==='v')skApply('ver');else if(k==='d')skApply('dist')},true);

