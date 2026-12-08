# Historial de versiones

| Versión | Cambios |
| --- | --- |
| Corrección del importador | Acepta JSON copiado desde ChatGPT con sangría HTML (entidades de espacio) y barras invertidas al final de líneas; respeta cadenas válidas y muestra el detalle del error de sintaxis. |
| Próxima (experimental) | Motor de modelos semánticos: vaca anatómica, árbol ramificado, terreno y sombra aproximada. La IA elige parámetros y el motor expande a piezas CAD editables. Validación del límite de piezas y de modelos desconocidos. |
| v33 | El Asistente IA de texto distingue plano de planta y modelo 3D: un objeto, un animal o una escena se modela en 3D (orgánico, revolución, colores, terminaciones, zonas como capas, suelo y sombra) y se muestra en 3D encuadrado; antes todo salía como plano. Reglas 3D comunes con De foto a 3D, con guías para animales (ejemplo de vaca), árboles y escenas. |
| v32 | Mano anatómica desde los 21 puntos estándar (orden de MediaPipe / MANO), como hace HaMeR: la IA solo da la pose y WebCAD pone palma, tenar, nudillos, dedos que se afinan y muñeca. Botón Nuevo pedido en De foto a 3D, y Nuevo documento también olvida las fotos y los textos del pedido anterior. |
| v31 | Pieza Orgánico: piel continua a partir de un esqueleto (cápsulas, elipsoides, esferas y cajas redondeadas fundidos con unión suave; superficie implícita extraída con surface nets y normales suaves) para manos, pies y formas libres. Rótulo 3D: texto impreso sobre una cara, plano o curvo. Terminación por pieza (mate, satinado, brillante, metálico, translúcido) y capa para todos los sólidos. De foto a 3D con plantilla detallada: objeto, vista de cada foto, medidas, zonas (cada una es una capa), articulaciones, textos (capa de textos) y comandos; ejemplo de mano incluido. Selector de vista por foto. |
| v30 | De foto a 3D con cualquier IA: Compartir con una IA (fotos, captura y pedido por el menú de compartir a la app de Claude, ChatGPT o Gemini), Copiar pedido, accesos a las tres IA y Pegar respuesta tolerante (bloques de código, texto alrededor, comas de más, tipos en español, props/properties, referencias sin @). Captura arreglada: fondo opaco, Guardar captura (menú de compartir en el celular, descarga PNG en la computadora) y Copiar captura. |
| v29 | De foto a 3D más fiel: Claude primero mide la silueta en la foto (alturas y anchos en mm) y después construye; lo redondo va como una revolución de su perfil real, con curvas de al menos 6 puntos; color obligatorio por pieza. Tipo nuevo Elipsoide para formas redondeadas y orgánicas. La selección ahora tiñe el color en vez de taparlo de verde, y lo creado desde una foto queda sin seleccionar. La comparación con la foto aparece también fuera del link de Claude (descargar captura, copiar pedido de corrección y pegar respuesta). |
| v28 | De foto a 3D: subís fotos de un objeto real y Claude lo reconstruye con piezas paramétricas de WebCAD (cubos, cilindros, revoluciones, cortes), con color y material; después compara una captura del modelo con la foto y lo corrige. Enfoque imagen → CAD editable, como CAD-Coder (MIT), con vuelta de verificación como Zero-to-CAD y GIFT. Sin link de Claude: copiar el pedido y pegar la respuesta. |
| v27 | Categoría Seleccionar: recuadro como AutoCAD (izquierda a derecha, lo que queda adentro; derecha a izquierda, lo que toca), selección por línea (lo que cruza), herramienta Selección (S), Shift+arrastrar y Alt+arrastrar, Ctrl+A, Ctrl+I. Bloquear y desbloquear por objeto (B, candado del árbol, casilla en Propiedades) y por capa; lo bloqueado se ve tenue y no se selecciona, mueve, borra ni edita (Shift+B desbloquea todo). Todos los menús muestran el atajo de cada herramienta. Ctrl+O y Ctrl+S. |
| v26 | Ocultar el panel lateral (botón, tecla Tab o pestaña del borde; se recuerda). DWG: la conversión ya no se descarta por avisos de LibreDWG (códigos menores a 128, por ejemplo objetos de clases no reconocidas); el aviso se informa y el error muestra la versión del archivo y el motivo. |
| v25 | Transformar como AutoCAD y Photoshop: Mover (D), Copiar (C, varias seguidas), Girar (G) y Escalar (E) con punto base, referencias, Orto y medidas por teclado; arrastrar lo seleccionado (Alt o Ctrl copia, Shift recto); caja de transformación (T) con manijas para ampliar y girar; Ctrl+C / Ctrl+V; flechas para empujar. Lo que depende de un objeto lo acompaña y las copias quedan unidas entre sí. |
| v24 | Convertir en 3D: las líneas seleccionadas se vuelven Muro (espesor, altura y lado) o Volumen (rellena el contorno). El 3D queda unido a la línea y se actualiza al editarla. Muro acepta una Línea como trazado; tipo nuevo Volumen. |
| v23 | Dibujo con el mouse: Línea (polilínea) y Rectángulo con clic en cada punto, referencias a extremo, punto medio, intersección y perpendicular, modo Orto (F8 o Shift) y entrada exacta por teclado (`6000`, `@dx,dy`, `#x,y`, `largo<ángulo`). Capa "0" continua por defecto (antes las líneas salían a trazos). Atajos L y R. |
| v22 | Exportar DXF con capas y textos; ofrece excluir los planos importados. Aviso claro para archivos demasiado grandes. Prueba de ida y vuelta del DXF. |
| v21 | Menú por categorías desplegables con descripciones; accesos rápidos; botón Asistente IA destacado. |
| v20 | Detección de zonas de dibujo separadas: Ajustar y las vistas encuadran la zona principal (corrige el plano "chiquitito"). |
| v19 | Número de versión visible; diagnóstico del plano; descarte de coordenadas inválidas; rayados debajo de las líneas. |
| v18 | Las capas marcadas como apagadas no ocultan la mayor parte del plano. |
| v17 | Colores ACI fuera de rango (0, 256) corregidos; colores oscuros se muestran claros. |
| v16 | El ciclo de dibujo arranca después de cargar el programa (error "SCN"). El arnés prueba con tres juegos de valores. |
| v15 | Color verdadero 0 de LibreDWG ignorado; índice de selección armado en segundo plano. |
| v14 | Planta: ejes, columnas, aberturas, equipos, locales, cotas, textos, líneas y capas. Asistente de IA. |
| v12 | Elementos individuales del plano; biblioteca de elementos; pantalla completa. |
| v11 | Vista 2D con la cámara 3D; modo papel; arnés de pruebas. |
| v8 | Búsqueda con filtros y etiquetas; zoom gradual; vista 2D. |
| v7 | Sketcher con restricciones; STEP/IGES; muros; CNC; lista de materiales. |
| v6 | Planos grandes por capas; textos, rayados, medición, parámetros, materiales, Loft, mallas, plano 2D. |
| v5 | Lectura del DXF por partes en segundo plano; conversor DWG en un paso aparte. |
| v3 | Conversor DWG integrado (LibreDWG). |
| v1 | Primera versión: CAD paramétrico con lectura de DXF. |
