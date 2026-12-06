/* Cotización comercial interactiva: documento, cotizador, dependencias, paquetes, hosting, pagos,
   cronograma, simuladores, impresión, guardado local y URL compartible. */
(async function () {
  'use strict';
  var MP = window.MP, U = MP.ui, esc = U.esc, ico = U.ico;
  var C = MP.catalog, D = MP.deps, E = MP.engine;
  var cfg = await MP.config.load();
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (v) { return E.money(v, cfg); };
  var pad = C.pad;
  var R; // último cálculo

  var depErrors = D.validate();
  if (depErrors.length) console.error('Errores en dependencias:', depErrors);

  // ── Estado ──
  var DEFAULT_STATE = { selected: [], hosting: { tier: 'auto', mode: 'soporte' }, discount: { id: null, pct: null }, payment: { scheme: 'auto', parts: null }, autoAdded: [] };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function sanitize(s) {
    var out = clone(DEFAULT_STATE);
    if (!s || typeof s !== 'object') return out;
    if (Array.isArray(s.selected)) out.selected = D.normalize(s.selected.filter(function (x) { return C.byId(x); }));
    if (s.hosting && typeof s.hosting === 'object') {
      if (['auto'].concat(C.hostingTiers.map(function (t) { return t.id; })).indexOf(s.hosting.tier) >= 0) out.hosting.tier = s.hosting.tier;
      if (['none', 'hosting', 'soporte'].indexOf(s.hosting.mode) >= 0) out.hosting.mode = s.hosting.mode;
    }
    if (s.discount && typeof s.discount === 'object') { out.discount.id = typeof s.discount.id === 'string' ? s.discount.id.slice(0, 40) : null; out.discount.pct = isFinite(Number(s.discount.pct)) && s.discount.pct !== null ? Number(s.discount.pct) : null; }
    if (s.payment && typeof s.payment === 'object') {
      out.payment.scheme = typeof s.payment.scheme === 'string' ? s.payment.scheme.slice(0, 40) : 'auto';
      if (Array.isArray(s.payment.parts) && s.payment.parts.length && s.payment.parts.length <= 8) out.payment.parts = s.payment.parts.map(function (p) { return { label: String(p.label || 'Pago').slice(0, 60), pct: Number(p.pct) || 0 }; });
    }
    if (Array.isArray(s.autoAdded)) out.autoAdded = s.autoAdded.map(Number).filter(function (x) { return out.selected.indexOf(x) >= 0; });
    return out;
  }
  function parseList(s) {
    var out = [];
    String(s || '').split(',').forEach(function (p) {
      var m = p.match(/^(\d+)(?:-(\d+))?$/);
      if (!m) return;
      var a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
      for (var i = a; i <= Math.min(b, 99); i++) out.push(i);
    });
    return out;
  }
  function compactList(ids) {
    ids = ids.slice().sort(function (a, b) { return a - b; });
    var out = [], i = 0;
    while (i < ids.length) { var j = i; while (j + 1 < ids.length && ids[j + 1] === ids[j] + 1) j++; out.push(j > i ? ids[i] + '-' + ids[j] : String(ids[i])); i = j + 1; }
    return out.join(',');
  }

  var S = sanitize(MP.store.get('quote', null));
  var qs = new URLSearchParams(location.search);
  if (qs.has('m')) {
    S = sanitize({ selected: parseList(qs.get('m')), hosting: (function (h) { h = (h || '').split('.'); return { tier: h[0] || 'auto', mode: h[1] || 'soporte' }; })(qs.get('h')), discount: { id: qs.get('d') || null }, payment: { scheme: qs.get('f') || 'auto' } });
    U.toast('Se cargó la configuración compartida en el enlace.', 'info');
  }
  if (qs.has('paquete')) {
    var pk = C.packages.filter(function (p) { return p.id === qs.get('paquete'); })[0];
    if (pk) { S.selected = D.normalize(pk.modules.concat(S.selected.filter(function (x) { return x > 32; }))); S.autoAdded = []; U.toast('Paquete aplicado: ' + pk.name, 'ok'); }
  }
  if (qs.has('m') || qs.has('paquete')) history.replaceState(null, '', MP.config.link('cotizacion.html') + location.hash);
  function save() { MP.store.set('quote', S); }

  // ── Textos ──
  var emp = function () { return cfg.empresa.nombre; };
  var plat = function () { return cfg.plataforma.nombre; };
  function val(v) { return !v || v === MP.config.PENDIENTE || /^\[Por completar\]/.test(v) ? '<span class="pending">' + esc(v || 'Por completar') + '</span>' : esc(v); }
  function link(v, text) { return v ? '<a href="' + esc(v) + '" target="_blank" rel="noopener">' + esc(text || v.replace(/^https?:\/\/(www\.)?/, '')) + '</a>' : '<span class="muted">—</span>'; }

  function renderStatic() {
    MP.ui.companySwitch($('#company'));
    var until = MP.config.validUntil(cfg);
    var full = E.compute(cfg, { selected: C.MAIN_IDS, hosting: { mode: 'none' } });
    $('#portada').innerHTML = '<div class="wrap">' +
      '<div class="cover-logos"><img src="' + esc(cfg.empresa.logoClaro || cfg.empresa.logo) + '" alt="' + esc(emp()) + '"><span class="muted">×</span><img class="prov" src="' + esc(cfg.proveedor.logo) + '" alt="' + esc(cfg.proveedor.nombre) + '"></div>' +
      '<span class="kicker" style="margin-top:40px">Cotización comercial · ' + esc(cfg.cotizacion.numero) + '</span>' +
      '<h1>' + esc(plat()) + ': plataforma integral para el diseño, la fabricación y la instalación de muebles a medida</h1>' +
      '<p style="max-width:60ch;color:rgba(255,255,255,.8)">Propuesta modular para ' + esc(emp()) + ': página web pública, plataforma interna de gestión y portal privado del cliente. Puede iniciar con la página web desde ' + money(E.price(cfg, 1)) + ' y llegar a la plataforma completa por ' + money(full.total) + '.</p>' +
      '<div class="cover-meta"><div><span>Cliente</span><b>' + esc(emp()) + '</b></div><div><span>Emisión</span><b>' + MP.config.fmtDate(cfg.cotizacion.fechaEmision) + '</b></div><div><span>Vigencia</span><b>' + esc(cfg.cotizacion.vigenciaDias) + ' días · hasta ' + MP.config.fmtDate(until) + '</b></div><div><span>Versión</span><b>' + esc(cfg.cotizacion.version) + '</b></div></div>' +
      '<p class="cover-note" id="cover-sel"></p></div>';

    var e = cfg.empresa, p = cfg.proveedor;
    var wa = MP.config.waLink(p.telefono);
    $('#parties').innerHTML =
      '<div class="card"><h3>' + ico('briefcase') + ' Proveedor</h3><dl class="kv">' +
      '<dt>Empresa</dt><dd>' + esc(p.nombre) + '</dd><dt>Responsable</dt><dd>' + val(p.responsable) + '</dd><dt>Portafolio</dt><dd>' + link(p.sitio, p.sitioTexto) + '</dd>' +
      '<dt>Correo</dt><dd><a href="mailto:' + esc(p.correo) + '">' + esc(p.correo) + '</a></dd><dt>WhatsApp</dt><dd><a href="' + wa + '" target="_blank" rel="noopener">' + esc(p.telefono) + '</a></dd>' +
      '</dl></div>' +
      '<div class="card"><h3>' + ico('file-text') + ' Cotización</h3><dl class="kv">' +
      '<dt>Número</dt><dd><b>' + esc(cfg.cotizacion.numero) + '</b></dd><dt>Versión</dt><dd>' + esc(cfg.cotizacion.version) + '</dd><dt>Emisión</dt><dd>' + MP.config.fmtDate(cfg.cotizacion.fechaEmision) + '</dd><dt>Válida hasta</dt><dd>' + MP.config.fmtDate(until) + ' (' + esc(cfg.cotizacion.vigenciaDias) + ' días)</dd>' +
      '<dt>Moneda</dt><dd>' + esc(cfg.moneda.nombre) + ' (' + esc(cfg.moneda.codigo) + ') · referencia 1 USD = ' + esc(cfg.moneda.tipoCambio) + ' ' + esc(cfg.moneda.simbolo) + '</dd>' +
      '</dl></div>';

    $('#exec').innerHTML =
      (cfg.empresa.descripcion ? '<p>' + esc(cfg.empresa.descripcion) + ' <span class="muted small">(' + esc(cfg.empresa.fuenteDescripcion) + ')</span></p>' : '') +
      '<p><b>' + esc(plat()) + '</b> conecta digitalmente a clientes, asesores comerciales, diseñadores, técnicos de medición, administración, gerencia, encargados de fábrica, operarios, almacén, compras, instaladores y personal de posventa, desde el primer contacto hasta la entrega y la garantía.</p>' +
      '<p>La propuesta es <b>totalmente modular</b>: ' + C.modules.length + ' módulos principales agrupados en cinco áreas y ' + C.premium.length + ' módulos premium opcionales. No hay un núcleo obligatorio: ' + esc(emp()) + ' puede comenzar solo con la página web corporativa (' + money(E.price(cfg, 1)) + ') y ampliar el sistema cuando lo necesite. Las dependencias técnicas se agregan automáticamente y se explican en el cotizador.</p>' +
      '<p>La suma de los ' + C.modules.length + ' módulos es de ' + money(E.compute(cfg, { selected: C.MAIN_IDS }).mainSubtotal) + '. Si se contrata la plataforma completa se aplica un descuento comercial de ' + money(cfg.descuentoCompleto) + ', con un precio preferencial de ' + money(E.compute(cfg, { selected: C.MAIN_IDS }).total) + '.</p>' +
      '<p>Cada módulo cuenta con una demostración en el <a href="' + MP.config.link('prototipo.html') + '">prototipo navegable</a>, construido con datos simulados para que el equipo pruebe la experiencia antes de decidir.</p>';

    // Perfil de la empresa (empresas/<id>.json → "perfil"): datos de ejemplo que se ajustan por empresa.
    var pf = cfg.perfil;
    $('#perfil').hidden = !pf;
    if (pf) {
      var modRef = function (ids) { return ids.map(function (id) { var m = C.byId(id); return m ? '<span class="badge outline">' + pad(id) + ' · ' + esc(m.name) + '</span>' : ''; }).join(' '); };
      var fits = [
        ['share-2', 'Clientes que llegan por redes sociales', 'Una web propia con catálogo y portafolio convierte el interés de las redes en visitas a un espacio de la empresa que no depende del algoritmo.', [1, 3]],
        ['message-circle', 'WhatsApp como puerta de entrada', 'Las solicitudes de la web y los chats llegan al CRM con su origen (redes, web, WhatsApp, recomendación) para saber qué canal trae más clientes.', [4, 6]],
        ['monitor', 'Muebles con muchas variantes', 'Medidas, módulos y acabados distintos se explican mejor en 3D, con versiones y aprobación del cliente antes de fabricar.', [13, 16]],
        ['truck', 'Entregas e instalaciones por coordinar', 'El portal privado y el control de transporte e instalación permiten seguir cada pedido hasta la entrega con firma, también a distancia.', [17, 27, 28]],
        ['percent', 'Campañas y promociones', 'Las promociones de temporada se publican en la web desde el panel de administración, y los descuentos quedan registrados en cada cotización.', [2, 10]],
        ['users', 'Un equipo que crece', 'Los roles y permisos dan a cada persona acceso solo a lo que necesita, y la comunicación queda dentro de cada proyecto.', [5, 26]]
      ];
      $('#perfil-body').innerHTML =
        '<p class="muted">' + esc(pf.fuente || '') + ' Se valida con el equipo durante el levantamiento de requerimientos.</p>' +
        '<div class="grid g2" style="margin-top:16px">' +
          '<div class="card"><h3>' + ico('store') + ' Quiénes son</h3>' +
            '<p>' + esc(cfg.empresa.descripcion || '') + '</p>' +
            (pf.pilares ? '<p class="pf-pillars">' + pf.pilares.map(function (p) { return '<span class="badge">' + esc(p) + '</span>'; }).join(' ') + '</p>' : '') +
            '<dl class="kv"><dt>Rubro</dt><dd>' + esc(cfg.empresa.categoria || '—') + '</dd><dt>Base</dt><dd>' + esc(cfg.empresa.ciudad) + ', ' + esc(cfg.empresa.pais) + '</dd><dt>Cobertura</dt><dd>' + esc(cfg.empresa.cobertura || '—') + '</dd><dt>Segmentos</dt><dd>' + esc((cfg.empresa.segmentos || []).join(', ')) + '</dd></dl>' +
          '</div>' +
          '<div class="card"><h3>' + ico('sofa') + ' Líneas de productos</h3><ul class="pf-list">' + (pf.lineas || []).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>' +
        '</div>' +
        '<h3 style="margin-top:28px">Cómo encaja la plataforma en el día a día de ' + esc(emp()) + '</h3>' +
        '<div class="opps" style="margin-top:12px">' + fits.map(function (o) { return '<div class="opp">' + ico(o[0], 20) + '<div><b>' + esc(o[1]) + '</b><span class="muted small">' + esc(o[2]) + '</span><div class="pf-mods">' + modRef(o[3]) + '</div></div></div>'; }).join('') + '</div>';
    }

    $('#objectives').innerHTML = [
      'Presentar a ' + emp() + ' con una página web propia, profesional y orientada a generar solicitudes de cotización.',
      'Centralizar interesados, clientes, visitas y cotizaciones para dar seguimiento oportuno a cada oportunidad.',
      'Registrar medidas, ambientes y muebles una sola vez y compartirlos entre comercial, diseño y fábrica.',
      'Revisar diseños 3D con el cliente con observaciones precisas y aprobaciones documentadas.',
      'Conectar la oficina con la fábrica mediante órdenes, seguimiento de producción y comunicación por proyecto.',
      'Aprovechar mejor las láminas de melamina con despiece, planificación de cortes y control de retazos.',
      'Coordinar transporte, instalación, entrega con firma y garantías desde la misma plataforma.',
      'Ofrecer a gerencia indicadores de ventas, costos, rentabilidad y cumplimiento calculados desde la operación.'
    ].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');

    $('#opps').innerHTML = [
      ['messages-square', 'Información dispersa entre chats y planillas', 'Centralizar conversaciones, medidas y archivos por proyecto reduce búsquedas y versiones contradictorias.'],
      ['git-compare-arrows', 'Cambios de diseño difíciles de rastrear', 'Versiones, observaciones ancladas al modelo y aprobaciones digitales dejan claro qué se fabrica.'],
      ['layout-grid', 'Consumo de láminas y retazos', 'Planificar cortes y registrar retazos ayuda a estimar y reducir el desperdicio de melamina.'],
      ['factory', 'Coordinación entre oficina y fábrica', 'Al estar en ubicaciones distintas, un tablero compartido evita llamadas para conocer el avance.'],
      ['contact', 'Seguimiento de cotizaciones enviadas', 'Un embudo comercial con próximas actividades ayuda a no perder oportunidades.'],
      ['chart-column', 'Rentabilidad real por proyecto', 'Comparar costos presupuestados y reales permite ajustar precios con datos propios.']
    ].map(function (o) { return '<div class="opp">' + ico(o[0], 20) + '<div><b>' + esc(o[1]) + '</b><span class="muted small">' + esc(o[2]) + '</span></div></div>'; }).join('');

    $('#solution').innerHTML = [
      ['globe', 'Página web pública', 'Sitio corporativo con catálogo, portafolio, comparador antes y después, modelos 3D destacados y formulario de cotización conectado al CRM. Puede contratarse solo.', 'web'],
      ['layout-dashboard', 'Plataforma interna', 'Gestión comercial, proyectos, medidas, diseño 3D, materiales, inventario, despiece, cortes, fábrica, instalaciones, posventa y reportes, con permisos por rol.', 'app/inicio'],
      ['user-round-check', 'Portal privado del cliente', 'Avance del proyecto, línea de tiempo, diseños 3D, observaciones, aprobaciones, pagos, documentos, instalación y garantía. Sin costos internos ni conversaciones internas.', 'portal']
    ].map(function (s) { return '<div class="card"><span class="space-ico">' + ico(s[0], 20) + '</span><h3 style="margin-top:12px">' + s[1] + '</h3><p class="muted small">' + s[2] + '</p><a class="btn sm no-print" href="' + MP.config.link('prototipo.html#/' + s[3]) + '">Ver demostración ' + ico('arrow-right', 14) + '</a></div>'; }).join('');

    var stages = cfg.etapas || C.workflow;
    var phase = function (i) { return i < 4 ? 'phase-com' : i < 10 ? 'phase-dis' : i < 18 ? 'phase-fab' : 'phase-ins'; };
    $('#flow').innerHTML = stages.map(function (s, i) {
      var m = C.byId(C.workflowModules[i]);
      return '<li class="' + phase(i) + '">' + esc(s) + (m ? '<span class="mod">Módulo ' + pad(m.id) + ' · ' + esc(m.name) + '</span>' : '') + '</li>';
    }).join('');

    var L = function (cls, label, boxes) { return '<div class="arch-layer ' + cls + '"><span>' + label + '</span><div class="arch-boxes">' + boxes.map(function (b) { return '<div>' + ico(b[0], 16) + esc(b[1]) + '</div>'; }).join('') + '</div></div>'; };
    $('#arch').innerHTML =
      L('l1', 'Canales de acceso', [['globe', 'Página web pública'], ['layout-dashboard', 'Plataforma interna (oficina y fábrica)'], ['user-round-check', 'Portal del cliente'], ['tablet-smartphone', 'PWA en celulares y tablets']]) +
      L('l2', 'Módulos de negocio', C.groups.map(function (g) { return [g.icon, 'Grupo ' + g.id + ' · ' + g.name]; })) +
      L('l3', 'Servicios', [['server', 'API y reglas de negocio'], ['lock', 'Usuarios, roles y permisos'], ['move-3d', 'Visualización 3D y anotaciones'], ['bell-ring', 'Notificaciones y tiempo real'], ['refresh-cw', 'Procesos en segundo plano']]) +
      L('l4', 'Datos y archivos', [['database', 'Base de datos relacional'], ['hard-drive', 'Almacenamiento de archivos (SKP, GLB, fotos)'], ['cloud', 'Copias de seguridad'], ['shield-check', 'Registro de actividades']]);

    $('#count-main').textContent = C.modules.length;
    $('#catalog').innerHTML = C.groups.map(function (g) {
      var mods = C.modules.filter(function (m) { return m.group === g.id; });
      return '<div class="group-head" data-group="' + g.id + '"><h3>Grupo ' + g.id + ' — ' + esc(g.name) + '</h3><b>' + money(mods.reduce(function (s, m) { return s + E.price(cfg, m.id); }, 0)) + '</b></div>' +
        mods.map(detailHTML).join('');
    }).join('') + '<div class="group-head" data-group="P"><h3>Módulos premium</h3><span class="muted small">No incluidos en el descuento</span></div>' + C.premium.map(detailHTML).join('');

    renderConfigurator();
    renderPackagesTable();
    $('#premium-table').innerHTML = '<thead><tr><th>N.º</th><th>Módulo</th><th>Alcance</th><th class="num">Precio</th><th>Evaluación</th></tr></thead><tbody>' +
      C.premium.map(function (m) {
        return '<tr><td class="mono">' + pad(m.id) + '</td><td><b>' + esc(m.name) + '</b></td><td class="small">' + esc(m.short) + '<br><span class="muted">' + esc(m.note) + '</span></td><td class="num">' + money(E.price(cfg, m.id)) + '</td><td>' + (m.evaluation ? '<span class="badge warn">Requiere evaluación previa</span>' : '<span class="badge outline">Alcance definido</span>') + '</td></tr>';
      }).join('') + '</tbody>';

    $('#tech').innerHTML = [
      ['Next.js', 'Interfaces web: sitio público, plataforma y portal.'], ['NestJS', 'Backend y API con reglas de negocio.'], ['PostgreSQL', 'Base de datos relacional.'], ['Prisma', 'ORM y migraciones.'],
      ['Payload CMS', 'Administración de contenido de la web. A confirmar tras validación técnica.'], ['Puck', 'Posible editor visual de páginas. A confirmar tras validación técnica.'],
      ['Three.js y React Three Fiber', 'Visualización 3D de modelos GLB/glTF.'], ['Fabric.js o Konva.js', 'Anotaciones gráficas sobre capturas.'], ['Almacenamiento compatible con S3', 'Archivos SKP, modelos, renders y fotos.'],
      ['Redis y BullMQ', 'Procesamiento en segundo plano y colas.'], ['WebSockets', 'Actualizaciones y comunicación en tiempo real.'], ['Docker', 'Empaquetado y despliegue.'], ['Coolify', 'Administración de la infraestructura.'],
      ['PWA', 'Acceso desde celulares y tablets sin tienda de aplicaciones.'], ['SketchUp', 'Integración mediante formatos compatibles (GLB/glTF exportados). Sujeta a pruebas con archivos reales.'], ['OpenCutList', 'Integración mediante archivos exportados (CSV). Sujeta a validación del formato.']
    ].map(function (t) { return '<div><b>' + esc(t[0]) + '</b><span class="muted">' + esc(t[1]) + '</span></div>'; }).join('');

    $('#hosting-table').innerHTML = '<thead><tr><th>Alcance</th><th class="num">Hosting / mes</th><th class="num">Hosting y soporte / mes</th><th>Sugerido para</th></tr></thead><tbody>' +
      E.hostingTable(cfg).map(function (t) {
        var hint = { estatica: 'Módulo 01', administrable: 'Módulos 02–04', comercial: 'Módulos 05–11', '3d': 'Módulos 12–17', integral: 'Módulos 18–32' }[t.id];
        return '<tr data-tier="' + t.id + '"><td><b>' + esc(t.name) + '</b></td><td class="num">' + money(t.hosting) + '</td><td class="num">' + money(t.soporte) + '</td><td class="small muted">' + hint + '</td></tr>';
      }).join('') + '</tbody>';

    $('#scope-in').innerHTML = [
      'Desarrollo de los módulos seleccionados con el alcance descrito en esta cotización.',
      'Diseño de interfaces responsive con la identidad visual de ' + emp() + '.',
      'Carga del contenido inicial de la página web (textos y fotografías proporcionados por el cliente).',
      'Pruebas, puesta en producción y capacitación básica según el alcance contratado.',
      'Configuración de usuarios, roles y etapas de trabajo iniciales.',
      'Visualización de modelos GLB/glTF exportados desde SketchUp con herramientas compatibles (si se contrata el módulo 13).',
      'Importación de despieces en CSV/Excel y formatos de OpenCutList previa validación (si se contrata el módulo 21).',
      'Garantía de corrección de errores de ' + cfg.garantiaMeses + ' meses desde la entrega de cada módulo.'
    ].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    $('#scope-out').innerHTML = [
      'Licencias de SketchUp u otro software de diseño.', 'Conversión automática de archivos SKP (módulo premium 35).', 'Extracción automática de piezas desde cualquier archivo SKP.',
      'Motor industrial avanzado de optimización de cortes (módulo premium 39).', 'Integración directa con maquinaria CNC (módulo premium 41, por evaluar).',
      'Aplicaciones móviles nativas (módulo premium 40).', 'Costos de mensajes de WhatsApp, correo masivo, servicios de IA u otros servicios externos.',
      'Fotografía profesional, redacción publicitaria o campañas de publicidad digital.', 'Hosting y soporte posteriores, que se contratan según la tabla mensual.',
      'Nuevas funcionalidades fuera del alcance descrito, que se cotizarán por separado.'
    ].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    $('#conditions').innerHTML = (cfg.condiciones || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');

    $('#benefits').innerHTML = [
      ['circle-check-big', 'Menos retrabajos', 'Diseños aprobados con observaciones precisas antes de cortar.'],
      ['layout-grid', 'Mejor uso de material', 'Planificación de cortes y retazos registrados y localizables.'],
      ['timer', 'Entregas más previsibles', 'Avance de fábrica visible para oficina, gerencia y cliente.'],
      ['handshake', 'Clientes mejor informados', 'Portal con avance, documentos, pagos y garantía.'],
      ['trending-up', 'Más oportunidades cerradas', 'Seguimiento comercial ordenado desde la web hasta el contrato.'],
      ['chart-pie', 'Rentabilidad visible', 'Costos reales frente a presupuestados por proyecto.']
    ].map(function (b) { return '<div class="opp">' + ico(b[0], 20) + '<div><b>' + b[1] + '</b><span class="muted small">' + b[2] + '</span></div></div>'; }).join('');

    renderSims();
    var p2 = cfg.proveedor;
    var wa2 = MP.config.waLink(p2.telefono);
    $('#contact').innerHTML =
      '<div class="card tight"><h3>' + esc(p2.nombre) + '</h3><p class="small">' + (p2.responsable && p2.responsable.indexOf('Por completar') < 0 ? esc(p2.responsable) + '<br>' : '') + ico('mail', 15) + ' <a href="mailto:' + esc(p2.correo) + '">' + esc(p2.correo) + '</a><br>' + ico('message-circle', 15) + ' <a href="' + wa2 + '" target="_blank" rel="noopener">' + esc(p2.telefono) + '</a> (WhatsApp)<br>' + ico('globe', 15) + ' ' + link(p2.sitio, p2.sitioTexto) + '</p></div>' +
      '<div class="card tight"><h3>¿Conversamos?</h3><p class="small">Para resolver dudas, ajustar módulos o agendar una demostración del prototipo, escríbame por WhatsApp.</p><a class="btn primary" href="' + wa2 + '?text=' + encodeURIComponent('Hola, quiero consultar sobre la cotización ' + cfg.cotizacion.numero + ' (' + plat() + ').') + '" target="_blank" rel="noopener">' + ico('message-circle', 16) + 'Escribir por WhatsApp</a></div>';
    $('#signs').innerHTML = '<div>Por ' + esc(p2.nombre) + '<br><span class="muted">Nombre, firma y fecha</span></div><div>Por ' + esc(emp()) + '<br><span class="muted">' + val(cfg.empresa.representante) + ' · ' + esc(cfg.empresa.cargoRepresentante) + '</span></div>';
    $('#independence').innerHTML = '<h3>' + ico('info') + ' Dependencias e integraciones</h3><p class="small muted">Las <b>dependencias obligatorias</b> se agregan solas. Las <b>integraciones opcionales</b> no obligan a contratar otro módulo: se activan cuando ambos módulos están contratados.</p><ul class="small">' + C.independence.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul><div id="active-int"></div>';
  }

  function detailHTML(m) {
    var deps = m.deps.length ? 'Requiere: ' + m.deps.map(function (d) { return pad(d) + ' ' + C.byId(d).name; }).join(', ') : 'Sin dependencias obligatorias';
    var t = m.dias[1] ? m.dias[0] + '–' + m.dias[1] + ' días hábiles' : 'Por evaluar';
    return '<div class="mod-detail" data-id="' + m.id + '"><span class="n">' + pad(m.id) + '</span><div><h4>' + esc(m.name) + '</h4><p class="small muted" style="margin:0">' + esc(m.short) + '</p>' +
      (m.features ? '<ul>' + m.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="meta">' + esc(deps) + ' · ' + t + (m.note ? ' · ' + esc(m.note) : '') + '</div></div><div class="p">' + money(E.price(cfg, m.id)) + '</div></div>';
  }

  // ── Cotizador ──
  function rowHTML(m) {
    var t = m.dias[1] ? m.dias[0] + '–' + m.dias[1] + ' días' : 'Por evaluar';
    var dependents = C.all.filter(function (x) { return x.deps.indexOf(m.id) >= 0; });
    var ints = C.integrations.filter(function (it) { return it.when.indexOf(m.id) >= 0; });
    return '<div class="mod-row" data-id="' + m.id + '" id="modulo-' + m.id + '">' +
      '<div class="mod-main"><input type="checkbox" id="m-' + m.id + '" data-mod="' + m.id + '" aria-describedby="ms-' + m.id + '">' +
      '<span class="mod-ic">' + ico(m.icon, 18) + '</span>' +
      '<div><div class="mod-title"><span class="n">' + pad(m.id) + '</span><label for="m-' + m.id + '">' + esc(m.name) + '</label>' + (m.evaluation ? '<span class="badge warn">Requiere evaluación</span>' : '') + '</div>' +
      '<p class="mod-short" id="ms-' + m.id + '">' + esc(m.short) + '</p>' +
      '<div class="mod-meta">' + (m.deps.length ? '<span>Depende de</span>' + m.deps.map(function (d) { return '<span class="dep-chip" data-dep="' + d + '" title="' + esc(C.byId(d).name) + '">' + pad(d) + '</span>'; }).join('') : '<span>Sin dependencias</span>') +
      '<span>·</span><span>' + ico('timer', 13) + ' ' + t + '</span><span>·</span>' +
      '<button class="btn ghost sm" data-more="' + m.id + '" aria-expanded="false" aria-controls="mm-' + m.id + '">' + ico('chevron-down', 14) + 'Detalles</button>' +
      '<a class="btn ghost sm" href="' + MP.config.link('prototipo.html#/' + m.route) + '">' + ico('play', 14) + 'Ver demostración</a></div></div>' +
      '<div class="mod-price"><span>' + money(E.price(cfg, m.id)) + '</span><span class="badge auto-badge" hidden>Agregado por dependencia</span></div></div>' +
      '<div class="mod-more" id="mm-' + m.id + '" hidden>' +
      (m.features ? '<h5>Incluye</h5><ul>' + m.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '') +
      (m.benefits ? '<h5>Beneficios empresariales</h5><ul>' + m.benefits.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '') +
      (m.note ? '<h5>Aclaración</h5><p class="muted">' + esc(m.note) + '</p>' : '') +
      (dependents.length ? '<h5>Es requerido por</h5><p class="muted">' + dependents.map(function (x) { return pad(x.id) + ' ' + esc(x.name); }).join(' · ') + '</p>' : '') +
      (ints.length ? '<h5>Integraciones opcionales</h5><ul>' + ints.map(function (it) { return '<li>' + esc(it.text) + ' <span class="muted">(' + it.when.map(pad).join(' + ') + ')</span></li>'; }).join('') + '</ul>' : '') +
      '</div></div>';
  }
  function renderConfigurator() {
    $('#configurator').innerHTML = C.groups.map(function (g) {
      var mods = C.modules.filter(function (m) { return m.group === g.id; });
      return '<section class="cfg-group" data-group="' + g.id + '"><header>' + ico(g.icon) + '<h3>Grupo ' + g.id + ' — ' + esc(g.name) + '</h3><span class="sub" data-gsub="' + g.id + '"></span>' +
        '<button class="btn sm no-print" data-gall="' + g.id + '">Seleccionar grupo</button><button class="btn sm ghost no-print" data-gnone="' + g.id + '">Quitar grupo</button></header>' + mods.map(rowHTML).join('') + '</section>';
    }).join('') +
      '<section class="cfg-group premium" data-group="P"><header>' + ico('sparkles') + '<h3>Módulos premium</h3><span class="sub" data-gsub="P"></span><span class="small" style="color:rgba(255,255,255,.7)">Fuera del descuento por contratación completa</span></header>' + C.premium.map(rowHTML).join('') + '</section>';
    $('#pkg-select').innerHTML = '<option value="">Aplicar paquete…</option>' + C.packages.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + ' · ' + money(E.packagePrice(cfg, p).total) + '</option>'; }).join('');
  }

  function renderPackagesTable() {
    var full = C.packages[C.packages.length - 1], prod = C.packages[C.packages.length - 2];
    $('#pkg-table').innerHTML = '<thead><tr><th>Paquete</th><th>Módulos</th><th>Incluye</th><th class="num">Precio de lista</th><th class="num">Precio</th><th class="no-print"></th></tr></thead><tbody>' +
      C.packages.map(function (p) {
        var pr = E.packagePrice(cfg, p), ids = p.modules;
        return '<tr data-pkg="' + p.id + '"><td><b>' + esc(p.name) + '</b></td><td class="mono">' + (ids.length === 1 ? pad(ids[0]) : pad(ids[0]) + '–' + pad(ids[ids.length - 1])) + '</td><td class="small">' + esc(p.desc) + '</td><td class="num">' + money(pr.list) + '</td><td class="num"><b>' + money(pr.total) + '</b>' + (pr.discount ? '<br><span class="small" style="color:var(--ok)">con descuento</span>' : '') + '</td><td class="no-print actions"><button class="btn sm" data-apply="' + p.id + '">Aplicar</button></td></tr>';
      }).join('') + '</tbody>';
    var pf = E.packagePrice(cfg, full), pp = E.packagePrice(cfg, prod);
    $('#pkg-note').textContent = prod.name + ' tiene un precio acumulado de ' + money(pp.total) + ' sin descuento. ' + full.name + ' suma ' + money(pf.list) + ' y, por el descuento comercial de ' + money(pf.discount) + ' al contratar los ' + C.modules.length + ' módulos, queda en ' + money(pf.total) + (pf.total === pp.total ? ': el mismo precio, con los módulos 27 a 32 incluidos.' : '.');
  }

  // ── Selección ──
  function setSelected(sel, auto) { S.selected = sel; S.autoAdded = (auto || S.autoAdded).filter(function (x) { return sel.indexOf(x) >= 0; }); update(); }
  function names(ids) { return ids.map(function (d) { return pad(d) + ' ' + C.byId(d).name; }); }

  function addModule(id) {
    var res = D.add(S.selected, id);
    var auto = S.autoAdded.filter(function (x) { return x !== id; }).concat(res.added);
    setSelected(res.selected, auto);
    if (res.added.length) {
      var n = $('#auto-notice');
      n.hidden = false;
      n.innerHTML = ico('info') + '<div><b>Se agregaron dependencias obligatorias para ' + pad(id) + ' ' + esc(C.byId(id).name) + ':</b><ul style="margin:4px 0 0;padding-left:18px">' +
        res.reasons.map(function (r) { return '<li>' + pad(r.id) + ' ' + esc(C.byId(r.id).name) + ' — necesario porque ' + r.path.slice(0, -1).map(function (x) { return pad(x); }).join(' → ') + ' depende de ' + pad(r.id) + '.</li>'; }).join('') + '</ul></div>';
      U.toast('Se agregaron ' + res.added.length + ' dependencia(s): ' + res.added.map(pad).join(', '), 'info');
    }
  }
  async function removeModules(ids) {
    var sel = S.selected.slice(), affected = [];
    ids.forEach(function (id) {
      if (sel.indexOf(id) < 0) return;
      var r = D.remove(sel, id); sel = r.selected;
      r.affected.forEach(function (a) { if (ids.indexOf(a) < 0 && affected.indexOf(a) < 0) affected.push(a); });
    });
    if (affected.length) {
      var ok = await U.confirm({ title: 'Quitar módulos dependientes', text: 'Si quita ' + ids.map(pad).join(', ') + ', estos módulos dejarán de funcionar y también se quitarán:', list: names(affected), ok: 'Quitar todos', note: 'Puede volver a agregarlos en cualquier momento.' });
      if (!ok) { update(); return false; }
    }
    setSelected(sel);
    $('#auto-notice').hidden = true;
    return true;
  }

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('[data-mod]')) { var id = Number(t.dataset.mod); if (t.checked) addModule(id); else removeModules([id]); }
  });
  document.addEventListener('click', async function (e) {
    var b = e.target.closest('button, a');
    if (!b) return;
    if (b.dataset.more) { var box = $('#mm-' + b.dataset.more); box.hidden = !box.hidden; b.setAttribute('aria-expanded', String(!box.hidden)); b.innerHTML = ico(box.hidden ? 'chevron-down' : 'chevron-up', 14) + (box.hidden ? 'Detalles' : 'Ocultar'); }
    else if (b.dataset.gall) { var ids = C.modules.filter(function (m) { return m.group === b.dataset.gall; }).map(function (m) { return m.id; }); var before = S.selected.slice(); ids.forEach(function (i) { if (S.selected.indexOf(i) < 0) addModule(i); }); var extra = S.selected.filter(function (x) { return before.indexOf(x) < 0 && ids.indexOf(x) < 0; }); U.toast('Grupo ' + b.dataset.gall + ' seleccionado' + (extra.length ? ' con dependencias ' + extra.map(pad).join(', ') : ''), 'ok'); }
    else if (b.dataset.gnone) { removeModules(C.modules.filter(function (m) { return m.group === b.dataset.gnone; }).map(function (m) { return m.id; })); }
    else if (b.dataset.apply) { applyPackage(b.dataset.apply); }
    else if (b.id === 'sel-all') { setSelected(D.normalize(C.MAIN_IDS.concat(S.selected)), []); U.toast('Los ' + C.modules.length + ' módulos principales seleccionados.', 'ok'); }
    else if (b.id === 'sel-none') { if (!S.selected.length || await U.confirm({ title: 'Limpiar selección', text: 'Se quitarán los ' + S.selected.length + ' módulos seleccionados.', ok: 'Limpiar' })) { setSelected([], []); $('#auto-notice').hidden = true; } }
    else if (b.dataset.sumtoggle !== undefined) { $('#summary').classList.toggle('open'); }
  });
  $('#pkg-select').onchange = function () { if (this.value) applyPackage(this.value); this.value = ''; };
  function applyPackage(id) {
    var p = C.packages.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    setSelected(D.normalize(p.modules.concat(S.selected.filter(function (x) { return x > 32; }))), []);
    $('#auto-notice').hidden = true;
    U.toast('Paquete «' + p.name + '» aplicado. Puede personalizarlo marcando o quitando módulos.', 'ok');
    document.getElementById('cotizador').scrollIntoView({ behavior: 'smooth' });
  }

  // ── Resumen ──
  function renderSummary() {
    var r = R;
    var tiers = E.hostingTable(cfg);
    var discOpts = '<option value="">Sin descuento adicional</option>' + (cfg.descuentosAutorizados || []).map(function (d) { return '<option value="' + esc(d.id) + '"' + (S.discount.id === d.id ? ' selected' : '') + '>' + esc(d.name) + ' (' + d.pct + ' %)</option>'; }).join('');
    $('#summary').innerHTML = '<header><h3>Resumen de inversión</h3><button class="btn icon sm ghost mclose" data-sumtoggle aria-label="Cerrar resumen">' + ico('x') + '</button></header><div class="sbody">' +
      '<div class="row between"><span class="muted small">' + r.main.length + ' de ' + C.modules.length + ' módulos' + (r.premium.length ? ' + ' + r.premium.length + ' premium' : '') + '</span><span class="small muted">' + (r.total ? E.usd(r.total, cfg) : '') + '</span></div>' +
      '<div class="sum-total" id="sum-total">' + money(r.total) + '</div><span class="small muted">Desarrollo · pago único</span>' +
      '<table class="sum-lines" style="margin-top:12px">' + r.groups.map(function (g) { return g.count ? '<tr><td>Grupo ' + g.id + ' <span class="muted small">(' + g.count + '/' + g.of + ')</span></td><td>' + money(g.selected) + '</td></tr>' : ''; }).join('') +
      (r.main.length ? '<tr><td><b>Subtotal principales</b></td><td><b>' + money(r.mainSubtotal) + '</b></td></tr>' : '') +
      r.discounts.map(function (d) { return '<tr class="disc"><td>' + esc(d.name) + (d.pct ? ' (' + d.pct + ' %)' : '') + '</td><td>' + money(-d.amount) + '</td></tr>'; }).join('') +
      (r.premium.length ? '<tr><td>Premium <span class="muted small">(' + r.premium.map(pad).join(', ') + ')</span></td><td>' + money(r.premiumSubtotal) + '</td></tr>' : '') +
      '<tr class="tot"><td>Total desarrollo</td><td data-total>' + money(r.total) + '</td></tr></table>' +
      (r.pendingPremium.length ? '<p class="small" style="color:var(--warn)">El módulo ' + r.pendingPremium.map(pad).join(', ') + ' tiene precio por evaluar y no se suma al total.</p>' : '') +
      (!r.allMain && r.main.length ? '<p class="small muted">Con los ' + C.modules.length + ' módulos se aplica un descuento de ' + money(cfg.descuentoCompleto) + '.</p>' : '') +
      '<div class="sum-block"><h4>Descuento autorizado</h4><select class="input" id="disc-select" aria-label="Descuento autorizado">' + discOpts + '</select>' +
      (S.discount.id === 'manual' ? '<div class="row" style="margin-top:6px"><input class="input" type="number" id="disc-pct" min="0" max="' + cfg.descuentoMaximoPct + '" step="0.5" value="' + (S.discount.pct || 0) + '" style="width:90px"><span class="small muted">% (máx. ' + cfg.descuentoMaximoPct + ' %)</span></div>' : '') +
      '<p class="small muted" style="margin:4px 0 0">Aplica sobre los módulos principales; no sobre premium.</p></div>' +
      '<div class="sum-block"><h4>Hosting y soporte mensual</h4><select class="input" id="host-tier" aria-label="Categoría de hosting"><option value="auto">Sugerido: ' + esc(tiers.filter(function (t) { return t.id === r.hosting.suggested; }).map(function (t) { return t.name; })[0] || '—') + '</option>' + tiers.map(function (t) { return '<option value="' + t.id + '"' + (S.hosting.tier === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') + '</select>' +
      '<div class="seg" style="margin-top:6px;width:100%" role="group" aria-label="Tipo de servicio mensual">' + [['none', 'Ninguno'], ['hosting', 'Hosting'], ['soporte', 'Hosting + soporte']].map(function (o) { return '<button type="button" data-hmode="' + o[0] + '" aria-pressed="' + (S.hosting.mode === o[0]) + '" style="flex:1">' + o[1] + '</button>'; }).join('') + '</div>' +
      '<table class="sum-lines"><tr><td>Mensual</td><td>' + money(r.hosting.monthly) + '</td></tr><tr><td>12 meses</td><td>' + money(r.hosting.yearly) + '</td></tr><tr class="tot"><td>Inversión primer año</td><td data-first-year>' + money(r.firstYear) + '</td></tr></table></div>' +
      '<div class="sum-block"><h4>Forma de pago · ' + esc(r.payment.schemeName) + '</h4><table class="sum-lines">' + r.payment.parts.map(function (p) { return '<tr><td>' + esc(p.label) + ' <span class="muted small">' + p.pct + ' %</span></td><td>' + money(p.amount) + '</td></tr>'; }).join('') + '</table>' + (r.payment.valid ? '' : '<p class="small" style="color:var(--bad)">Los porcentajes suman ' + r.payment.pctSum + ' %.</p>') + '</div>' +
      '<div class="sum-block"><h4>Plazo estimado</h4><b>' + (r.selected.length ? r.schedule.minWeeks + (r.schedule.maxWeeks !== r.schedule.minWeeks ? '–' + r.schedule.maxWeeks : '') + ' semanas' : '—') + '</b></div>' +
      '</div><footer class="no-print"><button class="btn sm" id="s-save">' + ico('save', 15) + 'Guardar</button><button class="btn sm" id="s-print">' + ico('printer', 15) + 'PDF</button><button class="btn sm" id="s-share">' + ico('share-2', 15) + 'Compartir</button><a class="btn sm" href="' + MP.config.link('prototipo.html?modo=contratado') + '">' + ico('play', 15) + 'Prototipo</a></footer>';
    $('#disc-select').onchange = function () { S.discount = { id: this.value || null, pct: this.value === 'manual' ? (S.discount.pct || 0) : null }; update(); };
    var dp = $('#disc-pct'); if (dp) dp.onchange = function () { var v = Math.max(0, Math.min(Number(this.value) || 0, cfg.descuentoMaximoPct)); if (v !== Number(this.value)) U.toast('El máximo autorizado es ' + cfg.descuentoMaximoPct + ' %.', 'warn'); S.discount.pct = v; update(); };
    $('#host-tier').onchange = function () { S.hosting.tier = this.value; update(); };
    $$('[data-hmode]', $('#summary')).forEach(function (b) { b.onclick = function () { S.hosting.mode = b.dataset.hmode; update(); }; });
    $('#s-save').onclick = saveNamed; $('#s-print').onclick = doPrint; $('#s-share').onclick = share;
    $('#mbar').innerHTML = '<div><span class="small" style="opacity:.7">' + r.selected.length + ' módulos · total</span><br><b>' + money(r.total) + '</b></div><button class="btn" data-sumtoggle>' + ico('chevron-up', 16) + 'Ver resumen</button>';
  }

  // ── Cronograma ──
  function renderSchedule() {
    var s = R.schedule;
    if (!R.selected.length) { $('#sched-text').innerHTML = '<span class="muted">Seleccione módulos para generar el cronograma.</span>'; $('#gantt').innerHTML = '<div class="empty">Sin módulos seleccionados</div>'; return; }
    $('#sched-text').innerHTML = 'Plazo estimado para la selección actual: <b>' + s.minWeeks + (s.maxWeeks !== s.minWeeks ? ' a ' + s.maxWeeks : '') + ' semanas</b>. El gráfico usa el escenario de ' + s.maxWeeks + ' semanas. Referencias: ' +
      ((cfg.cronograma && cfg.cronograma.curva) || C.scheduleCurve).filter(function (p) { return p.label; }).map(function (p) { return esc(p.label) + ' ' + p.min + (p.max !== p.min ? '–' + p.max : '') + ' sem.'; }).join(' · ') + '.';
    var W = s.maxWeeks, step = W > 12 ? 2 : 1, ticks = '';
    for (var w = 1; w <= W; w += step) ticks += '<b style="left:' + ((w - 0.5) / W * 100) + '%">S' + w + '</b>';
    var bg = 'background-size:' + (100 / W) + '% 100%';
    $('#gantt').innerHTML = '<div class="g-row g-head"><span>Fase</span><div class="g-track" style="' + bg + '">' + ticks + '</div></div>' +
      s.phases.map(function (p) {
        var a = Math.round(p.start * W * 10) / 10, b = Math.round(p.end * W * 10) / 10;
        return '<div class="g-row"><span>' + esc(p.name) + '</span><div class="g-track" style="' + bg + '"><div class="g-bar' + (p.dev ? ' dev' : '') + '" style="left:' + (p.start * 100) + '%;width:' + Math.max(1.5, (p.end - p.start) * 100) + '%" title="Semanas ' + a + ' a ' + b + '"></div></div></div>';
      }).join('');
  }

  // ── Forma de pago ──
  function deliverables(parts) {
    var groupsSel = C.groups.filter(function (g) { return R.main.some(function (id) { return C.byId(id).group === g.id; }); }).map(function (g) { return 'Grupo ' + g.id; });
    if (R.premium.length) groupsSel.push('Premium ' + R.premium.map(pad).join(', '));
    var n = parts.length - 1, out = ['Al firmar el contrato; inicia el levantamiento de requerimientos.'];
    if (n <= 0) return out;
    var per = Math.ceil(groupsSel.length / n) || 0;
    for (var i = 0; i < n; i++) {
      var chunk = groupsSel.slice(i * per, (i + 1) * per);
      var last = i === n - 1;
      out.push((chunk.length ? 'Entrega de ' + chunk.join(', ') : 'Cierre del proyecto') + (last ? '; pruebas finales, capacitación y puesta en producción.' : ' en ambiente de pruebas.'));
    }
    return out;
  }
  function renderPayment() {
    var schemes = cfg.formasPago || C.paymentSchemes;
    var parts = R.payment.parts, dl = deliverables(parts);
    $('#payment').innerHTML = '<div class="row no-print" style="margin-bottom:12px"><label class="field" style="min-width:240px"><span>Esquema de pago</span><select class="input" id="pay-scheme"><option value="auto">Automático según el monto (' + esc(E.schemeFor(cfg, R.total).name) + ')</option>' + schemes.map(function (s) { return '<option value="' + s.id + '"' + (S.payment.scheme === s.id ? ' selected' : '') + '>' + esc(s.name) + ' · ' + s.parts.map(function (p) { return p.pct; }).join('/') + '</option>'; }).join('') + '</select></label>' +
      '<button class="btn sm" id="pay-add">' + ico('plus', 15) + 'Agregar hito</button>' + (S.payment.parts ? '<button class="btn sm ghost" id="pay-reset">' + ico('rotate-ccw', 15) + 'Restablecer porcentajes</button>' : '') + '</div>' +
      '<p class="small muted">Referencia: hasta ' + money(schemes[0].upTo) + ' se usa ' + schemes[0].parts.map(function (p) { return p.pct; }).join('/') + '; hasta ' + money(schemes[1].upTo) + ', ' + schemes[1].parts.map(function (p) { return p.pct; }).join('/') + '; por encima, ' + schemes[2].parts.map(function (p) { return p.pct; }).join('/') + '. Los porcentajes y los hitos pueden modificarse.</p>' +
      '<div class="table-wrap"><table class="tbl pay-table"><thead><tr><th>Hito</th><th>Entregable asociado</th><th class="num">%</th><th class="num">Importe</th><th class="no-print"></th></tr></thead><tbody>' +
      parts.map(function (p, i) { return '<tr><td><input type="text" data-plabel="' + i + '" value="' + esc(p.label) + '" aria-label="Nombre del hito ' + (i + 1) + '"></td><td class="small">' + esc(dl[i] || '') + '</td><td class="num"><input type="number" min="0" max="100" step="1" data-ppct="' + i + '" value="' + p.pct + '" aria-label="Porcentaje del hito ' + (i + 1) + '"></td><td class="num">' + money(p.amount) + '</td><td class="no-print actions">' + (parts.length > 1 ? '<button class="btn icon sm ghost" data-pdel="' + i + '" aria-label="Quitar hito">' + ico('trash-2', 15) + '</button>' : '') + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="2">Total</td><td class="num" style="color:' + (R.payment.valid ? 'inherit' : 'var(--bad)') + '">' + R.payment.pctSum + ' %</td><td class="num">' + money(R.total) + '</td><td class="no-print"></td></tr></tfoot></table></div>' +
      (R.payment.valid ? '' : '<div class="notice bad" style="margin-top:10px">' + ico('circle-alert') + '<span>Los porcentajes deben sumar 100 %. Actualmente suman ' + R.payment.pctSum + ' %.</span></div>') +
      '<p class="small muted" style="margin-top:10px">Hosting y soporte se facturan mensualmente desde la puesta en producción (' + money(R.hosting.monthly) + '/mes con la opción seleccionada).</p>';
    var cur = function () { return clone(R.payment.parts.map(function (p) { return { label: p.label, pct: p.pct }; })); };
    $('#pay-scheme').onchange = function () { S.payment = { scheme: this.value, parts: null }; update(); };
    $$('[data-ppct]').forEach(function (inp) { inp.onchange = function () { var p = cur(); p[Number(inp.dataset.ppct)].pct = Math.max(0, Math.min(100, Number(inp.value) || 0)); S.payment.parts = p; update(); }; });
    $$('[data-plabel]').forEach(function (inp) { inp.onchange = function () { var p = cur(); p[Number(inp.dataset.plabel)].label = inp.value.slice(0, 60) || 'Pago'; S.payment.parts = p; update(); }; });
    $$('[data-pdel]').forEach(function (b) { b.onclick = function () { var p = cur(); p.splice(Number(b.dataset.pdel), 1); S.payment.parts = p; update(); }; });
    $('#pay-add').onclick = function () { var p = cur(); if (p.length >= 8) return U.toast('Máximo 8 hitos.', 'warn'); p.splice(p.length - 1, 0, { label: 'Entrega funcional adicional', pct: 0 }); S.payment.parts = p; update(); };
    var rs = $('#pay-reset'); if (rs) rs.onclick = function () { S.payment.parts = null; update(); };
  }

  // ── Simuladores (hipotéticos) ──
  function renderSims() {
    var sims = [
      { id: 'mel', title: 'Aprovechamiento de melamina', icon: 'layout-grid', fields: [['laminas', 'Láminas utilizadas al mes', 60], ['costo', 'Costo promedio por lámina (' + cfg.moneda.simbolo + ')', 450], ['pct', 'Reducción estimada de consumo (%)', 5]],
        calc: function (v) { var m = v.laminas * v.costo * v.pct / 100; return [['Ahorro mensual', money(m)], ['Ahorro anual', money(m * 12)], ['Láminas ahorradas al mes', (v.laminas * v.pct / 100).toFixed(1).replace('.', ',')], ['Láminas ahorradas al año', (v.laminas * v.pct / 100 * 12).toFixed(0)]]; } },
      { id: 'ret', title: 'Reducción de retrabajos', icon: 'rotate-ccw', fields: [['proyectos', 'Proyectos al mes', 12], ['retrabajos', 'Retrabajos promedio al mes', 3], ['costo', 'Costo promedio por retrabajo (' + cfg.moneda.simbolo + ')', 800], ['pct', 'Reducción estimada (%)', 40]],
        calc: function (v) { var m = v.retrabajos * v.costo * v.pct / 100; return [['Retrabajos evitados al mes', (v.retrabajos * v.pct / 100).toFixed(1).replace('.', ',')], ['Proporción actual de retrabajo', v.proyectos ? Math.round(v.retrabajos / v.proyectos * 100) + ' % de los proyectos' : '—'], ['Ahorro mensual', money(m)], ['Ahorro anual', money(m * 12)]]; } },
      { id: 'ren', title: 'Rentabilidad de un proyecto', icon: 'calculator', fields: [['mat', 'Materiales', 6000], ['mo', 'Mano de obra', 2500], ['dis', 'Diseño', 500], ['tra', 'Transporte', 300], ['ins', 'Instalación', 600], ['ind', 'Gastos indirectos', 800], ['margen', 'Margen de utilidad deseado (%)', 30]],
        calc: function (v) { var c = v.mat + v.mo + v.dis + v.tra + v.ins + v.ind; var m = Math.min(v.margen, 95) / 100; var p = m < 1 ? c / (1 - m) : c; return [['Costo total', money(c)], ['Precio sugerido', money(Math.round(p))], ['Utilidad', money(Math.round(p - c))], ['Margen sobre el precio', (p ? ((p - c) / p * 100).toFixed(1) : 0).toString().replace('.', ',') + ' %'], ['Recargo sobre el costo', (c ? ((p - c) / c * 100).toFixed(1) : 0).toString().replace('.', ',') + ' %']]; } }
    ];
    var saved = MP.store.get('sims', {});
    $('#sims').innerHTML = sims.map(function (s) {
      return '<div class="card sim" data-sim="' + s.id + '"><h3>' + ico(s.icon) + ' ' + esc(s.title) + '</h3><span class="demo-tag">Estimación hipotética</span><div class="form-grid sim-fields" style="margin-top:12px">' +
        s.fields.map(function (f) { var v = saved[s.id + '.' + f[0]] !== undefined ? saved[s.id + '.' + f[0]] : f[2]; return '<label class="field"><span>' + esc(f[1]) + '</span><input type="number" min="0" step="any" data-sf="' + f[0] + '" value="' + esc(v) + '"></label>'; }).join('') +
        '</div><div class="res" aria-live="polite"></div></div>';
    }).join('');
    sims.forEach(function (s) {
      var card = $('[data-sim="' + s.id + '"]');
      function run() {
        var v = {}; s.fields.forEach(function (f) { var x = Number($('[data-sf="' + f[0] + '"]', card).value); v[f[0]] = isFinite(x) && x >= 0 ? x : 0; saved[s.id + '.' + f[0]] = v[f[0]]; });
        MP.store.set('sims', saved);
        $('.res', card).innerHTML = s.calc(v).map(function (r) { return '<div><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('');
      }
      card.addEventListener('input', U.debounce(run, 120)); run();
    });
  }

  // ── Actualización general ──
  function update() {
    R = E.compute(cfg, S);
    $$('[data-mod]').forEach(function (inp) {
      var id = Number(inp.dataset.mod), on = R.selected.indexOf(id) >= 0;
      inp.checked = on;
      var row = inp.closest('.mod-row');
      row.classList.toggle('sel', on);
      var auto = on && S.autoAdded.indexOf(id) >= 0;
      row.classList.toggle('auto', auto);
      $('.auto-badge', row).hidden = !auto;
      $$('.dep-chip', row).forEach(function (c) { c.classList.toggle('miss', on && R.selected.indexOf(Number(c.dataset.dep)) < 0); });
    });
    R.groups.forEach(function (g) { var el = $('[data-gsub="' + g.id + '"]'); if (el) el.textContent = g.count + '/' + g.of + ' · ' + money(g.selected); });
    $('[data-gsub="P"]').textContent = R.premium.length + '/' + C.premium.length + ' · ' + money(R.premiumSubtotal);
    $$('.mod-detail').forEach(function (d) { d.classList.toggle('sel', R.selected.indexOf(Number(d.dataset.id)) >= 0); });
    $$('.group-head').forEach(function (h) { var gid = h.dataset.group; h.classList.toggle('empty', !$$('.mod-detail', document).some(function (d) { var m = C.byId(d.dataset.id); return (gid === 'P' ? m.id > 32 : m.group === gid) && d.classList.contains('sel'); })); });
    $$('#pkg-table tr[data-pkg]').forEach(function (tr) { var p = C.packages.filter(function (x) { return x.id === tr.dataset.pkg; })[0]; var main = R.main.join(','); tr.classList.toggle('applied', p.modules.join(',') === main); });
    $$('#hosting-table tr[data-tier]').forEach(function (tr) { tr.classList.toggle('applied', tr.dataset.tier === R.hosting.tier); tr.style.background = tr.dataset.tier === R.hosting.tier ? 'color-mix(in srgb, var(--c-beige) 60%, #fff)' : ''; });
    var ai = D.activeIntegrations(R.selected);
    var aiEl = $('#active-int'); if (aiEl) aiEl.innerHTML = ai.length ? '<h4 class="small" style="margin:10px 0 4px">Integraciones activas con la selección actual</h4><ul class="small">' + ai.map(function (it) { return '<li>' + esc(it.text) + '</li>'; }).join('') + '</ul>' : '';
    var cs = $('#cover-sel');
    if (cs) cs.textContent = R.selected.length ? 'Selección actual: ' + R.main.length + ' módulos principales' + (R.premium.length ? ' y ' + R.premium.length + ' premium' : '') + ' · Total de desarrollo ' + money(R.total) + ' · Primer año con ' + (R.hosting.mode === 'none' ? 'sin servicio mensual' : R.hosting.tierName.toLowerCase()) + ': ' + money(R.firstYear) : 'Seleccione módulos en el cotizador para incluir el resumen económico.';
    $('#btn-proto').href = MP.config.link('prototipo.html?modo=contratado');
    renderSummary(); renderSchedule(); renderPayment();
    save();
  }

  // ── Guardado, JSON, URL ──
  function saveNamed() {
    if (!R.selected.length) return U.toast('Seleccione al menos un módulo.', 'warn');
    U.formModal({ title: 'Guardar configuración', fields: [{ k: 'name', label: 'Nombre', required: true, def: 'Configuración ' + new Date().toLocaleDateString('es-BO') + ' · ' + money(R.total), full: true }], ok: 'Guardar' }).then(function (v) {
      if (!v) return;
      var list = MP.store.get('quotes-saved', []);
      list.unshift({ id: U.uid('q'), name: v.name.slice(0, 80), date: new Date().toISOString(), total: R.total, count: R.selected.length, state: clone(S) });
      MP.store.set('quotes-saved', list.slice(0, 30));
      U.toast('Configuración guardada en este navegador.', 'ok');
    });
  }
  function openSaved() {
    var list = MP.store.get('quotes-saved', []);
    var m = U.modal({ title: 'Configuraciones guardadas', size: 'wide', body: list.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>Nombre</th><th>Fecha</th><th class="num">Módulos</th><th class="num">Total</th><th></th></tr></thead><tbody>' +
      list.map(function (q) { return '<tr><td>' + esc(q.name) + '</td><td>' + U.fmtDateTime(q.date) + '</td><td class="num">' + q.count + '</td><td class="num">' + money(q.total) + '</td><td class="actions"><button class="btn sm" data-load="' + q.id + '">Recuperar</button> <button class="btn icon sm ghost danger" data-del="' + q.id + '" aria-label="Eliminar">' + ico('trash-2', 15) + '</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">' + ico('history', 32) + 'Aún no hay configuraciones guardadas.</div>',
      buttons: [{ label: 'Guardar la actual', cls: 'primary', icon: 'save', onClick: function () { m.close(); saveNamed(); return false; } }, { label: 'Cerrar' }] });
    m.body.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.load) { var q = list.filter(function (x) { return x.id === b.dataset.load; })[0]; S = sanitize(q.state); m.close(); update(); U.toast('Configuración «' + q.name + '» recuperada.', 'ok'); }
      if (b.dataset.del && await U.confirm({ title: 'Eliminar configuración', text: '¿Eliminar esta configuración guardada?', ok: 'Eliminar', danger: true })) { list = list.filter(function (x) { return x.id !== b.dataset.del; }); MP.store.set('quotes-saved', list); m.close(); openSaved(); }
    });
  }
  function shareURL() {
    var u = new URL(location.href.split('#')[0]);
    u.search = '';
    u.searchParams.set('empresa', cfg.id);
    u.searchParams.set('m', compactList(R.selected));
    u.searchParams.set('h', S.hosting.tier + '.' + S.hosting.mode);
    if (S.discount.id && S.discount.id !== 'manual') u.searchParams.set('d', S.discount.id);
    if (S.payment.scheme !== 'auto') u.searchParams.set('f', S.payment.scheme);
    return u.toString() + '#cotizador';
  }
  function share() {
    if (!R.selected.length) return U.toast('Seleccione al menos un módulo.', 'warn');
    var url = shareURL();
    var m = U.modal({ title: 'Compartir configuración', body: '<p class="muted small">El enlace incluye la empresa, los módulos, el hosting y el esquema de pago. Las configuraciones guardadas quedan solo en este navegador.</p><input class="input" id="share-url" readonly value="' + esc(url) + '">', buttons: [{ label: 'Cerrar' }, { label: 'Copiar enlace', cls: 'primary', icon: 'copy', onClick: function () {
      var inp = $('#share-url'); inp.select();
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { U.toast('Enlace copiado.', 'ok'); }, function () { try { document.execCommand('copy'); U.toast('Enlace copiado.', 'ok'); } catch (e) { U.toast('Copie el enlace manualmente.', 'warn'); } });
      return false;
    } }] });
    setTimeout(function () { var i = $('#share-url'); if (i) i.select(); }, 50);
    return m;
  }

  // ── Impresión ──
  function applyPrintMode() {
    var mode = $('#print-mode').value, paper = $('#paper').value;
    document.body.classList.remove('print-completa', 'print-seleccion', 'print-resumen');
    document.body.classList.add('print-' + mode);
    var footer = (cfg.cotizacion.numero + ' · ' + emp() + ' · ' + cfg.proveedor.nombre).replace(/["\\]/g, '');
    $('#page-size').textContent = '@page { size: ' + (paper === 'letter' ? 'letter' : 'A4') + '; @bottom-left { content: "' + footer + '"; font: 8pt Inter, sans-serif; color: #77716A; } } @page :first { @bottom-left { content: none; } }';
    MP.store.set('print', { mode: mode, paper: paper });
  }
  function doPrint() {
    applyPrintMode();
    if ($('#print-mode').value !== 'completa' && !R.selected.length) return U.toast('Seleccione módulos antes de imprimir esta versión.', 'warn');
    $('#summary').classList.remove('open');
    setTimeout(function () { window.print(); }, 60);
  }
  var pr = MP.store.get('print', null);
  if (pr) { $('#print-mode').value = pr.mode; $('#paper').value = pr.paper; }
  $('#print-mode').onchange = applyPrintMode; $('#paper').onchange = applyPrintMode;
  $('#btn-print').onclick = doPrint;
  $('#btn-saved').onclick = openSaved;
  $('#btn-share').onclick = share;

  // ── Inicio ──
  renderStatic();
  applyPrintMode();
  if (S.discount.id === 'manual') S.discount = { id: null, pct: null };
  update();
  MP.paintIcons();
  document.body.classList.remove('booting');
  if (location.hash) { var target = document.getElementById(location.hash.slice(1)); if (target) setTimeout(function () { target.scrollIntoView(); var row = target.classList.contains('mod-row') ? target : null; if (row) { var btn = row.querySelector('[data-more]'); if (btn) btn.click(); } }, 150); }
  window.addEventListener('beforeprint', function () { $('#summary').classList.remove('open'); });
  MP.quote = { state: function () { return S; }, result: function () { return R; }, addModule: addModule, removeModules: removeModules, applyPackage: applyPackage, shareURL: shareURL, update: update };
})();
