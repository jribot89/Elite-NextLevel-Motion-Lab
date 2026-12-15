# Informe técnico · Motion Lab v1.1 RC1

## Auditoría y cambios

Base verificada en main de jribot89/Elite-NextLevel-Motion-Lab, commit 3c2da52b9467d15968b94ae5ab9ace4a09ab2780. El índice servido por Pages coincidió byte a byte. El respaldo contiene los 13 archivos del árbol, cotejados con sus hashes Git.

Durante la importación, la detección escribía en las muestras originales y el canvas leía el análisis completo, actualizado al terminar. Ahora dibuja a partir de la detección más reciente. El servicio de caché exigía logo.png, ausente de main. Se recuperó el recurso corporativo. MediaPipe 0.10.14 y el modelo Lite se sirven localmente y se cachean tras cargarlos.

Se añadieron VMP estimada, pérdida por métrica, eventos de estancamiento, comparación primera–última, plantillas angulares, cuatro modalidades de test, ajustes orientativos, medias de 7/14/28 días, objetivos básicos y exportación con ExcelJS 4.4.0 y JSZip 3.10.1.

Archivos modificados. index.html, style.css, app.js, vision.js, sw.js y tests.cjs. Archivos nuevos. performance.js, testing.js, logo.png, vendor, guía e informe. Se conservan engine.js, store.js, iconos y manifiesto de la base.

## Algoritmos y fuentes

- **VMP.** Sánchez-Medina, Pérez y González-Badillo estudiaron la fase propulsiva en press de banca concéntrico en hombres entrenados. Se adopta el criterio de aceleración vertical de la carga ≥ −g, con eje positivo hacia arriba y g = 9,80665 m/s². Un ajuste cuadrático local de la altura con los tiempos reales estima las derivadas. Se interpolan los cruces de aceleración y se divide la integral de velocidad por el tiempo de los intervalos propulsivos. Ventana interior de ±90 ms, ampliada cerca de los bordes. Se requiere trayectoria de carga externa, calibración, alineación vertical, ≥25 muestras/s y hueco ≤50 ms. Son controles internos de captura. Falta validar el error frente a encoder. [Artículo original](https://pubmed.ncbi.nlm.nih.gov/20222005/)
- **Pérdida.** 100 × (1 − velocidad de la repetición / mejor velocidad válida) para la métrica elegida. En directo usa la mejor acumulada. Se registra como cambio de rendimiento. [Sánchez-Medina y González-Badillo](https://pubmed.ncbi.nlm.nih.gov/21311352/)
- **Perfil y Quick Test.** Regresión de velocidad sobre carga con mínimos cuadrados. 1RM estimado = (umbral individual − intercepto) / pendiente. Quick Test = carga del control + (umbral − velocidad actual) / pendiente del incremental. El desplazamiento paralelo es experimental. Se selecciona un perfil de la misma combinación de deportista, ejercicio, métrica y condiciones cuyo rango incluya la carga de control. El error residual es descriptivo. Two-Point omite R² y error residual. Las ecuaciones requieren el umbral individual. La revisión sistemática cubre los estudios de Banyard, García-Ramos y Pérez-Castilla y describe variación por ejercicio, método y dispositivo. [Revisión sistemática](https://pmc.ncbi.nlm.nih.gov/articles/PMC9612483/)
- **Estancamiento.** Derivada entre muestras vecinas, seguida de búsqueda de un mínimo interior con pico previo y recuperación. Los criterios de prominencia y posición son heurísticos. La definición de desaceleración de van den Tillaar y Ettema se estudió en press de banca máximo. [Artículo original](https://pubmed.ncbi.nlm.nih.gov/20373201/)
- **Reconocimiento.** Plantillas de 16 instantes de la fase concéntrica. La distancia es el error cuadrático medio angular en posiciones válidas comunes. Se presentan coincidencias del mismo plano para confirmación. Falta validación en distintos movimientos y atletas. [Documentación de MediaPipe](https://developers.google.cn/edge/mediapipe/solutions/setup_web)

## Pruebas y rendimiento

- Node. Se repitieron 27 combinaciones sintéticas de 30, 60 y 120 muestras por segundo de la base, más comprobaciones de VMP en velocidad constante y en frenado inferior a −g, exclusión de marcador corporal y directo, regresión y plantillas.
- Chromium sin pantalla, 390 px de ancho. Con el modelo Lite real y un vídeo generado desde la imagen oficial pose.jpg, se detectaron los 33 puntos en 24 de 24 muestras en horizontal. El canvas dibujó durante el análisis. En vertical y sin conexión se obtuvieron 43 de 43 muestras con más de 20 puntos visibles. La cadencia varió entre ejecuciones.
- Migración en el mismo origen. Se recuperaron un deportista, un ejercicio personalizado, una valoración, los 33 puntos y el blob original escritos por la versión publicada. Se validó por separado la activación del servicio de la PWA.
- Incremental y Quick Test sintéticos. Con umbral de prueba de 0,20 m/s resultaron 140 y 150 kg, respectivamente. El ejemplo de Excel es sintético. Se reabrió con openpyxl para verificar hojas, métricas numéricas, filtros, cabeceras congeladas y gráfico nativo.

## Limitaciones y estado

| Área | Pendiente |
|---|---|
| MediaPipe | Safari físico, cámara en directo, capturas frontal y posterior de movimiento, cruces de personas. |
| VBT, VMP y estancamiento | Referencia externa, repetibilidad y comparación con encoder. Medir sensibilidad al encuadre, frecuencia y filtros. |
| Rendimiento | Validación de Two-Point y 1RM real, asistente de protocolo, estimación de variabilidad y ajuste confirmado. |
| Comparación y seguimiento | Comparador múltiple avanzado, gestión completa de objetivos, registros longitudinales y pestañas por deportista. |
| Excel | Verificación visual en Excel, selección por valoración, exportación opcional de fotogramas y hojas avanzadas restantes. |
| iPhone | Sin pruebas físicas. Se aplicó límite de cadencia en directo y menú móvil. Pendientes latencia, batería, temperatura y grabaciones prolongadas. |

Esta candidata requiere validación adicional antes de sustituir la versión publicada.
