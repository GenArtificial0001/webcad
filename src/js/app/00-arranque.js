{
const st=document.getElementById('st');
const say=(t)=>{st.textContent=t};
const VER='v40.1';const ERRS=[];let errSeen=new Set();
function reportErr(err,where){const msg=String(err&&err.message||err||'error'),k=where+msg;if(/ResizeObserver loop/i.test(msg))return;if(errSeen.has(k))return;errSeen.add(k);
 const line=`[${where}] ${msg}`+(err&&err.stack?'\n'+String(err.stack).split('\n').slice(0,3).join('\n'):'');ERRS.push(line);
 try{const l=document.getElementById('log');if(l){l.textContent+='Error '+line+'\n'}}catch{}
 const b=document.getElementById('errb');if(b){b.hidden=false;b.textContent=ERRS.length+(ERRS.length>1?' errores':' error')}}
window.addEventListener('error',e=>{if(e.message==='Script error.'&&!e.error)return;reportErr(e.error||e.message,'página')});
window.addEventListener('unhandledrejection',e=>reportErr(e.reason,'tarea'));
let THREE,OrbitControls;
try{THREE=await import('three');({OrbitControls}=await import('three/addons/controls/OrbitControls.js'))}catch(e){say('No se pudo cargar three.js: '+e.message)}
const C=window.Core,D2R=Math.PI/180,$=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(x,d=2)=>Number.isFinite(x)?(+x.toFixed(d)).toLocaleString('es-AR'):'—';

