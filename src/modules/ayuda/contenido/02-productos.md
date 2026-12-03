# Productos y costos

Cómo se clasifica el catálogo, cómo se da de alta un producto y cómo se calcula lo que cuesta fabricarlo.

## Orden para dar de alta un producto
<!-- permiso: VIEW_PRODUCTS | icono: bi-list-ol -->

Un producto sólo se puede cotizar cuando su costo está completo. Sigue este orden:

1. Crea la [línea](#lineas-de-producto), la [familia](#familias) y, si aplica, la [subfamilia](#subfamilias).
2. Registra los [materiales](#materiales) y [colores](#colores) que falten.
3. Crea el [modelo](#modelos) con sus medidas, insumos y operaciones.
4. Genera las variantes en [Productos](#productos).
5. Revisa la [hoja de costos](#hoja-de-costos).
6. Confirma en el [catálogo visual](#catalogo-visual) que la variante se puede cotizar.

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

1. Pulsa **Nuevo Modelo** y captura nombre, línea, familia y descripción.
2. Agrega las categorías o niveles con **Nueva categoria** y los materiales con **Nuevo material**.
3. En cada combinación captura medidas y pesos, insumos y operaciones. **Conjuntos** agrega varios insumos de una vez.
4. Guarda y revisa el costo inicial que muestra la ficha.
5. Con **Nuevo producto** puedes crear una variante desde el mismo modelo.

## Productos
<!-- ruta: /productos | permiso: VIEW_PRODUCTS | icono: bi-box-seam -->

Cada producto es una variante concreta: un modelo con su nivel, material y color, identificada por su SKU.

### Crear productos

1. Pulsa **Nuevo Producto**.
2. Elige el modelo o usa **Crear nuevo modelo**.
3. Selecciona materiales, categorías y colores, y pulsa **Generar productos seleccionados**.
4. Agrega la portada y las imágenes de cada variante.
5. Revisa lo capturado y pulsa **Guardar Producto**.

### Corregir un producto

1. Abre el producto desde el listado.
2. Cambia información, clasificación o imágenes. Cada sección tiene su propio botón de guardar.
3. Si cambias la clasificación, revisa el SKU que resulta.

**Validar códigos** revisa los SKU del catálogo. Úsalo si hay códigos duplicados o inválidos.

## Insumos del producto
<!-- permiso: ACTION_PRODUCTS_BOM | icono: bi-card-checklist -->

Es la lista de materiales que lleva una pieza.

1. Abre el producto y, en sus costos, pulsa **Agregar insumo**.
2. Busca el insumo, captura cantidad y desperdicio, y pulsa **Guardar materiales**.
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
3. Con permiso de edición puedes **Agregar insumo**, **Agregar operación** y ajustar cantidades, desperdicio, costo y repeticiones.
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

Le falta algún dato de costo. Revisa insumos con cantidad y costo de cotización, operaciones con tiempo, costo del centro de trabajo y [CIF](#cif). El mensaje indica el motivo.

## Calidad de datos
<!-- ruta: /productos/calidad | permiso: VIEW_PRODUCT_QUALITY | icono: bi-clipboard-data -->

Encuentra productos incompletos.

![Calidad de datos con los contadores de faltantes](imagenes/productos-calidad.webp)

1. Pulsa un contador, por ejemplo **Sin imagen**, para ver sólo esos productos.
2. Abre el producto y completa el dato.
3. Pulsa **Actualizar** para ver el avance.
