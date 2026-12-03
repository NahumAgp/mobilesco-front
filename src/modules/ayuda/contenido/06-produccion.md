# Producción

Cómo preparar la planta, liberar órdenes y registrar el avance de cada área.

## Áreas de trabajo
<!-- ruta: /areas-trabajo | permiso: VIEW_WORK_AREAS | icono: bi-columns-gap -->

Son los equipos de la planta, como carpintería, pintura o herrería.

1. Escribe el nombre en **Nueva area** y pulsa **Guardar area**.
2. Para corregirla, ábrela desde el listado.

## Centros de trabajo
<!-- ruta: /centros-trabajo | permiso: VIEW_WORK_CENTERS | icono: bi-building -->

Son las máquinas o estaciones donde se hace cada operación.

1. Pulsa **Nuevo Centro**.
2. Captura código, nombre y **Área responsable**.
3. Captura costo por hora, capacidad y horas disponibles, y guarda.

Sin área responsable no se puede liberar una orden que use ese centro.

## Operaciones
<!-- ruta: /operaciones | permiso: VIEW_OPERATIONS | icono: bi-gear -->

Son los pasos de fabricación con su tiempo y costo.

1. Pulsa **Nueva operación**.
2. Elige el centro de trabajo y captura el tiempo estándar en minutos y el costo.
3. Guarda. Ya puedes asignarla a [modelos](#modelos) y productos.

## CIF
<!-- ruta: /cif | permiso: VIEW_CIF | icono: bi-calculator -->

Son los costos indirectos de fabricación, como renta o luz, repartidos por minuto de trabajo.

![Pantalla de CIF con su configuración](imagenes/cif.webp)

1. Captura días por mes, horas por día y turnos, y pulsa **Guardar configuracion**.
2. Pulsa **Nuevo CIF** para cada gasto, con su periodo y monto.
3. Revisa el **Costo CIF/min**. Se aplica al costo de los productos según sus minutos de fabricación.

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
