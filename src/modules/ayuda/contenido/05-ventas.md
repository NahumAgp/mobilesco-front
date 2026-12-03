# Ventas

Del cliente a la entrega: cotización, venta, entrega y cobro.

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

### Convertirla en venta

1. Revisa que la cotización tenga cliente.
2. Cambia su estado a **Aceptada** y confirma.

El sistema crea la [venta](#ventas), reserva lo que hay en existencia y prepara la orden de producción con lo que falta. La cotización queda como **Completada**.

## Tabulador de flete
<!-- ruta: /cotizaciones/fletes | permiso: ACTION_QUOTES_EDIT | icono: bi-signpost-2 -->

Define el precio del flete por distancia.

1. Pulsa **Agregar rango** y captura hasta cuántos kilómetros aplica y su precio.
2. Agrega los siguientes rangos. Cada uno empieza donde termina el anterior.
3. Pulsa **Guardar tabulador** y pruébalo con **Calcular flete** en una cotización.

## Ventas
<!-- ruta: /ventas | permiso: VIEW_SALES_ORDERS | icono: bi-bag-check -->

Cada cotización aceptada se registra aquí como venta, con fecha, hora, cliente y quién la cerró.

### Ver el avance de una venta

1. Busca por folio, cliente o producto, o filtra por estado.
2. Abre la venta. Arriba verás cuánto va de fabricación, entrega y cobro. Se actualiza solo, sin recargar.

### Registrar una entrega

1. Abre la venta. Si el cliente va a firmar, genera antes el **Recibo de entrega**.
2. En **Productos y entregas** revisa **Entregar ahora**. Sólo se pueden entregar piezas listas.
3. Pulsa **Registrar entrega**. Las piezas salen de producto terminado.

> El recibo es sólo el documento para firma. La entrega queda registrada con **Registrar entrega**.

### Cancelar una venta

Sólo se puede si no tiene entregas. También se cancela su orden de producción. El material que ya se entregó a planta no regresa solo: hay que devolverlo y registrarlo.

Si el cliente ya había pagado, anula cada pago cuando le devuelvas el dinero.

## Cuentas por cobrar
<!-- ruta: /ventas/cuentas-por-cobrar | permiso: VIEW_ACCOUNTS_RECEIVABLE | icono: bi-cash-stack -->

Muestra lo que cada cliente ha pagado y lo que falta.

### Registrar un anticipo o un pago

1. Abre la venta y baja a **Pagos**.
2. Elige **Anticipo** o **Pago** y captura monto, fecha y método.
3. Pulsa **Registrar pago**. El saldo se actualiza solo.

### Corregir un pago

Pulsa **Anular**, escribe el motivo y registra el pago correcto. El pago anulado se conserva en la lista.

### Definir cuándo vence

La **Fecha límite de pago** sale de los días de crédito del cliente. Puedes cambiarla en la venta. Si pasa la fecha y hay saldo, la venta aparece como **Vencida**.
