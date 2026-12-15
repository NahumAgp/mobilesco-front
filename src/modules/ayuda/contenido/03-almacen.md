# Almacén e inventario

Cómo registrar insumos, recibir compras, entregar material y explicar cualquier cambio de existencia.

## Inicio de Almacén
<!-- ruta: /almacen | permiso: VIEW_INVENTORY, VIEW_INPUT_SETS, VIEW_INPUT_TYPES, VIEW_MEASURE_UNITS, VIEW_INVENTORY_OUTPUTS, VIEW_WAREHOUSE_REQUISITIONS, VIEW_WAREHOUSE_RECEIPTS, VIEW_FINISHED_GOODS | icono: bi-archive -->

Reúne los pendientes del almacén y los accesos a cada tarea.

![Inicio de Almacén con indicadores y accesos](imagenes/almacen.webp)

Revisa **Stock bajo**, **Compras por recibir** y **Requisiciones por atender**. Cada tarjeta abre su pantalla.

## Insumos
<!-- ruta: /insumos | permiso: VIEW_INVENTORY | icono: bi-nut -->

Es el catálogo de materia prima con existencia, ubicación y costo.

![Listado de insumos con existencia, apartado y disponible](imagenes/insumos.webp)

### Registrar un insumo

1. Busca por nombre o código para no duplicarlo.
2. Pulsa **Nuevo insumo** y captura nombre, unidad de medida, tipo, ubicación y stock mínimo.
3. Guarda. Desde la ficha puedes imprimir la etiqueta con código de barras.

El **costo de cotización** no se captura: el sistema lo calcula con las compras del insumo (ver [Costos de insumos](#costos-de-insumos)). Un insumo nuevo no tiene costo hasta su primera compra.

### Leer las existencias

- **Stock actual:** lo que hay físicamente.
- **Apartado:** lo comprometido con producción.
- **Disponible:** lo que queda para usar.
- **Clase ABC:** importancia del insumo según su valor en inventario.

### Ajustar existencias

Usa **Ajustar stock** sólo después de contar y con autorización. Pide la nueva cantidad y el motivo. Si el cambio viene de una compra o una entrega, regístralo como [entrada](#entradas) o [salida](#salidas).

## Mapa del almacén
<!-- ruta: /insumos/almacenes/mapa | permiso: VIEW_WAREHOUSES | icono: bi-grid-3x3-gap -->

Muestra cada anaquel de frente, con sus filas y columnas. El número de cada casilla es la cantidad de insumos distintos que guarda.

1. Elige el almacén arriba.
2. Pulsa una casilla para ver sus insumos y lo que hay disponible.
3. Para encontrar un insumo, escribe su nombre o código: quedan a la vista sólo los anaqueles que lo tienen.

El mapa se arma solo con la **ubicación**, **fila** y **columna** de cada insumo. Si algo está en el lugar equivocado, corrígelo al editar el insumo. Los que no tienen ubicación aparecen al final, en **Sin ubicación**. Una casilla punteada está vacía.

### Acomodar los anaqueles como están físicamente

Necesitas permiso para administrar almacenes.

1. Pulsa **Acomodar anaqueles**.
2. Agrega una pared o pasillo por cada lugar y ponle nombre.
3. Arrastra cada anaquel a su pared, en el orden en que lo ves de frente. En celular, mantenlo pulsado un momento.
4. Pulsa **Guardar acomodo**. Todos verán el mapa así.

Esto sólo cambia el dibujo, no la ubicación de los insumos. Un anaquel nuevo aparece al final, en **Sin acomodar**.

## Tipos de insumo
<!-- ruta: /insumos/tipos | permiso: VIEW_INPUT_TYPES | icono: bi-tags -->

Clasifican insumos y proveedores.

1. Escribe el nombre en el formulario. El código se propone solo.
2. Pulsa **Crear tipo de insumo**.
3. Usa **Desactivar** si ya no se ocupa.

## Unidades de medida
<!-- ruta: /unidades-medida | permiso: VIEW_MEASURE_UNITS | icono: bi-aspect-ratio -->

1. Busca la unidad por nombre o símbolo.
2. Pulsa **Nueva unidad**, captura nombre, abreviatura y tipo, y guarda.

No cambies una unidad que ya se usa: afectaría la lectura de existencias y compras.

## Costos de insumos
<!-- ruta: /insumos/costos | permiso: ACTION_INSUMOS_COSTS | icono: bi-cash-stack -->

Muestra el costo con que se cotiza cada insumo y de dónde sale. **Nadie lo captura ni lo edita**: se calcula solo cada vez que se recibe una compra en [Entradas](#entradas).

**Cómo se calcula:**

1. Se toman las compras recibidas del insumo de los últimos 12 meses (si no hay en ese periodo, todas), ya convertidas a su unidad de consumo con el factor de la compra o la equivalencia de la factura.
2. Se saca el **promedio ponderado**: lo pagado entre las piezas compradas.
3. Si ese promedio es **menor** que el costo de la **última compra**, se usa la última compra. Si es mayor o igual, se usa el promedio.

Los ajustes de inventario y las devoluciones no cuentan.

**Columnas:** *Promedio 12 meses*, *Última compra*, *Costo cotización* y *De dónde sale* (promedio, última compra, costo inicial o despiece).

- **Costo inicial / Sin compras registradas:** el insumo aún no tiene compras y conserva el costo que tenía antes de este cambio. Con su primera compra pasa a calcularse solo.
- **Sin costo:** no tiene compras ni costo inicial. Los productos que lo usan no se pueden cotizar hasta que se compre.
- **Última compra hace más de 90 días:** es sólo un aviso; sí se puede cotizar.
- **Conjuntos:** su costo es la suma del costo de su despiece.

El costo nuevo se usa en las hojas de costos y en las cotizaciones nuevas; las cotizaciones ya guardadas conservan sus importes.

## Entradas
<!-- ruta: /almacen/entradas | permiso: VIEW_WAREHOUSE_RECEIPTS | icono: bi-box-arrow-in-down -->

Aquí se recibe físicamente lo comprado. **Es el paso que sube la existencia.**

![Entradas con una compra pendiente de recibir](imagenes/almacen-entradas.webp)

1. Busca la compra por folio o proveedor y pulsa **Recibir**.
2. Cuenta el material y captura quién recibe.
3. Marca cada partida como recibida completa, con ajuste parcial o como no llegada. Si hay diferencia, escribe el motivo.
4. Pulsa **Cerrar entrada** una sola vez.
5. Confirma el movimiento en [Kardex](#kardex).

### Si la compra no aparece

Debe estar **Pendiente** o **Recibida parcialmente**. Si sigue en borrador, pide a Compras que la confirme. No la sustituyas con un ajuste de stock.

## Salidas
<!-- ruta: /salidas-insumos | permiso: VIEW_INVENTORY_OUTPUTS | icono: bi-box-arrow-right -->

Registra el material que sale del almacén y lo descuenta.

1. Pulsa **Nueva salida**.
2. Elige el tipo: **Directa**, para una orden de producción, o **Indirecta**, para otros usos.
3. Captura la persona que recibe y el área.
4. Agrega cada insumo con su cantidad y revisa el saldo que muestra la pantalla.
5. Guarda una sola vez y busca la salida en el historial.

### Si no alcanza la existencia

La pantalla marca el insumo y pide confirmación antes de guardar. Si confirmas, el saldo puede quedar negativo y la salida aparece en el historial como **Sin existencia confirmada**. Úsalo sólo durante la conciliación inicial y registra después la entrada que falta.

## Requisiciones
<!-- ruta: /almacen/requisiciones | permiso: VIEW_WAREHOUSE_REQUISITIONS | icono: bi-clipboard-plus -->

Son solicitudes de insumos. No mueven existencias.

1. Pulsa **Nueva requisición**.
2. Agrega los insumos sugeridos o búscalos por código o nombre, con su cantidad.
3. Pulsa **Enviar requisición**.
4. Da seguimiento al estado. Quien autoriza puede usar **Marcar en revisión**, **Autorizar** o **Rechazar**.

## Kardex
<!-- ruta: /kardex | permiso: VIEW_KARDEX | icono: bi-journal-text -->

Es el historial de cada insumo: qué entró, qué salió y por qué.

1. Selecciona el insumo. Si lo necesitas, activa **Filtrar por fechas**.
2. Pulsa **Consultar**.
3. Revisa fecha, tipo de movimiento, cantidad y saldo.
4. Ante una diferencia, abre el documento que originó el movimiento antes de ajustar.

## Producto terminado
<!-- ruta: /almacen/producto-terminado | permiso: VIEW_FINISHED_GOODS | icono: bi-boxes -->

Muestra los muebles fabricados: **Existencia**, **Reservado** para pedidos y **Disponible**. Consulta el disponible antes de prometer una entrega.
