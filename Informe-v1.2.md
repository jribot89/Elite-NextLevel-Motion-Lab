# Motion Lab v1.2 RC1 · Auditoría, cambios y verificación

## Base

Main en 4d6ad8e02856fe73449f96d946e0849202e66d0b. El index.html servido por GitHub Pages coincide byte a byte. Se cotejaron 30 archivos con los hashes Git y se archivó el árbol completo. La base incluye pose MediaPipe local, VBT, test de rendimiento, IndexedDB y Excel. La versión publicada almacena sus datos en el navegador y no sincroniza entre dispositivos.

## Registro de cambios

- Reproductor con caché de vista previa separada del análisis completo, ángulos por articulación junto al esqueleto, selección en vídeo, ampliación, fotogramas clave y comparación temporal de concéntricas.
- VBT con valor retenido de la repetición finalizada, edición de excéntricas, anotación de tramo propulsivo, sonido Web Audio y conservación de velocidad instantánea en datos y gráficas.
- RM sin vídeo, seis fórmulas, porcentajes y redondeo por discos, histórico clasificado.
- Salto y carrera con protocolos, eventos por plano y lado, anotación manual, resultados y valoración enlazada al vídeo. La detección automática se basa en proximidad al suelo y confirmación de dos observaciones. Se requiere revisión del contacto y despegue.
- Cámara con solicitudes 240 → 120 → 60, consulta de pista y lectura de cadencia de MP4/MOV no fragmentado y WebM de bloques simples. WebM de más de 64 MB, vídeo fragmentado o contenedores no reconocidos pueden quedar sin cadencia verificada. Un salto de callback describe entrega de fotogramas al reproductor y no prueba pérdida en el sensor.
- IndexedDB conserva nombre, versión y almacenes. Nuevas valoraciones llevan esquema de contenido 3. Se añaden colecciones sports y rm a la biblioteca local y se incluyen en las copias existentes. Las valoraciones y tests anteriores se leen con su esquema original.
- Service worker con clave por ámbito y actualización de recursos principales. MediaPipe y exportadores se cachean tras el primer acceso con conexión. Se actualizó el manifiesto con la paleta oscura.
- Archivos nuevos camera.js, sport-engine.js, sports.js, Guia-v1.2.md e Informe-v1.2.md. Cambios en app.js, engine.js, testing.js, tests.cjs, index.html, style.css, sw.js y app.webmanifest. Dependencias de vendor idénticas a producción.

## Criterios de medida

- **Pose.** Los ángulos son proyecciones 2D. La muestra coincide con el tiempo del fotograma observado. No se arrastra una pose anterior a través de un salto de reproducción. La navegación a fotogramas usa cadencia del archivo cuando es constante o los tiempos muestreados cuando estas referencias existen. La API puede entregar menos callbacks que fotogramas codificados. [Documentación del callback](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback)
- **VMP.** Se conserva el criterio de aceleración vertical de la carga ≥ −g dentro de la concéntrica y el filtro cuadrático temporal de la v1.1. La media del tramo manual es una variable aparte. El vídeo necesita carga externa calibrada y continuidad suficiente para estimar VMP. [Sánchez-Medina et al.](https://pubmed.ncbi.nlm.nih.gov/20222005/)
- **Salto.** Altura estimada por vuelo g·t²/8 con g = 9,80665 m/s². Supone misma altura del centro de masas al iniciar y terminar la fase aérea. RSI = altura / contacto. RSI modificado = altura / tiempo hasta despegue. Se requiere inicio marcado para RSI modificado. El vuelo depende de la posición de despegue y recepción. Las distancias requieren escala y referencias X en el mismo plano.
- **Carrera.** Paso se mide entre apoyos contralaterales consecutivos. Zancada y ciclo se miden entre dos contactos del mismo lado. Cadencia local 60 / duración del paso. Longitudes a partir de referencias espaciales y calibración local. La velocidad declarada de la cinta queda como dato de condiciones.
- **RM.** Se muestran resultados de seis ecuaciones. RIR suma repeticiones potenciales. Con una repetición potencial se usa la carga como referencia común. Son estimaciones y conservan la selección de método. La calculadora de discos busca la combinación alcanzable por debajo del objetivo con tamaños reutilizables. La base VBT conserva su criterio de velocidad mínima individual.

## Alcance actual

| Área | Estado y límites |
|---|---|
| Detección dinámica y análisis | Implementados. Verificada la pose durante importación y tras buscar un instante en Chromium. Pendientes clips de movimiento con oclusión, sincronía en Safari físico y análisis continuado de clips largos. |
| VBT y audio | Implementados los pitidos en reproducción posterior de resultados válidos. Sin pitidos basados en estimaciones de directo. Pendientes audición en Safari/PWA y validación frente a encoder. |
| Salto y carrera | Operativos con anotación y heurística. No se han validado sus eventos frente a anotadores ni plataformas. Pendientes detección específica de contramovimiento, estabilización y apoyo medio, comparación bilateral longitudinal avanzada, relaciones entre protocolos y velocidad en campo. La captura de hitos automáticos de salto y carrera queda pendiente. |
| Comparador | Dos vídeos alineados por fases concéntricas y variable seleccionable. Pendiente comparación automatizada de fases de salto y carrera. |
| Autorregulación | Se conserva el módulo de sugerencias de la v1.1 y los avisos por rango. Pendiente adaptación integrada entre todas las nuevas valoraciones. |
| Calibración | Se conserva calibración 2D y control de visibilidad. Pendiente corrección automática de perspectiva y detección de cámara inestable. |
| Alta frecuencia | Se comprueba archivo y pista cuando el navegador ofrece dato. El modo de cámara lenta original puede requerir factor temporal manual. Sin verificación de iPhone, iPad, Mac o sensor físico a 120/240 FPS. |
| Exportación | CSV, JSON con puntos, impresión a PDF, capturas por vídeo, Excel por deportista. El formato PDF se obtiene mediante el diálogo del navegador. |

## Pruebas ejecutadas

- Node reprodujo las pruebas del motor publicado de fuerza/VBT y comprobó los valores de referencia de RM, RIR, discos, salto, RSI, carrera, cadencia a 30/60/120/240 y detección de suelo con puntos sintéticos. Estas comprobaciones son informáticas.
- En Chromium sin pantalla, con viewport móvil de 390 × 844, el vídeo de prueba vertical mostró 33 puntos antes del análisis completo. Un salto de reproducción a 0,800 s mantuvo vídeo y pose en ese instante. Se obtuvieron 50 muestras del clip de dos segundos en una ejecución. La pose funcionó sin conexión tras la carga inicial.
- MP4 sintéticos a 30, 60, 120 y 240 FPS devolvieron la cadencia codificada esperada. El WebM de prueba devolvió 25 FPS y 50 muestras. La cámara virtual declaró 20 FPS y produjo un archivo reproducible de aproximadamente 38 KB. Esto prueba la ruta de grabación con fallback en Chromium.
- Se ejercitaron la deduplicación de avisos y los resultados bajo/dentro/alto con Web Audio simulado. Se emitieron dos llamadas de tono para grave y agudo, aunque se invocaron varias veces las mismas repeticiones. La salida acústica física queda pendiente.
- Se guardaron y recuperaron dos valoraciones deportivas vinculadas al mismo vídeo y una estimación RM. Se montó la versión publicada y después la candidata en el mismo origen y se recuperaron deportista, ejercicio, valoración, sus 33 puntos, vídeo, test de 1RM y objetivo.
- Las pruebas físicas en Safari, iPhone, iPad y Mac, la instalación y las comparaciones de precisión con encoder o plataforma quedan pendientes.
- El Excel de prueba se descargó desde la interfaz y se reabrió con openpyxl. Contenía 16 hojas y valores en las tres hojas nuevas. No se incluyeron vídeos ni datos de deportistas reales en el paquete.
