# Elite Next Level Motion Lab · 1.1 beta

PWA estática para análisis de movimiento 2D y VBT experimental. La biblioteca local empieza con 68 ejercicios y tres perfiles editables. No contiene fichas reales.

## Guía rápida

1. Abre la aplicación por HTTPS o ejecuta desde esta carpeta `python3 -m http.server 8000 --bind 127.0.0.1` y entra en http://localhost:8000. En Safari usa Compartir → Añadir a pantalla de inicio. En Chrome o Edge usa Instalar aplicación. El HTML portátil es una alternativa de escritorio, sin instalación ni caché de servicio.
2. En Deportistas y Ejercicios puedes crear, buscar, editar, duplicar, archivar, recuperar y eliminar fichas. Para importar, selecciona un JSON con una lista o una propiedad clients, exercises, clientes o ejercicios. Revisa las coincidencias. Se puede omitir el registro o crear una copia. Las importaciones son manuales.
3. En Nuevo análisis selecciona la persona y el ejercicio o déjalos libres. Registra el consentimiento antes de grabar. Fija la cámara lateralmente y mantén el cuerpo y el recorrido completos dentro del encuadre. Empieza con clips de menos de 20 segundos.
4. Importa un original o activa Cámara, graba y finaliza. En Captura puedes seleccionar cámara, altura y FPS solicitados. El dispositivo decide los valores reales. Usa Inicio aquí y Fin aquí para delimitar el análisis sin alterar el original.
5. Con Calibrar toca dos extremos de una referencia en el plano de movimiento e introduce centímetros. Por ejemplo, usa 45 solo si has comprobado que el disco mide 45 cm. Si mueves la cámara, repite la calibración. Sin escala se muestran px y px/s.
6. Para cuerpo elige la referencia y activa MediaPipe. Para la barra toca Marcar carga y después una esquina o detalle bien contrastado al principio del recorrido. Si solo te interesa ese objeto puedes desactivar MediaPipe. Elige el sentido concéntrico. Para el jalón suele ser hacia abajo si sigues el agarre. Ajusta el recorrido mínimo en píxeles por debajo de una repetición y por encima del ruido.
7. Pulsa Analizar. Mantén la pestaña visible. Revisa la trayectoria y el número de repeticiones. Si se pierde la carga, marca de nuevo y analiza un intervalo más corto. Corregir punto permite recolocar una articulación en un instante. Inspeccionar muestra la confianza del punto detectado más próximo.
8. En Variables y perfiles filtra por región, lado o articulación. Las columnas controlan capas, resumen del intervalo, métricas, curva, comparación VBT, informe y exportación. La X o Y visible activa el punto. La geometría sigue disponible internamente. Para duplicar un perfil aplícalo y usa Guardar como. Se asocia al ejercicio y deportista activos, o queda general si están vacíos.
9. Toca una barra para aislar una repetición y la curva para buscar un instante. Corrige los intervalos concéntricos escribiendo pares de segundos con punto decimal, por ejemplo 0.3 1.2, 2.1 3.2. Los mínimos con recuperación son indicios exploratorios. No indican una causa muscular.
10. Guarda la serie antes de cambiar de vídeo. Volver a guardar una serie abierta actualiza esa valoración. Usa Nueva serie para otra toma. En Historial puedes recuperar el vídeo y las muestras. Exporta originales por separado. Imprimir informe permite usar Guardar como PDF en sistemas compatibles.
11. Para directo elige VBT en directo, configura, abre la cámara, calibra y marca la carga o selecciona un punto corporal antes de grabar. Elige voz y aviso si procede. Finaliza y vuelve a analizar si faltan muestras. El inicio de la grabación puede demorarse mientras carga el modelo.

## Datos y distribución

IndexedDB guarda vídeos, perfiles y análisis por origen y navegador. Una copia completa contiene información personal sin cifrar. Protégela y comprueba su integridad antes de borrar nada. La restauración reemplaza la base local. Las copias grandes pueden exceder la memoria de un móvil. Borrar una ficha conserva los títulos históricos. Para retirar esos datos elimina también las sesiones y copias correspondientes. Usa un dispositivo y un origen de confianza. Las páginas bajo el mismo origen web pueden compartir acceso al almacenamiento.

La detección se ejecuta en el navegador. La primera carga requiere jsDelivr para MediaPipe Tasks Vision 0.10.14 y Google Storage para Pose Landmarker Lite. El servicio intenta cachear las descargas. No se envían vídeos a una API de análisis. El seguimiento de contraste y las herramientas manuales funcionan sin el modelo.

Publicación prevista en GitHub Pages desde main, raíz. Para actualizar, cambia la clave de caché en sw.js, publica los ficheros y usa Buscar actualización después de guardar. No publiques copias privadas. Ejecuta las pruebas con `node tests.cjs`.

## Registro de cambios · 15 diciembre 2026

Primera beta. engine.js calcula biomecánica, fases y velocidades. vision.js separa MediaPipe del seguimiento por contraste. store.js gestiona bibliotecas, historial y copias. app.js conecta cámara, anotaciones, perfiles, gráficas y comparador. Identidad tomada del logotipo y colores de Editores Harbiz 6.10.1-rc1, main, índice 5f051419. Sin dependencias del editor en ejecución.

Consulta PRUEBAS.md para el alcance real y el plan de mejora.

TRAIN SMART, LIFT STRONGER, MOVE FASTER, FEEL BETTER.

## Cambios de la v1.1 y guía de uso

- En Velocidad selecciona el orden real de ejecución. Sentadilla y press desde arriba comienzan habitualmente con la excéntrica. Peso muerto desde el suelo o dominada desde suspensión comienzan con la concéntrica. Define el sentido según el marcador seguido. Si eliges Eje en herramientas, toca primero el origen y luego el destino positivo. Repite al cambiar la cámara.
- Marca la carga en varios instantes y pulsa Analizar para reanudar el seguimiento en esos puntos. Al cambiar de plano o desplazar la cámara, empieza otra serie y recalibra.
- En Fases y calidad de captura revisa muestras por segundo, hueco máximo, fases emparejadas y pausa. Se omite la fase complementaria si no existe un emparejamiento continuo o si la separación supera 3 s. Una pausa muy breve puede confundirse con un cambio de sentido. Los controles manuales editan la concéntrica. La excéntrica se calcula automáticamente.
- El pico principal es la mayor velocidad media en ventanas de al menos 100 ms. La sección de fases y el CSV distinguen el máximo instantáneo entre muestras. Los registros antiguos pueden conservar el pico anterior hasta que abras y guardes la valoración de nuevo.
- Selecciona una repetición y otra en Superponer. Activa Comparar en la variable de interés. Elige como eje el tiempo, el porcentaje del recorrido, la distancia o la flexión de rodilla. Con dos repeticiones el tiempo se mide desde el inicio de cada una. Toca una curva para buscar la muestra más cercana. El recorrido puede superar los límites nominales si hay oscilaciones.
- En Ajustar repeticiones y avisos puedes activar límites de velocidad personalizados y un número objetivo de repeticiones. La zona requiere calibración y dos límites válidos. Los avisos dependen del soporte de síntesis de voz.
- La base IndexedDB conserva su nombre y estructura. Mantén el mismo origen, navegador y modo de uso. Exporta una copia privada antes de actualizar. Para distribuir la PWA usa el contenido del ZIP en la raíz y conserva index.html como entrada. El HTML portátil se entrega aparte.
