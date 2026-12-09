# Productos y costos

Cómo se clasifica el catálogo, cómo se da de alta un producto y cómo se calcula lo que cuesta fabricarlo.

## Orden para dar de alta un producto
<!-- permiso: VIEW_PRODUCTS | icono: bi-list-ol -->

Un producto sólo se puede cotizar cuando su costo está completo. Sigue este orden:

1. Pulsa **Nuevo Producto** y crea el modelo con sus productos en el asistente (ver [Crear productos](#productos)). Ahí mismo puedes crear la familia, subfamilia, categorías, materiales y colores que falten.
2. En la ficha del [modelo](#modelos) captura medidas, insumos, operaciones e imágenes.
3. Revisa la [hoja de costos](#hoja-de-costos).
4. Cuando la ficha diga que el producto está **Lista para cotizar**, ya aparece en el [catálogo visual](#catalogo-visual).

La [línea](#lineas-de-producto) sí debe existir antes: se crea pocas veces y desde su propia pantalla.

## Líneas de producto
<!-- ruta: /lineas-producto | permiso: VIEW_PRODUCT_LINES | icono: bi-collection -->

Son la clasificación más general del catálogo.

1. Busca la línea para no duplicarla.
2. Pulsa **Nueva linea** y escribe el nombre. El código se genera solo.
3. Guarda. Para corregirla, ábrela desde el listado.

Antes de desactivar una línea revisa qué familias y productos la usan.

## Familias
<!-- ruta: /familias | permiso: VIEW_FAMILIES | icono: bi-diagram-3 -->

Agrupan modelos dentro de una línea.

1. Pulsa **Nueva familia**.
2. Elige la línea, escribe el nombre y guarda.
3. Filtra por **Línea** para revisar cómo quedó clasificada.

## Subfamilias
<!-- ruta: /subfamilias | permiso: VIEW_SUBFAMILIES | icono: bi-diagram-2 -->

Son una división opcional dentro de una familia.

1. Pulsa **Nueva subfamilia**.
2. Elige la familia, escribe el nombre y guarda.

## Materiales
<!-- ruta: /materiales | permiso: VIEW_MATERIALS | icono: bi-layers -->

Son los materiales que distinguen una variante de otra. No son existencias de almacén: esas están en [Insumos](#insumos).

1. Pulsa **Nuevo Material**.
2. Escribe el nombre, revisa el código generado y guarda.

## Colores
<!-- ruta: /colores | permiso: VIEW_COLORS | icono: bi-palette -->

1. Pulsa **Nuevo Color**.
2. Escribe el nombre y elige el tono con el editor o con su código Hex.
3. Guarda. Ya puedes usarlo al crear variantes.

## Modelos
<!-- ruta: /modelos | permiso: VIEW_MODELS | icono: bi-badge-3d -->

El modelo es la ficha base de un mueble. De él salen las variantes.

1. **Nuevo Modelo** abre el mismo asistente que **Nuevo Producto**: el modelo se crea junto con sus productos.
2. Abre el modelo desde el listado. En cada categoría y material captura medidas y pesos, insumos y operaciones. **Conjuntos** agrega varios insumos de una vez.
3. Guarda y revisa el costo inicial que muestra la ficha.
4. Con **Agregar productos** sumas colores, materiales o categorías al modelo; las combinaciones que ya existen no se repiten.
5. En **Productos de este modelo** verás cuántas variantes están listas para cotizar y, en las pendientes, qué les falta.

## Productos
<!-- ruta: /productos | permiso: VIEW_PRODUCTS | icono: bi-box-seam -->

Cada producto es una variante concreta: un modelo con su nivel, material y color, identificada por su SKU.

### Crear productos

1. Pulsa **Nuevo Producto**.
2. **Modelo**: elige **Modelo nuevo** (nombre y clasificación) o **Agregar a un modelo existente**.
3. **Combinaciones**: marca categorías, materiales y colores. La lista muestra cada producto que se va a crear; quítale la marca a los que no existan.
4. **Imágenes** (opcional): carga la portada del modelo y arrastra las fotos de cada producto. Marca cuál es la principal. Puedes saltarte este paso.
5. **Revisar**: pulsa **Crear productos**. Los productos se guardan juntos, se suben las imágenes y te lleva a la ficha del modelo.
6. En la ficha del modelo completa medidas, insumos y operaciones.

### Corregir un producto

1. Abre el producto desde el listado.
2. Cambia información, clasificación o imágenes. Cada sección tiene su propio botón de guardar.
3. Si cambias la clasificación, revisa el SKU que resulta.

**Validar códigos** revisa los SKU del catálogo. Úsalo si hay códigos duplicados o inválidos.

## Insumos del producto
<!-- permiso: ACTION_PRODUCTS_BOM | icono: bi-card-checklist -->

Es la lista de materiales que lleva una pieza.

1. Abre el producto y, en sus costos, pulsa **Agregar insumo**.
2. Busca el insumo, captura cantidad y desperdicio, y pulsa **Guardar materiales**. El costo de cada insumo se muestra sólo para consulta: sale de sus compras.
3. Si otro producto lleva casi lo mismo, elige el **Producto origen** y usa **Copiar insumos**.

## Operaciones del producto
<!-- permiso: ACTION_PRODUCTS_BOM | icono: bi-tools -->

Son los pasos de fabricación, en orden.

1. Abre el producto y, en sus costos, pulsa **Agregar operacion**.
2. Elige cada operación y sus repeticiones, y pulsa **Guardar operaciones**.
3. Para partir de otro producto usa **Copiar operaciones**.

## Hoja de costos
<!-- permiso: VIEW_PRODUCTS | icono: bi-file-earmark-spreadsheet -->

Muestra cuánto cuesta fabricar una variante: materiales por tipo, mano de obra por área y costos indirectos.

1. Abre la hoja desde el producto o desde el catálogo visual.
2. Usa el selector para pasar a otra variante del mismo modelo.
3. Con permiso de edición puedes **Agregar insumo**, **Agregar operación** y ajustar cantidades, desperdicio y repeticiones. El **precio** de cada insumo es su costo de cotización, que se calcula con sus compras y no se edita aquí (ver [Costos de insumos](#costos-de-insumos)).
4. Pulsa **Guardar cambios**. **Descartar** regresa a lo último guardado.
5. **Copiar a variantes** lleva la estructura a otras variantes. Revisa cuáles marcaste antes de aceptar.
6. **Imprimir** pide quién elaboró y quién autorizó, y abre el PDF.

> El PDF sólo incluye lo que ya está guardado.

## Catálogo visual
<!-- ruta: /productos/catalogo | permiso: VIEW_PRODUCT_CATALOG | icono: bi-images -->

Sirve para consultar los productos con fotos y elegir los que vas a cotizar.

1. Busca por modelo, SKU, familia o color, o entra a una familia.
2. Abre el modelo y elige la variante.
3. Indica cantidad y utilidad y agrégalo a tu selección.
4. Abre **Mi selección** y continúa a la [cotización](#cotizaciones).

**Vista previa para imprimir** prepara el catálogo en papel o PDF.

### Si un producto no se puede cotizar

Le falta algún dato de costo. Revisa insumos con cantidad y con costo de cotización (un insumo sin compras ni costo inicial no tiene costo hasta que se compra), operaciones con tiempo, costo del centro de trabajo y [CIF](#cif). El mensaje indica el motivo.

## Calidad de datos
<!-- ruta: /productos/calidad | permiso: VIEW_PRODUCT_QUALITY | icono: bi-clipboard-data -->

Encuentra productos incompletos.

![Calidad de datos con los contadores de faltantes](imagenes/productos-calidad.webp)

1. Pulsa un contador, por ejemplo **Sin imagen**, para ver sólo esos productos.
2. Abre el producto y completa el dato.
3. Pulsa **Actualizar** para ver el avance.
