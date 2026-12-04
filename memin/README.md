# MEMIN ONLINE: propuesta comercial y prototipo interactivo

Proyecto de **Amicornios Soft** para **MEMIN** (bubble tea, Oruro, Bolivia). Tiene tres partes:

- Una presentación para la reunión comercial.
- La cotización interactiva **COT-MEM-001**, que se puede imprimir o guardar en PDF.
- Un prototipo navegable: tienda, panel administrativo, panel operativo, seguimiento, simuladores de WhatsApp y correo, y módulos opcionales.

Está hecho solo con HTML5, CSS3 y JavaScript (sin React, Vue, Next ni backend real). Los datos viven en `localStorage` del navegador. Las pestañas abiertas se sincronizan mediante `BroadcastChannel` y, como respaldo, con eventos `storage`.

## Cómo ejecutarlo

Requiere **Node 22 o superior**. En Node 20–21 se usa la bandera `--experimental-websocket` solo para las pruebas.

```bash
cd cotizaciones/memin
node tests/serve.js          # http://localhost:5180/
node tests/serve.js 8080     # otro puerto
```

Debe abrirse siempre desde un servidor HTTP local. Abierto como `file://`, el service worker y algunas rutas no funcionan.

El servidor de desarrollo no sirve las carpetas `interno/`, `tests/` ni `herramientas/`.

## Rutas

| Interfaz | Ruta |
|---|---|
| Presentación | `/index.html` |
| Cotización COT-MEM-001 | `/cotizacion/index.html` (secciones: `#inversion`, `#pagosya`, `#planes`, `#modulos`, `#simulador`, `#cronograma`) |
| Tienda: inicio | `/prototipo/index.html` |
| Menú (filtros en la URL) | `/prototipo/menu.html?cat=rolls&q=oreo` |
| Producto | `/prototipo/producto.html?id=bt-maracuya` |
| Carrito / checkout / pago | `/prototipo/carrito.html` · `checkout.html` · `pago.html?pedido=…` |
| Confirmación / seguimiento | `/prototipo/confirmacion.html?pedido=…&t=…` · `seguimiento.html` |
| Promociones / sucursales / legales | `/prototipo/promociones.html` · `sucursales.html` · `legal.html#terminos` |
| Panel administrativo | `/prototipo/admin.html` (rutas `#/pedidos`, `#/productos`, `#/categorias`, `#/sucursales`, `#/promociones`, `#/clientes`, `#/pagos`, `#/notificaciones`, `#/reportes`, `#/usuarios`, `#/configuracion`) |
| Panel operativo (Kanban) | `/prototipo/pedidos.html` |
| WhatsApp simulado | `/prototipo/whatsapp.html?chat=branch:b1` |
| Correo simulado | `/prototipo/correo.html?buzon=cliente&para=correo@ejemplo.bo` |
| Módulos opcionales | `/prototipo/adicionales.html?modulo=pos` |

## Estructura

```text
memin/
├── index.html                 Presentación
├── cotizacion/                Cotización (index.html, styles.css, script.js)
├── prototipo/                 Tienda, admin, operativo, simuladores y módulos
│   ├── css/                   base, tienda, admin, sim, adicionales
│   └── js/                    data, store, ui, notificaciones, página por página
├── recursos/
│   ├── js/precios.js          Motor de precios (lo comparten la cotización, los módulos y las pruebas)
│   ├── css/presentacion.css
│   ├── logos/ productos/ banners/   SVG provisionales («IMAGEN PROVISIONAL»)
│   ├── fuentes/               Fredoka, Nunito, Fraunces, Inter (woff2 locales)
│   └── iconos/icons.js        Subconjunto de Lucide (ISC) + 3 íconos de marca
├── herramientas/              Generador de ilustraciones provisionales (no se publica)
├── interno/                   Análisis de rentabilidad (NO se publica)
└── tests/                     Servidor y pruebas
```

### Persistencia

| Clave | Contenido |
|---|---|
| `memin:db` | Catálogo, pedidos, notificaciones y configuración. Lleva versión (`DATA_VERSION`). |
| `memin:cart` | Carrito |
| `memin:prefs` | Sucursal, modalidad y cupón |
| `memin:my-orders` | Pedidos del cliente en este navegador |
| `memin:quote` | Módulos y planes elegidos en la cotización |

Para restablecer todo, use el botón «Restablecer demostración» de la presentación o «Restablecer» en Configuración del panel.

## Funcionalidades implementadas

### Tienda

- 28 productos de demostración en 10 categorías.
- Personalización: tamaño, sabor, azúcar del 0 al 100%, hielo, leche, perlas, toppings con precio, cantidad y observaciones.
- Validación de opciones obligatorias.
- Venta cruzada y productos relacionados; enlaces directos y botón para compartir.
- Búsqueda, filtros y ordenamiento.
- Promociones (2x1 y descuentos), combos y cupones con mínimo y vencimiento.
- Tres sucursales ficticias con horarios, una pausada, pedido mínimo y tarifa de delivery.
- Bloqueo de pedidos fuera de horario o con la sucursal en pausa.
- Checkout sin cuenta con validación de teléfono boliviano.
- PWA básica, SEO, metadatos para redes y eventos estilo GA4 con UTM.

### Pago QR simulado

- QR ilustrativo con temporizador de 5 minutos.
- Botones de demostración: aprobado, pendiente, rechazado y vencido.
- Regeneración del QR.
- **Idempotente:** un segundo «webhook» no duplica el pedido ni las notificaciones.

### Notificaciones

| Canal | Situación | Detalle |
|---|---|---|
| WhatsApp al administrador y al encargado de la sucursal | **Incluido** | Se envía al confirmarse el pago. |
| Correos al cliente | **Incluido** | Uno por cada estado del pedido. |
| Correos a administración | **Incluido** | Nuevo pedido, incidencia de pago, cancelación y error de notificación. |
| WhatsApp a clientes | **Opcional, 800 Bs** | Se activa en Notificaciones y exige el consentimiento del cliente en el checkout. |

Las notificaciones también tienen plantillas con variables, historial, simulación de fallos y reintentos.

### Panel administrativo

- Dashboard con gráficos.
- Pedidos con detalle, cambio de estado, cancelación e impresión de comanda.
- CRUD de productos, opciones, categorías, promociones, combos, cupones y sucursales.
- Clientes, pagos, reportes y exportación CSV.
- Roles simulados con la opción «Ver como».
- Configuración de PagosYA, banners y horarios.

### Panel operativo

- Columnas Nuevos / En preparación / Listos / Entregados.
- Cronómetro con alerta de demora.
- Sonido (se activa tras una interacción) y pantalla completa.
- Filtro por sucursal e impresión de comanda de 80 mm.

### Cotización

- Diseño corporativo en tamaño carta, con encabezado, pie y numeración «Página X de Y» en la impresión.
- Tablas de inversión.
- PagosYA: comparativa, gráfico, punto de equilibrio y simulador.
- Simulador de consumo de WhatsApp en USD y Bs.
- Planes Hosting y Soporte Integral: selectores y comparativa. **Nunca se suman.**
- Garantía de **3 meses** tras la publicación con hosting y soporte incluidos: la inversión inicial no lleva mensualidad del plan, que se cobra desde el mes 4 (`WARRANTY_MONTHS` en `precios.js`).
- 18 módulos con selección y prevención de doble cobro.
- Simulador con escenarios y forma de pago 50/30/20 recalculada.
- Gantt, condiciones, arquitectura y firma.
- Los controles se ocultan al imprimir y se imprimen los valores elegidos.

## Pruebas

```bash
node tests/precios.test.js                          # 15 pruebas del motor de precios (sin navegador)
node --experimental-websocket tests/flows.js        # 16 flujos de punta a punta en Chrome headless
node --experimental-websocket tests/smoke.js        # 28 rutas × escritorio y móvil: errores, desbordes y enlaces
```

Las pruebas de navegador usan Chrome por CDP, sin Playwright (`tests/lib-cdp.js`). Si Chrome está en otra ruta, se indica con `CHROME=/ruta/chrome`.

### Qué cubren

| Prueba | Cubre |
|---|---|
| `precios.test.js` | 5.000 Bs exactos en 13 partidas. WhatsApp al personal y correo incluidos. WhatsApp a clientes fuera de la base. Los 4 escenarios (5.299,90 / 5.500 / 5.299,90 / 5.500 y sus mensualidades). Garantía de 3 meses sin mensualidad del plan. Soporte de 1.000 Bs sin sumar los 300 de hosting. Mesa con Menú QR y Rewards con Tarjeta sin doble cobro. Pagos 50/30/20. Equilibrio en 25.000 Bs. Simuladores. |
| `flows.js` | Búsqueda y filtros. Personalización y precio. Validación de opciones. Cupones. Checkout. Pago con doble clic sin duplicar. Notificaciones incluidas y ausencia de WhatsApp a clientes sin el módulo. Panel operativo con sincronización en vivo del seguimiento (iframe). Simuladores. Activación del módulo opcional y consentimiento. CRUD de productos. CSV. Reportes. Cotización y planes. Selección de módulos compartida. Simuladores económicos. Impresión a PDF (deja `tests/salida/COT-MEM-001.pdf`). |
| `smoke.js` | Sin errores de consola, sin desborde horizontal y sin enlaces internos rotos. Verifica además que el análisis interno no esté enlazado. |

Resultado de la última ejecución (4/12/2026): **15/15, 16/16 y 56/56 cargas sin errores**. El PDF tiene 16 páginas.

## Despliegue

Se publica con el sitio de `cotizaciones/` (Dockerfile con nginx, en Coolify). `cotizaciones/.dockerignore` excluye `**/tests`, `memin/interno`, `memin/herramientas` y este README.

## Limitaciones del prototipo

- No hay backend: los datos están en `localStorage` de cada navegador. Dos navegadores distintos no comparten pedidos.
- Pagos, WhatsApp y correos son **simulados**: no se envía ni se cobra nada real. El QR no se puede escanear.
- Roles y usuarios son simulados, sin autenticación real.
- Productos, precios, sucursales, horarios, fotos y logotipos son **provisionales** y no son información oficial de MEMIN.
- El historial de unos 30 días de pedidos se genera al iniciar, para que haya estadísticas.
- El sonido del panel operativo necesita que se pulse «Activar sonido», por la política de los navegadores.
- La numeración de páginas en la impresión usa márgenes de `@page`, compatibles con Chrome y Edge recientes. Otros navegadores pueden omitirla.

## Condiciones comerciales pendientes de confirmación

1. **PagosYA, plan por comisión:** activación de 49,90 Bs, 1% y sin permanencia para la modalidad Embedded. La activación no figura publicada.
2. **PagosYA, plan fijo:** el sitio (consultado el 4/12/2026) publica Checkout Web a 249 Bs/mes y Embedded a 349 Bs/mes, con 0% de comisión hasta 150.000 Bs. Falta confirmar cuál aplica y su activación. La cotización permite ajustar el importe.
3. **WhatsApp:**
   - Tarifa vigente de Meta para mensajes de utilidad en Bolivia (zona «Resto de América Latina»). El importe no está verificado y en el simulador es un supuesto editable.
   - Gratuidad dentro de la ventana de 24 h.
   - Uso del número actual de MEMIN y coexistencia con la app WhatsApp Business.
4. **Correo transaccional:** elegir proveedor y obtener acceso al dominio para configurar SPF, DKIM y DMARC.
5. **Capacidad del Plan Hosting:** confirmar los 10 GB y los 100 GB de transferencia según la infraestructura disponible.
6. **Recursos oficiales de MEMIN:** logotipo, fotografías, catálogo, precios, sucursales y horarios.

   Se verificó en Instagram: Oruro, «Más que bubble tea», perlas explosivas. No se pudieron verificar sus sucursales ni precios.
7. **Logotipo oficial de Amicornios Soft:** no se encontró y se usa una marca tipográfica provisional.
