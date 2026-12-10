# Matriz de paridad profesional

Lista de lo que trae cualquier CAD profesional (AutoCAD, SketchUp, Fusion 360, FreeCAD), comparada con WebCAD. Cada casilla dice si está, con qué prueba se verifica, o qué requisito la cubrirá.

**Regla:** ninguna operación se da por terminada si le falta un eje, una forma de uso o una vista sin una razón escrita acá. Una casilla vacía es un requisito pendiente y se agrega a `docs/REQUIREMENTS.md`. Esta matriz nació porque Mover no tuvo eje Z hasta la v42: con ella, ese hueco se habría visto el primer día.

Estado: ✅ está y tiene prueba · 🟡 parcial (ver nota) · ⬜ falta (requisito pendiente) · — no corresponde.

## 1. Transformar

| Operación | X | Y | Z | Mouse | Teclado | Dedo | 2D | 3D | Prueba |
|---|---|---|---|---|---|---|---|---|---|
| Mover | ✅ | ✅ | ✅ v42 | ✅ arrastre, Z en el arrastre | ✅ D, @dx,dy,dz, flechas, Re Pág/Av Pág | ✅ botón «Eje Z» | ✅ | ✅ | navegador-mover-z, navegador-iman, smoke «mover en Z» |
| Copiar | ✅ | ✅ | ✅ v42 | ✅ Alt al soltar | ✅ C | ✅ | ✅ | ✅ | smoke «transformar», navegador-mover-z |
| Girar | ✅ v43 | ✅ v43 | ✅ | ✅ anillos del manipulador | ✅ G + X/Y/Z + ángulo | ✅ botón «Eje» | ✅ | ✅ | navegador-manipulador, smoke «girar en X e Y» |
| Escalar | ✅ | ✅ | 🟡 uniforme | ✅ caja T | ✅ E + factor | ✅ | ✅ | ✅ | smoke «transformar» · escalar por eje: ⬜ |
| Manipulador 3D (flechas y anillos) | ✅ v43 | ✅ v43 | ✅ v43 | ✅ | ✅ W | ✅ barra Mover/Girar/Listo | — | ✅ | navegador-manipulador |
| Simetría (espejo) | ✅ | ✅ | ✅ plano XY | — | — | — | ✅ | ✅ | smoke |
| Alinear / distribuir | ⬜ | ⬜ | ⬜ | | | | | | pendiente |

## 2. Referencias (snaps) e ingreso de puntos

| Referencia | 2D | 3D | Prueba |
|---|---|---|---|
| Extremo, punto medio, intersección, perpendicular | ✅ | ✅ v44 (en una pieza: vértice y medio de arista) | navegador-iman, navegador-referencias-3d |
| Vértice, arista y centro de cara en 3D | — | ✅ v44 (las costuras entre caras coplanares no cuentan) | core «cubo: 8 vértices…», navegador-referencias-3d |
| Punto base sobre una pieza en altura | — | ✅ v44 Mover/Copiar/Girar/Escalar y arrastre: esquina sobre esquina, centro sobre centro | navegador-referencias-3d |
| Sketch sobre una cara | — | ✅ v44 (cara plana: centro; cara curva: plano tangente) | core «sketch sobre cara…», smoke, navegador-referencias-3d |
| Orto / Shift recto | ✅ | — | navegador-iman |
| Coordenadas escritas (x,y · @dx,dy · largo<ángulo) | ✅ | ✅ @dx,dy,dz v42 | smoke |

## 3. Modelado 3D

| Operación | Estado | Requisito / prueba |
|---|---|---|
| Primitivas (cubo, cilindro, esfera, cono, toroide, elipsoide) | ✅ | core, smoke |
| Pad, Pocket, Revolución, Ranura, Loft | ✅ | core, smoke |
| Booleanas (unión, corte, común) | ✅ | core |
| Empujar / Tirar | ✅ v38 | navegador-empujar |
| Redondeo de aristas 3D | ✅ v45 aristas rectas entre caras planas, convexas (quita) y cóncavas (agrega); tocándolas con el mouse | core, navegador-modelado-3d |
| Chaflán de aristas 3D | ✅ v45 | core, navegador-modelado-3d |
| Vaciado (shell) | ✅ v45 cerrado o con una cara abierta (tocándola) | core, navegador-modelado-3d |
| Barrido (sweep) | ✅ v45 por una Línea (abierta o cerrada), cortes a inglete, perfiles con agujeros | core, navegador-modelado-3d |
| Matriz lineal, polar | ✅ (en planta) | smoke |

## 4. Dibujo 2D

| Herramienta | Estado | Requisito |
|---|---|---|
| Línea, polilínea, rectángulo | ✅ | navegador-iman |
| Círculo, arco, polilínea con arcos, polígono, elipse | ✅ v46 círculo, arco por 3 puntos, arco tangente en la polilínea (A), polígono regular · ✅ v54 elipse (16 arcos, como PELLIPSE) | core «comba…», smoke «dibujo 2D…», navegador-dibujo-2d |
| Desfase (offset) | ✅ v46 rectos y arcos | core, navegador-dibujo-2d |
| Recortar / alargar | ✅ v46 (alargar: extremos rectos) | core, navegador-dibujo-2d |
| Empalme y chaflán 2D | ✅ v46 empalme en una esquina · ✅ v54 chaflán 2D y empalme/chaflán entre dos líneas distintas (recorta o alarga ambas) | core, navegador-dibujo-2d |
| Sombreado | ✅ v47 tocando adentro, con huecos; rayado, cuadriculado, horizontal, vertical y sólido; sigue a su contorno | core «sombreado…», smoke, navegador-sombreado-bloques |
| Bloques propios (crear / insertar) | ✅ v47 crear, insertar con el mouse, editar (todas las copias cambian), mover/girar/escalar copias | smoke, navegador-sombreado-bloques |
| Unir, imán de extremos, pinzamientos | ✅ v37 | navegador-iman |
| Capas, bloquear | ✅ | smoke |

## 5. Documentación y planos

| Función | Estado | Requisito |
|---|---|---|
| Cota lineal | ✅ | smoke |
| Cotas angular, radio y diámetro | ✅ v48 angular con tres clics; radio y diámetro tocando el arco (siguen a la línea) | smoke, navegador-vistas-cotas |
| Textos | ✅ | smoke |
| Láminas con rótulo y escala | ✅ v49 A4…A0, apaisada o vertical, escala normal automática, rótulo de Futur@ | smoke, navegador-laminas-pdf |
| PDF a escala (1:50, 1:100) | ✅ v49 vectorial, medida real del papel, tipos de línea y grosores, textos con tildes | core «PDF…», navegador-laminas-pdf (y qpdf/pdftoppm al desarrollar) |
| Vistas y cortes generados desde el 3D | ✅ v48 frente, planta, laterales, posterior, inferior e isométrica, con aristas ocultas; corte rayado; paramétricas | core «frente de una caja…», «corte por el medio…», navegador-vistas-cotas |
| Corte de sección en vivo | ✅ v50 plano en X, Y o Z con barra, invertir, cara cortada llena; no cambia el modelo | navegador-corte-vivo (píxeles) |

## 6. Archivo, unidades y seguridad del trabajo

| Función | Estado | Requisito / prueba |
|---|---|---|
| Abrir DWG, DXF, STEP, IGES, STL, GLB, FBX, OBJ, DAE, 3DS, 3MF, Rhino… | ✅ | navegador-dwg, core |
| Exportar STEP, GLB, FBX, OBJ, DAE, 3DS, 3MF, STL, DXF, SVG… | ✅ · v55 DXF con arcos, círculos y polilíneas con combas, y bloques como BLOCK + INSERT | core «exportadores», «DXF R12 con POLYLINE…», navegador-dxf-export |
| Planos pesados en el celular | ✅ v40 (plano liviano) | navegador-celular |
| Unidades configurables (mm, cm, m, pulgadas) y precisión | ✅ v51 unidad de trabajo y decimales; lo escrito se toma en esa unidad o con la suya (2.5m, 30cm); se guarda con el proyecto; v53: el panel Propiedades también | smoke «unidades…», navegador-unidades |
| Deshacer / rehacer | ✅ (dentro de la sesión) | smoke |
| Autoguardado con versiones recuperables | ✅ v52 IndexedDB: cada 3 min con cambios, al salir, antes de Nuevo/Ejemplo/Abrir/Restaurar y a mano con nombre; sobrevive a recargar; restaurar se deshace con Ctrl+Z | smoke «versiones», navegador-versiones |

## 7. Más adelante (sin fecha)

Cubo de vistas (ViewCube), escalar por eje, alinear y distribuir, nube y compartir, trabajo en equipo, otros idiomas, exportar DWG nativo.
