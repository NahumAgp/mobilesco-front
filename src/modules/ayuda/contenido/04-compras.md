# Compras

Desde el alta del proveedor hasta el pago. La existencia cambia hasta que Almacén recibe la mercancía.

## Proveedores
<!-- ruta: /proveedores | permiso: VIEW_SUPPLIERS | icono: bi-truck -->

El directorio reúne los datos de contacto, el tipo de insumo y el estado de cada proveedor. Las capturas muestran datos ilustrativos.

### Busca antes de dar de alta

En **Proveedores**, busca por razón social, RFC, contacto o teléfono para evitar duplicados. Puedes filtrar por **Tipo de insumo** y **Solo activos**. Si no encuentras un registro, quita los filtros. **Exportar a Excel** descarga el directorio con los filtros aplicados.

![Directorio de proveedores con búsqueda, filtros y acciones por fila](imagenes/proveedores-directorio.webp)

### Captura los datos generales

1. Pulsa **Nuevo proveedor**.
2. Escribe **Razón Social**, **RFC** y **Nombre del Contacto**. Selecciona el **Tipo de Insumo**. Esos cuatro datos son obligatorios; los apellidos son opcionales.
3. Si no existe el tipo de insumo, pulsa **+** junto al selector, escribe el nombre, revisa el código sugerido y usa **Crear y seleccionar**.

![Alta de proveedor: razón social, RFC, tipo de insumo y contacto](imagenes/proveedores-alta-general.webp)

![Alta rápida de un tipo de insumo desde el formulario](imagenes/proveedores-nuevo-tipo.webp)

### Completa ubicación y contacto

La dirección es opcional. Si la capturas, completa calle, números, colonia, ciudad, estado y código postal según los datos que tengas. **Teléfono de contacto** y **Correo electrónico** sí son obligatorios: el teléfono debe tener exactamente 10 dígitos, sin espacios, y el correo debe tener un formato válido.

![Campos de ubicación del proveedor](imagenes/proveedores-alta-ubicacion.webp)

![Teléfono de diez dígitos y correo del proveedor](imagenes/proveedores-alta-contacto.webp)

### Califica y guarda

La **Calificación del proveedor** admite valores de 0 a 100 con hasta dos decimales. Déjala vacía si aún no se evalúa: **0** significa que sí se evaluó y obtuvo cero. La prioridad se calcula automáticamente: **Alta** de 75 a 100, **Media** de 50 a 74.99 y **Baja** de 0 a 49.99.

Deja encendido **Proveedor habilitado** si podrá usarse de inmediato. Pulsa **Guardar Cambios**; el sistema regresa al directorio tras guardar.

![Calificación y prioridad calculada para un proveedor](imagenes/proveedores-alta-calificacion.webp)

![Estado habilitado y botón Guardar Cambios](imagenes/proveedores-alta-guardar.webp)

### Edita, desactiva o elimina

1. En el directorio, pulsa **Editar** en la fila. La ficha muestra primero el historial de compras y después los datos del proveedor. Si tienes acceso a compras, puedes abrirlas o iniciar una nueva desde allí.
2. Corrige los campos y pulsa **Guardar Cambios**. Para desactivarlo sin perder el historial, apaga **Proveedor habilitado** y guarda, o usa **Desactivar** en la fila del directorio. Podrás reactivarlo desde esa misma fila.
3. **Eliminar proveedor** aparece en la ficha sólo con permiso de eliminación. Pide confirmación y se bloquea si el proveedor tiene compras asociadas. En ese caso, desactívalo para conservar su tipo de insumo y el historial.

![Historial de compras visible al abrir un proveedor](imagenes/proveedores-historial.webp)

![Opciones para desactivar, eliminar o guardar cambios del proveedor](imagenes/proveedores-editar-eliminar.webp)

### Carga varios proveedores

1. En el directorio, pulsa **Carga masiva** y descarga la **plantilla Excel**.
2. Llena una fila por proveedor, elige el archivo `.xlsx` y pulsa **Validar archivo**.
3. Revisa las filas válidas y los errores. Corrige el archivo y vuelve a validarlo si hace falta; después pulsa **Importar** y comprueba el resultado en el directorio.

![Ventana de carga masiva con plantilla y validación del archivo](imagenes/proveedores-carga-masiva.webp)

## Registro de compras
<!-- ruta: /compras | permiso: VIEW_PURCHASES | icono: bi-cart-check -->

![Listado de compras con una compra de ejemplo](imagenes/compras.webp)

### Registrar una compra

1. Pulsa **Nueva compra**.
2. Adjunta el comprobante y captura folio, fecha, proveedor y método de pago.
3. Agrega cada insumo con cantidad, unidad de compra, precio y **Factor**.
4. Revisa subtotal, impuesto y total, y guarda.
5. Si aparece **Confirmar cambio de precio**, compara el precio anterior con el nuevo antes de aceptar.

> El factor es cuántas unidades de almacén trae cada unidad comprada. Una caja con 100 tornillos tiene factor 100.

### Estados de una compra

| Estado | Qué significa |
| --- | --- |
| Borrador | Falta confirmarla |
| Pendiente | Lista para recibir en Almacén |
| Recibida parcialmente | Falta parte del material |
| Recibida | Ya entró todo |
| Cancelada | No se recibirá |

Sólo se pueden editar las compras en **Borrador** o **Pendiente**.

### Si algo no sale

- **No se guarda:** revisa comprobante, folio, método de pago y que haya al menos una partida. No repitas el mismo insumo.
- **La existencia no subió:** falta recibirla en [Entradas](#entradas).

## Abastecimiento asistido
<!-- ruta: /compras/abastecimiento | permiso: VIEW_ASSISTED_PROCUREMENT | icono: bi-stars -->

Propone qué comprar según consumo, existencia y mínimos.

1. Revisa las sugerencias, su prioridad y el motivo.
2. Marca las que quieras comprar, ajusta la cantidad y elige proveedor.
3. Pulsa **Generar borradores**. Se crea una compra por proveedor.
4. Abre cada borrador en [Compras](#registro-de-compras), revisa precios y datos, y confírmalo.

Si hubo un error de conexión, busca los borradores en Compras antes de generarlos otra vez.

## Facturas XML
<!-- ruta: /compras/facturas | permiso: VIEW_CFDI_INVOICES | icono: bi-filetype-xml -->

Importa la factura del proveedor (CFDI 4.0) y crea la compra con sus datos.

### Importar

1. Arrastra hasta 20 archivos o pulsa **Seleccionar XML**.
2. Revisa el resultado de cada uno. Una factura ya importada no se duplica.
3. Pulsa **Conciliar** para abrir la factura.

### Relacionar los conceptos

1. Si el proveedor no se reconoce, asígnalo o dalo de alta.
2. En cada concepto confirma el insumo, la presentación y el factor.
3. Deja marcado **Recordar** para que la próxima factura se reconozca sola.
4. Marca como **No inventariable** los fletes y servicios.

### Crear la compra

1. Elige el método de pago y pulsa **Generar compra**. Si la compra ya existía, selecciónala y pulsa **Vincular factura**.
2. Pulsa **Recibir en almacén** y captura lo que llegó.

> El sistema no consulta al SAT. Verifica la factura en el portal del SAT y registra si está **Vigente** o **Cancelada**. Una factura cancelada queda bloqueada.

## Equivalencias de proveedores
<!-- ruta: /compras/facturas/equivalencias | permiso: VIEW_CFDI_INVOICES | icono: bi-link-45deg -->

Guarda qué insumo corresponde a cada código del proveedor. Si una está mal, desactívala: las siguientes facturas volverán a pedir revisión.

## Cuentas por pagar
<!-- ruta: /compras/cuentas-por-pagar | permiso: VIEW_ACCOUNTS_PAYABLE | icono: bi-cash-coin -->

Muestra lo que se debe por compras a crédito.

![Cuentas por pagar con saldo de ejemplo](imagenes/compras-cuentas-por-pagar.webp)

1. Busca la cuenta y pulsa **Ver / pagar**.
2. Revisa los pagos anteriores y el saldo.
3. Captura fecha, monto, método y referencia. **Pagar total** llena el saldo completo.
4. Pulsa **Registrar pago** y confirma que aparezca en el historial.

El monto no puede ser mayor al saldo. Esta pantalla registra el pago; no hace la transferencia bancaria. Si tarda en responder, recarga y revisa el historial antes de repetirlo.
