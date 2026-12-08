// Regresión de layout en Chrome/Chromium real, sin red, CDN ni visor simulado.
const fs=require('fs'),os=require('os'),path=require('path'),{spawnSync}=require('child_process');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const source=read('src/js/app/20-menu.js'),css=read('src/css/base.css')+'\n'+read('src/css/cabecera-menu.css');
const prefix=source.slice(0,source.indexOf("$('tb').innerHTML"));
const markup=source.slice(source.indexOf('function menuMarkup('),source.indexOf('function openMenu('));
if(!prefix||!markup)throw new Error('No se encontró el generador real del menú');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const menus=new Function('esc',prefix+'\n'+markup+'\nreturn MENU.map(m=>({k:m.k,html:menuMarkup(m)}))')(esc);
const bin=[process.env.CHROME_BIN,'google-chrome','chromium','chromium-browser','google-chrome-stable'].filter(Boolean).find(p=>spawnSync(p,['--version'],{encoding:'utf8'}).status===0);
if(!bin)throw new Error('Instalá Chrome o Chromium, o definí CHROME_BIN: la prueba visual es obligatoria.');
const config=JSON.stringify({menus,css,widths:[320,760,820,1280],themes:['light','dark']}).replace(/</g,'\\u003c');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'webcad-menu-'));
try{
 const file=path.join(dir,'menu.html');
 fs.writeFileSync(file,'<!doctype html><meta charset="utf-8"><body><pre id="result">PENDING</pre><script>const config='+config+';('+function(){
  const errors=[],result=document.getElementById('result');let checks=0,pending=config.widths.length*config.themes.length;
  const assert=(yes,msg)=>{if(!yes)errors.push(msg)};
  for(const width of config.widths)for(const theme of config.themes){
   const frame=document.createElement('iframe');frame.style.cssText='display:block;border:0;width:'+width+'px;height:900px';
   frame.onload=()=>{try{
    const d=frame.contentDocument,w=frame.contentWindow,dd=d.getElementById('dd');
    if(!dd)throw Error('fixture sin menú');
    for(const menu of config.menus){
     dd.innerHTML=menu.html;
     for(const b of dd.querySelectorAll('button[role=menuitem]')){
      const label=b.querySelector('.ml'),desc=b.querySelector('.md'),icon=b.querySelector('svg'),key=b.querySelector('kbd'),copy=b.querySelector('.mcopy');
      const tag=width+'/'+theme+'/'+menu.k+'/'+b.dataset.a;checks++;
      assert(!!copy&&copy.contains(label)&&copy.contains(desc),tag+' contenedor de texto');
      if(!copy||!label||!desc||!icon)continue;
      const l=label.getBoundingClientRect(),de=desc.getBoundingClientRect(),i=icon.getBoundingClientRect(),c=copy.getBoundingClientRect(),br=b.getBoundingClientRect();
      assert(i.right<=c.left+1,tag+' icono sobre texto');
      if(desc.textContent.trim())assert(l.bottom<=de.top+1,tag+' título sobre descripción');
      if(key)assert(c.right<=key.getBoundingClientRect().left+1,tag+' atajo sobre texto');
      assert(c.left>=br.left-1&&c.right<=br.right+1,tag+' texto fuera del botón');
      assert(b.scrollWidth<=b.clientWidth+1,tag+' desbordamiento horizontal');
      assert(w.getComputedStyle(b).display==='grid',tag+' grilla faltante');
     }
    }
   }catch(e){errors.push(String(e))}finally{if(--pending===0)result.textContent=errors.length?'FAIL '+errors.join(' | '):'PASS '+checks+' items'}};
   frame.srcdoc='<!doctype html><html data-theme="'+theme+'"><meta charset="utf-8"><style>'+config.css+'</style><body><div class="tb"><div class="dd on" id="dd" role="menu"></div></div></body></html>';
   document.body.append(frame);
  }
 }.toString()+')();</script></body>');
 const r=spawnSync(bin,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-first-run','--user-data-dir='+path.join(dir,'profile'),'--virtual-time-budget=6000','--dump-dom','file://'+file],{encoding:'utf8',timeout:45000,maxBuffer:8*1024*1024});
 const match=r.stdout?.match(/<pre id="result">([^<]+)<\/pre>/);
 if(r.status!==0||!match||!match[1].startsWith('PASS '))throw new Error('Menú: '+(match?.[1]||r.error||r.stderr?.slice(-1000)||'sin resultado'));
 console.log('Menú Chromium: '+match[1]);
}finally{fs.rmSync(dir,{recursive:true,force:true})}
