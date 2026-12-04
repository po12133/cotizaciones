# MEMIN ONLINE: análisis interno de rentabilidad

**Uso exclusivo de Amicornios Soft. No enlazar desde la presentación ni publicarlo con el prototipo.**

La carpeta `memin/interno/` está excluida del despliegue en `cotizaciones/.dockerignore`.

- Fecha de consulta de precios: 4 de diciembre de 2026.
- Tipo de cambio presupuestario: **1 USD = 13 Bs**. Es la referencia de la propuesta, no el tipo de cambio oficial.
- Para convertir precios en euros se usa un **supuesto de 1 EUR ≈ 1,08 USD**. No está verificado: hay que confirmarlo al presupuestar.

> Los precios de proveedores son los que se vieron publicados en la fecha indicada. Las estimaciones de horas y de uso son supuestos internos, y están marcados como tales.

---

## 1. Costos de infraestructura consultados (4/12/2026)

| Proveedor / servicio | Precio publicado | Condiciones y notas |
|---|---|---|
| Hetzner Cloud CX23 (x86, compartido) | €5,99/mes | Precio base sin IVA. El tráfico incluido es amplio y depende de la región. |
| Hetzner Cloud CAX11 (ARM) | €6,49/mes | Alternativa ARM; Docker y Coolify son compatibles. |
| Hetzner CPX (AMD) | €5,49–6,49/mes | Figuraba como «currently unavailable» en algunas regiones. |
| Hetzner backups del servidor | desde €1,098/mes | Se calcula como porcentaje del servidor. |
| Hetzner Storage Box BX11 | €3,20/mes | Sirve como destino externo de copias de la base de datos. |
| DigitalOcean Droplets | $4 / $6 / $12 / $18 al mes | Backups: +20% semanal o +30% diario sobre el droplet. |
| DigitalOcean Managed PostgreSQL | desde $15,15/mes | Solo si se quiere una base de datos gestionada; no es necesaria al inicio. |
| Cloudflare R2 (compatible con S3) | $0,015/GB-mes, con 10 GB gratis | Sin costo de salida. Las imágenes de MEMIN caben en el nivel gratuito. |
| Backblaze B2 | $6,95/TB-mes | Alternativa para copias externas. |
| Resend (correo transaccional) | Gratis hasta 3.000/mes; Pro $20/mes | El plan gratuito tiene un límite diario. |
| Amazon SES | $0,10 por 1.000 correos | Requiere salir del sandbox y configurar el dominio. |
| Brevo | No visible en la consulta | Pendiente. |
| UptimeRobot | Gratis (50 monitores); Solo $9–10/mes | El plan gratuito alcanza para un solo cliente. |
| Hostinger VPS KVM1 | $6,49 promoción / $11,99 renovación | Ojo con el precio de renovación. |

### Conversión de referencia

- Infraestructura compartida típica de Amicornios Soft:
  - Desglose: CX23 €5,99 + backups ≈ €1,20 + Storage Box €3,20 ≈ **€10,39/mes**.
  - Equivale a unos **$11,2**, es decir, unos **146 Bs/mes por servidor**, y se reparte entre todos los clientes alojados en él.
- Servidor dedicado solo para MEMIN (la misma configuración): unos 146 Bs/mes.
- Correo:
  - Volumen estimado de MEMIN: 600 pedidos × (3 correos al cliente + 1 a administración) ≈ 2.400 correos/mes.
  - Eso cabe en el plan gratuito de Resend, con poco margen.
  - Si se supera, Resend Pro cuesta $20 (≈ 260 Bs) y SES ≈ $0,25 (≈ 3 Bs).
  - **Recomendación:** usar SES o un SMTP propio para que el costo no salte de golpe.
- Monitoreo: 0 Bs con UptimeRobot gratuito.
- Dominio: unos 250 Bs/año, que se cobran al cliente aparte.

## 2. Escenarios ilustrativos de infraestructura

| Costo mensual USD | Equivalente Bs | Margen bruto Plan Hosting (300 Bs) | Disponible para soporte en Plan Integral (1.000 Bs) |
|---:|---:|---:|---:|
| 5 USD | 65 Bs | 235 Bs | 935 Bs |
| 10 USD | 130 Bs | 170 Bs | 870 Bs |
| 15 USD | 195 Bs | 105 Bs | 805 Bs |
| 20 USD | 260 Bs | 40 Bs | 740 Bs |
| 25 USD | 325 Bs | −25 Bs | 675 Bs |
| 30 USD | 390 Bs | −90 Bs | 610 Bs |

### Infraestructura compartida o servidor dedicado

- **Compartida:**
  - Un VPS de ≈146 Bs/mes (o uno algo mayor, de 8 GB, en torno a 250–300 Bs) puede alojar de 4 a 8 proyectos pequeños como este, con Coolify, PostgreSQL por proyecto y límites de recursos por contenedor.
  - Con 5 clientes, el costo atribuible a MEMIN queda entre 30 y 60 Bs/mes, es decir, unos **$2,5–5**.
- **Dedicada:** todo el costo recae en MEMIN (≈146 Bs o más). Solo se justifica con mucho tráfico o requisitos de aislamiento.

### ¿Cuándo es rentable cobrar 300 Bs por el Plan Hosting?

- Mientras el costo atribuible a MEMIN se mantenga **por debajo de unos 15 USD (195 Bs)**, queda un margen de 105 Bs o más.
- Con ese margen se cubren unos 30–45 minutos al mes de administración interna (actualizaciones, revisión de copias y alertas), valorados a 150 Bs/h.
- Por encima de 20 USD el plan apenas cubre costos.
- **Conclusión:** solo es rentable en infraestructura compartida. Si MEMIN necesita un servidor dedicado, hay que cotizar un plan mayor.

## 3. Plan Soporte Integral (1.000 Bs, hosting incluido)

### Horas mensuales estimadas (supuesto interno)

| Concepto | Horas/mes |
|---|---:|
| Ajustes menores (tope) | hasta 5,0 h |
| Monitoreo de errores e integraciones, revisión de copias y reporte mensual | ≈ 1,5 h |
| Asistencia al personal e incidencias | ≈ 1,0 h |
| **Total, si se usa el tope** | **≈ 7,5 h** |

### Valor por hora resultante (infraestructura compartida de 10 USD = 130 Bs)

| Uso de las horas | Disponible para soporte | Valor por hora |
|---|---:|---:|
| Uso típico: 2,5 h de ajustes + 2,5 h fijas = 5 h | 870 Bs | ≈ 174 Bs/h (cerca de la tarifa de 180 Bs/h) |
| Uso máximo: 7,5 h | 870 Bs | ≈ 116 Bs/h (rentable, pero por debajo de la tarifa) |

Más de 8 horas al mes no es rentable. Hay que controlarlo así:

- Registrar las horas consumidas en un registro de tiempos y enviar el reporte mensual al cliente.
- Las horas de ajustes no son acumulables.
- Toda solicitud que no sea un «ajuste menor» se cotiza a 180 Bs/h.
- Las solicitudes van por un único canal y se agrupan en una o dos ventanas semanales.

## 4. WhatsApp: riesgo de costos

- El consumo de mensajes lo **paga MEMIN** y no está incluido en la cuota. Conviene que la cuenta de Meta quede a nombre de MEMIN, con su propio método de pago, para que Amicornios Soft no adelante costos variables.
- Las tarifas de Meta para la región «Resto de América Latina» (vigentes desde el 1/10/2026) **no se verificaron en importe**. Hay que confirmarlas antes de dar cifras.
- Los mensajes de utilidad enviados dentro de la ventana de atención de 24 h no se cobran, según la documentación de WhatsApp Business. Twilio indica otra cosa para su plataforma.
  - Si el personal escribe una vez al día al número comercial, sus avisos quedarían dentro de la ventana.
- Intermediarios:
  - Twilio suma $0,005 por mensaje.
  - 360dialog cobra €49, €99 o €500 al mes por número.
  - **Recomendación:** usar la Cloud API directa de Meta para evitar cuotas fijas.
- La coexistencia del número con la app WhatsApp Business no está verificada para este caso.
- **Dependencia del proveedor:** el módulo de WhatsApp a clientes (800 Bs) solo es viable si Meta aprueba las plantillas y el número.

## 5. Desarrollo base y módulos adicionales

Las horas son estimaciones internas y suponen reutilizar componentes de proyectos previos: catálogo, checkout, panel y notificaciones.

| Ítem | Precio | Horas estimadas | Valor por hora |
|---|---:|---:|---:|
| Desarrollo base | 5.000 Bs | 110–150 h | 33–45 Bs/h |
| WhatsApp a clientes | 800 Bs | 5–7 h (reusa la cola de avisos al personal) | 115–160 Bs/h |
| MEMIN Rewards | 1.200 Bs | 14–18 h | 67–86 Bs/h |
| Tarjeta digital | 600 Bs | 6–8 h | 75–100 Bs/h |
| Referidos | 700 Bs | 7–9 h | 78–100 Bs/h |
| Tarjetas de regalo | 800 Bs | 9–12 h | 67–89 Bs/h |
| KDS | 800 Bs | 8–10 h (reusa el panel operativo) | 80–100 Bs/h |
| Menú QR por mesa | 500 Bs | 3–4 h | 125–167 Bs/h |
| Pedidos desde la mesa (incluye el Menú QR) | 1.000 Bs | 10–12 h | 83–100 Bs/h |
| Quiosco | 1.500 Bs | 14–18 h | 83–107 Bs/h |
| POS | 2.500 Bs | 30–40 h | 63–83 Bs/h |
| Inventario y recetas | 2.500 Bs | 30–40 h | 63–83 Bs/h |
| Delivery avanzado | 1.500 Bs | 14–18 h | 83–107 Bs/h |
| Pedidos programados | 600 Bs | 6–8 h | 75–100 Bs/h |
| Encuestas | 400 Bs | 3–4 h | 100–133 Bs/h |
| Carritos abandonados | 700 Bs | 5–7 h | 100–140 Bs/h |
| Campañas por WhatsApp | 1.200 Bs | 12–16 h | 75–100 Bs/h |
| App móvil (desde) | 4.500 Bs | por definir | Cotizar por alcance |
| Facturación electrónica (desde) | 2.000 Bs | según el proveedor | Cotizar tras validar al proveedor |

### Lectura

- **El desarrollo base de 5.000 Bs es la parte menos rentable.**
  - Solo se sostiene reutilizando código y si se cumple el plazo de 4–5 semanas.
  - Es una inversión de entrada para captar la mensualidad recurrente y la venta posterior de módulos.
- Hay que vigilar el alcance: el cambio más frecuente es «una pantalla más» en el panel.
- Los módulos pequeños que reutilizan piezas existentes son los más rentables por hora: WhatsApp a clientes, Menú QR, encuestas y carritos.
- POS e inventario son grandes y conviene cotizarlos con un análisis previo.

## 6. Riesgos de sobrecostos

1. **Imágenes y catálogo:**
   - Si MEMIN no entrega fotografías y precios a tiempo, el plazo se estira sin pago adicional.
   - Hay que fijar en el contrato una fecha de entrega de recursos.
2. **Aprobaciones externas:** la verificación de la cuenta de Meta, la habilitación de PagosYA y el acceso al dominio pueden demorar semanas. El plazo se cuenta desde que se entregan.
3. **Almacenamiento de imágenes:**
   - Hay que limitar el tamaño de subida y comprimir en el servidor.
   - Las imágenes deben ir a un almacenamiento compatible con S3 (R2), no al VPS.
4. **Correo:** saltar del plan gratuito al de pago (de $0 a $20) por un pico de pedidos. Se mitiga con SES o con un plan por volumen.
5. **Soporte informal:** mensajes de WhatsApp fuera de horario pidiendo cambios. Hay que canalizarlos y facturar la urgencia a 300 Bs/h.
6. **Tipo de cambio:** los costos de los proveedores están en USD o EUR y la cuota en Bs. Por eso la propuesta incluye una cláusula de revisión con aviso previo.
7. **Cambios de API de terceros:** PagosYA o Meta pueden cambiar sus APIs. La garantía los excluye, y el Plan Integral los cubre solo como «apoyo».
8. **Garantía de 3 meses con hosting y soporte incluidos:**
   - Son 3 meses de infraestructura (≈90–180 Bs atribuibles) y de soporte sin cobro, justo en el periodo de más consultas: la puesta en marcha.
   - Deja de ingresar el equivalente a 900 Bs (Hosting) o 3.000 Bs (Integral) del primer trimestre. El primer año factura 9 mensualidades, no 12.
   - Conviene acotar por contrato el soporte de garantía: corrección de errores, incidencias de infraestructura y dudas de uso, en el horario de soporte. Los ajustes menores y los cambios nuevos se cotizan o pasan al plan desde el mes 4.
   - Pedir en el contrato que MEMIN elija el plan antes de terminar la garantía, para que el cobro del mes 4 no quede en el aire.

## 7. Escenarios de crecimiento

| Escenario | Pedidos/mes | Infraestructura | Plan recomendado |
|---|---:|---|---|
| Inicio | 300–800 | Compartida (≈30–60 Bs/mes atribuibles) | Hosting 300 Bs o Integral 1.000 Bs |
| Crecimiento (3 sucursales activas, campañas) | 1.500–3.000 | Compartida con más recursos o un VPS pequeño propio (≈150–250 Bs) | Integral; revisar el correo y el almacenamiento |
| Expansión (más ciudades, POS e inventario) | 5.000 o más | Dedicada, con base de datos gestionada opcional (≈400–600 Bs) | Nuevo plan que se cotiza aparte (por ejemplo, Integral Plus) |

## 8. Recomendaciones internas

- **No ofrecer recursos ilimitados.** Mantener los límites de la propuesta: 10 GB de almacenamiento, 100 GB de transferencia y 7 días de retención. Cualquier ampliación se cotiza.
- **No ofrecer soporte ilimitado.** El tope de 5 horas no es acumulable, el horario es de lunes a viernes de 09:00 a 18:00, sin 24/7, y el tiempo de respuesta no equivale al tiempo de resolución.
- **Los costos variables, a nombre del cliente.** Las cuentas de Meta, PagosYA y el dominio deben estar a nombre de MEMIN.
- **Reutilizar.** Mantener una base común de catálogo, checkout, panel y notificaciones entre los proyectos de pedidos para que los 5.000 Bs sean sostenibles.
- **Revisar la cuota cada 12 meses** según el tipo de cambio y los precios de los proveedores, con aviso previo y sin cambios retroactivos.
- **Vender el Plan Integral** como la opción recomendada. Es la que permite rentabilizar el proyecto a mediano plazo.
