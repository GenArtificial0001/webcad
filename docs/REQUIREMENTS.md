# Requerimientos de WebCAD

Documento vivo. Los identificadores son estables; los requisitos se agregan, no se pisan. Estado y evidencia de cada entrega: [PROGRESS.md](PROGRESS.md). Historial: [CHANGELOG.md](CHANGELOG.md).

| ID | Requisito / criterio de aceptación | Evidencia esperada |
|---|---|---|
| CAD-001 | CAD web paramétrico: objetos, propiedades, dependencias, edición y recálculo. | tests/core.test.cjs, tests/smoke.test.cjs |
| CAD-002 | Dibujo 2D, BIM industrial, ejes, muros, aberturas, equipos, cotas, capas, dibujo con mouse y transformación. | Smoke de planta, dibujo, selección y transformación |
| CAD-003 | Primitivas, sketch, restricciones, extrusión, corte, revolución, loft, booleanas, matrices, simetría, materiales. | Core y smoke |
| CAD-004 | Importar DXF/DWG, STEP/IGES/BREP y modelos 3D v34 (GLB/glTF, FBX, OBJ, DAE/KMZ, 3DS, 3MF, AMF, PLY, VRML, USDZ, 3DM, ZIP), exportar STL, DXF, SVG, GLB. | Core/smoke; fixtures por formato donde existan |
| CAD-005 | Guardar/abrir proyectos anteriores, undo/redo, selección, capas y comandos sin pérdida de datos. | Smoke y pruebas de compatibilidad |
| AI-001 | Importar respuestas externas con Markdown, entidades de sangría y doble escape; conservar JSON válido, rechazar ambigüedad. | Smoke de foto a 3D y regresiones de parser |
| AI-002 | Contrato JSON versionado, generado de tipos/propiedades del motor; validación estructural y referencias. Versiones anteriores siguen aceptadas. | Smoke de contratos v1/v2 |
| AI-003 | Distinguir dominio (mecánico, arquitectónico, industrial, orgánico, producto, eléctrico, ensamblaje, escena, dibujo técnico, general), representación 2D/3D/mixta y origen. No usar planta como dominio universal. | Smoke de todas las categorías y representación |
| AI-004 | Reconstrucción editable desde foto/texto, zonas, materiales, anatomía y revisión de proporciones. | Smoke de foto, mano, escena; comparación visual real pendiente |
| AI-005 | Informe geométrico de dimensiones, piezas, errores y candidatos de solapamiento AABB; no confundirlos con colisiones exactas. | Smoke de inspección y dimensiones |
| AI-006 | Motor generativo que interprete, construya, evalúe y perfeccione; extender modelos semánticos y autocorrección sin depender de una sola IA. | Parcial: demo y evaluación; métricas visuales y generalización pendientes |
| CAD-006 | Exportar en 3D con colores a STEP (SolidWorks, Fusion, FreeCAD), GLB, FBX, OBJ+MTL, DAE y KMZ (SketchUp), 3DS, Rhino 3DM, USDZ, 3MF, STL, AMF, PLY y VRML, en la unidad y el eje que espera cada programa; los modelos importados se exportan parte por parte con sus colores. Sin IGES (se recomienda STEP). | tests/core.test.cjs (estructura de cada escritor), smoke (diálogo y cada formato sin errores); ida y vuelta con lectores reales de three.js r170 y rhino3dm |
| CAD-007 | Edición de líneas como AutoCAD: imán de extremos al mover/copiar (arrastre, Mover, Copiar, Pegar) con estiramiento si falta poco; barra Unir / Solidificar al soltar; Unir (J) en una polilínea, cerrada si corresponde, conservando las referencias; Solidificar contorno cerrado en placa con espesor; pinzamientos en vértices para alargar o acortar con medida en vivo, referencias y orto; deshacer en un paso. | tests/core.test.cjs (joinChains), smoke (unir, deshacer, solidificar, pinzamientos), tests/navegador-iman.test.mjs (Chrome real con mouse) |
| CAD-008 | Empujar / Tirar (Q): cambiar medidas de sólidos con el mouse desde sus caras (Cubo, Equipo, Cilindro, Cono, Esfera, Elipsoide, Volumen, Pad, Muro), con medida en vivo, valor escrito y Enter, cancelar con Esc, deshacer en un paso; tirar desde un contorno cerrado crea un Volumen; respetar fórmulas y bloqueos. Pad sin Sketch sobre un sólido no debe usar otro Sketch. | tests/core.test.cjs (C.ppPlan, rotación contra three.js), smoke (App.empujar, Pad, modo), tests/navegador-empujar.test.mjs (Chrome real con mouse y teclado) |
| CAD-009 | Planos DWG/DXF pesados en el celular: no cerrar la página; estimar la memoria antes de convertir y avisar con el camino alternativo; exportar desde la PC un plano liviano (.wcplano) que conserve capas, textos y todas las piezas, con el trazo simplificado solo lo necesario, y abrirlo en el celular. | tests/core.test.cjs (geomThin, packGeom/unpackGeom, openCostMB), smoke (aviso, abrir y exportar), tests/navegador-celular.test.mjs (Chrome como iPhone; también corrido con el DWG real de 50,7 MB y su .wcplano) |
| DOC-002 | Marca y créditos: mostrar «WebCAD™ de Futur@» (™ hasta tener registro del INPI; nunca ® sin registro), un «Acerca de» con versión, licencias y enlaces del software libre usado (LibreDWG/GNU, libredwg-web, three.js, OpenCASCADE, fflate, rhino3dm, Draco, meshoptimizer), y FreeCAD como «arquitectura base modificada de FreeCAD, con mejoras» sin afirmar que se copia su código. | smoke («acerca de»: textos obligatorios y sin ®), tests/navegador-celular.test.mjs (tocar la versión abre «Acerca de») |
| CAD-010 | Mover, copiar y pegar en altura (Z) además de en planta: tecla Z y botón «Eje Z» durante el comando, Z durante el arrastre, altura escrita, @dx,dy,dz y Re Pág / Av Pág; deshacer en un paso; todos los tipos con altura (pz o z) la cambian. | smoke («mover en Z»), tests/navegador-mover-z.test.mjs (Chrome real con mouse y teclado) |
| UI-001 | Menús legibles sin solapamientos, sin cortar títulos/descripciones o atajos, escritorio/móvil, tema claro/oscuro. | tests/menu-layout.test.cjs (Chromium) |
| UI-002 | Renombrar categoría visible Planta a Dibujo y BIM, mantener ID y comandos existentes. | Smoke de menú planta y prueba visual |
| QA-001 | Ejecutar todas las pruebas anteriores y nuevas, dist reproducible, CI aprobado en rama/PR, comprobar main tras fusionar. | GitHub Actions, npm test y npm run check |
| DOC-001 | Changelog, requerimientos y progreso actualizados; toda IA puede retomar trabajo parcial o fallido sin borrar avances. | Archivos de documentación y AGENTS.md |

## Reglas de cambio
- Criterio de terminado: código integrado, pruebas asociadas aprobadas y evidencia disponible; declarar explícitamente cobertura parcial.
- Para agregar requisitos: asignar ID, describir criterio verificable y prueba prevista; no modificar el sentido de otro ID sin aprobación del usuario.
- Registrar incompatibilidades y decisiones en PROGRESS; no inventar resultados ni sustituir pruebas existentes.

## Rendimiento y estabilidad
- PERF-001 (alta prioridad): importar el fixture completo del frasco (68 comandos, resolución original) sin congelar la interfaz ni perder detalle, tanto en escritorio como móvil; matriz con geometría separada no debe llamar BSP innecesariamente; límite/cancelación deben preservar documento y JSON; registrar tiempos por operación, CPU, memoria y pruebas anteriores completas. Estado v39: fixture completo aprobado en Chromium escritorio y móvil emulado; prueba en dispositivos físicos pendiente.

- PERF-002: cálculo asíncrono de modelos IA nuevos autónomos, progreso real por pieza, cancelación, límite de tiempo, no modificar documento ante fallos, detectar cambios concurrentes y conservar propiedades editables. Prueba en navegador real. Estado v39: implementado y aprobado en navegador real Chromium; recálculo general aún síncrono.

- PERF-003: matrices compactas sólo de unión disjunta certificada, conservar cantidad, resolución, posiciones, límites, volumen y área, sin materializar copias; representación GPU por instancias, propiedades editables, guardas de operaciones que requieren expansión. No usar aproximaciones cuando existe contacto/intersección. Probar fixture completo y regresiones, incluida malla abierta/contacto. Estado v39: prueba exacta y fixture completo aprobados; GLB completo y expansión de exportaciones planas pesadas pendientes.

- PERF-004: las esferas y elipsoides paramétricos deben tener costura y polos cerrados exactamente para certificación de matrices compactas; conservar resolución, volumen y controles de separación; fixture de suculenta original (88 comandos, 10 matrices, 334 copias), regresión de núcleo y navegador real. No confundir importación correcta con fidelidad de las rotaciones generadas por IA.
