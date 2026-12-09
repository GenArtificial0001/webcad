# WebCAD

**WebCAD™ de Futur@.** CAD paramétrico que funciona en el navegador, con arquitectura base modificada de [FreeCAD](https://github.com/FreeCAD/FreeCAD), con mejoras: documento con objetos y propiedades, recálculo por dependencias, árbol de operaciones y editor de propiedades.

## Usarlo

**En línea:** https://genartificial0001.github.io/webcad/

**Sin conexión:** descargá [`dist/index.html`](dist/index.html) y abrilo con doble clic en Edge o Chrome. Es un solo archivo y no hace falta instalar nada.

## Continuidad de desarrollo (v35)

Antes de modificar WebCAD, leer [AGENTS.md](AGENTS.md), [requerimientos](docs/REQUIREMENTS.md), [progreso y pendientes](docs/PROGRESS.md) y [changelog](docs/CHANGELOG.md). Ejecutar `npm test` (incluye Chrome/Chromium para el menú) y `npm run check`. No eliminar pruebas ni fusionar si hay fallas.

## Qué hace

- **Planos de AutoCAD:** abre DXF directamente y DWG con el conversor LibreDWG integrado. Capas, colores, bloques, textos, cotas y rayados. Planos de millones de líneas, con detección de zonas separadas.
- **Dibujo con el mouse:** línea y rectángulo con clic en cada punto, como en AutoCAD: se engancha a extremos, puntos medios, intersecciones y perpendiculares; modo Orto (F8); medidas exactas por teclado (`6000`, `@6000,0`, `6000<90`).
- **Mover, copiar, girar y escalar:** con punto base y medidas exactas (D, C, G, E, como AutoCAD), arrastrando con el mouse (Alt copia, como Photoshop), con la caja de transformación (T) o con las flechas. Ctrl+C / Ctrl+V.
- **Formas orgánicas:** pieza Orgánico (piel continua desde un esqueleto) para manos, pies y formas libres; rótulos 3D sobre las caras; terminaciones mate, brillante, metálica o translúcida.
- **De foto a 3D:** subís fotos de un objeto y Claude lo arma con piezas editables; después lo compara con la foto y lo corrige.
- **Seleccionar y bloquear:** recuadro como AutoCAD (de izquierda a derecha o de derecha a izquierda), por línea, Ctrl+A e Invertir; candados por objeto y por capa.
- **Convertir en 3D:** las líneas dibujadas se vuelven muros o volúmenes (losas, bases, naves) que siguen a la línea si la editás.
- **Planta industrial:** ejes estructurales con cotas, columnas, muros, aberturas, equipos con zona de mantenimiento, locales con superficie, cotas, textos y capas propias.
- **Asistente de IA:** traduce un pedido en palabras ("nave de 48 × 24 m con columnas cada 6 m…") a objetos de WebCAD. Funciona al abrirlo desde Claude; desde el archivo local se usa copiando y pegando.
- **Modelado 3D:** primitivas, Sketcher con restricciones y cotas, Pad, Pocket, Revolución, Ranura, Loft, booleanas, matrices y simetría.
- **Herramientas:** búsqueda con filtros y etiquetas, medición, elementos individuales del plano, biblioteca de bloques y piezas, parámetros y expresiones, materiales y masa, lista de materiales, G-code de contorneado, STEP/IGES (OpenCASCADE).
- **Modelos 3D de otros programas:** GLB/glTF, FBX, OBJ con MTL, COLLADA y KMZ de SketchUp, 3DS, 3MF, AMF, PLY, VRML, USDZ y Rhino 3DM, con colores y texturas; también un .zip con el modelo y sus texturas.
- **Exportación:** proyecto `.webcad.json`; en 3D con colores STEP, GLB, FBX, OBJ + MTL, DAE y KMZ (SketchUp), 3DS, Rhino 3DM, USDZ, 3MF, STL, AMF, PLY y VRML; DXF con capas y textos; plano 2D en SVG.

## Estructura del proyecto

```
src/            Código fuente: index.html (plantilla), css/ y js/ (core/ y app/)
scripts/        build.mjs: arma dist/index.html
dist/           Archivo listo para usar
tests/          Arnés de pruebas
docs/           Arquitectura e historial de versiones
```

El detalle de cada archivo y su equivalente en FreeCAD está en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md). Los cambios de cada versión, en [docs/CHANGELOG.md](docs/CHANGELOG.md).

## Desarrollo

Necesita Node.js 18 o superior. No usa dependencias externas.

```
npm run build   # arma dist/index.html desde src/
npm test        # arma y corre todas las pruebas
npm run check   # verifica que dist/ coincida con src/
```

GitHub corre las pruebas en cada subida (`.github/workflows/ci.yml`).

## Pruebas

- `tests/core.test.cjs`: núcleo geométrico, lector DXF, colores, zonas, Sketcher, muros, G-code y exportación DXF.
- `tests/smoke.test.cjs`: arranca la interfaz completa con un navegador simulado y ejecuta todos los comandos del menú, vistas, teclas, búsqueda, biblioteca y el asistente.

## Bibliotecas que usa (se cargan desde cdn.jsdelivr.net)

- [three.js](https://threejs.org) 0.170.0 (MIT): visor 3D.
- [@mlightcad/libredwg-web](https://www.npmjs.com/package/@mlightcad/libredwg-web) 0.9.0: [LibreDWG](https://www.gnu.org/software/libredwg/) (GPL-3.0) compilado a WebAssembly, para convertir DWG a DXF.
- [occt-import-js](https://www.npmjs.com/package/occt-import-js) 0.0.23: [OpenCASCADE](https://dev.opencascade.org) para leer STEP, IGES y BREP.
