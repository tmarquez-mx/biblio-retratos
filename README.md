<div align="center">
  <img src="src/logo-br.png" width="96" alt="Logotipo de Biblio-retratos">
  <h1>Biblio-retratos</h1>
  <p><strong>Visualizando identidades académicas</strong></p>
  <p>Una extensión de Zotero 10 para explorar tu biblioteca y componer retratos con las palabras que la habitan.</p>
  <p><a href="https://github.com/tmarquez-mx/biblio-retratos/releases/download/zotero-v0.5.2/Biblio-retratos-0.5.2.xpi"><strong>Descargar el complemento · 0.5.2</strong></a>　 /　 <a href="docs/guia.md">Guía de uso</a>　 /　 <a href="README-anterior.md">README original</a></p>
</div>

<p align="center">
  <img src="src/demo/type.jpg" width="32%" alt="Memoria de la tinta. Rostro formado por líneas de texto en blanco y negro.">
  <img src="src/demo/rise.jpg" width="32%" alt="La risa y la palabra. Una estudiante junto a una columna diagonal de apellidos.">
  <img src="src/demo/split.jpg" width="32%" alt="El otro lado de la página. Un retrato partido entre la fotografía y los nombres de la biblioteca.">
</p>

*Memoria de la tinta · La risa y la palabra · El otro lado de la página*<br>
Tres composiciones hechas en Zotero con personajes ficticios y referencias de demostración.

## ¿Quiénes aparecen en tu biblioteca?

¿Qué autoras se repiten en tus referencias? ¿Qué temas aparecen al pasar de la maestría al doctorado? ¿Qué cambia si miras una sola colección? Biblio-retratos nació en las humanidades digitales para investigar estas preguntas a partir de nuestras prácticas de lectura, escritura y archivo.

Para empezar, elige una colección, una fotografía y una pregunta. Puedes hacer todo el recorrido dentro de Zotero, incluso sin conexión.

## Instalación y primer retrato

1. Descarga [Biblio-retratos-0.5.2.xpi](https://github.com/tmarquez-mx/biblio-retratos/releases/download/zotero-v0.5.2/Biblio-retratos-0.5.2.xpi) y conserva la extensión `.xpi`.
2. En Zotero 10, abre **Herramientas → Plugins** o **Complementos**. En el engrane elige **Instalar desde archivo**, selecciona el archivo y confirma.
3. Selecciona una biblioteca y abre **Herramientas → Biblio-retratos…**.
4. En **Mi galería → Demostración**, abre *La risa y la palabra* y pulsa **Probar con mi biblioteca**. Verás los nombres de tu consulta en la composición. Puedes sustituir la foto y ajustar las capas.

> **Versión de prueba 0.5.2** · Probada con Zotero 10.0.10 en macOS y Windows 11 mediante Parallels al 200 % de escala. Si usas la versión 0.5.1 o una anterior, instala la 0.5.2 manualmente. A partir de esta versión, Zotero puede buscar actualizaciones según tus preferencias. [Notas de la versión](https://github.com/tmarquez-mx/biblio-retratos/releases/tag/zotero-v0.5.2)

## 01　Explora los datos

El resumen distingue las referencias, los valores distintos, las ocurrencias visibles y las referencias sin dato en origen. En autoría, cada nombre se cuenta una sola vez por obra. Varias formas de un nombre pueden corresponder a la misma persona.

Elige entre siete campos de análisis y delimita el periodo de adición. En **Autoría** puedes agrupar variantes de un nombre y excluir autores de la visualización sin editar las referencias. Consulta las frecuencias en la tabla o expórtalas a CSV.

![Consulta de autoría en Zotero con filtros de colección y fecha y una gráfica de barras](docs/capturas/consulta.png)

**Una pista para interpretar los resultados.** Si importaste cien referencias el mismo día, la gráfica mostrará un pico en la fecha de adición. Ese pico documenta el momento de registro. Para explorar cuándo se publicaron esas obras, cambia a **Año de edición**.

## 02　Compón con fotografía y texto

Abre la franja verde **Crear biblio-retrato con fotografía**. Elige una imagen JPG, PNG o WebP. Prueba el recorte automático y decide qué capa va al frente. En el editor ampliado puedes mover, girar y cambiar el tamaño de cada capa.

![Editor ampliado de BR con la fotografía seleccionada y los ajustes de tamaño, posición y rotación](docs/capturas/editor-rise.png)

<details>
<summary><strong>Ver el retrato tipográfico en el compositor</strong></summary>

En **Retrato tipográfico**, la luminosidad de la fotografía determina dónde se concentra la tinta. Acércate para leer las palabras y aléjate para reconocer el rostro.

![Retrato tipográfico en blanco y negro creado con el compositor de Zotero](docs/capturas/editor-type.png)

</details>

## 03　Guarda y comparte

| Si quieres… | Elige… |
| --- | --- |
| Guardar la imagen en tu equipo | **Guardar retrato PNG** y una carpeta de destino |
| Volver a editar el retrato con su foto | **Guardar en mi galería…** y **Conservar la foto para editar el proyecto** |
| Llevar la gráfica a otro programa | **Guardar gráfica…** y fondo transparente en PNG o SVG |
| Comparar etapas de tu trayectoria | Agrupa por años y usa **Crear secuencia por periodos** |
| Preparar una exposición | **Mi galería → Exposiciones** para ordenar las obras y exportar un catálogo PDF |

<details>
<summary><strong>Recorrer las nueve composiciones de demostración</strong></summary>

Los seis personajes ficticios representan a estudiantes de posgrado e investigadores de ciencias sociales y humanidades de América Latina. Cada ejemplo se puede recrear con las herramientas del complemento.

![Galería de demostración de BR con nueve composiciones reproducibles en Zotero](docs/capturas/serie.png)

</details>

## Tus datos y tu fotografía

El complemento consulta la biblioteca local. El recorte se procesa en tu equipo con un [modelo incluido](src/model/NOTICE.txt). BR no pide una clave de Zotero ni envía tu foto a un servidor.

La galería guarda las obras y sus fichas en la carpeta `biblio-retratos` del perfil de Zotero. La opción de conservar una copia de la foto para editarla después está desactivada inicialmente. Antes de compartir una obra, revisa qué nombres, títulos y datos personales aparecen en ella.

## Proyecto y documentación

- [Guía completa del complemento](docs/guia.md) · Técnicas, filtros, edición y exportación.
- [README original de la aplicación web](README-anterior.md) · Marco conceptual, trayectoria, créditos y referencias. Las instrucciones de registro de esa etapa corresponden a la aplicación web.
- [Propuesta de composición fotográfica](BR_Fase2.md) · Antecedentes del compositor.
- [English · Original web project](https://github.com/tmarquez-mx/Biblio-retratosEV)

<details>
<summary><strong>Código fuente, pruebas y empaquetado</strong></summary>

El [código fuente](src/) incluye el compositor, las imágenes de demostración y el modelo de segmentación con su [licencia](src/model/LICENSE.txt). Para ejecutar las pruebas y crear el instalador desde la raíz del repositorio, usa Node.js, un intérprete de shell compatible con POSIX, zip y unzip.

```sh
node test.js
sh build.sh
```

El segundo comando genera `Biblio-retratos.xpi`. Para usar BR basta con instalar el archivo publicado en GitHub.

</details>
