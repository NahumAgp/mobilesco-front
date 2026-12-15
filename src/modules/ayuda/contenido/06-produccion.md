# Producción

Cómo preparar la planta, liberar órdenes y registrar el avance de cada área.

## Áreas de trabajo
<!-- ruta: /areas-trabajo | permiso: VIEW_WORK_AREAS | icono: bi-columns-gap -->

Son los equipos de la planta, como carpintería, pintura o herrería.

1. Escribe el nombre en **Nueva area** y pulsa **Guardar area**.
2. Para corregirla, ábrela desde el listado.

## Centros de trabajo
<!-- ruta: /centros-trabajo | permiso: VIEW_WORK_CENTERS | icono: bi-building -->

Son las máquinas o estaciones donde se hace cada operación. Puedes crear un centro antes de asignarle un área, pero necesitará un área activa para liberar órdenes que lo usen. Las capturas muestran datos ilustrativos.

### Busca y abre el catálogo

En **Centros de Trabajo**, busca por código, nombre o descripción. Los filtros **Estado** y **Solo activos** ayudan a encontrar centros desactivados. Pulsa **Nuevo Centro** para darlo de alta o **Editar** para abrir uno existente.

![Listado de centros de trabajo con búsqueda, estado y acciones](imagenes/centros-trabajo-listado.webp)

### Da de alta un centro

1. Escribe **Código** y **Nombre**, ambos obligatorios. La descripción es opcional.
2. Selecciona el **Área responsable**. Si aún no existe, créala en [Áreas de trabajo](#areas-de-trabajo). Se puede guardar sin área, pero debe tener una activa antes de liberar una orden que use el centro.
3. Captura **Costo por Hora** o **Costo por minuto**; el otro valor se calcula al escribir. Si aplica, captura **Capacidad Diaria**, su **Unidad de Capacidad**, **Horas Disponibles/Día** y el enlace Drive del reporte.
4. Deja **Centro Activo** encendido para usarlo y pulsa **Guardar**.

![Alta de centro: código, área, capacidad, horario y estado](imagenes/centros-trabajo-alta.webp)

### Edita o desactiva un centro

1. Abre el centro desde el listado, corrige los campos y pulsa **Guardar Cambios**. Puedes apagar **Centro Activo** en la ficha y guardar.
2. El botón **Eliminar** del listado pide confirmación, pero su efecto es **desactivar** el centro: el registro permanece. Puedes reactivarlo desde su ficha encendiendo **Centro Activo** y guardando.
3. Revisa las operaciones que usan ese centro antes de desactivarlo, porque dejará de aparecer entre los centros activos para nuevas operaciones.

![Formulario de edición de un centro de trabajo](imagenes/centros-trabajo-editar.webp)

## Operaciones
<!-- ruta: /operaciones | permiso: VIEW_OPERATIONS | icono: bi-gear -->

Son los pasos de fabricación. Cada operación pertenece a un [centro de trabajo](#centros-de-trabajo) y define un tiempo estándar. Darla de alta en este catálogo no la agrega automáticamente a un modelo o producto. Las capturas muestran datos ilustrativos.

### Busca y abre el catálogo

En **Operaciones**, busca por código, nombre o descripción. Puedes filtrar por **Estado**, **Centro de trabajo** y **Solo activos**. Pulsa **Nueva operación** para crear una o **Editar** para abrirla. Si buscas una operación desactivada, quita **Solo activos** y elige **Inactivos** en Estado.

![Listado de operaciones con filtros y centro de trabajo](imagenes/operaciones-listado.webp)

### Da de alta una operación

1. Escribe un **Código** que identifique el paso y un **Nombre** claro, por ejemplo `CORT-01` y `Corte de tableros`.
2. Elige un **Centro de Trabajo** activo. La operación quedará asociada a ese centro; si no aparece, revisa el estado del centro en su catálogo.
3. Captura **Costo por minuto** y **Tiempo estándar (min)**. Ambos son obligatorios y deben ser mayores que cero. El campo **Costo por hora** es de consulta: se calcula al escribir el costo por minuto. La descripción es opcional.
4. Deja **Operación Activa** encendido si se usará y pulsa **Guardar**. Comprueba que aparezca en el listado con el centro y los minutos correctos.

![Alta de operación: centro, tiempo estándar, costo por minuto y estado](imagenes/operaciones-alta.webp)

### Corrige una operación

Abre la operación con **Editar**, cambia el código, nombre, centro, tiempo, costo por minuto o descripción y pulsa **Guardar Cambios**. El costo por hora se vuelve a mostrar según el costo por minuto capturado. Revisa el centro antes de guardar: define dónde se realiza ese paso.

![Edición de una operación y su estado activo](imagenes/operaciones-editar.webp)

### Desactiva y reactiva

1. Pulsa **Desactivar** en el listado y confirma. La operación no se borra; queda inactiva.
2. Quita **Solo activos** y filtra **Inactivos** para encontrarla. En esa fila sólo aparece **Editar**.
3. Abre la ficha, enciende **Operación Activa** y pulsa **Guardar Cambios**. Si el centro asignado ya no está activo, selecciona uno activo antes de guardar.

![Confirmación de desactivación de una operación](imagenes/operaciones-desactivar.webp)

![Operación inactiva visible en el listado](imagenes/operaciones-inactivas.webp)

![Ficha de operación inactiva antes de reactivarla](imagenes/operaciones-reactivar.webp)

### Úsala en un modelo o producto

Después de guardar la operación en el catálogo, abre la ficha del [modelo](#modelos) y agrega la operación al nivel/tamaño que corresponda, o abre las [operaciones del producto](#operaciones-del-producto). Ahí defines el orden y las repeticiones para ese caso. Si una operación no aparece en el selector, revisa que esté activa y que su centro de trabajo también lo esté.

## CIF
<!-- ruta: /cif | permiso: VIEW_CIF | icono: bi-calculator -->

Los **costos indirectos de fabricación** son gastos de producción como renta, energía o seguros. CIF convierte sus montos a un equivalente mensual y los reparte entre los minutos productivos configurados. Las capturas usan datos ilustrativos.

### Configura los minutos productivos

1. Abre **CIF** y revisa **Configuración productiva**. Captura **Días/mes**, **Horas/día** y **Turnos**, todos mayores que cero.
2. Pulsa **Guardar configuracion**. Si aparece el aviso de configuración pendiente, guarda estos datos antes de usar la tasa mostrada.
3. Comprueba **Minutos productivos** en el resumen. Se calculan como días × horas × turnos × 60. En la captura: 22 × 8 × 1 × 60 = 10,560 minutos.

![Resumen CIF y configuración productiva con datos de ejemplo](imagenes/cif-resumen.webp)

### Da de alta un concepto

1. Pulsa **Nuevo CIF** y escribe el **Nombre** del gasto.
2. Elige **Tipo**: **Fijo** o **Variable**. Selecciona el **Periodo** en que pagas el gasto: semanal, quincenal, mensual o anual.
3. Captura el **Monto** correspondiente a ese periodo, mayor que cero. La **Descripción** es opcional. Pulsa **Guardar**.
4. De vuelta en el listado, revisa **Monto**, **Mensual** y **Costo/min**. Por ejemplo, un seguro anual de $12,000 equivale a $1,000 al mes; el sistema calcula su parte por minuto con la configuración productiva.

![Alta de concepto CIF con tipo, periodo y monto](imagenes/cif-alta.webp)

### Revisa el resumen y busca conceptos

**CIF mensual activo** suma los equivalentes mensuales de los conceptos activos. **Costo CIF/min** divide esa suma entre los minutos productivos. El costo indirecto de un producto se calcula con esa tasa y sus minutos de operaciones. Puedes buscar por nombre o descripción y filtrar por **Estado**. **Actualizar** vuelve a cargar los datos.

### Edita, desactiva o reactiva

Abre **Editar** para corregir nombre, tipo, periodo, monto o descripción; pulsa **Guardar**. En el listado, **Desactivar** excluye el concepto del total mensual y de la tasa, pero conserva el registro. Para recuperarlo, filtra **Inactivos** y pulsa **Activar**.

![Edición de un concepto CIF](imagenes/cif-editar.webp)

## Órdenes de producción
<!-- ruta: /ordenes-produccion | permiso: VIEW_PRODUCTION_ORDERS | icono: bi-clipboard2-check -->

Normalmente la orden nace en borrador al aceptar una cotización. También puedes crear una con **Nueva orden**.

### Liberar una orden

1. Abre la orden y revisa productos, cantidades, materiales y fechas.
2. Si hace falta, usa **Editar programación**.
3. Pulsa **Liberar**. El trabajo aparece en cada área.

Después de liberar, la orden conserva los materiales e instrucciones de ese momento, aunque cambies el producto.

### Si no se puede liberar

Revisa que cada operación tenga un centro de trabajo y que ese centro tenga un área activa. El mensaje indica qué falta.

### Imprimir la orden

1. Pulsa **Imprimir orden**.
2. Marca las áreas que recibirán hoja y el **Lugar de entrega**.
3. Se descarga un PDF con una hoja por área, con espacio para firmas.

## Avances de producción
<!-- ruta: /ordenes-produccion/avances | permiso: VIEW_AREA_WORK, VIEW_PRODUCTION_ORDERS | icono: bi-list-task -->

Aquí se anotan las piezas hechas en cada operación. Cada jefe registra las de su área y el supervisor las de toda la planta.

1. Busca el producto. Verás todas sus operaciones, en el orden en que se hacen.
2. Escribe cuántas piezas se hicieron en cada una. Pueden ser menos que las planeadas.
3. Pulsa **Guardar**. Se guardan juntas todas las cantidades que escribiste.

Con **Máx.** pones todas las piezas posibles de una operación, y con **Poner todo lo que falta**, las de todo el producto.

No puedes registrar más piezas que las que dejó el paso anterior. Lo que escribes en un paso ya cuenta para el siguiente: si anotas 50 cortes, puedes anotar hasta 50 dobleces.

Los avances aparecen solos en las demás pantallas, sin recargar, y se avisa a la siguiente área.

### Tablero del área

Al entrar, cada jefe ve en **Tablero** las piezas listas para trabajar, el avance por operación y los últimos registros. También puede registrar desde ahí.

### Terminar una orden

Cuando la última área termina, el supervisor recibe un aviso. Debe abrir la orden y registrar las piezas como producto terminado.

### Si una tarea no aparece

Confirma que la orden esté liberada, que la operación sea de tu área y que tu cuenta esté ligada a tu expediente de empleado.
