# Motion Lab v1.3 RC1

## Base, alcance y archivos

Base verificada en main, commit 44b6eed3c5864dccc6ffb4475c4903f488c3b03b. El índice servido por GitHub Pages coincidió byte a byte. El respaldo contiene el árbol del repositorio verificado con hashes de blobs. La rama de desarrollo local se llama motion-lab-v1.3. La publicación continúa en la revisión anterior.

La v1.2 ya ofrecía pose dinámica, VBT, RM, salto, carrera, Excel y almacenamiento local en IndexedDB. No tenía sincronización remota entre dispositivos. La candidata conserva los almacenes y el flujo de copia existente.

Archivos nuevos. angles.js, frame-export.js, mobile-player.js e Informe-v1.3.md. Archivos modificados. app.js, engine.js, index.html, store.js, sports.js, testing.js, style.css, sw.js y tests.cjs.

## Uso

Al abrir un vídeo en un teléfono compatible se abre el reproductor propio. Toca para recuperar los controles. Volver al análisis mantiene el vídeo y el instante. Zoom amplía el conjunto de vídeo y capas deliberadamente. El modo inicial ajusta el vídeo completo.

Exportar fotograma pausa el vídeo y captura a resolución de origen. El selector habilita los ángulos disponibles en la vista seleccionada y deja los demás marcados como no disponibles. Puedes guardar favoritas y dibujar ángulos de tres puntos. Guarda la valoración antes de añadir un PNG a su histórico. Desde Historial → Fotogramas puedes recuperar los PNG. La copia privada de la aplicación incluye estos fotogramas.

## Convención y calidad

- Tobillo sagital en 2D con rodilla, tobillo, talón y antepié. La inclinación hacia la punta se mide respecto a la vertical. Al ángulo tibial se le resta la inclinación descendente del eje de talón a antepié. Los valores conservan su signo en métricas, gráficas y PNG. La medición requiere puntos visibles y un eje del pie proyectado suficiente. Una orientación frontal, una oclusión o un pie perpendicular al plano dejan la variable sin dato.
- Hombro respecto al tronco ipsilateral. Sagital para flexión positiva y extensión negativa. Frontal para abducción positiva y aducción cruzada negativa. Una posición aislada muestra un ángulo de postura. La dirección del movimiento durante un gesto se interpreta a partir de la secuencia. Para sagital se puede indicar el sentido anterior en la imagen si el pie no es una buena referencia. La medida incluye el brazo respecto al tronco y no separa la contribución glenohumeral de la escapular.
- Se conserva el umbral de visibilidad de 0,55 y la corrección manual. Se descartan segmentos demasiado cortos y se omiten saltos de derivada debidos al cambio de signo al envolver 180°. Las posturas individuales se muestran sin interpolarlas. Los ángulos están proyectados en el plano configurado. Seleccionar el plano real y colocar correctamente la cámara sigue siendo responsabilidad del operador.
- La muñeca en flexión/extensión o desviación, las rotaciones axiales y las rotaciones internas/externas se muestran como no disponibles en el selector. La pose 2D de esta versión no aporta un marco fiable para discriminar esas direcciones. El ángulo de muñeca previo sigue disponible como flexión geométrica en el análisis general.
- Las valoraciones previas se abren y guardan con su convención anterior. La nueva convención es functional-2d-v1 y se guarda en c.angular. Las gráficas de comparación angular evitan mezclar convenciones incompatibles. Al exportar un fotograma de una valoración anterior, la interfaz indica que la imagen se calcula con la convención nueva. El histórico original se conserva.

## Pruebas

- Pruebas de Node del motor anterior, RM, salto y carrera. Tobillo a 0°, +20°, −15° y con pie inclinado 5°. Inclinación tibial independiente, vídeo reflejado, oclusión, hombro con 0°, 90°, 180° y extensión, tronco inclinado y pruebas frontales bilaterales.
- Chromium con interacción táctil emulada. Importación vertical con pose real de MediaPipe, controles que se ocultan y reaparecen, vídeo completo sin desplazamiento del documento, selección y ángulo manual de 90°, descarga y guardado PNG, regreso al mismo instante y recuperación del PNG desde Historial. Prueba horizontal sin conexión tras la carga inicial de las dependencias.
- Chromium de escritorio. Prueba de migración con datos locales de la versión publicada y comprobación de que el rótulo VBT permanece mientras los valores angulares del canvas están ocultos.
- Pendiente verificar iPhone y Android físicos, Safari, instalación como PWA y captura o medición con deportistas reales. Las pruebas informáticas no establecen precisión clínica o tridimensional.

## Prueba y recuperación

Descomprime el paquete y sirve la raíz por HTTPS o desde localhost. Para aislar los datos utiliza otro origen o perfil de navegador. Mantén index.html y vendor al mismo nivel y conserva vendor/wasm. El despliegue en main requiere autorización después de verificar en los dispositivos objetivo.

Antes de actualizar, exporta la copia privada desde Configuración. Para revertir, revierte todos los commits de publicación de v1.3 en orden inverso o restaura el árbol del ZIP de respaldo 44b6eed. Deja que Pages vuelva a desplegar y actualiza la PWA. Conserva IndexedDB al limpiar un service worker. Importa una copia privada solo si necesitas reemplazar los datos locales.
