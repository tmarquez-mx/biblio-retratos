# Biblio-retratos para Zotero 10

Versión de prueba 0.5.2, basada en [Biblio-retratos. Visualizando identidades académicas](https://github.com/tmarquez-mx/biblio-retratos) y en la maqueta de la fase 2. Implementación independiente en JavaScript.

[Descargar Biblio-retratos 0.5.2 para Zotero 10](https://github.com/tmarquez-mx/biblio-retratos/releases/download/zotero-v0.5.2/Biblio-retratos-0.5.2.xpi)

## Trayectorias y exposiciones

- **Ficha interpretativa** incluye el universo bibliográfico, la selección, las reglas de conteo, la representación visual y las limitaciones. En **Autorretrato intelectual**, pulsa una pregunta para añadirla a tu reflexión. Las preguntas se calculan localmente. La comparación considera el periodo anterior con valores visibles. Una ausencia puede deberse a los filtros. La reflexión se conserva al guardar la obra y al exportar la ficha TXT.
- En **Mi galería → Exposiciones**, escribe el título y el texto curatorial, añade obras guardadas y ordénalas con **Subir** y **Bajar**. Pulsa **Guardar exposición** antes de cerrar. El archivo local `exposiciones.json` del perfil enlaza a las obras, sin duplicar sus fotos. Quitar una obra de la exposición conserva el original. Si borras el original de la galería, retira la entrada no disponible antes de presentar o exportar.
- **Presentar** abre la portada y las obras a pantalla completa. Usa las flechas y Esc. **Catálogo PDF** exporta una portada y una página A4 por obra, con imágenes rasterizadas, título, campo y periodo. Revisa antes de compartir cualquier nombre o dato visible en la propia composición. La ficha privada no se adjunta.
- Agrupa por años o intervalos en **Visualización**. En el compositor, selecciona **Crear secuencia por periodos → Animar trayectoria**. Con dos o más periodos fechados puedes reproducir, pausar y guardar un GIF en bucle de 1 a 10 segundos por periodo. La imagen representa cada intervalo por separado. Se omiten los registros sin fecha. El retrato fracturado ya combina varios periodos en una sola imagen y queda fuera de la animación. El GIF usa un fondo blanco bajo la transparencia, 256 colores y un límite de 64 MB para los datos comprimidos. Si lo superas, amplía los intervalos.


## Demostración

Abre **Mi galería → Demostración**. La serie reúne nueve composiciones con seis personajes ficticios de las ciencias sociales y las humanidades de México, Colombia, Argentina, Brasil y Perú. Las fotografías se generaron con IA. BR compuso las obras con 25 lecturas latinoamericanas y fechas de incorporación simuladas. Puedes ver la serie sin conexión, avanzar con las flechas y volver con Esc. Las muestras se mantienen separadas de **Mis obras**.

Con **Probar con mi biblioteca** se cargan la foto y los ajustes del ejemplo en el compositor. Se usan los datos de tu consulta actual. Para el retrato fracturado necesitas al menos dos periodos y para el mosaico necesitas títulos. Si ya tienes una foto en el compositor, guarda los cambios que desees conservar antes de aceptar el reemplazo. La nueva composición solo aparecerá en tu galería si la guardas.

## Edición y exportación

- **Guardar gráfica…** permite elegir PNG, SVG con texto y formas editables o PDF de una página con imagen rasterizada. Los fondos pueden ser blancos, transparentes o personalizados en hexadecimal. Puedes quitar el encabezado y el pie o las etiquetas. Las palabras de la nube son parte de la imagen.
- En el lienzo selecciona **Texto** o **Foto**, arrastra para mover, usa las esquinas para escalar y ↻ para girar. Las guías de centrado solo aparecen en pantalla. **Ampliar** ocupa la ventana de BR. Esc cierra primero el menú abierto y después permite volver al tamaño inicial. Se pueden deshacer o rehacer hasta 40 cambios de diseño con los botones o con Ctrl/Cmd+Z y Ctrl/Cmd+Mayús+Z. Elegir otra foto o quitarla inicia un historial nuevo. La consulta y el recorte automático quedan fuera de este historial.
- **Lienzo y fondo** ofrece 4:5, 1:1, 16:9, 9:16 y A4. El encuadre se ajusta sin deformar la imagen. Las secuencias por periodos mantienen su formato de contacto. En **Opciones de exportación** elige PNG o PDF, escala estándar, 1.5× o 2× y composición completa o capa individual. Las capas se guardan sin fondo y sin título. El fondo propio de una foto opaca se retira con el recorte automático. Un archivo mayor no recupera detalles de una fotografía de baja resolución.
- Para guardar la foto dentro del proyecto, marca **Conservar la foto para editar el proyecto** y pulsa **Guardar retrato**. En **Ver → Editar proyecto** se recuperan la copia local, el diseño y los filtros. La consulta se recalcula con los datos actuales. Cada guardado editable crea otra obra con acceso a **Versión anterior** mientras la conserves. El historial de deshacer solo dura la sesión de edición. Si no marcas la casilla, la obra incluye únicamente el resultado y su ficha con los ajustes.

## Galería fotográfica

Las miniaturas se generan en memoria desde las obras existentes y se presentan en blanco y negro. Desactiva **Miniaturas en blanco y negro** para ver sus colores. La vista individual y las descargas usan el PNG original. Abre una obra, avanza con las flechas izquierda y derecha y vuelve con Esc. En la galería puedes seleccionar dos obras para verlas juntas. La opción **Blanco y negro** en el control de paleta del compositor se aplica a las tintas del texto y los elementos gráficos. La fotografía conserva sus colores.

## Flujo de trabajo

1. En **Depurar datos y agrupar variantes**, selecciona autoría o palabras clave, busca y marca varios registros y escribe un nombre común. La selección se conserva entre búsquedas. Puedes deshacer cada agrupación. Los nombres se unifican antes de contar y solo cuentan una vez por referencia. El botón de limpieza o la actualización restablecen los filtros y las reglas.
2. Puedes omitir etiquetas automáticas y distinguir los nombres de un campo de los registrados en dos. Esta distinción depende del formato de captura en Zotero. Para decisiones individuales usa **Excluir autores**. Las exclusiones conservan las obras y sus coautores. La frecuencia mínima opera por periodo y campo.
3. En **Comparar consultas**, fija A. Conserva el campo y cambia de periodo, colección o filtros para obtener B. La tabla indica los cambios en la proporción de referencias sobre el total de cada consulta. Un valor oculto por un filtro cuenta como cero. En **Años entre edición y adición** se calcula la diferencia por obra, incluso si es negativa. Los registros sin ambos años quedan fuera de esa distribución.
4. En **Ficha interpretativa**, revisa los datos ausentes antes de aplicar exclusiones. Un campo vacío puede ser normal para el tipo de obra. Escribe una reflexión y exporta el TXT. El texto se mantiene al cambiar de periodo en la misma sesión. Revisa la reflexión antes de guardar otra composición.
5. En **Mi galería**, pulsa **+ Guardar composición**, da un nombre y elige guardar la gráfica o el retrato. Pulsa **Bajar** junto a **Ver** para elegir la carpeta y guardar una copia PNG sin abrir ni marcar la obra. Marca dos obras y pulsa **Comparar** para verlas juntas. Si usan el mismo campo verás hasta 30 cambios ordenados por magnitud. Abre una obra para ver su ficha, exportar, renombrar, recuperar parámetros o eliminarla. Recuperar recalcula los datos en la biblioteca actual y exige la misma biblioteca y filtros disponibles. La imagen guardada se conserva intacta. En las obras sin copia de la foto, vuelve a seleccionarla para editar el encuadre.

## Instalación en macOS

1. En Zotero abre **Herramientas → Plugins** (o **Complementos**).
2. En el engrane elige la opción para instalar desde un archivo y selecciona **Biblio-retratos-0.5.2.xpi**. Confirma la instalación.
3. Selecciona una biblioteca y abre **Herramientas → Biblio-retratos…**. Si cambias de biblioteca o modificas registros, usa **Actualizar biblioteca**. Esto restablece los filtros.

Si usas la versión 0.5.1 o una anterior, instala la 0.5.2 manualmente. A partir de esta versión, Zotero puede buscar actualizaciones según tus preferencias. El canal de actualizaciones utiliza [el manifiesto del repositorio](../updates.json). Puedes desactivar o eliminar el complemento desde el administrador de plugins.

## Primera composición

1. Elige **Autoría** y **Nube de palabras**. Prueba primero con toda la biblioteca o limita la consulta a una colección.
2. Abre **Crear biblio-retrato con fotografía**. Elige un PNG con transparencia, JPG o WebP de hasta 32 MB. BR activa **Quitar fondo automáticamente** al iniciar. Desmarca la opción para recuperar el original. Puedes guardar el recorte PNG por separado.
3. Prueba las cuatro miniaturas. Cambiar de plantilla restablece el encuadre. Ajusta tamaño, posición y opacidad. El título y la leyenda son opcionales. En la nube puedes abreviar los nombres a apellidos. Los homónimos pueden aparecer con la misma etiqueta abreviada y mantienen sus frecuencias separadas.
4. **Guardar retrato PNG** genera por defecto una composición vertical de 1800 × 2250 px. **Guardar gráfica** exporta la visualización sola. **Exportar CSV** incluye todas las frecuencias del campo elegido para todos los periodos.
5. Con **Quitar foto** se limpia la vista previa. Si una consulta queda vacía, vuelve a una consulta con resultados para acceder al compositor o cierra la ventana.

## Recorte automático y definición

Todo el procesamiento ocurre dentro de Zotero. El complemento incorpora el modelo MediaPipe Selfie Segmenter de Google y ejecuta sus operaciones en JavaScript en un hilo de trabajo. No requiere aplicaciones auxiliares, credenciales ni descargas al abrir la foto. Los archivos de atribución, la licencia y la huella del modelo están en `../src/model/`. El código utiliza las mismas funciones de Zotero en macOS y Windows. La verificación de escritorio se hizo únicamente en macOS.

- Conserva las imágenes que ya tienen transparencia. El original permanece disponible en memoria para alternar las dos vistas. Si no identifica una persona o falla el modelo, vuelve a la imagen original. La máscara se calcula a 256 × 256 y se aplica a una copia de hasta 2600 píxeles en su lado mayor. Revisa el cabello fino, objetos y fondos complejos antes de exportar.
- En **Retrato tipográfico**, la definición 0 recupera la trama anterior. El ajuste 80 usa una segunda trama de letras pequeñas en las sombras y aumenta el contraste local. El 100 intensifica ese efecto. Para distinguir los nombres baja la definición. Para ver el rostro desde lejos, prueba densidad 9. La ficha y la galería registran los ajustes. La foto original y el recorte no se archivan por separado salvo que elijas exportarlos.

## Capas del compositor

En **Primer plano** elige **Texto al frente** o **Fotografía al frente**. La diferencia se aprecia donde se cruzan ambas capas. **Según la técnica** conserva el orden y los efectos propios de cada diseño. El título y la leyenda permanecen encima.

Selecciona **Texto** o **Foto** para desplegar los ajustes de esa capa y cambiar por separado la opacidad (0–100 %), el tamaño (25–220 %), la rotación (−180° a 180°) y la posición. En el retrato tipográfico, el mosaico y la silueta, **Incluir foto original** permite combinar la trama de letras con la fotografía. Elegir un primer plano explícito también activa la foto.

**Restablecer capas** recupera los valores iniciales de la demostración o los valores predeterminados de la técnica. Conserva la consulta, la foto, la tipografía, la paleta y el título.

## Técnicas de composición

- **Columna ascendente** sitúa los términos junto al retrato. Prueba la orientación diagonal y mueve la foto a la esquina inferior izquierda.
- **Díptico tipográfico** divide el lienzo entre un retrato en blanco y negro y una columna de términos. **Anillos de lectura** repite las palabras alrededor de un disco. La densidad regula el número de anillos.
- Para ver los apellidos en **Memoria de la tinta**, prueba una densidad de 2 y una definición de 56.

- **Retrato tipográfico** forma el rostro con letras y usa la luminosidad de la fotografía para modular la tinta. Para usar autores, elige Autoría. Elige una foto contrastada y ajusta la densidad. En **Silueta bibliográfica** se utiliza la transparencia. Si se desactiva el recorte en fotos opacas, solo se atenúa el fondo casi blanco. Ambos métodos usan hasta 350 valores frecuentes y repiten el texto con fines visuales. La cantidad de repeticiones impresas no expresa la frecuencia.
- **Doble exposición** mezcla la gráfica activa con la imagen. **Constelación académica** distribuye los primeros valores en una órbita y dimensiona los puntos por frecuencia.
- **Mosaico de títulos** toma los títulos del conjunto de obras filtradas. Se repiten o recortan para formar el retrato. Excluir una autoría o subir el umbral de frecuencia no retira sus obras del mosaico. Revisa los títulos antes de compartir la imagen.
- **Retrato fracturado** necesita al menos dos periodos y muestra hasta cinco franjas. Para comparar más periodos, usa otra técnica y pulsa **Crear secuencia por periodos**. Cada página PNG contiene hasta cuatro retratos. Las gráficas se escalan por separado. Consulta la comparación numérica para distinguir cambios de proporción.
- Ajusta tipografía, orientación, densidad y paleta según la técnica. La composición clásica conserva las cuatro plantillas. Los controles tipográficos de esta última se aplican a la nube. Mantén la tabla y la ficha como referencia para interpretar los datos.

## Cómo leer los datos

- Se utiliza la biblioteca local seleccionada. Sin filtros entran todas las referencias bibliográficas regulares, excluyendo papelera, adjuntos, notas y anotaciones. Elegir una colección en Zotero determina la biblioteca. El filtro de colección se elige dentro del complemento.
- Varios tipos se combinan por unión, igual que varias colecciones. Si usas ambos filtros se exige cumplir los dos. La inclusión de subcolecciones se puede desactivar.
- Se cuentan referencias por valor, una vez por registro. Una obra con dos autorías aporta una mención a cada una. Se usa el rol principal que Zotero asigna al tipo de obra. Se incluyen etiquetas automáticas y manuales. Los datos faltantes se informan por separado.
- La fecha de adición usa el año almacenado por Zotero. El rango incluye ambos extremos. Con año inicial, los bloques empiezan allí. Sin él, los lustros y décadas siguen el calendario y los demás intervalos personalizados parten del primer año de la biblioteca. Solo aparecen periodos con registros.
- Las barras muestran hasta diez valores y el gráfico circular hasta ocho más el resto, en proporción a las menciones. La nube intenta colocar los cien valores más frecuentes según el espacio disponible. El retrato puede superponer elementos. La tabla y el CSV conservan los valores completos. La línea de tiempo se activa en los campos de año y en la diferencia de años.
- La frecuencia de registro no mide tiempo de lectura, influencia ni calidad académica.

En **Excluir autores** y en la lista de variantes se muestran hasta 100 coincidencias por bloque. Puedes buscar en toda la lista sin desplegar los bloques siguientes. Las marcas se mantienen al cambiar la búsqueda.

## Privacidad y pruebas

La extensión trabaja localmente sin credenciales web y sin modificar las referencias. Guardar en la galería crea un JSON por composición en la carpeta `biblio-retratos` del perfil de Zotero. Contiene el PNG final, las frecuencias visibles del campo y periodo elegidos, la reflexión, la ficha y los parámetros, incluidas las exclusiones. Esta carpeta no tiene cifrado propio. La opción de proyecto editable incluye una copia PNG sin recortar de hasta 2600 px, sin los metadatos del archivo original. Está desactivada de inicio. El PNG sí puede identificar a la persona. Desinstalar el complemento no elimina las obras guardadas.

Desde la raíz del repositorio ejecuta `node test.js` para probar los cálculos sin empaquetar. Se probó la interfaz cargando una copia de las fuentes desde una carpeta en un perfil temporal de Zotero 10.0.10. Los ejemplos corresponden a registros ficticios.



Probada con Zotero 10.0.10 en macOS y Windows 11 mediante Parallels al 200 % de escala. La ventana se adapta al espacio disponible. El compositor reserva el encabezado en Anillos de lectura y ajusta el encuadre lateral de la composición clásica. Revisa el contorno del cabello y los hombros antes de guardar un recorte automático.
