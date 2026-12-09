/* ======= Acerca de WebCAD™ (Futur@) =======
   Marca, versión, créditos y licencias del software libre que usa WebCAD, y avisos de marcas de terceros.
   ™ y no ®: la marca todavía no figura registrada (el ® solo puede usarse con el registro otorgado por el INPI). */
const BRAND={producto:'WebCAD',empresa:'Futur@',anio:new Date().getFullYear()};
const LICENCIAS=[
 ['three.js','r170','MIT','motor 3D, lectores y exportadores de modelos','https://threejs.org'],
 ['LibreDWG (proyecto GNU, Free Software Foundation)','—','GPL-3.0 o posterior','biblioteca que lee los planos DWG','https://www.gnu.org/software/libredwg/'],
 ['libredwg-web (MLight Lee)','0.9.0','GPL-3.0','LibreDWG compilado para el navegador; se descarga aparte la primera vez que abrís un DWG','https://github.com/mlightcad/libredwg-web'],
 ['OpenCASCADE · occt-import-js','0.0.23','LGPL-2.1','lectura de STEP, IGES y BREP','https://github.com/kovacsv/occt-import-js'],
 ['fflate','—','MIT','archivos ZIP, 3MF, KMZ y planos livianos','https://github.com/101arrowz/fflate'],
 ['rhino3dm (McNeel)','—','MIT','archivos de Rhino (.3dm)','https://github.com/mcneel/rhino3dm'],
 ['Draco, Basis Universal','—','Apache-2.0','modelos glTF comprimidos','https://github.com/google/draco'],
 ['meshoptimizer','—','MIT','modelos glTF comprimidos','https://github.com/zeux/meshoptimizer']];
function aboutHTML(){const d=App._dwg?App._dwg.estado():{};
 return `<div style="display:flex;gap:12px;align-items:center;margin-bottom:6px"><div aria-hidden="true" style="width:46px;height:46px;border-radius:12px;background:linear-gradient(135deg,#1d4ed8,#7c3aed);display:grid;place-items:center;color:#fff;font:700 20px Inter,sans-serif">W</div>
  <div><h2 style="margin:0">${BRAND.producto}<sup style="font-size:.5em">™</sup></h2><div>de <b>${esc(BRAND.empresa)}</b> · versión ${esc(VER)}</div></div></div>
  <p>CAD paramétrico en el navegador, con arquitectura base modificada de FreeCAD, con mejoras: dibujo 2D y BIM, modelado 3D, planos DWG y DXF, modelos de otros programas y asistente de IA. Funciona en la PC y en el celular, sin instalar nada.</p>
  <p>© ${BRAND.anio} ${esc(BRAND.empresa)}. ${BRAND.producto}™ y ${esc(BRAND.empresa)} son marcas de ${esc(BRAND.empresa)}.</p>
  <h3 style="margin:14px 0 6px">Software libre que usa ${BRAND.producto}</h3>
  <div style="max-height:34vh;overflow:auto"><ul style="margin:0;padding-left:18px">${LICENCIAS.map(([n,v,l,u,url])=>`<li><b>${esc(n)}</b>${v!=='—'?' '+esc(v):''} · ${esc(l)} · ${esc(u)} · <a href="${url}" target="_blank" rel="noopener">${esc(url.replace(/^https:\/\//,''))}</a></li>`).join('')}</ul></div>
  <p style="margin-top:10px"><b>FreeCAD:</b> ${BRAND.producto} usa una <b>arquitectura base modificada de FreeCAD, con mejoras</b> (LGPL-2.0 o posterior, <a href="https://www.freecad.org" target="_blank" rel="noopener">freecad.org</a>): toma como base su organización del modelo (documento, Sketch, Pad, Pocket, Revolution y demás objetos paramétricos), la adapta al navegador y la amplía con mejoras propias (imán y pinzamientos, Empujar / Tirar, asistente de IA, planos livianos para el celular, importación y exportación a decenas de formatos). Está escrito desde cero en JavaScript, no incluye código de FreeCAD y no está afiliado al proyecto FreeCAD.</p>
  <p style="font-size:12px;opacity:.8;margin-top:10px">DWG es el formato nativo de AutoCAD y una marca de Autodesk, Inc. SketchUp es marca de Trimble Inc., SolidWorks de Dassault Systèmes, Rhino de Robert McNeel &amp; Associates y Blender de la Blender Foundation. ${BRAND.producto} no está afiliado a esas empresas.</p>
  <p style="font-size:12px;opacity:.8">Conversor DWG: ${d.cached||d.fromCache?'guardado en este navegador':d.once?'cargado en esta sesión':'todavía no descargado'} · ${isPhone()?'celular':'computadora'}</p>`}
function aboutDialog(){modal(aboutHTML(),[['Cerrar']])}
{const v=$('ver');if(v){v.style.cursor='pointer';v.title='Acerca de WebCAD';v.setAttribute('role','button');v.tabIndex=0;v.addEventListener('click',aboutDialog);v.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();aboutDialog()}})}}
App.acercaDe=()=>aboutHTML();
