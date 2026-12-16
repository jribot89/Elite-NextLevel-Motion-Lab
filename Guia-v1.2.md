# Motion Lab v1.2 RC1 · Guía de uso y publicación

## Vídeo, VBT y comparación

1. Pulsa Importar vídeo en Nuevo análisis. Pose se inicia al decodificar el primer fotograma. Reproduce o desplázate por el vídeo mientras se generan las muestras de vista previa. Para obtener tablas, repeticiones, gráficas y exportaciones completas, pulsa Analizar.
2. Usa Puntos, Conexiones, Ángulos, Cuadrícula, Trayectoria y VBT para controlar las capas. En Variables y perfiles selecciona Vídeo para los ángulos que quieras ver. Seleccionar articulación permite tocar un punto y a continuación corregir su posición.
3. Para VBT, marca una referencia de la carga y calibra dos puntos del mismo plano. Si la vertical coincide con la gravedad, activa la confirmación específica de VMP. El módulo usa la aceleración vertical de la carga para estimar la fase propulsiva. Si no puede calcularla, verás un guion.
4. Si necesitas modificar las fases, edita los intervalos concéntricos o excéntricos en segundos del vídeo. Puedes anotar un intervalo propulsivo y obtener su media por separado. El marcador manual no sustituye el resultado de la estimación física.
5. Durante la reproducción posterior, se mantiene la VMP de la última repetición finalizada. El pico es opcional. Para oír el grave por debajo y el agudo por encima, configura mínimo y máximo, activa Pitidos y pulsa Activar audio. Los avisos requieren una repetición con VMP calculada y se emiten en reproducción hacia delante al cruzar su fin. Los resultados provisionales, saltos en la línea temporal y repeticiones ya anunciadas quedan excluidos.
6. Selecciona una repetición y abre Fotogramas clave para generar capturas. En Comparador, carga dos series, elige una repetición por vídeo y pulsa Ambas series. Se alinean las fases concéntricas usando la duración de cada una.

## Salto y Carrera

1. Abre el módulo, importa o graba. La cámara solicita automáticamente 240, 120 y 60 FPS en ese orden. Consulta Captura y procesamiento para ver pista, archivo y muestras de análisis. El menú admite una solicitud manual. Si el navegador no ofrece alta velocidad, graba con la cámara lenta nativa y conserva el original. [Guía de cámara del iPhone](https://support.apple.com/en-euro/guide/iphone/iph61f49e4bb/ios)
2. Analiza el vídeo si quieres usar puntos o detección preliminar. Con cámara fija y suelo visible, marca el suelo sobre el vídeo y pulsa Detectar eventos. Revisa y corrige el contacto y el despegue, o añade eventos manualmente en el instante mostrado. En carrera asigna el lado a cada evento manual.
3. Confirma la escala temporal. Usa factor 1 para tiempo real. Si sabes que la exportación convirtió una captura de 120 FPS en vídeo a 30 FPS con duración cuatro veces mayor, usa factor 0,25. El FPS codificado por sí solo no permite determinar si ocurrió esa transformación.
4. En saltos horizontales y carrera en campo, calibra el plano y registra la X de cada referencia de contacto con el suelo en píxeles. La X sugerida del punto del pie es una ayuda. Comprueba el punto exacto antes de utilizar la distancia. En saltos verticales la altura por vuelo presupone altura similar del centro de masas en despegue y aterrizaje. El RSI se expresa como altura/tiempo de contacto y el RSI modificado como altura/tiempo desde el inicio marcado hasta despegue. Ambos en m/s.
5. Guarda el vídeo y la valoración. El histórico permite volver a abrirla. Usa CSV, JSON o Imprimir / PDF para salidas individuales. En Test de rendimiento puedes exportar el Excel del deportista, que incluye las valoraciones de salto y carrera registradas.

## Calculadora RM

Introduce kilos, repeticiones y RIR opcional. Puedes elegir una de las seis fórmulas o la media como referencia y llevarla al cálculo de porcentajes. Escribe porcentajes separados por espacios o indica un intervalo. El peso de la barra y los discos definen la combinación por lado. El algoritmo redondea hacia abajo y supone que hay pares suficientes de cada tamaño. El cálculo inverso usa los campos de carga e intensidad conocidas. Las estimaciones guardadas se distinguen de los máximos reales y las estimaciones VBT importadas del histórico.

## Probar la candidata, publicar y restaurar

**Prueba aislada.** Descomprime el ZIP en una carpeta nueva. Desde esa carpeta ejecuta `python3 -m http.server 8000` y abre http://localhost:8000. Para iPhone usa un origen HTTPS independiente, por ejemplo GitHub Pages de un repositorio de pruebas, en el que publique la rama que elijas. Sube el contenido íntegro y conserva la jerarquía de vendor y vendor/wasm. Una subcarpeta de la web operativa comparte origen y puede compartir IndexedDB, por lo que una prueba aislada requiere otro origen o perfil de navegador.

**Publicación tras autorización.** Guarda tus valoraciones desde Configuración → Copia completa en la web actual. Conserva el respaldo del código y el ID del commit publicado. Sube los archivos descomprimidos de la v1.2 a la raíz de la rama main y conserva vendor/wasm. Desde la web móvil puedes subir los archivos principales y luego entrar en vendor y vendor/wasm para subir ambas tandas. Comprueba que Pages despliega el nuevo commit. Abre la URL habitual, usa Buscar actualización y comprueba la etiqueta v1.2 RC1, un vídeo conocido y el histórico.

**Restauración.** Revierte el commit de publicación de v1.2 en GitHub para volver al árbol anterior y deja que Pages despliegue. Si subiste la versión en varios commits, revierte todos los que formen esa publicación en orden inverso. Como referencia, el ZIP de respaldo contiene el árbol exacto del commit 4d6ad8e. Si la PWA conserva un shell en caché, cierra las pestañas de la app y busca la actualización del service worker. Se puede desregistrar el service worker desde las herramientas del navegador sin borrar IndexedDB. Usa Importar copia únicamente si necesitas restaurar datos, ya que el importador reemplaza el contenido almacenado.
