<!-- source: features.md 7fce9297767f -->

# Funciones

Una app de estudio bíblico para macOS y Windows, para leer Biblias, comentarios, diccionarios y libros junto a tus propias notas. Trae una biblioteca de ellos, así que funciona sin instalar nada más: la [guía de la Biblioteca](library.md#built-in-modules) los enumera. También lee módulos en los formatos de e-Sword X: los que añadas tú y, en un Mac, la biblioteca de e-Sword X si la tienes. Nunca los modifica: tu diario, tus resaltados y tus planes se guardan aparte.

<!-- github -->
**Contenido:** [Primer inicio](#first-run) · [Actualizaciones](#updates) · [En Windows](#on-windows) · [Moverse por la app](#getting-around) · [Idiomas](#languages) · [Ayuda a revisar una traducción](#help-check-a-translation) · [Ajustes](#settings) · [Sincronizar con el teléfono](#sync-with-your-phone) · [Licencia y créditos](#licence-and-credits)
<!-- /github -->

| Página | Qué contiene |
|---|---|
| [Primeros pasos](getting-started.md) | Recorridos paso a paso por todo lo que hace la app |
| [Tutoriales](https://two-edged-sword.davies.co.za/tutorials/) | En el sitio web: cinco tutoriales, cada uno una tarea real con una imagen para cada paso |
| [Lectura](reading.md) | Leer con el panel de estudio, libros y devocionales, Escuchar, cantos para el capítulo |
| [Estudio](study.md) | Comparar traducciones, Buscar, Estudio de palabras |
| [Traducciones y manuscritos](manuscripts.md) | Diferencias con la KJV, griego y hebreo, Historia de la KJV, los Targumes y el Talmud |
| [Diario](journal.md) | Entradas vinculadas a versículos, sincronizadas con apps de notas en Markdown como [Brainstead](https://brainstead.davies.co.za/) e impresas como PDF |
| [Tiempo a solas con Dios](quiet-time.md) | Planes de lectura, música de adoración, el recordatorio, la barra de menús |
| [Oración](prayer.md) | Tu lista de oración: categorías, motivos, oraciones respondidas, orar por todo |
| [Preguntas](ask.md) | El asistente de IA y lo que envía |
| [Biblioteca](library.md) | Tus módulos, cómo añadir y crear más |

## Primer inicio

<!-- mac -->
La app está notarizada por Apple, así que se abre como cualquier otra app de Mac.

Después, macOS pide permiso una vez para cada cosa que usa la app:

| Solicitud | Cuándo | Para qué |
|---|---|---|
| Acceder a datos de otras apps | Primer inicio, si e-Sword X está instalado | Leer la biblioteca de e-Sword X |
| Carpeta Documentos | Primera vez que se guarda el diario | El diario, en Documentos › Two-edged Sword |
| Notificaciones | Al activar el recordatorio diario | El [recordatorio](quiet-time.md#daily-reminder) |
| Controlar Music | Primer canto de adoración | [Música de adoración](quiet-time.md#worship-music) |

Lo que se haya rechazado por error se puede permitir en Ajustes del Sistema › Privacidad y seguridad.
<!-- /mac -->

<!-- windows -->
La app no tiene firma de código. Si Windows dice que protegió tu PC al ejecutar el instalador, haz clic en **Más información** y luego en **Ejecutar de todas formas**. Se instala solo para tu cuenta, no necesita contraseña de administrador y no pide ningún otro permiso.
<!-- /windows -->

## Actualizaciones

- La app busca una versión nueva una vez al día y poco después de abrirse.
- Cuando la hay, cuenta las novedades la próxima vez que su ventana está al frente y ofrece **Instalar y reiniciar**, **Más tarde** (vuelve a preguntar al día siguiente) u **Omitir esta versión**. Esc equivale a Más tarde.
- Al instalar se muestra el progreso de la descarga, se guarda tu trabajo y se reinicia la app.
- **Buscar actualizaciones…** busca al instante. Está al pie de Ajustes y en el <!-- mac -->menú de la app<!-- /mac --><!-- github --> en un Mac o en el <!-- /github --><!-- windows -->menú del área de notificación<!-- /windows --><!-- github --> en Windows<!-- /github -->.<!-- windows --> Una actualización se instala con una ventana de progreso y vuelve a abrir la app.<!-- /windows -->
- Una actualización espera mientras Preguntas está respondiendo o se está creando el índice de búsqueda.

<!-- windows -->
## En Windows

Funciona igual en Windows, salvo por esto:

| | En Windows |
|---|---|
| Atajos | Ctrl en lugar de ⌘, como los muestran los menús y la ayuda |
| e-Sword | Los módulos de e-Sword para Windows no se pueden leer: su texto está cifrado. Los módulos en los formatos de e-Sword X funcionan, en tu carpeta de módulos ([Añadir módulos](library.md#adding-modules)) |
| Tus datos | En `%APPDATA%\Two-edged Sword`. Al desinstalar con **Delete the application data** marcado, se borran; tu diario en Documentos se queda |
| Voces | Las de Windows: añade más, incluidas hebreo y griego, como explica [Mejores voces](reading.md#better-voices) |
| Ortografía | El corrector ortográfico de Windows. La gramática la revisa Harper, como en un Mac |
| Cantos de adoración | Los archivos de música de tu carpeta Música, reproducidos por la app ([Música de adoración](quiet-time.md#worship-music)) |
| La ventana | Sin barra de título: minimizar, maximizar y cerrar están arriba a la derecha. Arrastra la parte vacía de la barra superior para mover la ventana y haz doble clic en ella para maximizarla. Pasa el puntero sobre maximizar para ver los diseños de ajuste de Windows 11 |
| El icono de la barra de menús | En el área de notificación, junto al reloj, con Ayuda y Buscar actualizaciones… |
| Preguntas | Cada herramienta de IA se instala en tu cuenta de Windows ([Preguntas](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Moverse por la app

| Teclas | Qué hace |
|---|---|
| ⌘1 a ⌘9 | Cambiar de pantalla |
| ⌘K | Ir a una referencia, palabra, número de Strong o comando |
| ⌘[ y ⌘] | Atrás y adelante, a donde estabas |
| ⌘, | Ajustes |
| ⌘+ y ⌘− | Texto de lectura más grande o más pequeño: la Biblia, los libros, el diario y el panel de estudio |
| ⌘P | Reproducir o pausar la lectura en voz alta ([Escuchar](reading.md#listen)) |
| ? o ⌘? | Ayuda para la pantalla en la que estás |

- **Atrás** y **Adelante** están arriba a la izquierda.
- La **barra lateral** enumera tus marcadores y capítulos recientes. Pasa el puntero sobre uno para ver una vista previa; × lo quita. Un capítulo reciente se abre en la Biblia en que se leyó.
- Pasa el puntero sobre cualquier control para ver qué hace.
- El **?** de arriba a la derecha abre la ayuda junto a la pantalla, en la parte correspondiente a esa pantalla. Escribe para buscar en todas las guías. **Primeros pasos** y **Todos los temas** abren las demás guías. **Preguntar sobre Two-edged Sword**, al pie, se lo pregunta al asistente. Esc la cierra.
<!-- mac -->
- El menú **Help** también tiene **Two-edged Sword Website**. **About Two-edged Sword**, en el menú de la app, muestra la versión.
<!-- /mac -->

## Idiomas

- **Idioma**, en [Ajustes](app:settings#appearance), cambia la interfaz entre el inglés y otros cincuenta y cuatro idiomas. Cada uno aparece en su propia escritura: Español, 简体中文, العربية, עברית.
- Todos están traducidos por completo, pero la mayoría aún no los ha revisado alguien que hable el idioma, así que algunas expresiones pueden sonar raras o ser incorrectas. El menú los marca como «aún sin revisar».
- Los nombres de los libros en la barra lateral, el lector y los selectores aparecen en el idioma de la interfaz: 創世記 en japonés, Бытие en ruso.
- Al cambiar de idioma, la traducción predeterminada también pasa a ser la Biblia más usada en ese idioma, si tu biblioteca tiene una.
- العربية (árabe), עברית (hebreo) y ܣܘܪܝܝܐ (siríaco) se leen de derecha a izquierda: todo el diseño se invierte, mientras que cada Biblia conserva su propia dirección.
- Aparte de la Biblia predeterminada, el idioma de la interfaz no cambia nada más. Las Biblias, los comentarios y tu diario se quedan en sus propios idiomas, y lo que escribes nunca se traduce.
- Las guías de ayuda y la app del teléfono también aparecen en el idioma de la interfaz; la app del teléfono sigue el idioma del propio teléfono hasta que elijas otro en sus Ajustes. El menú de la app en el Mac está en inglés por ahora.

## Ayuda a revisar una traducción

Si hablas alguno de los idiomas, puedes ayudar a otros a leer la app en él.

- Recorre la app en tu idioma y anota lo que esté mal, sea confuso o suene poco natural.
- Revisa y cambia la traducción en la [página de traducción](https://translate.two-edged-sword.workers.dev), en tu navegador web. Muestra la aplicación en inglés y en tu idioma, una al lado de la otra, y te dice qué hacer.
- Tu nombre aparece en las notas de la versión cuando sale una nueva con tus cambios.
- Cuando alguien haya revisado un idioma entero, se le quita la marca «aún sin revisar», con su nombre si lo desea.

## Ajustes

Las secciones de Ajustes, en orden:

- **[Apariencia](app:settings#appearance)**: tema, [idioma](#languages), fuente y tamaño de lectura, palabras de Jesús en rojo, inglés bajo cada palabra en las Biblias griegas y hebreas, si los versículos copiados incluyen sus números, y un versículo por línea o párrafos.
- **[Biblias](app:settings#bibles)**: la traducción predeterminada, hasta tres favoritas, las columnas de [Comparar](app:compare) y cuántos módulos se leen.
- **[Resaltados](app:settings#highlights)**: un nombre para cada uno de los ocho colores, como el tema que marcas con él («Promesas»).
- **[Escucha](app:settings#listening)**: la voz, las voces naturales sin conexión que se pueden descargar, las voces de hebreo, griego y latín, las pronunciaciones, la velocidad y, durante la lectura en voz alta: resaltar cada palabra, seguir con el capítulo o la entrada del diario siguiente, leer los números de versículo. También las imágenes que se muestran mientras suena un canto, con un versículo debajo de cada una y la Biblia de la que procede.
- **[Diario](app:settings#journal)**: dónde se guardan las entradas, las notas junto a los versículos y la revisión gramatical.
- **[Asistente de IA](app:settings#ai-assistant)**: qué herramientas están instaladas, el modelo predeterminado, qué puede leer y enviar Preguntas, si sugiere una siguiente pregunta, y tus chats ([Preguntas](ask.md)).
- **[Tiempo a solas con Dios](app:settings#quiet-time)**: el recordatorio diario y qué hacer cuando te atrasas.
- **[Teléfonos y tabletas](app:settings#phones-and-tablets)**: emparejar un teléfono y los dispositivos emparejados, con la última vez que cada uno se sincronizó ([Sincronizar con el teléfono](#sync-with-your-phone)).
- Al final: la versión de la app, su licencia, **Sitio web** y **Buscar actualizaciones…**.

## Sincronizar con el teléfono

La app del teléfono, para iPhone, iPad y Android, mantiene igual que en este equipo:

- los marcadores y los resaltados
- el diario: las entradas escritas o cambiadas en un teléfono se guardan aquí en los archivos de tu diario
- la lista de oración
- los planes de lectura, los días marcados y los pasos del Tiempo a solas con Dios
- los sitios web de devocionales que hayas añadido
- Recientes y el capítulo en el que vas en cada libro

Los cantos de adoración y el versículo final de hoy, elegidos aquí, se envían al teléfono para escucharlos y leerlos.

Para emparejar un teléfono o una tableta:

1. En [Ajustes › Teléfonos y tabletas](app:settings#phones-and-tablets), haz clic en **Mostrar un código de emparejamiento**.
2. En la app del teléfono, ve a ☰ › Ajustes › Sincronización, toca **Emparejar con tu equipo** e introduce el código.

- El código funciona durante 2 minutos, mientras Ajustes esté abierto. Si se introduce mal cinco veces, deja de funcionar: muestra uno nuevo.
- Mientras no haya un dispositivo emparejado ni un código a la vista, este equipo no escucha a ningún teléfono.
- La sincronización está cifrada, así que nadie más en la red Wi-Fi puede leerla.

Después, se sincroniza sola siempre que la app del teléfono esté abierta en la misma red Wi-Fi que este equipo, con Two-edged Sword en marcha aquí.

- Un cambio hecho en un teléfono llega a tus otros teléfonos a través de este equipo.
- Si lo mismo se cambió en dos sitios, gana el cambio más reciente. Una entrada del diario cambiada en dos sitios se guarda dos veces: la de este equipo y la del teléfono como copia titulada "(from iPhone)".
- La sincronización solo quita algo cuando se eliminó en la app. Una entrada del diario eliminada en otra app de notas vuelve a aparecer.
- Antes de que una sincronización cambie los archivos del diario, guarda una copia de ellos.
- Si la carpeta del diario cambia en Ajustes, las entradas de los teléfonos se guardan en la carpeta nueva.

Ajustes › Teléfonos y tabletas muestra la última sincronización de cada dispositivo: «Sincronizado hace 2 min · 3 enviados, 1 recibidos», o por qué falló. Cuando algo no va bien, aparece un punto en **Ajustes** en la barra lateral. Ámbar significa que la última sincronización de un dispositivo falló o que lleva más de una semana sin sincronizarse; rojo significa que te necesita. Su información sobre herramientas dice qué dispositivo es; al hacer clic se abre Teléfonos y tabletas.

## Licencia y créditos

Two-edged Sword es software libre bajo la Licencia Pública General de GNU, versión 3 o posterior.

- Puedes usarlo, compartirlo y modificarlo.
- Todo lo que distribuyas, modificado o no, debe seguir siendo libre bajo la misma licencia, con su código fuente.
- Se ofrece sin ninguna garantía.
- La licencia está en `LICENSE` en el código fuente y en [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Las Biblias y los libros mantienen sus propias condiciones:

| Qué | Condiciones |
|---|---|
| Los módulos integrados | Dominio público, la mayoría. El ⓘ de cada módulo en la pantalla Biblioteca indica de dónde procede. Las portadas se dibujaron para la app, con fuentes de Google Fonts (SIL Open Font License). Con licencia abierta: los lugares, las referencias cruzadas y los lugares de los mapas de OpenBible.info (CC BY), el inglés palabra por palabra de STEPBible (CC BY), las formas de palabra de la Septuaginta de GLAUx en LXX-Brenton+ (CC BY-SA), la Biblia hebrea de Ginsburg (Apache 2.0 y GPL 3), Miqra según la Masorá de Wikisource en hebreo (CC BY-SA). Solo uso no comercial: Vulg-C+, cuyo etiquetado procede de un modelo entrenado con el treebank PROIEL (CC BY-NC-SA), y Targum+ y Ps-Jon+, cuyo inglés procede en parte de una digitalización del diccionario de Jastrow (CC BY-NC); deja los tres fuera de cualquier versión que se venda |
| Módulos creados con los scripts del código fuente | Según indique cada script: la mayoría de dominio público o CC BY (STEPBible, Open Scriptures), algunos para estudio personal |
| Los módulos de e-Sword X | La licencia de e-Sword: se leen donde e-Sword los guarda, nunca se copian |
| Las voces naturales sin conexión | Kokoro: Apache 2.0 (sus datos de eSpeak NG, GPL 3). Hebreo (BlueTTS): MIT, su decodificador de audio BigScience OpenRAIL-M, la vocalización por RenikudPlus (Apache 2.0), voces de LibriTTS-R (CC BY 4.0). Griego (Pocket): CC BY 4.0, de Pocket TTS de Kyutai, voces de Mozilla Common Voice (CC0). No deben usarse para suplantar a una persona real ni para hacer pasar lo que dicen por una grabación real |

Las fuentes de la app están bajo la SIL Open Font License.

Gracias a Rick Meyers por e-Sword ([Gracias a e-Sword](library.md#thanks-to-e-sword)).

Gracias a Tony Liu ([feitonyliu](https://github.com/feitonyliu)) por las traducciones de la app a 55 idiomas y por sus voces naturales sin conexión en diez idiomas.
