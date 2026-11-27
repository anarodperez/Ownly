# Ownly interface

Ownly es una app móvil de uso diario. Su interfaz debe sentirse organizada, calmada y directa: facilita tareas frecuentes de casa sin convertir cada acción en un formulario largo.

## Visual system

- **Color:** superficies violeta azuladas sobre fondos ligeramente teñidos; el morado identifica acciones y navegación, con verdes para ingresos/compras y tonos cálidos solo para incidencias. Claro y oscuro son paletas completas.
- **Light palette:** fondo `#F6F5FA`, superficie `#FFFFFF`, superficie secundaria `#EFEDF5`, texto `#1C1B22`, texto secundario `#6B6878`, acento `#6750A4`.
- **Dark palette:** fondo `#1A1425`, superficie `#241D33`, superficie secundaria `#302741`, texto `#F2F0F8`, acento `#C2B3F2`, azul `#A9BCEC`.
- **Section header:** franja morada a todo el ancho, marca Ownly y nombre en la primera fila, nombre e icono de la sección con botón azul de añadir en la segunda.
- **Typography:** sistema nativo, alineado con Material 3 en Android; títulos de 28–34sp, secciones 18sp, contenido 14–16sp y detalle 12–13sp.
- **Layout:** navegación inferior compacta con cinco destinos (inicio, dinero, comidas, listas y casa); inventario dentro de casa y compra, tareas, limpieza y calendario dentro de listas. Encabezado propio por sección, secciones agrupadas por tarea y listas para registros. Objetivos táctiles de 48dp o más.
- **Shapes:** radios suaves diferenciados por función, con contenedores amplios para resúmenes y superficies discretas para listas. Sin sombras decorativas.

## Interaction

- La navegación entre pestañas no se anima. El botón responde con una compresión sutil de 120ms y respeta la preferencia de movimiento reducido del sistema.
- Formularios ocasionales usan una hoja inferior con cierre visible, toque exterior y botón Atrás de Android.
- Los cambios de tema afectan la app completa de inmediato.
- Las listas vacías explican qué se puede guardar; los fallos de sincronización conservan el contenido local y permiten reintentar.

## Content

Usar español sencillo, euros, fechas locales y categorías concretas. Los datos de demostración se identifican como ficticios en la documentación, nunca como información real de la vivienda.
