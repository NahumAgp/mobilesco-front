# Productos y costos

Guías para preparar catálogos, crear y mantener productos, completar su estructura de fabricación y consultarlos en el catálogo.

## Orden para dar de alta un producto
<!-- permiso: VIEW_PRODUCTS | icono: bi-list-ol -->

Para crear un producto, sigue esta secuencia:

1. Crea o identifica la [línea](#lineas-de-producto) donde irá. La línea se administra desde su propia pantalla.
2. En **Nuevo producto**, selecciona un modelo existente o crea uno. El asistente permite agregar la familia y subfamilia que falten.
3. Selecciona al menos un nivel/tamaño, material y color. Revisa las combinaciones, agrega imágenes si las tienes y confirma el alta en [Crear productos](#crear-productos).
4. Abre la ficha del [modelo](#modelos) o de cada [producto](#productos) para comprobar los registros creados.

El alta termina al crear las variantes. La preparación para cotizar se realiza después, completando insumos y operaciones y revisando la [hoja de costos](#hoja-de-costos).

## Preparar catálogos para un producto
<!-- permiso: VIEW_PRODUCTS | icono: bi-diagram-3 -->

Cada alta tiene una función distinta. Prepara sólo los datos que necesitas y luego continúa en [Crear productos](#crear-productos).

| Dato | Para qué sirve | Depende de |
| --- | --- | --- |
| [Línea](#lineas-de-producto) | Agrupa familias del catálogo | Ningún otro catálogo |
| [Familia](#familias) | Clasifica modelos | Una línea |
| [Subfamilia](#subfamilias) | Divide una familia, si hace falta | Una familia; es opcional |
| [Modelo](#modelos) | Identifica el mueble base | Una familia; puede tener subfamilia |
| [Nivel/Tamaño](#niveles-y-tamanos) | Distingue versiones del modelo | Un modelo |
| [Material](#materiales) | Distingue el acabado o material de la variante | Ninguno; se comparte entre modelos |
| [Color](#colores) | Distingue el tono de la variante | Ninguno; se comparte entre modelos |

Un producto combina **modelo + nivel/tamaño + material + color**. La línea y la familia llegan al producto a través del modelo. Los niveles son propios de cada modelo: ya no se crean desde la antigua pantalla de categorías.

> Las capturas de estas guías usan datos ilustrativos. No se guardaron registros al tomarlas.

## Líneas de producto
<!-- ruta: /lineas-producto | permiso: VIEW_PRODUCT_LINES | icono: bi-collection -->

Son la clasificación más general del catálogo.

### Dar de alta una línea

1. En **Líneas de producto**, busca el nombre para evitar duplicados y pulsa **Nueva línea**.
2. Escribe el **Nombre de la Línea**. El código se propone automáticamente; la descripción es opcional.
3. Deja **Línea de producto habilitada** si quieres usarla de inmediato y pulsa **Guardar**.

![Alta individual de una línea de producto con nombre y código generado](imagenes/catalogo-linea-alta.webp)

### Editar, desactivar o eliminar

1. Abre la línea desde el listado. La ficha muestra sus familias asociadas.
2. Para corregirla, cambia nombre, código o descripción y pulsa **Guardar Cambios**. Para desactivarla, apaga **Línea de producto habilitada** y guarda.
3. Para borrarla, pulsa **Eliminar** y confirma. Sólo se permite si no tiene familias asociadas. Si ya tiene familias, usa el estado inactivo cuando corresponda.

![Edición de una línea: estado, botón Eliminar y familias asociadas](imagenes/catalogo-linea-editar.webp)

## Familias
<!-- ruta: /familias | permiso: VIEW_FAMILIES | icono: bi-diagram-3 -->

Agrupan modelos dentro de una línea.

### Dar de alta una familia

1. Primero crea o elige la [línea](#lineas-de-producto). En **Familias**, busca el nombre y pulsa **Nueva familia**.
2. Selecciona la **Línea** y escribe el **Nombre**. El código se genera con esa selección. La descripción es opcional.
3. Deja **Activo** encendido para poder seleccionarla y pulsa **Guardar**. Puedes filtrar el listado por línea para comprobar dónde quedó.

![Alta individual de la familia Sillas dentro de la línea Hogar](imagenes/catalogo-familia-alta.webp)

### Editar, desactivar o eliminar

1. Abre la familia desde el listado y revisa sus subfamilias y modelos en la parte inferior.
2. Corrige los datos o apaga **Activo** y pulsa **Guardar**.
3. Para borrarla, pulsa **Eliminar** y confirma. El sistema lo impide si tiene modelos asociados. Revisa también sus subfamilias antes de intentar retirarla.

![Edición de una familia con sus relaciones y la acción Eliminar](imagenes/catalogo-familia-editar.webp)

## Subfamilias
<!-- ruta: /subfamilias | permiso: VIEW_SUBFAMILIES | icono: bi-diagram-2 -->

Son una división opcional dentro de una familia.

### Dar de alta una subfamilia

1. Crea primero la [familia](#familias). En **Subfamilias**, pulsa **Nueva subfamilia**.
2. Selecciona la **Familia** y escribe el **Nombre**. Revisa el código generado; la descripción es opcional.
3. Deja **Activo** encendido y pulsa **Guardar**. Si el modelo no necesita este nivel de clasificación, puedes omitir la subfamilia.

![Alta individual de la subfamilia Comedor en la familia Sillas](imagenes/catalogo-subfamilia-alta.webp)

### Editar, desactivar o eliminar

1. Abre la subfamilia desde el listado. Revisa los modelos asignados y los de la familia que aún no tienen subfamilia.
2. Corrige los datos o apaga **Activo** y pulsa **Guardar**.
3. Para borrarla, pulsa **Eliminar** y confirma. La eliminación se bloquea cuando hay modelos asociados.

![Edición de una subfamilia con sus modelos y la acción Eliminar](imagenes/catalogo-subfamilia-editar.webp)

## Materiales
<!-- ruta: /materiales | permiso: VIEW_MATERIALS | icono: bi-layers -->

Son los materiales que distinguen una variante de otra. No son existencias de almacén: esas están en [Insumos](#insumos).

### Dar de alta un material

1. En **Materiales**, busca el nombre y pulsa **Nuevo Material**.
2. Escribe el **Nombre del Material**; revisa el código generado. La descripción es opcional.
3. Deja el material **Activo** para que aparezca al crear variantes y pulsa **Guardar**.

![Alta individual del material Madera con código generado](imagenes/catalogo-material-alta.webp)

### Editar, desactivar o eliminar

1. Abre el material desde el listado.
2. Corrige sus datos o cambia el estado **Activo/Inactivo** y pulsa **Guardar Cambios**.
3. Para borrarlo, pulsa **Eliminar** y confirma. No se permite si está asociado a un modelo o si hay productos que lo usan.

![Edición de un material con estado y botón Eliminar](imagenes/catalogo-material-editar.webp)

## Colores
<!-- ruta: /colores | permiso: VIEW_COLORS | icono: bi-palette -->

### Dar de alta un color

1. En **Colores**, busca el nombre y pulsa **Nuevo Color**.
2. Escribe el **Nombre** y ajusta el tono en el editor, con los valores RGB o con su código Hex. El código del catálogo se genera automáticamente; la descripción es opcional.
3. Pulsa **Guardar** para usar el color en nuevas variantes.

![Alta individual del color Natural con su selector de tono](imagenes/catalogo-color-alta.webp)

### Editar o eliminar

1. Abre el color desde el listado. Corrige nombre, código, descripción o tono y pulsa **Guardar Cambios**.
2. Para desactivarlo o reactivarlo sin borrarlo, usa la acción de estado de su fila en el listado.
3. Para borrarlo, pulsa **Eliminar** en su ficha y confirma. Sólo se permite si ningún producto usa ese color.

![Edición de un color con selector de tono y botón Eliminar](imagenes/catalogo-color-editar.webp)

## Modelos
<!-- ruta: /modelos | permiso: VIEW_MODELS | icono: bi-badge-3d -->

El modelo es la ficha base de un mueble. Pertenece a una familia y puede pertenecer a una subfamilia; de él salen las variantes. Cada modelo conserva sus propios niveles/tamaños, materiales e imagen principal.

![Listado de modelos con filtros, estado y acciones](imagenes/productos-modelos-listado.webp)

### Crear un modelo

**Nuevo Modelo** abre el mismo asistente que **Nuevo Producto**. Escribe el nombre, elige la clasificación y continúa con niveles/tamaños, materiales y colores. El modelo y sus primeros productos se crean juntos; sigue las capturas de [Crear productos](#crear-productos).

### Editar o eliminar un modelo

1. Busca el modelo por nombre o código. Filtra por línea, familia o estado si es necesario y abre su ficha.
2. Revisa **Productos de este modelo**. **Agregar productos** abre el asistente para crear combinaciones adicionales sin duplicar las existentes.
3. Corrige su clasificación, descripción, imagen, materiales o [niveles/tamaños](#niveles-y-tamanos) y pulsa **Guardar Cambios**.
4. Para quitarlo de los selectores, cámbialo a inactivo desde el listado o su ficha. Para borrarlo, pulsa **Eliminar** en la ficha y confirma; se bloquea si tiene productos asociados.

## Niveles y tamaños
<!-- ruta: /modelos | permiso: VIEW_MODELS | icono: bi-arrows-expand -->

Los niveles o tamaños son versiones de **un modelo específico**, por ejemplo Estándar y Grande. El orden asigna su número (01, 02…) y ese número forma parte del SKU.

### Crear un nivel al dar de alta productos

En **Combinaciones**, pulsa **+ Nuevo nivel/tamaño**, escribe el nombre y guarda el borrador. Quedará seleccionado para las variantes de ese modelo. Al terminar la creación de productos se guarda junto con el modelo.

![Nivel Estándar creado dentro de las combinaciones del modelo](imagenes/productos-crear-combinaciones.webp)

### Editar o quitar un nivel

1. Abre la ficha del modelo y busca **Nivel/Tamaño**. Renombra un nivel en su campo o agrega otro con **Agregar**.
2. Cambia el orden con las flechas o arrastrando. El número forma parte del SKU; al guardar, se actualizan los SKU de los productos afectados.
3. Para retirarlo, pulsa **Quitar** y guarda el modelo. El sistema no permite quitar un nivel que ya tenga productos asociados.

## Productos
<!-- ruta: /productos | permiso: VIEW_PRODUCTS | icono: bi-box-seam -->

Cada producto es una variante concreta: un modelo con su nivel, material y color, identificada por su SKU. En **Productos** puedes buscar por SKU, producto, modelo, nivel o color; también filtrar por modelo, nivel/tamaño, color y estado. La tabla muestra si tiene insumos y operaciones asignados.

![Listado de productos con sus variantes, estado y calidad de datos](imagenes/productos-listado.webp)

Para dar de alta productos, sigue la guía visual [Crear productos](#crear-productos).

### Corregir un producto

1. En **Productos**, pulsa la fila o **Editar** para abrir la ficha.
2. En **Información Básica**, corrige los datos y pulsa **Guardar información**. En **Clasificación**, revisa línea, familia, subfamilia y atributos antes de pulsar **Guardar clasificación**.
3. En **Imágenes**, agrega, ordena o retira fotos y pulsa **Guardar imágenes**. Si cambias la clasificación, comprueba el SKU resultante.

**Validar códigos** revisa los SKU del catálogo. Úsalo si hay códigos duplicados o inválidos.

### Desactivar o reactivar un producto

La acción **Desactivar** de la fila pide confirmación. El producto queda registrado, pero deja de estar visible en el catálogo. Para recuperarlo, filtra **Inactivos** y pulsa **Activar** en su fila; también puedes abrir su ficha, encender **Producto Activo** y pulsar **Guardar información**. La acción **Eliminar** de la ficha, disponible con permiso para eliminar, es definitiva y también borra sus imágenes, insumos y operaciones asociados.

## Crear productos
<!-- ruta: /productos/nuevo | permiso: ACTION_PRODUCTS_CREATE | icono: bi-plus-circle -->

El asistente crea una variante por cada combinación de nivel/tamaño, material y color. Las capturas usan datos ilustrativos.

### Define el modelo

En **Productos**, pulsa **Nuevo Producto**. Elige **Modelo nuevo** para escribir su nombre y clasificación, o **Agregar a un modelo existente** para sumar variantes a uno que ya está guardado. La descripción corta es opcional. Si falta la familia o subfamilia, créala desde los enlaces de esta pantalla.

![Paso Modelo: nombre Silla Arpa y clasificación Hogar › Sillas](imagenes/productos-crear-modelo.webp)

### Elige las combinaciones

Selecciona al menos un **Nivel/Tamaño**, un **Material** y un **Color**. Puedes crear cualquiera de ellos con el botón **+ Nuevo** de su grupo. El asistente muestra abajo los productos resultantes: desmarca los que no quieras crear y comprueba el total antes de continuar. Si usas un modelo existente, las combinaciones que ya tiene aparecen sin opción de duplicarlas.

![Paso Combinaciones: un nivel, un material y dos colores producen dos productos](imagenes/productos-crear-combinaciones.webp)

### Agrega imágenes si las tienes

La **portada del modelo** y las fotos de cada variante son opcionales. Elige la variante, pulsa **Agregar imágenes** o arrastra sus archivos al recuadro. Puedes marcar la foto principal. Si aún no tienes imágenes, pulsa **Siguiente**.

![Paso Imágenes: portada y espacio para las fotos de cada variante](imagenes/productos-crear-imagenes.webp)

### Revisa y crea

Comprueba el modelo, su clasificación, la cantidad de productos y las imágenes seleccionadas. Pulsa **Crear productos** una sola vez y espera a que termine. El asistente te llevará a la ficha del modelo, donde verás los productos creados.

![Paso Revisar: resumen de dos productos antes de crearlos](imagenes/productos-crear-revisar.webp)

## Insumos del producto
<!-- permiso: ACTION_PRODUCTS_BOM | icono: bi-card-checklist -->

Es la lista de insumos y cantidades que requiere una pieza. Para llegar a ella, abre la ficha del producto y entra en **Agregar insumo**.

### Asigna materiales

1. En **Agregar materiales**, busca el insumo por nombre o código de barras y selecciónalo en la fila. Si falta, usa **Crear insumo** en esta misma pantalla.
2. Captura la **Cantidad** y, si corresponde, el **% Desp.** y las observaciones. Usa **Agregar otra fila** para cargar varios insumos juntos.
3. Pulsa **Guardar materiales** y comprueba el resultado en **Materiales asignados**. Si el insumo es un conjunto, **Despiece** muestra sus componentes.

![Materiales asignados, copia desde otra variante y formulario de alta](imagenes/productos-insumos-asignados.webp)

### Corrige, quita o copia

En **Materiales asignados**, el lápiz permite corregir la cantidad y la papelera quita el insumo de este producto. Para reutilizar una lista, selecciona un **Producto origen** del mismo modelo y pulsa **Copiar insumos**; después revisa las cantidades del nivel/tamaño actual. La copia afecta la estructura del producto destino.

## Operaciones del producto
<!-- permiso: ACTION_PRODUCTS_BOM | icono: bi-tools -->

Son los pasos de fabricación asignados a una variante. Primero deben existir en el [catálogo de operaciones](#operaciones).

### Asigna operaciones

1. Abre el producto y pulsa **Agregar operacion**. En **Agregar operaciones**, busca cada operación por código o nombre.
2. Captura la **Cantidad** de veces que se repite. Puedes añadir procedimiento, cortes y medidas, dobleces y medidas, revisión de calidad y observaciones para la ficha de fabricación.
3. Usa **Agregar otra operación** si hace falta y pulsa **Guardar operaciones**. Revisa el orden, centro, tiempo por operación y tiempo total en **Operaciones actuales**.

![Operaciones asignadas, copia desde otra variante e instrucciones técnicas](imagenes/productos-operaciones-asignadas.webp)

### Corrige, quita o copia

En **Operaciones actuales**, el lápiz edita la cantidad y las instrucciones; la papelera quita el paso de este producto. **Copiar operaciones** trae el proceso de otro producto del mismo modelo. Revisa cantidades e instrucciones después de copiarlo.

## Hoja de costos
<!-- permiso: VIEW_PRODUCTS | icono: bi-file-earmark-spreadsheet -->

Muestra el costo de fabricar una variante: materiales, operaciones y costos indirectos. Puedes abrirla desde la ficha del producto o el catálogo visual, y cambiar de variante con el selector superior.

### Completa y guarda la estructura

1. Con permiso de edición, usa **Agregar insumo** y **Agregar operación** para incorporar renglones. Captura cantidad, desperdicio o repeticiones según corresponda.
2. Revisa subtotales y **Costo total**. El precio del insumo proviene de su costo de cotización; si tienes permiso para editar costos, el lápiz de la columna **Precio** permite actualizarlo como última compra. Ese cambio se guarda de inmediato en el insumo y afecta a todos los productos que lo usan. Consulta también [Costos de insumos](#costos-de-insumos).
3. Pulsa **Guardar cambios**. **Descartar** recupera los últimos datos guardados.

### Reutiliza o imprime

**Copiar** guarda en el portapapeles la estructura completa, sólo insumos o sólo operaciones para pegarla en otro producto. **Copiar a variantes** lleva la estructura a variantes seleccionadas del mismo modelo; revisa el destino antes de confirmar. **Imprimir** pide los nombres de quien elaboró y autorizó y abre el PDF. Guarda los cambios antes de copiar o imprimir: estas acciones se deshabilitan mientras haya cambios pendientes.

## Catálogo visual
<!-- ruta: /productos/catalogo | permiso: VIEW_PRODUCT_CATALOG | icono: bi-images -->

Sirve para explorar modelos y variantes con fotos y preparar una cotización.

1. Busca por modelo, SKU, familia o color, o recorre las familias del catálogo.
2. Abre un modelo y elige material, nivel/tamaño y color. Comprueba que la combinación y el SKU correspondan al producto deseado.
3. Pulsa **Agregar a mi cotización**, indica la cantidad y elige una utilidad sugerida o captura un porcentaje manual. Revisa el precio estimado antes de agregar.
4. Abre tu selección y continúa a la [cotización](#cotizaciones).

**Vista previa para imprimir** prepara una versión del catálogo para imprimir o guardar en PDF. Si una variante está inactiva, su botón para agregarla a la cotización aparece deshabilitado.

### Si un producto no se puede cotizar

Le falta algún dato requerido. Revisa insumos con cantidad y costo de cotización, operaciones con tiempo y costo, y [CIF](#cif). Un insumo sin compras ni costo inicial puede aparecer sin costo. El mensaje del catálogo indica el motivo concreto.

## Calidad de datos
<!-- ruta: /productos/calidad | permiso: VIEW_PRODUCT_QUALITY | icono: bi-clipboard-data -->

Encuentra productos con datos faltantes para el catálogo y permite ir a su ficha para corregirlos. El porcentaje de **Completitud** resume cuántos productos no tienen faltantes de esta revisión.

![Calidad de datos con contadores y productos de ejemplo sin imagen](imagenes/productos-calidad-actual.webp)

1. Pulsa un contador, por ejemplo **Sin imagen**, **Medidas incompletas**, **Sin peso físico** o **Sin color**, para filtrar ese problema. También puedes buscar por SKU, nombre, ruta, material o color.
2. Abre el producto desde la fila y completa el dato en su ficha. Para dimensiones y peso, revisa **Información Básica**; para familia, modelo, nivel, material o color, revisa **Clasificación**.
3. Vuelve a **Calidad de datos** y pulsa **Actualizar** para comprobar el avance. **Completos** muestra sólo los que superan esta revisión.

Esta revisión de datos es distinta de la validación de costos para cotizar.
