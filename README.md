# WebCAD

CAD paramétrico que funciona en el navegador, con la arquitectura de [FreeCAD](https://github.com/FreeCAD/FreeCAD): documento con objetos y propiedades, recálculo por dependencias, árbol de operaciones y editor de propiedades.

Es un solo archivo, `index.html`. Se abre con doble clic en Edge o Chrome, sin instalar nada.

## Qué hace

- **Planos de AutoCAD:** abre DXF directamente y DWG con el conversor LibreDWG integrado. Capas, colores, bloques, textos, cotas y rayados. Planos de millones de líneas, con detección de zonas separadas.
- **Planta industrial:** ejes estructurales con cotas, columnas, muros, aberturas, equipos con zona de mantenimiento, locales con superficie, cotas, textos y capas propias.
- **Asistente de IA:** traduce un pedido en palabras ("nave de 48 × 24 m con columnas cada 6 m…") a objetos de WebCAD. Funciona al abrirlo desde Claude; desde el archivo local se usa copiando y pegando.
- **Modelado 3D:** primitivas, Sketcher con restricciones y cotas, Pad, Pocket, Revolución, Ranura, Loft, booleanas, matrices y simetría.
- **Herramientas:** búsqueda con filtros y etiquetas, medición, elementos individuales del plano, biblioteca de bloques y piezas, parámetros y expresiones, materiales y masa, lista de materiales, G-code de contorneado, STEP/IGES (OpenCASCADE).
- **Exportación:** proyecto `.webcad.json`, STL, DXF con capas y textos, plano 2D en SVG.

## Pruebas

Antes de publicar cada versión se corre el arnés de pruebas (necesita Node.js):

```
sh tests/run.sh
```

- `tests/core.test.cjs`: núcleo geométrico, lector DXF, colores, zonas, Sketcher, muros, G-code y exportación DXF.
- `tests/smoke.test.cjs`: arranca la interfaz completa con un navegador simulado y ejecuta todos los comandos del menú, vistas, teclas, búsqueda, biblioteca y el asistente.

## Bibliotecas que usa (se cargan desde cdn.jsdelivr.net)

- [three.js](https://threejs.org) 0.170.0 (MIT): visor 3D.
- [@mlightcad/libredwg-web](https://www.npmjs.com/package/@mlightcad/libredwg-web) 0.9.0: [LibreDWG](https://www.gnu.org/software/libredwg/) (GPL-3.0) compilado a WebAssembly, para convertir DWG a DXF.
- [occt-import-js](https://www.npmjs.com/package/occt-import-js) 0.0.23: [OpenCASCADE](https://dev.opencascade.org) para leer STEP, IGES y BREP.
