# Motion Lab 1.1 beta · Informe de pruebas

## Resultado de la v1.1

Prueba repetida sobre el mismo WebM de 4 segundos a 30 FPS, sin suavizado y con 0,005 m/px. El cambio de sentido se sitúa en el centro de una meseta breve. La v1.0 usaba el primer máximo. En este ejemplo, de 0,60 m y 1 s teóricos, ambas concéntricas recorrieron 0,595 m en 1,000 s. Error absoluto relativo de la media del 0,83 % frente al 10,19 % anterior. No extrapolar a movimientos humanos. Los picos en ventanas de al menos 100 ms fueron 0,95 y 1,00 m/s, frente a 1,061 m/s instantáneos. La primera subida no tiene descenso anterior. A la segunda se le asoció un descenso de 1 s, sin pausa, de media 0,595 m/s.

En Chromium se verificaron la selección de dos curvas por recorrido, salto al instante 2,233 s desde la segunda curva, eje definido por dos puntos, almacenamiento y reapertura de 120 muestras, dos repeticiones y vídeo. Grabación probada con cámara virtual. En Node se mantuvieron las 27 combinaciones sintéticas y se añadieron pruebas de inversión del orden, pausa de medio segundo, duración total, eje diagonal y meseta. Se marca Revisar por debajo de 15 muestras/s o por huecos superiores a 100 ms. Este indicador describe la continuidad temporal, sin certificar la exactitud del seguimiento.

Quedan sin verificar en condiciones reales el efecto del suavizado, los anclajes múltiples, el directo, las alertas sonoras, el modelo corporal y la instalación en iOS. Los resultados siguientes de la v1.0 se mantienen como referencia histórica.

## Resultados de referencia de la v1.0

- Node, tests.cjs. Ángulo recto, flexión de rodilla, exclusión por baja visibilidad y corrección sin alterar los originales. Dos fases de 1 s con desplazamientos de 0,50 y 0,40 m, máxima y media de la primera 0,50 m/s, pérdida del 20 % en la segunda. Rechazo de intervalo con un hueco de más de 250 ms.
- 27 combinaciones sintéticas. Back Squat, peso muerto, Split Squat, Step Up, press de banca con barra y mancuernas, dominadas, fondos y jalón a 30, 60 y 120 muestras/s. Se repite la misma trayectoria lineal con sentido invertido para el jalón. Solo se comprueba la aritmética. No se validan patrones humanos.
- Chromium sin pantalla, Playwright. Importación de WebM de 4 s a 30 FPS con un cuadrado de alto contraste. Seguimiento por plantilla, 120 muestras en una ejecución y 118 en otra. Dos subidas detectadas, 0,595 m en 0,90 s frente a 0,60 m en 1 s teóricos, sin filtro. Media 0,661 frente a 0,600 m/s, error aproximado +10 %. El redondeo espacial y el límite de fase adelantan el máximo. El filtrado de mínimos eliminó dos falsas desaceleraciones en este ejemplo. No equivale a validación frente a encoder.
- Cámara virtual de Chromium, grabación de un clip, recuperación del blob y metadatos de vídeo. Persistencia tras recargar de una ficha de deportista, ejercicio, perfil y serie con vídeo. Importación JSON con coincidencia y conservación de la entrada anterior.
- Calibración en interfaz de 100 px con 50 cm, resultado 0,005 m/px. Clic en curva actualizó vídeo y deslizador. Ocultar y reactivar rodilla mantuvo 33 coordenadas sintéticas y el ángulo. Service worker activo y recarga sin conexión de la interfaz. Comprobación de anchura de página a 390, 768, 844 y 1440 px, sin desbordamiento global.

## Experimental y limitaciones

- Sin prueba física en iPhone, iPad, Android, Mac ni Windows, sin instalación real, grabaciones humanas o encoder. El entorno de ejecución restringe descargas externas. La carga del modelo, el esqueleto automático real y su caché no están verificados. La cámara virtual se probó sin MediaPipe. Verifica los 33 puntos y la escala en una grabación de control antes de cualquier uso profesional. Evita decidir cargas o finalizar series únicamente por estas estimaciones.
- Tiempo de presentación del vídeo cuando el navegador lo facilita. El paso manual usa 1/FPS seleccionado y puede ser aproximado. Se pueden perder fotogramas. El directo recompone la serie en el hilo principal y puede ralentizarse. El vídeo grabado y el tiempo del directo pueden presentar desfase. Comprueba el original y recalcula.
- Medidas proyectadas en 2D. Flexión de rodilla, codo y cadera como suplemento del ángulo interno, tobillo como 90° menos el ángulo rodilla-tobillo-punta, hombro respecto al tronco, tronco respecto a la vertical, pelvis como oblicuidad entre caderas. Rotaciones fuera del plano y oclusiones introducen errores. Coordenadas de imagen en px, velocidades en px/s o m/s según escala. Derivadas sensibles al ruido. Selección de segmentos en curvas y resúmenes representa su longitud proyectada en px. La comparación superpuesta solo implementa velocidad. Los indicadores VBT principales mantienen su panel propio.
- La plantilla necesita contraste y desplazamientos moderados. Puede derivar o perder el objeto. Sin interpolación automática de correcciones. La pérdida se calcula respecto a la mejor repetición acumulada. No hay velocidad propulsiva, estimación de fuerza ni diagnóstico de fatiga.
- Pendiente de validar con archivos reales de Harbiz, restauraciones masivas, impresión, voz, comparador y RAM de iOS. No se importaron datos privados. No hay reconocimiento automático, fotos de ficha, zoom específico, ejes oblicuos, exportación de vídeo anotado, sincronización Drive, 1RM ni perfiles carga-velocidad. No hay análisis longitudinal avanzado.

## Siguiente versión

1. Contrastar vídeos reales con referencias de distancia y encoder, medir sesgo y repetibilidad por dispositivo y ejercicio. Ajustar límites concéntricos y filtros de pico.
2. Validar MediaPipe en Safari e incorporar modelo local versionado. Pasar procesamiento a un worker y gestionar memoria por lotes. Comprobar instalación, copias, cuotas y recuperación ante interrupciones.
3. Validar los anclajes múltiples y añadir edición de límites excéntricos. Después incorporar clasificación basada en ejemplos y perfiles individuales de carga.
