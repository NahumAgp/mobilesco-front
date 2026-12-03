# Ventas

Del cliente a la entrega: cotización, pedido y recibo.

## Clientes
<!-- ruta: /clientes | permiso: VIEW_CUSTOMERS | icono: bi-person-vcard -->

1. Busca por nombre, RFC, correo o teléfono para no duplicarlo.
2. Pulsa **Nuevo cliente** y captura clasificación, tipo de persona, nombre y contacto.
3. Agrega la dirección y el **WhatsApp** si vas a enviarle cotizaciones.
4. Pulsa **Guardar cliente**.

## Cotizaciones
<!-- ruta: /cotizaciones | permiso: VIEW_QUOTES | icono: bi-file-earmark-text -->

![Nueva cotización con datos de ejemplo](imagenes/cotizacion.webp)

### Hacer una cotización

1. Pulsa **Nueva cotización**. Se abre el [catálogo visual](#catalogo-visual).
2. Agrega productos con cantidad y utilidad. Abre **Mi selección** y continúa.
3. En **1. Cliente** elige al cliente o crea uno.
4. En **2. Productos** revisa cantidades y precios.
5. En **3. Condiciones comerciales** define vigencia y condiciones. Revisa flete, descuento, impuestos y total.
6. Guarda y descarga el PDF. Léelo completo antes de enviarlo.

### Enviarla por WhatsApp

En el celular se abre el menú **Compartir**. En la computadora se abre el chat: descarga el PDF y adjúntalo tú.

### Convertirla en pedido

1. Revisa que la cotización tenga cliente.
2. Cambia su estado a **Aceptada** y confirma.

El sistema crea el pedido, reserva lo que hay en existencia y prepara la orden de producción con lo que falta. La cotización queda como **Completada**.

## Tabulador de flete
<!-- ruta: /cotizaciones/fletes | permiso: ACTION_QUOTES_EDIT | icono: bi-signpost-2 -->

Define el precio del flete por distancia.

1. Pulsa **Agregar rango** y captura hasta cuántos kilómetros aplica y su precio.
2. Agrega los siguientes rangos. Cada uno empieza donde termina el anterior.
3. Pulsa **Guardar tabulador** y pruébalo con **Calcular flete** en una cotización.

## Pedidos de venta
<!-- ruta: /pedidos-venta | permiso: VIEW_SALES_ORDERS | icono: bi-clipboard-check -->

### Confirmar un pedido

Los pedidos nuevos ya nacen confirmados. Esto sólo aplica a los que quedaron en borrador.

1. Abre el pedido y revisa productos, cantidades y fecha.
2. Pulsa **Confirmar pedido**. El sistema reserva lo que hay en existencia y prepara una orden de producción con lo que falta.
3. Da seguimiento a la columna **Fabricación**.

### Generar el recibo de entrega

1. Abre un pedido confirmado y pulsa **Recibo de entrega**.
2. Ajusta **Entregar ahora** en cada partida. Sirve para entregas parciales.
3. Captura quién entrega y, si lo sabes, quién recibe.
4. Pulsa **Generar recibo**. La hoja trae original y copia para firma.

> El recibo documenta la entrega, pero no registra cantidades entregadas ni cambia el estado del pedido.

### Si se cancela el pedido

También se cancela su orden de producción. El material que ya se entregó a planta no regresa solo: hay que devolverlo y registrarlo.
