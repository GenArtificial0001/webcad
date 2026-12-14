# Archivos de prueba

- `libredwg-sample_2018.dwg`: dibujo de ejemplo de AutoCAD 2018 (19 KB) tomado de los datos de prueba de LibreDWG (`test/test-data/sample_2018.dwg`, https://github.com/mlightcad/libredwg-web, licencia GPL-3.0). Lo usa `tests/navegador-dwg.test.mjs` para convertir un DWG real con el conversor de WebCAD.
- `libredwg-sample_2018-danado.dwg`: el mismo dibujo con 64 bytes alterados (posición 16573, XOR 0x5A) para que LibreDWG dé un error grave (código 2116: DWG inválido, valores fuera de rango, clases no reconocidas) aunque lea casi todo, como el 2112 del plano real «PAP PLANTA GENERAL.dwg». Lo usa `tests/navegador-dwg.test.mjs` para probar la recuperación. Misma licencia (GPL-3.0).
