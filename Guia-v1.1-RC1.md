# Elite Next Level Motion Lab v1.1 RC1

1. Elige deportista, ejercicio y plano. Importa un clip corto o usa la cámara. Activa MediaPipe en Captura y pulsa Analizar.
2. Usa Puntos, Conexiones y Mostrar 33 puntos para ajustar el vídeo. Si aparecen varias personas, detén el vídeo, usa Elegir deportista sobre la cadera y fija el inicio en ese instante. Revisa cambios de identidad tras cruces u oclusiones.
3. Para VBT, marca una referencia de la carga. Calibra dos puntos de distancia conocida en su plano. Selecciona dirección y orden de fases. Confirma la vertical y el marcador externo para calcular la VMP estimada. Usa Media concéntrica si quieres medir la pérdida de forma provisional en directo.
4. Guarda la valoración. Puedes seleccionar variables por finalidad y buscar coincidencias con repeticiones etiquetadas desde Reconocimiento mediante ejemplos.
5. En Test de rendimiento elige modalidad, persona, ejercicio y métrica. Marca las series técnicamente válidas. Para el 1RM real selecciona singles máximos válidos. Para estimaciones introduce el umbral individual de la misma métrica. Quick Test necesita una serie y solo estima un máximo diario con un perfil incremental comparable. Revisa las cargas propuestas antes de incorporarlas a tu programación.
6. Descarga el Excel desde Test de rendimiento. Filtra por fechas y ejercicio o marca Todos los ejercicios. Para conservar vídeos y datos íntegros usa Configuración → Copia completa.

## Actualización

Antes de sustituir los archivos, guarda una copia privada desde la PWA de producción. Descomprime el paquete y conserva la estructura, incluida vendor. Para una prueba local ejecuta python3 -m http.server 8000 en la carpeta y abre http://localhost:8000. Para actualizar en Pages usa la misma ruta de producción y busca actualizaciones después de guardar. En iPhone, instala desde Compartir en Safari. Para preparar el uso sin conexión, analiza primero un clip con conexión en el dispositivo.

IndexedDB conserva el nombre MotionLab1 y sus tres almacenes. Las valoraciones nuevas añaden fecha, esquema y versión de algoritmo. Las antiguas se pueden abrir y recalcular. Para cambiar de navegador u origen, usa la copia privada. El almacenamiento de iOS puede ser eliminado por el navegador.
