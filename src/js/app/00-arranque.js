{
const st=document.getElementById('st');
const say=(t)=>{st.textContent=t};
const VER='v52';const ERRS=[];let errSeen=new Set();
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
// unidades de trabajo: el modelo siempre guarda milímetros; esto cambia cómo se muestran y cómo se interpreta lo que se escribe
const UF={mm:1,cm:10,m:1000,in:25.4},UNAME={mm:'Milímetros',cm:'Centímetros',m:'Metros',in:'Pulgadas'};let UNI={u:'mm',dec:0};
const toMM=(v,u)=>+v*UF[u||UNI.u];const fmtL=(mm,d)=>fmt(mm/UF[UNI.u],d??UNI.dec)+' '+UNI.u;

