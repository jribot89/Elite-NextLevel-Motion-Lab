# Elite Next Level Motion Lab v1.3 · Análisis de foto

## Base

Se partió de la revisión local 752b33a de v1.3 RC1, todavía sin publicar. Se creó un respaldo exacto antes de editar y se trabajó en la rama local motion-lab-v1.3-foto.

## Uso

1. Abre Análisis de foto y pulsa Tomar foto o Subir foto. Tomar foto solicita la cámara trasera a través del selector del sistema. El navegador decide si abre la cámara o presenta un selector de archivos.
2. Elige plano, sentido sagital y persona si hay más de una. Revisa las líneas y ángulos. Puedes corregir un punto concreto y dibujar ángulos libres de tres puntos. El selector habilita exclusivamente las mediciones disponibles para los puntos y el plano elegidos.
3. Descarga el PNG con las marcas, descarga el original o guarda la valoración con deportista, ejercicio y observaciones. Reabre la valoración desde Historial. Las fotos y sus datos se incluyen en Configuración → Copia completa.

Se reutilizan el motor angular, el renderer, el selector, las favoritas y la descarga de la v1.3. La identificación de pose para foto utiliza el modelo local en modo IMAGE con un detector separado del vídeo. Se conservan el archivo original, puntos detectados, correcciones por persona y selección de ángulos. Los registros de foto se indexan por separado de las sesiones de vídeo para no mezclar sus datos en el comparador, VBT ni los tests.

La detección requiere descargar y cachear las dependencias en el primer uso. Las estimaciones son proyecciones 2D. La exportación fotográfica limita el área de trabajo a 12 megapíxeles y el lado más largo a 4096 px para contener el consumo de memoria. El original se conserva íntegro. La apertura de HEIC depende de la decodificación del navegador. Si falla, exporta la foto como JPEG o PNG.

## Pruebas conjuntas

- Batería de Node de la base v1.3, incluidos tobillo, hombro, VBT, RM, salto y carrera.
- Chromium con interacción táctil emulada. Importación de imagen y detección real de 33 puntos, selección de plano, asignación a deportista, corrección manual, ángulo libre de 90°, descarga PNG de 1000 × 667 px, guardado y reapertura desde Historial.
- Copia privada descargada y examinada. Contenía original JPEG y la valoración con el ángulo manual numérico.
- En la misma sesión, tras activar el modo sin conexión, funcionó la detección en foto, el reproductor móvil de vídeo, el selector de fotograma, el análisis del clip y la presencia del indicador VBT tras una repetición.
- Pendiente la apertura física de la cámara en iPhone y Android, las pruebas con HEIC y escenas de varias personas en dispositivos reales.

## Archivos y recuperación

Archivos nuevos photo.js e Informe-v1.3-Fotos.md. Cambios en app.js, frame-export.js, index.html, store.js, sw.js y vision.js. El service worker utiliza una revisión interna distinta para cargar los archivos nuevos y la app conserva el nombre v1.3.

Para probar localmente, descomprime el ZIP y sirve index.html mediante localhost. Para probar cámara y PWA en teléfono, usa un origen HTTPS aislado. Conserva la jerarquía vendor/wasm. Antes de pasar a producción guarda una copia privada. El respaldo previo permite restaurar el árbol exacto de la v1.3 sin fotos. Para conservar acceso a las fotos creadas con esta ampliación, guarda además una copia de datos desde la ampliación. La revisión anterior no tiene interfaz para abrir registros fotográficos.
