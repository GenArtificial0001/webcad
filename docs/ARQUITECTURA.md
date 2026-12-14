# Arquitectura de WebCAD

WebCAD sigue la separación de FreeCAD entre el **documento** (`App`: objetos con propiedades que se recalculan cuando cambian sus dependencias) y la **interfaz** (`Gui`: árbol, editor de propiedades, visor y comandos).

## Cómo se arma

El código vive en `src/`, separado por tema. `scripts/build.mjs` lo junta en `dist/index.html`, un único archivo que se abre con doble clic. Un solo archivo es necesario porque el navegador no deja que una página abierta desde el disco cargue otros archivos de script.

```
src/
├── index.html            Plantilla de la página: @@INCLUDE marca dónde entra cada archivo
├── css/                  Estilos, en el orden en que aparecen en la página
└── js/
    ├── core/             Núcleo sin dependencias (también corre en el Worker y en las pruebas)
    └── app/              Aplicación: un solo módulo dividido en partes, en orden numérico
scripts/build.mjs         Genera dist/index.html
dist/index.html           Archivo listo para usar (se sube al repositorio)
tests/                    Arnés de pruebas
docs/                     Documentación
```

Los archivos de `js/core/` y de `js/app/` son partes de un mismo bloque: comparten variables, así que el número del nombre fija el orden en que se juntan. Un archivo nuevo se agrega a la plantilla `src/index.html` con su línea `@@INCLUDE`.

## Núcleo (`src/js/core/`)

| Archivo | Contenido | Equivalente en FreeCAD |
| --- | --- | --- |
| `01-geometria-csg.js` | Polígonos, booleanas por árbol BSP, primitivas | `Mod/Part` (con mallas en lugar de B-rep) |
| `02-lector-dxf.js` | Lector DXF por partes, bloques, textos, rayados, capas, zonas, colores, escritor DXF | `Mod/Draft/importDXF.py` |
| `03-sketcher-cam-zip.js` | Solver de restricciones, contornos, redondeos, muros, G-code, ZIP; DWG → DXF y recuperación de DWG dañados (`dwgRecover`, recorrido objeto por objeto `dwgStreamToDxf`, escritor DXF R12 en trozos `dwgDxfW`) | `Mod/Sketcher`, `Mod/CAM` |

## Aplicación (`src/js/app/`)

| Archivo | Contenido | Equivalente en FreeCAD |
| --- | --- | --- |
| `00-arranque.js` | Carga de three.js, versión, registro de errores | — |
| `01-documento.js` | Documento, propiedades, expresiones, recálculo | `App/Document`, `PropertyContainer` |
| `02-tipos-de-objetos.js` | Todos los tipos de objeto (piezas, sketches, planta, planos) | `Mod/Part`, `PartDesign`, `BIM`, `Draft` |
| `03-visor.js` | Visor 3D/2D, cámara, zoom, modo papel, pantalla completa | `Gui/View3DInventor` |
| `04-busqueda.js` | Búsqueda con filtros y etiquetas | — |
| `05-medicion.js` | Medición con ajuste a vértices | `Mod/Measure` |
| `06-elementos-del-plano.js` | Índice espacial, resaltado y selección de elementos | `Gui/Selection` |
| `07-arbol-y-propiedades.js` | Árbol del modelo y editor de propiedades | `Gui/TreeView`, `PropertyEditor` |
| `08-comandos.js` | Comandos de la barra | `Gui/Command` |
| `09-importar-exportar.js` | Apertura de archivos, conversor DWG (LibreDWG en un proceso aparte; para recuperar, la clase `LibreDwgConverter` de `lib/` del mismo paquete), aviso de memoria antes de recuperar, exportación | `Mod/Import` |
| `10-plano-2d.js` | Lámina con vistas, cotas y rótulo | `Mod/TechDraw` |
| `11-dialogos-consola.js` | Ventanas, consola, guardado | Consola Python |
| `12-editor-sketch.js` | Editor de Sketch con restricciones | `Mod/Sketcher` (Gui) |
| `13-step-iges.js` | STEP, IGES y BREP con OpenCASCADE | `Mod/Import` |
| `14-lista-materiales.js` | Lista de materiales | `Mod/Assembly` (BOM) |
| `15-cnc.js` | Contorneado CNC | `Mod/CAM` |
| `16-capas.js` | Capas propias | `Draft` / `BIM` layers |
| `17-asistente-ia.js` (incluye De foto a 3D) | Asistente que traduce pedidos a comandos | — |
| `18-biblioteca.js` | Biblioteca de bloques y piezas | Parts Library, `BIM_Library` |
| `19-modelo-ejemplo.js` | Modelo de ejemplo | — |
| `20-menu.js` | Menú por categorías | Workbenches y barras |
| `21-dibujo.js` | Dibujo con el mouse: línea, rectángulo, referencias, orto y entrada por teclado; Convertir en 3D (muro o volumen unidos a la línea) | `Mod/Draft` (Wire, Rectangle, Snapper), `Arch Wall` y `Part Extrude` sobre un Wire |
| `22-transformar.js` | Mover, copiar, girar y escalar: comandos con punto base, arrastre, caja con manijas, portapapeles y flechas | `Mod/Draft` (Move, Rotate, Scale, Clone) |
| `23-seleccion.js` | Selección por recuadro y por línea, herramienta Selección, Ctrl+A / Ctrl+I, bloqueo por objeto y por capa | `Gui::Selection`, candado de capas de AutoCAD |
| `24-modelos-3d.js` | Modelos 3D de otros programas (GLB/glTF, FBX, OBJ+MTL, DAE/KMZ de SketchUp, 3DS, 3MF, AMF, PLY, VRML, USDZ, 3DM, ZIP) y exportación a 14 formatos (escritores en `core/04-exportadores-3d.js`) | `Mod/Mesh` e importadores de `Mod/Import` |
| `25-unir-lineas.js` | Imán de extremos al mover, barra y comando Unir (J), Solidificar y pinzamientos de vértices | `Draft Join`, `Draft Upgrade` (cara → sólido), grips de AutoCAD |
| `26-empujar-tirar.js` | Empujar / Tirar (Q): caras de sólidos con el mouse, medida escrita, levantar contornos; cálculo en `C.ppPlan` del núcleo | `PartDesign Pad` editado desde la cara, Push/Pull de SketchUp, Press Pull de Fusion 360 |
| `core/06-modelado-3d.js` | `edgeCut`/`filletEdges` (herramienta prismática por arista: resta en convexas, suma en cóncavas), `insetSolid`/`shell` (vértices corridos por cuadrados mínimos), `sweep`/`sweepShapes` (cortes a inglete, marco que no gira), `earcut2` | Part::Fillet, Part::Thickness, Part::Sweep |
| `core/07-dibujo-2d.js` | Polilíneas con combas (bulge): `bulgeArc`, `bulgeTess`, `bulgeFrom3`, `tangentBulge`, `nearestOnPath`; `offsetPath`, `crossings`/`subPath`/`trimPath`, `extendPath`, `filletCorner`, `polygonPts` | LWPOLYLINE de DXF; OFFSET/TRIM/EXTEND/FILLET de AutoCAD |
| `core/08-vistas.js` | `viewBasis`, `viewEdges` (aristas con ángulo entre caras o silueta; visibles/ocultas por muestras contra las caras de frente, con grilla), `section` (corte por un plano y caras del corte) | TechDraw de FreeCAD |
| `core/09-pdf.js` | `pdfPage` (lápiz en mm de papel: líneas con grosor y trazo, polígonos, rellenos par-impar, textos Helvetica WinAnsi, recorte) y `pdfDoc` (objetos, xref, trailer), `PAPER` | — (escrito a mano, sin bibliotecas) |
| `21-dibujo.js` (v44) | `snap3D`: referencias en 3D sobre la pieza bajo el mouse (vértice, medio de arista, centro de cara, punto de la cara) con caché por malla; `pickPt` devuelve `z` | Object Snap 3D de AutoCAD, inferencias de SketchUp |
| `27-plano-liviano.js` | Planos pesados en el celular: estimación de memoria y aviso antes de convertir, exportar y abrir el plano liviano .wcplano (núcleo en `core/05-plano-liviano.js`: simplificación del trazo y empaquetado) | — |
| `28-acerca-de.js` | «Acerca de»: marca WebCAD™ de Futur@, versión, licencias del software libre y avisos de marcas | `Help → About FreeCAD` |
| `29-manipulador.js` | Manipulador 3D (W): TransformControls de three.js sobre lo seleccionado, convertido a Mover/Girar del motor de transformaciones | Draggers de FreeCAD, gizmo de Fusion 360 |
| `30-sketch-en-cara.js` | Sketch sobre cara: la cara bajo el mouse se ilumina y un clic crea un Sketch apoyado en ella y abre el editor | «Sketch on face» de SolidWorks y Fusion 360, Attach de FreeCAD |
| `31-aristas-3d.js` | Redondear / Achaflanar aristas tocándolas (barra con la medida), Vaciar tocando la cara abierta, Barrido de Sketch + Línea; tipos `Fillet3D`, `Chamfer3D`, `Shell`, `Sweep` en `02-tipos-de-objetos.js` y núcleo en `core/06-modelado-3d.js` | Part::Fillet, Part::Chamfer, Part::Thickness y Part::Sweep de FreeCAD; Fillet/Shell/Sweep de Fusion 360 |
| `32-editar-2d.js` | Desfase, Recortar, Alargar y Empalme tocando las líneas (barra con la medida, quedan activos hasta Esc); `pickModes()` evita que la selección y el arrastre compitan con los modos de elegir | OFFSET, TRIM, EXTEND y FILLET de AutoCAD |
| `33-sombreado-bloques.js` | Sombrear (tocar adentro; contorno más chico y huecos directos), Crear / Insertar / Editar bloque; tipos `Hatch`, `Block` (definición, sin dibujo propio) e `Insert` (copia con ubicación y escala) en `02-tipos-de-objetos.js`; `mut` anidado guarda un solo paso de deshacer | HATCH, BLOCK, INSERT y BEDIT de AutoCAD |
| `34-vistas-cotas.js` | Vistas (frente, planta y lateral en ISO E), Corte, Cota angular, Cota de radio y de diámetro; tipos `View`, `DimAng`, `DimRad` en `02-tipos-de-objetos.js` | TechDraw (vistas, cortes, cotas) de FreeCAD; DIMANGULAR/DIMRADIUS/DIMDIAMETER de AutoCAD |
| `35-laminas-pdf.js` | Lámina alrededor del dibujo (`sheetFit` elige la escala normal), PDF a escala (`sheetPdf`: recorta al marco, grosores por tipo, trazos/eje, textos, rellenos, sólidos en planta con `viewEdges`); tipo `Sheet` en `02-tipos-de-objetos.js` | TechDraw Page/Template de FreeCAD; Layout y Plot de AutoCAD |
| `36-corte-vivo.js` | Corte en vivo: `renderer.clippingPlanes` global, tapas con las caras de atrás en color (`secApply` corre después de `render0`), contorno del plano, barra X/Y/Z, posición, invertir | Section Plane de SketchUp; Clipping de FreeCAD |
| `37-unidades.js` | Unidades y precisión: `UNI`, `UF`, `toMM`, `fmtL` (en `00-arranque.js`), `unitsSet`, diálogo; `parsePt` y Mover aceptan sufijos de unidad; el documento guarda `units` | UNITS de AutoCAD; Unidades de FreeCAD |
| `38-versiones.js` | Versiones en IndexedDB (`webcad-versiones`: almacén `v` de versiones y `b` de archivos compartidos), foto sincrónica del documento (`verCapture`) y guardado en fila (`verStore`), automáticas, poda, restaurar, diálogo | Autoguardado y recuperación de FreeCAD; historial de versiones de Fusion 360 |
| `39-inicio.js` | Inicio de la aplicación | — |

## Flujo de trabajo

1. Editar los archivos de `src/`.
2. `npm test`: genera `dist/index.html` y corre el arnés.
3. Subir `src/` y `dist/` juntos. La verificación de GitHub (`.github/workflows/ci.yml`) falla si `dist/` no coincide con `src/` o si alguna prueba no pasa.
