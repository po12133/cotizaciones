/* MEMIN ONLINE — motor de precios compartido por la cotización, la página de módulos opcionales y las pruebas (node).
   Todos los importes en bolivianos (Bs). Fuente: propuesta comercial de Amicornios Soft (COT-MEM-001). */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MEMIN_PRICING = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FX = 13; // referencia presupuestaria 1 USD = 13 Bs (no es el tipo de cambio oficial)
  var BASE_ITEMS = [
    ['Diseño personalizado e identidad visual', 500],
    ['Página web pública y catálogo digital', 400],
    ['Personalización de productos y complementos', 400],
    ['Carrito de compras y checkout', 400],
    ['Integración de pasarela de pagos QR', 600],
    ['Panel administrativo de productos y categorías', 400],
    ['Gestión y seguimiento de pedidos', 500],
    ['Gestión de sucursales y modalidades de entrega', 300],
    ['Gestión de promociones y cupones', 200],
    ['Dashboard, clientes y reportes básicos', 300],
    ['Usuarios, roles y seguridad', 200],
    ['Notificaciones WhatsApp al personal y correo electrónico', 600],
    ['Despliegue, pruebas y capacitación', 200]
  ];
  var BASE = BASE_ITEMS.reduce(function (s, x) { return s + x[1]; }, 0); // 5.000

  var PLANS = {
    hosting: { id: 'hosting', name: 'Plan Hosting', monthly: 300 },
    soporte: { id: 'soporte', name: 'Plan Soporte Integral', monthly: 1000, includesHosting: true }
  };
  var PAGOSYA = {
    comision: { id: 'comision', name: 'PagosYA · plan por comisión', activation: 49.90, monthly: 0, pct: 1 },
    fijo: { id: 'fijo', name: 'PagosYA · plan mensual fijo', activation: 0, monthly: 250, pct: 0 }
  };
  var DOMAIN = 250; // .com aproximado, anual
  var WARRANTY_MONTHS = 3; // garantía: hosting y soporte incluidos los 3 primeros meses tras la publicación; el plan se cobra desde el mes 4

  /* demo: 'funcional' = se puede probar en el prototipo inicial · 'conceptual' = vista previa ilustrativa */
  var MODULES = [
    { id: 'wa-clientes', n: '21.1', name: 'Notificaciones WhatsApp a clientes', price: 800, icon: 'brand-whatsapp', demo: 'funcional',
      desc: 'Mensajes automáticos al cliente sobre el estado de su pedido.',
      benefits: ['El cliente sabe cuándo recoger su bebida sin preguntar', 'Menos mensajes manuales del personal', 'Recomendado: pago confirmado, listo y en camino'],
      includes: ['Configuración', 'Plantillas con variables', 'Eventos activables', 'Historial y estado de envío', 'Reintentos', 'Enlace de seguimiento', 'Consentimiento del cliente'],
      deps: 'Cuenta de WhatsApp Business Platform verificada y plantillas aprobadas por Meta.', recurring: 'Consumo de mensajes según tarifas de Meta o del proveedor (no incluido).' },
    { id: 'rewards', n: '21.2', name: 'MEMIN Rewards', price: 1200, icon: 'crown', demo: 'conceptual', alt: 'tarjeta',
      desc: 'Programa de fidelización por puntos.',
      benefits: ['Clientes que vuelven más seguido', 'Recompensas configurables', 'Datos de los clientes más fieles'],
      includes: ['Acumulación de puntos', 'Reglas de acumulación', 'Recompensas', 'Canje de puntos', 'Historial', 'Panel administrativo', 'Consulta de saldo'],
      deps: 'Identificación del cliente por teléfono o cuenta.', recurring: 'Ninguno adicional.' },
    { id: 'tarjeta', n: '21.3', name: 'Tarjeta digital de fidelización', price: 600, icon: 'badge-check', demo: 'conceptual', alt: 'rewards',
      desc: 'Sellos digitales: compra 9 bebidas y recibe la décima gratis.',
      benefits: ['Fácil de entender para el cliente', 'Reemplaza la tarjeta de cartón', 'Alternativa simplificada a MEMIN Rewards'],
      includes: ['Tarjeta digital', 'Registro de compras', 'Progreso', 'Validación de recompensas'],
      deps: 'Identificación del cliente por teléfono.', recurring: 'Ninguno adicional.' },
    { id: 'referidos', n: '21.4', name: 'Programa de referidos', price: 700, icon: 'user-plus', demo: 'conceptual',
      desc: 'Los clientes comparten su código y reciben beneficios cuando un amigo compra por primera vez.',
      benefits: ['Nuevos clientes recomendados', 'Difusión en redes sin pagar publicidad', 'Beneficio solo con compra real'],
      includes: ['Código personal', 'Enlace para compartir', 'Reglas del beneficio', 'Historial de referidos'],
      deps: 'Cupones (incluidos en el desarrollo base).', recurring: 'Ninguno adicional.' },
    { id: 'regalo', n: '21.5', name: 'Tarjetas de regalo digitales', price: 800, icon: 'gift', demo: 'conceptual',
      desc: 'Comprar y regalar saldo o cupones digitales.',
      benefits: ['Ventas anticipadas en fechas especiales', 'Regalos para cumpleaños y aniversarios', 'Atrae nuevos clientes'],
      includes: ['Código único', 'Saldo', 'Fecha de expiración', 'Validación', 'Historial de uso'],
      deps: 'Pasarela de pagos QR (incluida).', recurring: 'Comisión de la pasarela sobre la venta, si aplica.' },
    { id: 'kds', n: '21.6', name: 'Pantalla especializada de cocina (KDS)', price: 800, icon: 'monitor', demo: 'conceptual',
      desc: 'Ampliación del panel operativo básico para la barra de preparación.',
      benefits: ['Preparación ordenada por estaciones', 'Prioridades y demoras a la vista', 'Métricas de tiempos de preparación'],
      includes: ['Pantalla dedicada', 'Estaciones de preparación', 'Temporizadores avanzados', 'Priorización', 'Indicadores de demora', 'Métricas de preparación', 'Pantalla completa'],
      deps: 'Panel operativo básico (incluido). Pantalla o tablet de la sucursal.', recurring: 'Ninguno adicional. Hardware no incluido.',
      note: 'El panel operativo incluido ya recibe pedidos, alerta y cambia estados; el KDS agrega estaciones, prioridades y métricas.' },
    { id: 'menuqr', n: '21.7', name: 'Menú QR por mesa', price: 500, icon: 'qr-code', demo: 'conceptual', includedIn: 'mesa',
      desc: 'Un código QR por mesa para ver el menú digital desde el celular.',
      benefits: ['Menú siempre actualizado', 'Menos cartas impresas', 'Fotos y precios al alcance del cliente'],
      includes: ['Generación de QR por mesa', 'Menú digital de solo lectura'],
      deps: 'Catálogo digital (incluido).', recurring: 'Impresión de los QR a cargo de MEMIN.', notIncluded: 'No incluye pedidos asociados a mesas.' },
    { id: 'mesa', n: '21.8', name: 'Pedidos directamente desde la mesa', price: 1000, icon: 'scan-qr-code', demo: 'conceptual', includes_ids: ['menuqr'],
      desc: 'El cliente escanea el QR de su mesa, pide, paga y sigue su pedido sin hacer fila.',
      benefits: ['Menos filas en caja', 'Pedidos sin errores de transcripción', 'Incluye el Menú QR por mesa'],
      includes: ['Identificación de la mesa', 'Pedido desde el celular', 'Pago QR', 'Envío al personal', 'Estado del pedido', 'Menú QR por mesa'],
      deps: 'Pasarela de pagos y panel operativo (incluidos).', recurring: 'Comisión de la pasarela según el plan.' },
    { id: 'quiosco', n: '21.9', name: 'Quiosco de autoservicio', price: 1500, icon: 'tablet', demo: 'conceptual',
      desc: 'Interfaz táctil para pedir dentro del local.',
      benefits: ['Atiende más clientes en horas pico', 'Ventas adicionales con sugerencias', 'Número de pedido al instante'],
      includes: ['Catálogo', 'Personalización', 'Carrito', 'Pago QR', 'Confirmación', 'Número de pedido'],
      deps: 'Pasarela de pagos (incluida).', recurring: 'Ninguno adicional.', notIncluded: 'No incluye hardware (pantalla, soporte o impresora).' },
    { id: 'pos', n: '21.10', name: 'Sistema POS', price: 2500, icon: 'calculator', demo: 'conceptual',
      desc: 'Ventas presenciales en caja conectadas con la plataforma.',
      benefits: ['Ventas del local y online en un solo lugar', 'Arqueo de caja claro', 'Reportes por cajero'],
      includes: ['Registro de ventas', 'Apertura y cierre de caja', 'Efectivo', 'Pagos QR', 'Historial de ventas', 'Reportes de caja', 'Usuarios de caja', 'Comprobantes no fiscales'],
      deps: 'Catálogo y usuarios (incluidos).', recurring: 'Ninguno adicional. Impresora no incluida.', notIncluded: 'No incluye facturación electrónica.' },
    { id: 'inventario', n: '21.11', name: 'Inventario de ingredientes y recetas', price: 2500, icon: 'boxes', demo: 'conceptual',
      desc: 'Control de insumos con descuento automático por receta.',
      benefits: ['Saber cuánto tapioca, té o fruta queda', 'Alertas antes de quedarse sin stock', 'Costo estimado por bebida'],
      includes: ['Ingredientes y unidades', 'Recetas por producto', 'Descuento automático de insumos', 'Entradas y salidas', 'Stock y alertas', 'Mermas', 'Inventario por sucursal', 'Costo de preparación'],
      deps: 'Catálogo de productos (incluido).', recurring: 'Ninguno adicional.' },
    { id: 'delivery', n: '21.12', name: 'Gestión avanzada de delivery', price: 1500, icon: 'bike', demo: 'conceptual',
      desc: 'Repartidores, zonas y tarifas por zona.',
      benefits: ['Asignación clara de repartos', 'Tarifas justas según la zona', 'Historial por repartidor'],
      includes: ['Registro de repartidores', 'Asignación de pedidos', 'Zonas de cobertura', 'Tarifas por zona', 'Estados de entrega', 'Historial', 'Reportes'],
      deps: 'Delivery con tarifa configurable (incluido).', recurring: 'Ninguno adicional.', notIncluded: 'No incluye GPS en tiempo real ni consumo de APIs de mapas.' },
    { id: 'programados', n: '21.13', name: 'Pedidos programados y reservas', price: 600, icon: 'calendar-clock', demo: 'conceptual',
      desc: 'Elegir fecha y hora futura para recibir o recoger el pedido.',
      benefits: ['Pedidos para reuniones y eventos', 'Producción planificada', 'Control de capacidad por franja'],
      includes: ['Disponibilidad por horario', 'Límite de pedidos por franja', 'Calendario administrativo', 'Bloqueo de horarios'],
      deps: 'Checkout y horarios (incluidos).', recurring: 'Ninguno adicional.' },
    { id: 'encuestas', n: '21.14', name: 'Encuestas de satisfacción', price: 400, icon: 'smile', demo: 'conceptual',
      desc: 'Calificación de productos, atención, tiempo y experiencia.',
      benefits: ['Detectar problemas a tiempo', 'Saber qué bebidas gustan más', 'Estadísticas por sucursal'],
      includes: ['Calificación de productos', 'Atención', 'Tiempo de preparación', 'Experiencia general', 'Estadísticas básicas'],
      deps: 'Seguimiento de pedidos (incluido).', recurring: 'Ninguno adicional.' },
    { id: 'carritos', n: '21.15', name: 'Recuperación de carritos abandonados', price: 700, icon: 'shopping-cart', demo: 'conceptual',
      desc: 'Recordatorios por correo a clientes que dejaron su pedido sin pagar.',
      benefits: ['Recupera ventas perdidas', 'Solo con datos y consentimiento del cliente', 'Recordatorio automático'],
      includes: ['Identificación de carritos abandonados', 'Recordatorios por correo'],
      deps: 'Correo electrónico (incluido). Por WhatsApp requiere el módulo de WhatsApp a clientes y cumplir las políticas de Meta.', recurring: 'Consumo de correo según proveedor.' },
    { id: 'campanas', n: '21.16', name: 'Campañas comerciales por WhatsApp', price: 1200, icon: 'megaphone', demo: 'conceptual',
      desc: 'Campañas promocionales segmentadas con plantillas aprobadas.',
      benefits: ['Promociones a clientes que aceptaron recibirlas', 'Programación de envíos', 'Estadísticas básicas'],
      includes: ['Segmentación básica', 'Campañas', 'Plantillas aprobadas', 'Programación', 'Historial', 'Estadísticas', 'Consentimiento y exclusión'],
      deps: 'WhatsApp Business Platform verificado.', recurring: 'Mensajes de marketing según tarifas de Meta (no incluidos).', notIncluded: 'No incluye chatbot conversacional.' },
    { id: 'app', n: '21.17', name: 'Aplicación móvil Android e iOS', price: 4500, from: true, icon: 'smartphone', demo: 'conceptual',
      desc: 'Aplicación conectada con la plataforma. Alcance inicial por definir.',
      benefits: ['Presencia en tiendas de aplicaciones', 'Acceso directo desde el teléfono'],
      includes: ['Alcance inicial por definir'],
      deps: 'Plataforma web y API (incluidas).', recurring: 'Cuentas de desarrollador de Apple y Google (no incluidas).', notIncluded: 'No incluye costos de publicación ni funcionalidades avanzadas no especificadas.' },
    { id: 'facturacion', n: '21.18', name: 'Facturación electrónica', price: 2000, from: true, icon: 'receipt-text', demo: 'conceptual',
      desc: 'Integración con un proveedor compatible con los requisitos del SIN de Bolivia.',
      benefits: ['Facturas desde la plataforma', 'Menos trabajo manual'],
      includes: ['Integración con proveedor autorizado'],
      deps: 'Proveedor de facturación y requisitos del SIN validados.', recurring: 'Costo del proveedor de facturación (no incluido).', notIncluded: 'El precio final depende del proveedor, la modalidad y el alcance. No se garantiza cumplimiento fiscal sin validar requisitos.' }
  ];
  var byId = {};
  MODULES.forEach(function (m) { byId[m.id] = m; });

  function round2(n) { return Math.round(n * 100) / 100; }
  function money(n, dec) {
    n = round2(n || 0);
    var hasDec = dec === true || (dec !== false && Math.round(n) !== n);
    var parts = Math.abs(n).toFixed(hasDec ? 2 : 0).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (n < 0 ? '-' : '') + parts.join(',') + ' Bs';
  }
  function usd(n) { return 'USD ' + round2(n).toFixed(2).replace('.', ','); }

  /* Normaliza la selección para no cobrar dos veces funciones compartidas. */
  function normalize(ids) {
    var set = {}, notes = [];
    (ids || []).forEach(function (id) { if (byId[id]) set[id] = true; });
    if (set.mesa && set.menuqr) { delete set.menuqr; notes.push('El Menú QR por mesa ya está incluido en Pedidos desde la mesa: no se cobra por separado.'); }
    if (set.rewards && set.tarjeta) { delete set.tarjeta; notes.push('MEMIN Rewards y la Tarjeta digital son alternativas: se considera solo MEMIN Rewards.'); }
    return { ids: MODULES.filter(function (m) { return set[m.id]; }).map(function (m) { return m.id; }), notes: notes };
  }

  /* Al marcar un módulo, devuelve la nueva selección resolviendo exclusiones. */
  function toggle(ids, id) {
    var set = {}; (ids || []).forEach(function (x) { set[x] = true; });
    var m = byId[id]; if (!m) return { ids: ids || [], msg: '' };
    var msg = '';
    if (set[id]) { delete set[id]; }
    else {
      if (m.includedIn && set[m.includedIn]) return { ids: Object.keys(set), msg: m.name + ' ya está incluido en ' + byId[m.includedIn].name + '.' };
      set[id] = true;
      (m.includes_ids || []).forEach(function (x) { if (set[x]) { delete set[x]; msg = byId[x].name + ' se quitó porque ya está incluido en ' + m.name + '.'; } });
      if (m.alt && set[m.alt]) { delete set[m.alt]; msg = byId[m.alt].name + ' se quitó: es una alternativa a ' + m.name + '.'; }
    }
    return { ids: normalize(Object.keys(set)).ids, msg: msg };
  }

  function waCost(o) {
    o = o || {};
    var orders = +o.orders || 0, staff = +o.staffPer || 0, client = o.clientsEnabled ? (+o.clientPer || 0) : 0;
    var msgs = orders * (staff + client);
    var fx = +o.fx || FX;
    var consumoUsd = msgs * (+o.priceUsd || 0);
    var fixedUsd = +o.providerFixedUsd || 0;
    var totalUsd = consumoUsd + fixedUsd;
    return { messages: msgs, staffMsgs: orders * staff, clientMsgs: orders * client, consumoUsd: round2(consumoUsd), fixedUsd: round2(fixedUsd), totalUsd: round2(totalUsd), consumoBs: round2(consumoUsd * fx), fixedBs: round2(fixedUsd * fx), totalBs: round2(totalUsd * fx) };
  }

  function pagosyaCompare(sales, fixedMonthly, pct) {
    fixedMonthly = fixedMonthly == null ? PAGOSYA.fijo.monthly : +fixedMonthly;
    pct = pct == null ? PAGOSYA.comision.pct : +pct;
    var com = round2(sales * pct / 100);
    return { sales: sales, commission: com, fixed: fixedMonthly, diff: round2(com - fixedMonthly), best: com < fixedMonthly ? 'comision' : (com > fixedMonthly ? 'fijo' : 'igual'), breakEven: pct ? round2(fixedMonthly / (pct / 100)) : Infinity };
  }

  function pagosyaSim(o) {
    var ticket = +o.ticket || 0, perDay = +o.perDay || 0, days = +o.days || 0, share = (+o.share || 0) / 100;
    var sales = round2(ticket * perDay * days), processed = round2(sales * share);
    var c = pagosyaCompare(processed, o.fixedMonthly, o.pct);
    var act = o.activation == null ? PAGOSYA.comision.activation : +o.activation;
    return { sales: sales, processed: processed, commission: c.commission, fixed: c.fixed, diff: c.diff, best: c.best, breakEven: c.breakEven, firstMonthComision: round2(c.commission + act), firstMonthFijo: c.fixed };
  }

  /* Cotización completa. opts: { modules, plan, pagosya, domain, monthlySales, pagosyaFixed, wa:{...} } */
  function quote(opts) {
    opts = opts || {};
    var norm = normalize(opts.modules);
    var mods = norm.ids.map(function (id) { return byId[id]; });
    var modulesTotal = mods.reduce(function (s, m) { return s + m.price; }, 0);
    var dev = BASE + modulesTotal;
    var plan = PLANS[opts.plan] || PLANS.hosting;
    var py = PAGOSYA[opts.pagosya] || PAGOSYA.comision;
    var pyMonthly = py.id === 'fijo' ? (opts.pagosyaFixed == null ? py.monthly : +opts.pagosyaFixed) : 0;
    var activation = py.id === 'comision' ? py.activation : 0;
    var annual = opts.domain === false ? 0 : DOMAIN;
    var sales = +opts.monthlySales || 0;
    var commission = py.id === 'comision' ? round2(sales * py.pct / 100) : 0;
    var waOpts = Object.assign({ clientsEnabled: norm.ids.indexOf('wa-clientes') >= 0 }, opts.wa || {});
    var wa = opts.wa ? waCost(waOpts) : waCost({ orders: 0 });
    var monthlyFixed = plan.monthly + pyMonthly; // el plan de soporte ya incluye el hosting: nunca se suman
    var monthlyVariable = round2(commission + wa.totalBs);
    // Inversión inicial sin mensualidad del plan: los 3 meses de garantía incluyen hosting y soporte.
    var initial = round2(dev + annual + (py.id === 'comision' ? activation : pyMonthly));
    var billedPlanMonths = 12 - WARRANTY_MONTHS;
    var firstYear = round2(dev + activation + annual + billedPlanMonths * plan.monthly + 12 * pyMonthly + 12 * monthlyVariable);
    var p1 = round2(dev * 0.5), p2 = round2(dev * 0.3), p3 = round2(dev - p1 - p2);
    return {
      base: BASE, modules: mods, modulesTotal: modulesTotal, hasFrom: mods.some(function (m) { return m.from; }), notes: norm.notes,
      dev: dev, plan: plan, pagosya: py, pagosyaMonthly: pyMonthly, activation: activation, annual: annual,
      monthlyFixed: monthlyFixed, commission: commission, wa: wa, monthlyVariable: monthlyVariable,
      monthlyLabel: money(monthlyFixed) + (py.id === 'comision' ? ' + ' + py.pct + '%' : ''),
      initial: initial, firstYear: firstYear, warrantyMonths: WARRANTY_MONTHS, billedPlanMonths: billedPlanMonths,
      payments: [{ label: 'Al iniciar', pct: 50, amount: p1 }, { label: 'Versión funcional', pct: 30, amount: p2 }, { label: 'Publicación', pct: 20, amount: p3 }]
    };
  }

  var SCENARIOS = [
    { id: 'h-c', label: 'Hosting + PagosYA comisión', plan: 'hosting', pagosya: 'comision' },
    { id: 'h-f', label: 'Hosting + PagosYA fijo', plan: 'hosting', pagosya: 'fijo' },
    { id: 's-c', label: 'Soporte integral + PagosYA comisión', plan: 'soporte', pagosya: 'comision' },
    { id: 's-f', label: 'Soporte integral + PagosYA fijo', plan: 'soporte', pagosya: 'fijo' }
  ];

  /* Selección compartida entre páginas (localStorage 'memin:quote'). */
  var KEY = 'memin:quote';
  function loadSel() {
    var d = { modules: [], plan: 'hosting', pagosya: 'comision', domain: true };
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s) d = Object.assign(d, s); } catch (e) { /* sin almacenamiento */ }
    d.modules = normalize(d.modules).ids;
    return d;
  }
  function saveSel(sel) {
    try { localStorage.setItem(KEY, JSON.stringify(sel)); } catch (e) { /* sin almacenamiento */ }
    try { if (typeof BroadcastChannel !== 'undefined') { var bc = new BroadcastChannel('memin-quote'); bc.postMessage(sel); bc.close(); } } catch (e) { /* ignorar */ }
  }

  return { FX: FX, BASE: BASE, BASE_ITEMS: BASE_ITEMS, PLANS: PLANS, PAGOSYA: PAGOSYA, DOMAIN: DOMAIN, WARRANTY_MONTHS: WARRANTY_MONTHS, MODULES: MODULES, byId: byId, SCENARIOS: SCENARIOS, KEY: KEY,
    round2: round2, money: money, usd: usd, normalize: normalize, toggle: toggle, waCost: waCost, pagosyaCompare: pagosyaCompare, pagosyaSim: pagosyaSim, quote: quote, loadSel: loadSel, saveSel: saveSel };
});
