# Progreso y traspaso entre IAs

## Cómo retomar
1. Leer AGENTS.md, REQUIREMENTS.md, CHANGELOG.md y este archivo. Verificar la rama main, PR abiertos y últimos commits/CI en GitHub; no asumir que un informe antiguo es actual.
2. Identificar el requisito, reproducir el defecto y revisar los archivos afectados. Trabajar en una rama propia desde main.
3. Mantener pruebas previas; agregar regresiones, correr npm test y npm run check. Registrar fallas exactas, no borrar evidencia.
4. Fusionar únicamente con CI completo aprobado y base sin cambios. Verificar main y actualizar estado. Si queda incompleto, anotar rama, último commit, bloqueo y próximo paso.

## Entrega v35 — 2026-12-08
Base: v34 más PR #3 (fd08afb2d6d9bb1f37f2235d8f50bbc7f3c77b6b).
Rama de implementación: chatgpt/v35-layout-contract-handoff. La evidencia final de integración y CI se obtiene desde GitHub (PR y SHA exactos); este registro no presume un merge ni una corrida todavía no realizada.

| ID | Estado al preparar la entrega | Implementación / siguiente paso |
|---|---|---|
| AI-001/002 | Implementado en base; regresiones existentes | src/js/app/17-asistente-ia.js; preservar parsing, v1 y proyectos antiguos. |
| AI-003 | Implementado; regresiones aprobadas en PR #4 | Contrato v2, clasificación y selección de vista; smoke de 10 dominios, legacy y datos inválidos. |
| UI-001/002 | Implementado; prueba Chromium aprobada en PR #4 | src/css/cabecera-menu.css y 20-menu.js; comprobar cajas reales en Chromium en 4 anchos × 2 temas. |
| DOC-001 | Documentado en rama | REQUIREMENTS, PROGRESS, CHANGELOG, AGENTS y README. |
| QA-001 | Suite completa aprobada en revisión de implementación; verificar última revisión y main | No fusionar hasta npm run check y npm test completos; verificar main. |
| AI-004 | Parcial | Caso persona con buzo fluorescente: falta render real del JSON completo y comparación contra foto. Pedir/usar JSON original cuando esté disponible. |
| AI-005 | Parcial | AABB solamente, no colisiones exactas. Definir narrow phase y tolerancias sin confundir uniones intencionales con fallas. |
| AI-006 | Parcial | Vaca/árbol/terreno/sombra y refinamiento existentes; extender categorías con estrategias específicas y evaluación objetiva, sin reemplazar primitivas. |

## Errores y limitaciones conocidos
- Copiado externo: entidades HTML de espacios, barras de fin de línea y doble escape. La base contiene reparación conservadora y pruebas; no aceptar correcciones ambiguas.
- Menú: el posicionamiento automático de una grilla de tres columnas sin atajo ubicaba descripción al lado del título, ocasionando superposición. v35 usa un contenedor de texto y áreas explícitas.
- El visor usa mallas poligonales. AABB es una aproximación, no certificación de colisiones/precisión.
- La representación y categoría v2 organizan el pedido y vista; no implican que existan motores especializados nuevos para cada dominio.
- La prueba Chromium cubre el menú con su HTML/CSS real aislado; no valida el render WebGL completo. Mantener esta distinción.
- El acceso Git local puede fallar por DNS. El conector de GitHub permite leer/editar por SHA y GitHub Actions ejecuta el conjunto completo.

## Formato obligatorio para próximas sesiones
Fecha / IA / requisito ID / versión objetivo / rama / PR / commit / archivos modificados / estado (pendiente, en progreso, bloqueado, implementado, verificado) / comandos de prueba y resultados o enlace CI / error reproducible / siguiente acción concreta / decisiones. Añadir una entrada sin borrar la anterior.

## Evidencia de la implementación v35
- Pull request: [#4](https://github.com/GenArtificial0001/webcad/pull/4).
- Commit de implementación: `6144704a13a2eb888416525432611ac509da0370`.
- [CI del PR](https://github.com/GenArtificial0001/webcad/actions/runs/48094573582): concluido con éxito; dist sincronizado, 99 pruebas del núcleo sin fallas, 69 acciones de interfaz en cada una de las tres configuraciones, Chromium PASS 552 ítems, TODO OK.
- La siguiente revisión añade este registro de evidencia sin alterar código. Verificar su CI, estado de fusión y ejecución posterior en main desde el PR; no reimplementar la entrega si ya está integrada.

## Entrega v36 — 2026-12-08 / Claude (Opus 5.5)
Requisitos: CAD-006 (nuevo) y CAD-004 (importación v34, sin cambios de sentido). Versión objetivo: v36. Base: main `545df78` (v35 de ChatGPT, PR #4). Rama: `claude/v36-exportar-3d`.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| CAD-006 | Implementado; verificado ida y vuelta | `src/js/core/04-exportadores-3d.js` (STEP AP214 facetado con colores, FBX binario 7.4, OBJ+MTL, DAE, KMZ, 3DS, 3MF, AMF, PLY, VRML) y `src/js/app/24-modelos-3d.js` (diálogo Archivo → Exportar → Otros formatos 3D, USDZ con USDZExporter, Rhino con rhino3dm). |
| CAD-004 | Sin cambios | Importación v34 intacta; 9 de 9 archivos de ejemplo de three.js se siguen abriendo. |

Pruebas: `npm test` (núcleo con 11 pruebas nuevas de exportadores, interfaz en las tres configuraciones, menú en Chromium) y `npm run check`. Fuera del repositorio, con three.js r170 de GitHub y rhino3dm, se exportaron dos piezas (bloque con agujero rojo y cilindro azul translúcido) y se volvieron a leer: OBJ+MTL, PLY, FBX, 3DS, VRML y USDZ conservan el volumen exacto (262.630 mm³) y la caja; los colores llegan en OBJ, FBX, 3DS, VRML y PLY; Rhino conserva nombres, colores y milímetros. DAE, KMZ, AMF y 3MF se validaron como XML bien formado con conteos correctos.

Limitaciones: STEP no se abrió en SolidWorks ni con OpenCASCADE (sin acceso desde el entorno): se validó su estructura (todas las referencias definidas, paréntesis balanceados, solo ASCII). DAE, KMZ, 3MF y AMF no se releyeron con un lector real (Node no trae DOMParser). Las texturas solo salen en GLB; el resto lleva colores.

Siguiente acción: probar el STEP exportado en SolidWorks o FreeCAD y un .dae en SketchUp con archivos del usuario.

## Entrega v37 — 2026-12-08 / Claude (Opus 5.5)
Requisito: CAD-007 (nuevo, pedido del usuario con captura: al mover una línea que sugiera unir sus extremos con los de la figura; Unir para dejar una sola y Solidificar para hacer una placa; alargar líneas con el mouse desde un extremo). Versión objetivo: v37. Base: main `8edc622` (v36). Rama: `claude/v37-iman-unir-pinzamientos`.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| CAD-007 | Implementado; verificado en Chrome real | `src/js/app/25-unir-lineas.js` (nuevo), `C.joinChains` en `src/js/core/03-sketcher-cam-zip.js`, imán integrado en `22-transformar.js` (arrastre y Mover/Copiar/Pegar), comandos `joinl`/`solidify` y menú Dibujo y BIM. `25-inicio.js` pasa a `26-inicio.js`. |

Decisiones (el usuario no respondió dos preguntas; se tomó lo más razonable):
- Estirar: sí, cuando se mueve una sola línea abierta y a su otra punta le falta poco (dentro de 1,6 veces el radio del imán en pantalla); se informa cuánto se estiró.
- Cuándo: arrastre, Mover (D), Copiar (C) y Pegar. Las flechas no usan imán (son para ajustes precisos). Sólidos 3D no se pegan (solo líneas).
- Agarrar una línea seleccionada justo en un vértice edita ese vértice (pinzamiento); agarrarla por otro punto la mueve.

Pruebas: `npm test` (núcleo con 8 pruebas nuevas de Unir, interfaz en las tres configuraciones con un bloque nuevo de unir/deshacer/solidificar/pinzamientos, menú Chromium) y `npm run check`. `tests/navegador-iman.test.mjs` en Chrome headless con mouse simulado por DevTools: 11 de 11 (imán visible al arrastrar, posición exacta al soltar, barra Unir/Solidificar, Unir deja una línea cerrada, 4 pinzamientos, pinzamiento alarga la línea con medida en vivo, Solidificar crea la placa de 15 mm, estiramiento de 20 mm, sin errores en consola). Se agregó como paso de CI (usa three.js de jsdelivr; localmente acepta THREE_DIR).

Limitaciones: el pinzamiento no acepta medida por teclado (se corrige en Propiedades); los vértices de Muro con puntos propios y de Zona no tienen pinzamientos todavía.

Siguiente acción: medida exacta por teclado durante el pinzamiento y pinzamientos para Muro y Zona si el usuario los pide.

## Entrega v38 — 2026-12-08 / Claude (Opus 5.5)
Requisito: CAD-008 (nuevo; pedido del usuario: en una pieza sólida eligió Modelado 3D → Pad para subir su altura con el mouse y solo quedó el cursor de mover; pidió atajos y una forma de diseñar con el mouse). Versión objetivo: v38. Base: main `e7a4390` (v37). Rama: `claude/v38-empujar-tirar`.

Causa del defecto: Pad exige un Sketch; sin uno seleccionado tomaba el último Sketch del modelo (`last('sketch')`), así que sobre un Volumen no cambiaba su altura. Ahora, con un sólido o una línea seleccionados y sin Sketch, Pad entra a Empujar / Tirar y lo explica.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| CAD-008 | Implementado; verificado en Chrome real | `src/js/app/26-empujar-tirar.js` (nuevo), `C.ppPlan` y `C.rotZYX` en `src/js/core/03-sketcher-cam-zip.js` (rotación idéntica a three.js: diferencia 9e-16 en 200 casos), `PP` en `03-visor.js`, guardas en `22-transformar.js` y `25-unir-lineas.js`, comandos `pushpull` y `pad`, botón `bPP`, grupo «Editar con el mouse». `26-inicio.js` pasa a `27-inicio.js`. |

Pruebas: `npm test` (núcleo 132/132 con 14 nuevas de Empujar / Tirar; interfaz en las tres configuraciones con un bloque nuevo; menú Chromium PASS 600) y `npm run check`. `tests/navegador-empujar.test.mjs` en Chrome: 9/9 (Q activa, cara iluminada, arrastre sube el alto con cartel en vivo, clic + 1500 + Enter fija el largo, deshacer en un paso, tirar un contorno crea un Volumen, Esc sale, sin errores). `tests/navegador-iman.test.mjs` sigue 11/11. Ambas se corren en CI.

Hallazgo del arnés (sin cambiar pruebas previas): en `smoke.test.cjs` el clic simulado `tb(k)` también responde al selector `[data-cat]`, así que el bucle «acción k» abre/cierra el menú y no llega a ejecutar `act(k)`. Las pruebas nuevas usan `App.accion(k)`. Corregir el bucle sería cambiar una prueba existente: queda para decisión del usuario.

Limitaciones: caras de sólidos sin medida directa (booleanas, orgánicos, mallas, modelos importados, revoluciones) avisan y sugieren Escalar o Propiedades. Las caras laterales de un Muro no cambian su espesor.

Siguiente acción: atajos para crear piezas básicas si el usuario los pide; ajuste de la medida a referencias de otras caras (inferencias de SketchUp).

## Incidente PERF-001 — 2026-12-08, v38
- Base exacta: 1c5f77cde9c9c355722f77fa20c55489e0137a50. Rama de trabajo: chatgpt/diagnostico-frasco-rendimiento. Reporte: congelamiento en PC y teléfono al importar el frasco de aceite de coco (JSON de 68 comandos). Fixture completo: tests/fixtures/frasco-entrenuts.json.
- Diagnóstico aislado con el núcleo real de v38 e instrumentación temporal del BSP (límite 2500 ms por matriz): cristales A 30.360 polígonos fuente, 1/18 copias, 3.448.832 divisiones; B 23.848 polígonos, 2/13 copias, 3.256.320 divisiones; estrías 66 polígonos, 46/96 copias, 1.540.096 divisiones. Tiempos de generación orgánica en entorno diagnóstico 4.597 y 3.812 ms. No son mediciones del equipo del usuario.
- AABB por componente: A 108 componentes/cajas, 40 pares de cajas solapadas; B 65 componentes sin pares solapados; estrías 96 cajas sin pares solapados. A/B multiplican los polígonos fuente a 546.480/310.024 antes de CSG; no se midió la memoria del dispositivo.
- Corrección parcial en rama: repeatUnion preserva CSG cuando las cajas se tocan y evita BSP entre grupos disjuntos. Presupuesto explícito de matriz (250.000 polígonos, 8 millones de divisiones o 5 s de BSP); preflight heurístico de matrices orgánicas (400.000 unidades de trabajo) antes de cambiar el documento. El JSON exacto se rechaza de forma controlada, no se importa todavía a calidad original. No reduce detalle ni omite piezas silenciosamente. Los límites pueden rechazar matrices que antes terminaban; no son garantías universales de rendimiento.
- Pruebas agregadas: 96 estrías, volumen, contacto, solapamiento, límite y fixture exacto sin mutación. Pendiente CI completo y revisión del merge. Siguiente paso: worker cancelable, reutilización de geometría/instancias con semántica explícita de unión, presupuesto adaptativo, importación transaccional y render real del fixture sin bloqueo ni reducción de calidad. No declarar PERF-001 resuelto hasta completar ese criterio.

- Benchmark reproducible añadido: `node tests/performance-frasco.test.cjs` (incluido en `npm test`), registra por matriz tiempo de CPU, pared y RSS de Node con proceso aislado y límite externo. El resultado de CI es la evidencia; el renderer WebGL completo sigue pendiente.

## PERF-002 — etapa de procesamiento cancelable (en desarrollo)
- Base de esta etapa: fdb677ddcfd4dff41956ea4d80f29d6777578918; PR #8. La revisión anterior aprobó CI push 48120916404 y PR 48120929491: 137/137 núcleo, 3 configuraciones de interfaz, 600 ítems de menú, 11/11 imán y 9/9 empujar. Benchmark de CI: A y B exceden 5 millones de divisiones BSP; estrías 96/96 en 9 ms. El RSS de Node del benchmark incluye la operación anterior, no es una medición aislada del motor optimizado ni del móvil.
- Se incorpora Worker de módulo para modelos IA autónomos compatibles, usando las mismas fuentes Core/TYPES y versión de three.js del importmap; barra de progreso por pieza, cancelación real con terminate, tiempo máximo de 90 s, borrador transaccional, rechazo de cambios concurrentes y reutilización de geometría calculada si propiedades y referencias no cambiaron. No se modifica el documento antes de validar resultado; no se cambia resolución. No se aplica a ediciones, fórmulas, modelos BIM mixtos no compatibles ni recálculo general. Los métodos síncronos previos se conservan; la interfaz De foto a 3D usa la vía asíncrona. El procesamiento de evaluación automática de IA y render de mallas sigue en hilo principal; la transferencia de polígonos usa clone estructurado. Presupuesto total de 250.000 polígonos en Worker y protección previa PERF-001 siguen vigentes. No permite todavía importar el frasco completo.
- Prueba nueva en Chromium real: tests/navegador-worker.test.mjs (progreso, eventos de interfaz, geometría editable, transacción, cancelación, errores, fixture protegido, cambio concurrente); CI pendiente. Siguiente acción: semántica explícita de copias decorativas versus unión exacta, instancias y transferencia compacta, evaluación/edición asíncronas, render progresivo y prueba del fixture original en dispositivos reales. No fusionar como solución definitiva hasta verificar PERF-001.

### Evidencia de PERF-002 (revisión 062015c347d7934d564f872d55eee7faef2b294a)
- CI push [48154386535](https://github.com/GenArtificial0001/webcad/actions/runs/48154386535) y PR [48154395846](https://github.com/GenArtificial0001/webcad/actions/runs/48154395846): ambos completados con éxito. Suite completa anterior + 11/11 pruebas nuevas del Worker en Chromium, incluyendo conservación del documento al cancelar/fallar, progreso, eventos de interfaz durante cálculo y rechazo de cambios concurrentes. El fixture original se comprueba como rechazo seguro, no como importación exitosa.
- Revisión siguiente amplía pruebas al flujo real Pegar respuesta → Revisar → Crear en 3D → Cancelar, edición/undo; diferencia JSON inválido de presupuesto excedido, y cierra una carrera de cancelación inicial. Falta validar CI de esta revisión exacta. Acceso local a npm/registro bloqueado por DNS en entorno de trabajo; CI de GitHub sí disponible. Próxima etapa técnica: evaluar motor de booleanas de mallas optimizado (p. ej. Manifold WASM) con el fixture, preservar unión y resolución; no instalar dependencia productiva ni alterar semántica hasta probar.

## PERF-003 — matrices compactas de unión exacta (en rama, pendiente CI)
- Experimento aislado con Manifold WASM 3.5.5: rama chatgpt/perf-manifold-spike, ejecución 48155586533. A completó 18 copias, 546.480 triángulos, volumen igual a suma; B falló por acceso fuera de memoria. No incorporar esta dependencia. Prueba propia posterior: las 40 parejas de cajas solapadas del grupo A tienen plano separador estricto (proyección de TODOS sus vértices); B no tiene cajas solapadas. Ambas mallas tienen aristas cerradas orientadas. Se puede representar la unión disjunta de manera exacta, sin simplificar ni aproximar intersecciones.
- Se agrega Core.repeatCompact con prueba de topología, volumen positivo, transformaciones rígidas y separación estricta de todos los componentes. Conserva una malla fuente más matrices; suma área y volumen sólo tras certificación. Core.repeatUnion tradicional y límites se conservan. Propiedad editable compacto en Array/Polar, persistente. No tocar el JSON original: la nueva opción explícita en el diálogo habilita compacto sólo en matrices pesadas y usa Worker transaccional. Rechaza si hay contacto o posible intersección sin una unión CSG verdadera. Guardas de expansión y exportación plana pesada; opción GLB utiliza instancias y guarda proyecto paramétrico. Medición de vértices considera transformación de instancia. No se ha validado aún GLB del frasco ni carga/edición asíncrona general; no afirmar compatibilidad de todos los formatos para matrices enormes. Prueba exacta del frasco en navegador aún pendiente de CI.

- Núcleo probado con datos reales: A 546.480 caras lógicas/30.360 almacenadas, 6 componentes fuente ×18, 40 planos separadores, distancia mínima certificada 0,039865 mm, volumen 1.322,649874 mm³; B 310.024/23.848, 5×13, sin cajas solapadas, distancia mínima 0,268027 mm, volumen 843,426342 mm³. Ensayo local del núcleo con Worker no equivale a render completo. Se agrega prueba real del fixture por botones, propiedades, edición/deshacer y viewport móvil emulado; no es dispositivo físico.

## Entrega v39 — candidato de integración
- Base v38: 1c5f77cde9c9c355722f77fa20c55489e0137a50. PR #8, rama chatgpt/diagnostico-frasco-rendimiento. Revisión funcional 97cce3f404710fc4aa8d36a47bd1b0f02fa33bce: CI push 48157352683 y PR 48157368941 aprobados. Esta revisión de versión/documentación requiere nueva CI completa antes del merge.
- Núcleo 145/145, menú Chromium 600/600, imán/unir/pinzamientos 11/11, empujar/tirar 9/9, Worker 18/18, frasco 17/17; npm run check y arnés aprobados. El JSON original creó 68 objetos, cero errores geométricos, dimensiones 72×72×136 mm, 96 estrías y 9 orgánicos con esqueleto y resolución originales. CI PR: escritorio 5146 ms, móvil emulado 5535 ms (390×844, CPU 2×); 211 ticks de interfaz, intervalo máximo 964 ms incluyendo transferencia/render. No son tiempos garantizados ni prueba de móvil físico. Edición de matriz 13→12→13 y undo completo aprobados.
- PERF-001/002/003: aceptación automatizada del fixture y protección/cancelación aprobadas. No se fusionan sólidos que puedan tocarse o intersectarse mediante el modo compacto. Se conserva CSG tradicional y sus límites. El JSON de entrada se conserva; el modo compacto agrega una propiedad de representación editable al proyecto generado.
- Pendientes: prueba en PC y celular físicos del usuario, latencia de transferencia/render y recálculo/carga general, exportación GLB del frasco completo y expansión por etapas para STL y otros formatos planos pesados. Guardas explícitas evitan exportar archivos incompletos. Experimento WASM falló en matriz B; no es dependencia de producción. No declarar regresiones de formatos gigantes como cubiertas por pruebas ordinarias. Confirmar merge/CI de main desde GitHub, no inferirlo de este registro.

## Incidente PERF-004 — v39 / 2026-12-08
Base e6a8957b7a0b30490e17b5b76710daa3791f1978. Rama chatgpt/v39-1-matrices-elipsoides. JSON exacto de suculenta con 88 comandos, 10 matrices polares de elipsoides, 334 copias y 21 hojas. JSON sintácticamente válido. Diagnóstico aislado con Core v39: las 10 matrices fallan con 'la fuente no tiene aristas cerradas y orientadas'. La esfera calcula los puntos de costura en 0 y 2π de forma diferente en coma flotante; polos calculados por cos(π/2) tampoco son exactamente coincidentes. La certificación exige identidad exacta. Corrección: índice modular en la costura y coordenadas exactas en polos; no relajar la certificación ni la separación. Ensayo aislado con el cambio: 10/10 matrices aceptadas, 334 copias, distancia mínima certificada entre 0,0449 y 0,7478 mm según fila. Pruebas nuevas de núcleo y navegador con fixture exacto; CI pendiente. Se conserva todo el arnés anterior. Versión candidata v39.1. Pendiente separado AI-004: las rotaciones ZYX de los perfiles originales no coinciden con los puntos de las puntas declaradas, algunas hojas se orientan hacia abajo (la principal alcanza z aproximadamente -4,3 mm). No alterar el fixture original ni afirmar fidelidad visual. Revisar otras primitivas con costura (toroide, cono) en seguimiento, no modificadas aquí. Confirmar merge y CI de main antes de declarar entregado.

## Entrega v40 — 2026-12-09 / Claude (Opus 5.5)
Requisito: CAD-009 (nuevo). Defecto del usuario: «La página se cerró al abrir PAP-F-00-OV-MAST-2026-ASMLAY-D-A-0053 (1).dwg» en el celular, etapa «Convirtiendo DWG a DXF»; en la PC el mismo archivo abre bien. Versión objetivo: v40. Base: main `fff30cd` (v39.1). Rama: `claude/v40-plano-liviano-celular`.

Diagnóstico con el archivo real (50,7 MB, AutoCAD 2018 / AC1032) y LibreDWG 0.9.10 en Node: conversión 19 s, DXF intermedio de 327 MB (247 MB son 4.256 definiciones de bloques), 1,8 millones de objetos y unos 2,3 GB de memoria de proceso. Después, buildGeom tarda 38 s, llega al máximo de 8 M de segmentos (recorta) y suma 214 MB de buffers. Ningún ajuste de la conversión en el navegador lo deja por debajo de lo que un iPhone tolera.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| CAD-009 | Implementado; verificado con el archivo real | `src/js/core/05-plano-liviano.js` (nuevo: `geomThin`, `packGeom`, `unpackGeom`, `openCostMB`), `src/js/app/27-plano-liviano.js` (nuevo: aviso en celular, exportar), `09-importar-exportar.js` (`planPlace` sale de `importFile` sin cambiar su comportamiento, rama .wcplano y guarda), comando `elite` y menú Archivo → Exportar, sugerencia en el diálogo de página cerrada (`28-inicio.js`), .wcplano dentro de .zip. `27-inicio.js` pasa a `28-inicio.js`. |

Decisión de diseño: primero se probó quitar entidades enteras de menor tamaño; con este plano 55 bloques de equipos suman 6,1 M de segmentos y desaparecían equipos completos. Se reemplazó por simplificación del trazo: los tramos encadenados (misma entidad, extremos coincidentes) se suman hasta la tolerancia y se reemplazan por uno; el resto corto de una curva se pega al tramo anterior. La tolerancia se busca por bisección para no pasar de 2,5 M segmentos.

Pruebas: `npm test` completo (núcleo con 11 pruebas nuevas, entre ellas una que detectó y obligó a corregir el resto final de una curva; interfaz en las tres configuraciones con un bloque nuevo; menú Chromium; benchmark PERF-001) y `npm run check`. `tests/navegador-celular.test.mjs` (Chrome con agente, pantalla y toque de iPhone): 5/5 con archivos sintéticos (se corre en CI) y 5/5 con el DWG real (aviso en 0,3 s sin convertir) y su .wcplano real (14,6 MB, abre en 6,4 s con 2.499.837 segmentos, 19.636 textos y 188 capas). Comparación de imágenes original/liviano: 0,000 % de píxeles distintos a escala completa y 0,014 % en el detalle más denso ampliado 50 veces. Las pruebas de navegador anteriores siguen pasando.

Limitaciones: no se probó en un iPhone físico (Chrome emulado no reproduce el límite de memoria de iOS); el presupuesto del celular (900 MB en iOS, 30 % de `deviceMemory` en Android) es una estimación prudente. La exportación del plano liviano en la PC no se pudo correr de punta a punta en un navegador acá porque LibreDWG viene de jsdelivr; se probó el mismo código del núcleo en Node con el plano real. El máximo de 8 M de segmentos de buildGeom (que ya recorta este plano en la PC) no se cambió.

Siguiente acción: que el usuario exporte el plano liviano desde la PC y lo abra en el iPhone; si el celular sigue justo de memoria, bajar LITE_SEG.

## Entrega v40.1 — 2026-12-09 / Claude (Opus 5.5)
Requisito: CAD-009 (defecto). Con v40 en el iPhone, el DWG de 50,7 MB volvió a cerrar la página en «Convirtiendo DWG a DXF» (capturas del usuario en Safari y en el navegador interno de LinkedIn). En v40 la única forma de llegar a esa etapa en un celular es el botón «Intentar igual» del aviso. Corrección: si la memoria estimada supera 1,5 veces el presupuesto del celular, el aviso solo ofrece «Entendido» y explica por qué; entre 1 y 1,5 veces se sigue ofreciendo intentar. Rama `claude/v40-1-sin-intentar-igual`, base `b658017`.

Segundo defecto informado por el usuario en la misma entrega: «me hace subir el archivo dos veces… el conversor se baja siempre». Causa: el diálogo descargaba LibreDWG y pedía volver a elegir el archivo, y los 7,8 MB del conversor solo quedaban en memoria (se perdían al recargar o tras un cierre). Corrección: «Descargar y abrir» continúa solo con el mismo archivo, y el wasm se guarda en Cache Storage (`webcad-libredwg-<versión>`); al iniciar, si está guardado, un DWG se abre sin diálogo. Nueva prueba `tests/navegador-dwg.test.mjs` con un DWG real de LibreDWG (`tests/fixtures/libredwg-sample_2018.dwg`, GPL-3.0): 7/7 en Chrome (una sola elección, se abre solo, una sola descarga, sigue guardado al recargar, segunda apertura directa desde el navegador). En CI usa jsdelivr; localmente se sirvió una copia de LibreDWG 0.9.10 con LIBREDWG_DIR. Limitación: Safari puede borrar lo guardado si el sitio no se usa por varias semanas; en ese caso se descarga de nuevo una vez.

Pruebas: `npm test` y `npm run check`; `tests/navegador-celular.test.mjs` suma dos comprobaciones (50,7 MB sin «Intentar igual»; 18 MB con «Intentar igual»); smoke verifica `permiteIntentar()`.

Limitación que sigue: el DWG pesado no se puede convertir dentro del celular (solo leerlo ya usa unos 1,5 GB con LibreDWG). Pendiente de decisión del usuario: convertidor en la nube, conversión con GitHub Actions en repositorio privado, o automatizar el paso PC → celular.

## Entrega v41 — 2026-12-09 / Claude (Opus 5.5)
Requisito: DOC-002 (nuevo; pedido del usuario: identificar la marca como Futur@ y el producto como WebCAD, agregar un «Acerca de», mencionar LibreDWG y FreeCAD para evitar problemas legales, y describir FreeCAD como «arquitectura base modificada de FreeCAD, con mejoras»). Versión: v41. Base: main `ae097da`. Rama: `claude/v41-acerca-de`.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| DOC-002 | Implementado; verificado en Chrome como iPhone | `src/js/app/28-acerca-de.js` (nuevo), encabezado y título en `src/index.html`, comando `about` y grupo Ayuda en Archivo, diálogo «Arquitectura» en `20-menu.js`, README. `28-inicio.js` pasa a `29-inicio.js`. |

Decisión: se usa ™ y no ®. El usuario pidió «marca registrada», pero no consta registro ante el INPI (Ley 22.362, art. 4: la propiedad se obtiene con el registro). Además existe una marca WEBCAD vigente en EE. UU. (USPTO 5215455, VEST Inc., clase 42, CAD en el navegador); se le informó al usuario. Cuando haya número de registro, cambiar el símbolo en `28-acerca-de.js`, `src/index.html` y README.

Pruebas: `npm test` (bloque nuevo «acerca de» en las tres configuraciones: textos obligatorios, versión y ausencia de ®) y `npm run check`; `tests/navegador-celular.test.mjs` 8/8 (tocar la versión abre «Acerca de» con Futur@, LibreDWG y FreeCAD, sin ®). La comprobación previa de «no incluye código de FreeCAD» se basa en que el código fuente de WebCAD está escrito en JavaScript en este repositorio; no hay archivos de FreeCAD en él.

Pendiente de decisión del usuario: obligaciones de la licencia GPL-3.0 de LibreDWG si WebCAD se distribuye como producto cerrado (consultar con un abogado).

## Entrega v42 — 2026-12-09 / Claude (Opus 5.5)
Requisito: CAD-010 (nuevo; defecto informado por el usuario al probar diseño 3D: «cuando presiono mover solo puedo mover en X e Y pero no en Z»). No era un error de v41: la transformación (`xfOf`, `xfM4`, `xfObj` en `22-transformar.js`) nunca tuvo componente Z. Versión: v42. Base: main `85eb6e1`. Rama: `claude/v42-mover-en-z`.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| CAD-010 | Implementado; verificado en Chrome real | `xfOf` suma `dz`; `xfM4` traslada en Z; `xfObj` cambia `pz` en piezas con ubicación y `z` en Línea, Zona, Texto y Cota (un Volumen sube con su línea; un Muro con línea también); Simetría con plano XY corre su desfase. Modo Z: `zDist` (punto más cercano entre el rayo del mouse y la vertical del punto base; de frente, movimiento vertical en pantalla), `zToggle`, `xfZ`, tecla Z en el comando y en el arrastre, número escrito = altura, `@dx,dy,dz`, Re Pág / Av Pág con `nudge(0,0,±paso)`, botón `dZ` en la barra (`src/index.html`, `drawBtns`). Informe «… mm en planta y … mm en Z». |

Pruebas: `npm test` (bloque nuevo «mover en Z» en las tres configuraciones: subir 500, deshacer, 3D a la vez, volumen con su línea, texto, `@0,0,100`, Z sin punto base no entra, número en el eje Z, Re Pág) y `npm run check`. `tests/navegador-mover-z.test.mjs` en Chrome: 8/8 (tecla Z con botón visible, subir el mouse y tocar mueve solo en altura con el cartel «Z +…», Z + 500 + Enter exacto, Z en medio del arrastre, Re Pág un paso, deshacer, sin errores). Las pruebas de navegador anteriores siguen pasando.

Decisiones: Z alterna (como en Blender), conserva el desplazamiento en planta elegido antes y al volver a planta conserva la altura. Con altura distinta de cero no se usa el imán de extremos (es para líneas del mismo nivel). La caja de transformación (T) sigue siendo de planta.

Limitaciones: girar y escalar siguen siendo alrededor de un eje vertical (Z), como antes; no se probó en un celular físico (el botón «Eje Z» se verificó visible en la barra).

## Entrega v43 — 2026-12-09 / Claude (Opus 5.5)
Pedido del usuario: «¿qué le faltaría para hacerlo súper profesional? … el eje Z no podía faltar». Se revisó el código y se acordó un plan en orden (puntos 1 a 8, ver docs/PARIDAD.md). Esta entrega cubre la matriz (DOC-003) y el punto 1 (CAD-011). Versión: v43. Base: main `2adee22`. Rama: `claude/v43-girar-3d-manipulador`.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| DOC-003 | Hecho | `docs/PARIDAD.md` con estado y prueba por casilla; los puntos 2 a 8 quedan como casillas ⬜ con su número. |
| CAD-011 | Implementado; verificado en Chrome real | `22-transformar.js`: `xfOf` con eje (`ax`) y altura del eje (`bz`), `xfM4` con giro en X/Y, `xfObj` compone la ubicación en 3D (pz, rx, ry, rz) y avisa para lo que es del plano; Volumen y Muro con línea giran su ubicación sin tocar el contorno. Comando Girar: teclas X/Y/Z, botón `dAx`, ángulo por movimiento horizontal del mouse o escrito. `29-manipulador.js` (nuevo): TransformControls de three.js r170, modos mover/girar (W), barra con Mover/Girar/Listo, guardas para que el arrastre y la selección por clic no compitan con las flechas. `29-inicio.js` pasa a `30-inicio.js`. |

Pruebas: `npm test` (bloque «girar en X e Y y manipulador» en las tres configuraciones; las cuentas con matrices no se verifican ahí porque el arnés usa un three.js simulado) y `npm run check`. `tests/navegador-manipulador.test.mjs` en Chrome real: 15/15 (W abre, el mouse encuentra la flecha Z y sube la caja sin correrla, deshacer, el manipulador vuelve a la pieza al deshacer, W pasa a girar, el mouse encuentra un anillo y gira sobre ese eje, Esc cierra, G + X + 90 la pone de costado, 90° sobre X por el centro da [0,100,0,90,0,0] exacto y -90° la deja igual, una placa se para en Y sin tocar su contorno, sin errores). Las pruebas de navegador anteriores siguen pasando.

Limitaciones: girar en X/Y no aplica a piezas del plano (líneas, textos, cotas, matrices), que avisan; escalar sigue siendo uniforme; el manipulador no se probó con el dedo en un celular físico (TransformControls usa eventos de puntero, que incluyen toque).

Siguiente: punto 2 (referencias 3D y sketch sobre cara).

## Entrega v44 — 2026-12-09 / Claude (Opus 5.5)
Punto 2 del plan (docs/PARIDAD.md): referencias 3D y Sketch sobre cara.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| CAD-012 | Implementado; verificado en Chrome real | Núcleo (`core/05-plano-liviano.js`): `snapCands` saca de la malla vértices, medios de arista y centros de cara; una arista cuenta si separa caras de distinto plano o si su punto medio toca una arista de otra cara (así las costuras de la triangulación y de las uniones no aparecen), y las aristas partidas sobre la misma recta se funden. `faceFrame` da la ubicación (px..rz, ZYX como `placeM`) de un plano con origen y normal. `21-dibujo.js`: `snap3D` en `pickPt` (solo vista 3D y con referencias activas; marcas nuevas v3/m3/c3/f3), opción `z` para tomar puntos en un plano a esa altura; la línea guarda la altura del primer punto. `22-transformar.js`: punto base con altura (`basez`), destino enganchado con altura (`dz`), escalar y girar alrededor del punto base en altura; el arrastre toma la altura solo con una referencia exacta. `30-sketch-en-cara.js` (nuevo): comando `skface`; `30-inicio.js` pasa a `31-inicio.js`. |

Pruebas: núcleo (cubo 8/12/6, dos cubos unidos sin la costura, centro de la tapa de un cilindro, plano de un sketch en cinco normales), smoke «referencias 3D y sketch sobre cara» en las tres configuraciones, `tests/navegador-referencias-3d.test.mjs` en Chrome real con three.js r170 (15 de 15: engancha vértice, medio de arista y centro de la tapa con su altura; Mover esquina sobre esquina apoya una pieza arriba de otra; punto base en la tapa a 600 va al centro de la tapa a 400; deshacer; Sketch tocando la tapa a 400 y editor abierto; Pad en la cara +X crece hacia afuera). Las pruebas de Chrome anteriores (imán, empujar, mover en Z, manipulador, celular, DWG) siguen pasando.

Limitaciones: Dibujar línea sigue pasando a la vista en planta, así que tocar una pieza no le da altura a la línea (sí desde la barra o la API con el primer punto); en piezas de más de 30 000 caras solo se ofrece el punto de la cara, sin vértices ni centros; no hay referencia a la arista más cercana (solo su punto medio).

Siguiente: punto 3 (redondeo y chaflán de aristas en 3D, vaciado, barrido).

## Entrega v45 — 2026-12-09 / Claude (Opus 5.5)
Punto 3 del plan (docs/PARIDAD.md): redondeo y chaflán de aristas en 3D, vaciado y barrido.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| CAD-013 | Implementado; verificado en Chrome real | `core/06-modelado-3d.js` (nuevo): `edgeCut` arma, para una arista recta entre dos caras planas, la sección entre la arista y el arco (o el triángulo del chaflán) y la extruye; convexa se resta, cóncava se suma; `filletEdges` ubica las aristas por su punto medio (`snapCands` ahora devuelve también las aristas con la normal y el lado de cada cara). `insetSolid`/`shell`: cada vértice se corre para que cada cara quede al espesor (cuadrados mínimos con regularización), con control de espesor excesivo; la cara abierta se hace con el interior trasladado. `sweep`/`sweepShapes`: marco que no gira, inglete por plano bisector, tapas por triangulación de orejas, agujeros restados. El núcleo exporta `polys` y `outward`. Tipos `Fillet3D`, `Chamfer3D`, `Shell`, `Sweep`; `31-aristas-3d.js` (nuevo) con los modos de elección; `31-inicio.js` pasa a `32-inicio.js`. |

Pruebas: núcleo (17 casos nuevos con volúmenes exactos o con la tolerancia del arco: chaflán −5000, redondeo ≈ 100·(r²−πr²/4), cuatro aristas, arista inexistente, rincón de una L que agrega material, vaciado cerrado y abierto, espesor excesivo, vaso cilíndrico, barrido en L de 20000, de pie, cerrado de 40000, tubo con agujero, triangulación en L, recorrido que vuelve), smoke «redondeo, chaflán, vaciado y barrido» en las tres configuraciones, `tests/navegador-modelado-3d.test.mjs` en Chrome real (9 de 9: iluminar y elegir dos aristas con el mouse, radio 50 y Enter, cambiar el radio a 20, chaflán exacto, vaciado tocando la tapa con volumen exacto, barrido de 4 800 000). Capturas en el informe de la entrega.

Limitaciones: solo aristas rectas entre caras planas (no las de un cilindro ni las curvas); donde se juntan tres aristas redondeadas la esquina queda como el cruce de los cilindros, sin la esfera de esquina; el vaciado con cara abierta en piezas no convexas puede abrir de más; el barrido sigue una Línea (horizontal, a su altura), no una curva 3D libre.

Siguiente: punto 4 (dibujo 2D completo: círculo, arco, polilínea con arcos, polígono, desfase, recortar/alargar, empalme 2D, sombreado, bloques propios).

## Entrega v46 — 2026-12-09 / Claude (Opus 5.5)
Punto 4 del plan, primera parte (el sombreado y los bloques propios quedan para v47).

| ID | Estado | Implementación / evidencia |
|---|---|---|
| DIB-001 | Implementado; verificado en Chrome real | `core/07-dibujo-2d.js` (nuevo): polilíneas con comba por tramo y sus operaciones. Tipo Línea: parámetro `arc` (combas; se muestra solo si hay), `path` con `pts` (vértices, para pinzamientos e imán) y `tess` (dibujo); `lineaOf` entrega `tess` a Volumen, Muro y Barrido. `21-dibujo.js`: herramientas `circle`, `arc`, `poly`, arco tangente (A / botón Arco), vista previa con arcos, referencias `cen` y medio de arco, pedazos de arco sin extremos falsos. `32-editar-2d.js` (nuevo): Desfase, Recortar, Alargar, Empalme; `33-inicio.js`. Guardas `pickModes()` en selección, arrastre y clic. |

Pruebas: núcleo (23 casos nuevos: arcos, largo, teselado, arco por 3 puntos y tangente, desfases recto/abierto/círculo/excesivo, recortes simple/doble/sin cortes/círculo, alargar fin/inicio/sin borde, empalmes abierto/cerrado/radio excesivo, polígono, punto más cercano), smoke «dibujo 2D…» en las tres configuraciones, `tests/navegador-dibujo-2d.test.mjs` en Chrome real (10 de 10: círculo con el mouse, referencia «Centro», recortar, alargar, desfase, empalme, deshacer, Esc).

Limitaciones: sin elipse; el empalme es en la esquina de una misma polilínea (no entre dos líneas distintas) y no hay chaflán 2D; alargar solo extremos rectos; Unir líneas con arcos los convierte en tramos rectos cortos; el DXF exporta los arcos como tramos rectos.

Siguiente: punto 4, segunda parte (sombreado y bloques propios), después punto 5.

## Entrega v47 — 2026-12-09 / Claude (Opus 5.5)
Punto 4 del plan, segunda parte: sombreado y bloques propios. Con esto el punto 4 queda completo salvo elipse, empalme entre dos líneas y chaflán 2D (anotados en PARIDAD).

| ID | Estado | Implementación / evidencia |
|---|---|---|
| DIB-002 | Implementado; verificado en Chrome real | `core/07-dibujo-2d.js`: `hatchLines` (rectas giradas, regla par-impar con huecos, tope de cantidad), `inLoop`, `loopArea`. Tipos `Hatch`, `Block`, `Insert`; los rellenos de anotación aceptan huecos (`A.fill(P,c,H)` y el visor los triangula). `33-sombreado-bloques.js` (nuevo); `33-inicio.js` pasa a `34-inicio.js`. `mut` anidado ya no guarda pasos intermedios de deshacer. |

Pruebas: núcleo (5 casos nuevos de sombreado), smoke «sombreado y bloques» en las tres configuraciones (incluye deshacer en un paso), `tests/navegador-sombreado-bloques.test.mjs` en Chrome real (11 de 11: sombrear con hueco tocando, rayas fuera del hueco y dentro del contorno, relleno sólido con hueco, crear bloque, insertar con el mouse enganchado a un extremo, la copia se dibuja y se engancha en su lugar, editar el bloque cambia todas las copias, el contenido vuelve a ocultarse).

Limitaciones: el sombreado toma líneas de WebCAD (no contornos de un plano DXF importado); no hay «descomponer» un bloque; los bloques no se exportan como BLOCK/INSERT en DXF (salen como líneas).

Siguiente: punto 5 (láminas con rótulo y escala, PDF a escala, vistas y cortes desde el 3D, cotas angulares y radiales).

## Entrega v48 — 2026-12-09 / Claude (Opus 5.5)
Punto 5 del plan, primera parte: vistas y cortes desde el 3D, cotas angulares y de radio/diámetro. Láminas con rótulo y PDF a escala quedan para v49.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| DOC-004 | Implementado; verificado en Chrome real | `core/08-vistas.js` (nuevo): `viewEdges` usa las aristas de `snapCands` (con la normal de cada cara), se queda con las de más de 30° o silueta, y decide visible/oculta por muestras contra las caras de frente (grilla en el plano de la vista; los puntos sobre el borde de una cara cuentan como cubiertos). `section` resta un semiespacio orientado con `faceFrame`. Tipos `View`, `DimAng`, `DimRad`. `34-vistas-cotas.js` (nuevo); `34-inicio.js` pasa a `35-inicio.js`. |

Pruebas: núcleo (8 casos nuevos: frente y planta de una caja, pieza detrás de otra, cilindro de frente y en planta, corte por el medio y su cara, isométrica 9/3), smoke «vistas, cortes y cotas…» en las tres configuraciones, `tests/navegador-vistas-cotas.test.mjs` en Chrome real (9 de 9: tres vistas sin errores, medidas y ubicación del frente, paredes interiores en trazos, la vista se rehace al cambiar el espesor, el corte raya solo paredes y fondo, cota angular de 45° con tres clics enganchados, cota de diámetro tocando el círculo).

Limitaciones: la visibilidad es por muestras (una arista muy corta parcialmente tapada puede verse entera); las vistas se rehacen en cada recálculo (en modelos grandes conviene pocas vistas); el rayado del corte es uno solo para todas las piezas.

Siguiente: punto 5, segunda parte (láminas con rótulo y escala, PDF a escala).

## Entrega v49 — 2026-12-09 / Claude (Opus 5.5)
Punto 5 del plan, segunda parte: con esto el punto 5 queda completo.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| DOC-005 | Implementado; verificado en Chrome real y con qpdf/pdftoppm | `core/09-pdf.js` (nuevo, sin bibliotecas). Tipo `Sheet` (marco, margen de 10 mm, rótulo de 180 × 40 mm; las líneas de anotación pueden llevar grosor `w`). `35-laminas-pdf.js` (nuevo): `contentBox`, `sheetFit`, `sheetMake`, `sheetPdf`, `pdfCmd`; `35-inicio.js` pasa a `36-inicio.js`. |

Pruebas: núcleo (6 casos de PDF: página A3, tabla xref, línea de 100 mm = 283,46 pt, latin1 con Ñ, raya/™/€ en WinAnsi, relleno con hueco), smoke «láminas y PDF a escala» (escalas elegidas para A3, A4 y vertical; escala inválida), `tests/navegador-laminas-pdf.test.mjs` en Chrome real (9 de 9). Al desarrollar, el PDF de la prueba pasó `qpdf --check` y se rasterizó con `pdftoppm` (captura en el informe de la entrega); el CI no tiene esas herramientas y verifica la estructura del archivo.

Limitaciones: una sola página por lámina; Helvetica estándar (sin fuentes incrustadas; caracteres fuera de WinAnsi salen como «?»); los rellenos se imprimen en gris; los planos DXF importados muy grandes hacen el PDF pesado; dentro del entorno de artefactos el PDF se descarga dentro de un .zip (como los demás formatos).

Siguiente: punto 6 (corte de sección en vivo).

## Entrega v50 — 2026-12-09 / Claude (Opus 5.5)
Punto 6 del plan: corte de sección en vivo.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| VIS-001 | Implementado; verificado en Chrome real | `36-corte-vivo.js` (nuevo): plano global de recorte de three.js; después de armar la escena, las piezas pasan a dibujar solo sus caras de frente y se agrega una copia con las caras de atrás en color de corte (así lo cortado se ve lleno); contorno del plano alrededor de las piezas; barra con eje, deslizador, medida, invertir y quitar. `36-inicio.js` pasa a `37-inicio.js`. |

Pruebas: smoke «corte en vivo» en las tres configuraciones, `tests/navegador-corte-vivo.test.mjs` en Chrome real (11 de 11, leyendo el color de los píxeles: sin corte no hay color de corte; con el plano a media altura sí; invertido no; movido a 200 sí; barra, eje X, el volumen del modelo no cambia, quitarlo devuelve el mismo píxel).

Limitaciones: un solo plano; la tapa es el interior pintado (no una cara real, por eso no se exporta); las líneas de los planos DXF también se recortan.

Siguiente: punto 7 (unidades y precisión configurables).

## Entrega v51 — 2026-12-09 / Claude (Opus 5.5)
Punto 7 del plan: unidades y precisión configurables.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| CAD-014 | Implementado; verificado en Chrome real | `00-arranque.js`: `UF`, `UNI`, `toMM`, `fmtL`. 40 lugares que mostraban «… mm» pasan a `fmtL` (las áreas y volúmenes siguen en mm² y mm³, y el asistente IA sigue en mm). `parsePt` (dibujar y mover) y el desplazamiento `@dx,dy,dz` y la altura en Z aceptan la unidad de trabajo y sufijos. El documento guarda `units` en el navegador y en el proyecto `.webcad.json`. `37-unidades.js` (nuevo); `37-inicio.js` pasa a `38-inicio.js`. |

Pruebas: smoke «unidades y precisión» en las tres configuraciones (formatos en m, cm e in; líneas escritas en metros y con sufijo), `tests/navegador-unidades.test.mjs` en Chrome real (8 de 8, incluye recargar la página). Todas las pruebas de Chrome anteriores siguen pasando.

Limitaciones: el panel Propiedades sigue mostrando milímetros; las áreas y volúmenes siguen en mm² y mm³; los textos de las cotas existentes conservan su unidad propia (se cambia en cada cota).

Siguiente: punto 8 (autoguardado con versiones).

## Entrega v52 — 2026-12-09 / Claude (Opus 5.5)
Punto 8 del plan: autoguardado con versiones. Con esto los 8 puntos de docs/PARIDAD.md están hechos (con las limitaciones anotadas en cada entrega).

| ID | Estado | Implementación / evidencia |
|---|---|---|
| ARC-001 | Implementado; verificado en Chrome real | `38-versiones.js` (nuevo): base `webcad-versiones` (almacenes `v` y `b`), `verCapture` saca la foto en el momento y `verStore` la guarda en fila (así «Nuevo» o «Abrir» justo después no la cambian), automáticas por intervalo, `visibilitychange` y `pagehide`, poda a 60 automáticas, restaurar con `mut` (deshacible), diálogo. Ganchos en Nuevo, Ejemplo y abrir proyecto. `38-inicio.js` pasa a `39-inicio.js`. |

Pruebas: smoke «versiones» en las tres configuraciones (sin IndexedDB avisa y no rompe), `tests/navegador-versiones.test.mjs` en Chrome real (15 de 15: guardar con nombre, automática solo con cambios, antes de «Nuevo», restaurar y Ctrl+Z, versiones y restauración después de recargar, automática y «Nuevo» seguidos con la foto correcta, sin versiones vacías, borrar, diálogo y guardar desde el diálogo).

Limitaciones: las versiones quedan en ese navegador y ese equipo (no se sincronizan entre la PC y el celular; sería un paso aparte con una base en la nube); si el navegador borra los datos del sitio, se pierden; al cerrar la pestaña de golpe la última automática puede no alcanzar a guardarse (queda la anterior).

## Entrega v53 — 2026-12-10 / Claude (Opus 5.5)
Primer punto del pedido «Próximos pasos de WebCAD»: el panel Propiedades en la unidad de trabajo.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| CAD-015 | Implementado; verificado en Chrome real | `07-arbol-y-propiedades.js`: `isLenP` (un número es largo salvo que su etiqueta tenga °, Escala o Densidad, o el parámetro diga `nolen`), `lenShow`, `lenLabel`, `propNum` (coma o punto, miles con punto, sufijo de unidad); los campos de largo llevan `data-len`. `37-unidades.js` expone `prop` y `esLargo` para las pruebas. |

Pruebas: smoke «unidades y precisión» ampliada (conversiones del panel y qué campos son largos), `tests/navegador-unidades.test.mjs` en Chrome real (15 de 15: largo en metros con la unidad en la etiqueta, 2,5 → 2500 mm, 30cm → 300 mm, expresiones en mm, ángulos sin convertir, valor inválido, Ctrl+Z).

Limitaciones: la lista de puntos de una Línea («x,y; …») y las expresiones siguen en milímetros.

Siguiente: elipse, chaflán 2D y empalme entre dos líneas distintas.

## Entrega v54 — 2026-12-10 / Claude (Opus 5.5)
Segundo punto del pedido «Próximos pasos de WebCAD»: elipse, chaflán 2D y empalme entre dos líneas.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| DIB-003 | Implementado; verificado en Chrome real | `core/07-dibujo-2d.js`: `chamferCorner`, `joinCorner` (empalme o chaflán entre dos líneas: cruce de los tramos tocados, lado que queda según dónde se tocó, mueve el extremo más cercano al cruce, arco con la comba del lado del cruce), `ellipsePts`. `21-dibujo.js`: herramienta `ellipse` (16 arcos por tres puntos de la elipse; ejes iguales → círculo), `bnum` guarda las combas con 8 decimales. `32-editar-2d.js`: modo `chamfer` y flujo de dos líneas en Empalme y Chaflán. |

Defecto corregido: desde v46 las combas de los arcos dibujados se redondeaban a 0,1 (como las coordenadas), lo que deformaba los arcos que no eran medias vueltas. Prueba de regresión: smoke «las combas se guardan con precisión» y el error de la elipse en Chrome.

Pruebas: núcleo (7 casos nuevos), smoke «dibujo 2D…» ampliada, `tests/navegador-dibujo-2d.test.mjs` en Chrome real (13 de 13: elipse con tres clics que sigue la curva con error 2·10⁻³, empalme entre dos líneas que alarga una y recorta la otra con arco de 200, chaflán de 150 en una esquina).

Limitaciones: la elipse es una polilínea de arcos (no una elipse exacta); empalme y chaflán entre dos líneas trabajan con tramos rectos de los extremos.

Siguiente: DXF con arcos y bloques reales.

## Entrega v55 — 2026-12-10 / Claude (Opus 5.5)
Tercer punto del pedido «Próximos pasos de WebCAD»: DXF con arcos y bloques reales. Con esto los tres puntos del pedido están hechos.

| ID | Estado | Implementación / evidencia |
|---|---|---|
| DIB-004 | Implementado; verificado en Chrome real | `core/02-lector-dxf.js`: `writeDXF(lines,texts,ex)` agrega POLYLINE/VERTEX con comba (42), CIRCLE, ARC, sección BLOCKS y INSERT (R12). `10-plano-2d.js`: las Líneas se exportan con `path.pts`/`path.bul`; las copias de bloque como INSERT y sus definiciones con `blkDxf` (contenido relativo al punto base); `blkDxfName` evita nombres repetidos; `dxfTexto` para las pruebas (`App._dxfTexto`). |

Pruebas: núcleo (4 casos: entidades R12 y relectura con el mismo lector: lado curvo de la polilínea, círculo, dos copias del bloque con escala y giro), `tests/navegador-dxf-export.test.mjs` en Chrome real (5 de 5). La prueba del DXF exportado anterior (líneas, textos y capas) sigue pasando. No había en el entorno un validador externo de DXF (como ezdxf o AutoCAD); la verificación es con el lector de WebCAD, que lee archivos de AutoCAD.

Limitaciones: INSERT guarda solo el giro en Z (las copias giradas en X o Y salen sin ese giro); las capas y colores de las copias son los de la capa; el sombreado sale como líneas (no como HATCH).

Pendiente de decidir (sin cambios): cómo abrir los DWG pesados en el celular.

## Entrega v56 — 2026-12-14 / Claude (Opus 5.5)
Defecto informado por el usuario: «No se pudo abrir PAP PLANTA GENERAL.dwg: LibreDWG no pudo convertir este archivo (valores fuera de rango, DWG inválido; código 2112)».

| ID | Estado | Implementación / evidencia |
|---|---|---|
| DWG-005 | Implementado; verificado en Chrome real con un DWG dañado de prueba | Causa: el envoltorio `dwg_write_dxf` de libredwg-web descarta todo si `dwg_read_file` devuelve un código ≥ 128, aunque LibreDWG haya leído casi todos los objetos. `core/03-sketcher-cam-zip.js`: `dwgRecover` (lee con `dwg_read_data`, pasa a la base de JS con `convert`, libera con `dwg_free`) y `dwgDbToDxf` (DXF R12; LWPOLYLINE cerrada por el bit 512 del DWG; OCS con 210/220/230; splines por de Boor; MTEXT sin códigos; cotas por su bloque; espacio papel afuera; sombreados e imágenes contados como no convertidos). `09-importar-exportar.js`: se intenta la recuperación en el trabajador y en el hilo principal; mensaje y consola con lo recuperado y cómo reparar; diálogo de error con RECUPERAR si el archivo parece dañado; conversor 0.9.11. |

Prueba de que la recuperación sirve: el DWG de ejemplo con 64 bytes alterados da error 2116 (DWG inválido, valores fuera de rango, clases no reconocidas), `dwg_write_dxf` no entrega nada, y la recuperación devuelve los 6 objetos del dibujo original. Fixture `tests/fixtures/libredwg-sample_2018-danado.dwg`.

Pruebas: núcleo (8 casos nuevos), `tests/navegador-dwg.test.mjs` en Chrome real (9 de 9 localmente con libredwg-web compilado desde el código fuente 0.9.10; en el CI con la versión 0.9.11 de jsdelivr).

Limitaciones: no se probó con «PAP PLANTA GENERAL.dwg» (el archivo no está en el entorno); si LibreDWG no llega a leer los objetos (por ejemplo, falta la sección de objetos) no hay nada que recuperar; los sombreados, imágenes y algunas entidades raras de un DWG dañado no se convierten (se avisa cuáles).

## Entrega v57 — 2026-12-14 / Claude (Opus 5.5)
Defecto informado por el usuario: con v56, abrir un DWG cerró la pestaña de Chrome («Aw, Snap! · Out of Memory»); «en otras versiones lo levantaba».

| ID | Estado | Implementación / evidencia |
|---|---|---|
| DWG-005 | Corregido; verificado en Chrome real y midiendo memoria con el DWG real de 50,7 MB del usuario | Causa medida: la recuperación de v56 armaba el DXF como un solo arreglo de cadenas (unas 15 por vértice); con el plano de 50,7 MB (927 mil entidades contando bloques) pasó de 6 GB y el proceso murió. Ahora `dwgDbToDxf` escribe en trozos ya codificados, suelta lo escrito, limita las muestras de splines y elipses (máx. 64), y `dwgRecover` devuelve bytes. Medido con el mismo plano forzando la recuperación: pico de unos 4,1 GB con todo en un proceso (lectura 1,5 GB, base de JS 2,5 GB, DXF de 165 MB, geometría de 8 millones de segmentos). `recoverCostMB` (50 MB → 3,5 GB) y `recBudgetMB` (PC hasta 3,2 GB; celular su presupuesto): si no alcanza, `recHeavyDialog` explica y ofrece «Intentar recuperar igual». El conversor vuelve a 0.9.0 (con 0.9.11 no hay forma de medir acá; la 0.9.0 es la que abría los planos del usuario). |

Pruebas: núcleo (2 casos nuevos: mismos datos en bytes y en texto, costo de memoria), `tests/navegador-dwg.test.mjs` en Chrome real (11 de 11: con presupuesto chico avisa sin cerrar la página y «Intentar recuperar igual» lo abre).

Limitaciones: no se tiene «PAP PLANTA GENERAL.dwg»; con el plano grande de 50,7 MB la conversión normal (sin errores) no cambió.

## Entrega v58 — 2026-12-14 / Claude (Opus 5.5)
Defecto informado por el usuario: con v57 el DWG «PAP PLANTA GENERAL» (código 2112) siguió cerrando Chrome («Out of Memory»).

| ID | Estado | Implementación / evidencia |
|---|---|---|
| DWG-005 | Corregido; medido con el DWG real de 50,7 MB del usuario y verificado en Chrome real | `convert()` de libredwg-web arma la base entera en JavaScript (927 mil entidades contando bloques) antes de escribir nada. Ahora `dwgStreamToDxf` usa la clase `LibreDwgConverter` del mismo paquete (`lib/converter/converter.js`, misma versión 0.9.0) para recorrer los bloques y el espacio modelo y convertir cada entidad, que se escribe y se suelta enseguida (incluye las entidades «huérfanas» que el conversor también junta). El escritor de DXF (`dwgDxfW`) es el mismo para los dos caminos. Si esa clase no se puede cargar, se usa `convert()` como antes. Medido, solo la recuperación: 1.865 MB contra 2.804 MB, los mismos 25.603 objetos y 162 MB de DXF. En Chrome real, forzando la recuperación del plano de 50 MB (`App._dwgForzarRecuperacion`, solo para pruebas): abre, pico de 3,5 GB para todo el navegador. La estimación previa baja a 36 MB de memoria por MB de DWG + 300 (antes 65 + 300). |

Pruebas: núcleo 258/0; `tests/navegador-dwg.test.mjs` 12 de 12 en Chrome real (nuevo: la recuperación va objeto por objeto).

Limitaciones: sigue sin tenerse «PAP PLANTA GENERAL.dwg»; la primera recuperación descarga los módulos de `lib/` de libredwg-web desde jsdelivr (después quedan en la caché del navegador).
