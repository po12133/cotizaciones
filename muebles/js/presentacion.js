/* Página principal de la propuesta: textos y precios calculados desde la configuración y el catálogo. */
(async function () {
  'use strict';
  var MP = window.MP, esc = MP.ui.esc, ico = MP.ui.ico;
  var cfg = await MP.config.load();
  var C = MP.catalog, E = MP.engine;
  var money = function (v) { return E.money(v, cfg); };
  var emp = cfg.empresa.nombre, plat = cfg.plataforma.nombre;

  MP.ui.companySwitch(document.getElementById('company'));
  document.getElementById('hero-kicker').textContent = 'Propuesta comercial ' + cfg.cotizacion.numero + ' · ' + emp + ', ' + cfg.empresa.ciudad;
  document.getElementById('hero-title').textContent = plat + ': diseño, fábrica e instalación conectados';
  document.getElementById('hero-lead').textContent = 'Una solución modular para ' + emp + ' que une la página web pública, la gestión interna de oficina y fábrica, y un portal privado para cada cliente. Se puede empezar solo con la página web y crecer módulo por módulo.';

  var full = E.compute(cfg, { selected: C.MAIN_IDS, hosting: { mode: 'none' } });
  var web = E.compute(cfg, { selected: [1], hosting: { mode: 'none' } });
  var pres = E.compute(cfg, { selected: C.range(1, 4), hosting: { mode: 'none' } });
  document.getElementById('price-strip').innerHTML =
    '<div><span class="muted small">Inicio con página web</span><strong>' + money(web.total) + '</strong><span class="small muted">Módulo 01 · pago único</span></div>' +
    '<div><span class="muted small">Presencia digital completa</span><strong>' + money(pres.total) + '</strong><span class="small muted">Módulos 01 a 04</span></div>' +
    '<div class="hl"><span class="muted small">Plataforma completa (32 módulos)</span><strong>' + money(full.total) + '</strong><span class="small"><s class="muted">' + money(full.mainSubtotal) + '</s> · descuento de ' + money(full.discountTotal) + '</span></div>' +
    '<div><span class="muted small">Hosting y soporte</span><strong>desde ' + money(E.hostingTable(cfg)[0].hosting) + '/mes</strong><span class="small muted">según el alcance contratado</span></div>';

  var desc = cfg.empresa.descripcion ? '<p>' + esc(cfg.empresa.descripcion) + (cfg.empresa.fuenteDescripcion ? ' <span class="muted small">(' + esc(cfg.empresa.fuenteDescripcion) + ')</span>' : '') + '</p>' : '';
  document.getElementById('summary').innerHTML = desc +
    '<p>' + esc(plat) + ' es una propuesta para digitalizar el recorrido completo de un mueble a medida: la consulta inicial, la visita técnica, las medidas, el diseño en SketchUp, la revisión 3D con el cliente, la cotización, el contrato, la fábrica, la instalación y la garantía.</p>' +
    '<p>Es completamente modular: <b>' + C.modules.length + ' módulos principales</b> en cinco grupos y <b>' + C.premium.length + ' módulos premium</b> opcionales. Cada módulo indica sus dependencias técnicas, su precio y su tiempo de implementación, y puede probarse en el prototipo navegable.</p>' +
    '<p class="muted small">Las oportunidades de mejora mencionadas son habituales en el rubro y se validarán con el equipo de ' + esc(emp) + '; no se presentan como problemas confirmados.</p>';

  var spaces = [
    { icon: 'globe', img: 'assets/images/sala-tv.webp', title: 'Página web pública', text: 'Catálogo, portafolio, comparador antes y después, modelos 3D destacados y formulario de cotización que llega al CRM.', link: 'prototipo.html#/web', mods: '01–04' },
    { icon: 'layout-dashboard', img: 'assets/images/gerencia.webp', title: 'Plataforma interna de gestión', text: 'CRM, proyectos, medidas, diseño 3D, materiales, despiece, cortes, fábrica, instalaciones y reportes para cada rol.', link: 'prototipo.html#/app/inicio', mods: '05–32' },
    { icon: 'user-round-check', img: 'assets/images/recepcion.webp', title: 'Portal privado del cliente', text: 'Avance del proyecto, diseños 3D, observaciones, aprobaciones, pagos, documentos, entrega y garantía.', link: 'prototipo.html#/portal', mods: '17 + integraciones' }
  ];
  document.getElementById('spaces').innerHTML = spaces.map(function (s) {
    return '<article class="space card"><img src="' + s.img + '" alt="" loading="lazy" width="1600" height="1000"><div class="space-body"><div class="row"><span class="space-ico">' + ico(s.icon, 20) + '</span><h3>' + s.title + '</h3></div><p>' + s.text + '</p><div class="row between"><span class="badge outline">Módulos ' + s.mods + '</span><a class="btn sm" href="' + MP.config.link(s.link) + '">Ver demostración ' + ico('arrow-right', 15) + '</a></div></div></article>';
  }).join('');

  var benefits = [
    ['message-square-dot', 'Revisiones de diseño más claras', 'Observaciones ancladas al punto exacto del modelo 3D y capturas anotadas: menos malentendidos antes de fabricar.'],
    ['layout-grid', 'Mejor aprovechamiento de láminas', 'Despiece, planificación de cortes y registro de retazos para estimar y reducir el desperdicio de melamina.'],
    ['factory', 'Oficina y fábrica conectadas', 'Órdenes con diseños aprobados, Kanban de producción y comunicación por proyecto entre ubicaciones distintas.'],
    ['contact', 'Seguimiento comercial ordenado', 'Solicitudes de la web, embudo de ventas, visitas técnicas y cotizaciones con versiones en un solo lugar.'],
    ['user-round-check', 'Experiencia de cliente diferenciada', 'Un portal privado donde el cliente ve su avance, aprueba diseños y consulta pagos sin depender del chat.'],
    ['chart-column', 'Decisiones con datos propios', 'Costos presupuestados frente a reales, rentabilidad por proyecto, cumplimiento de entregas y satisfacción.']
  ];
  document.getElementById('benefits').innerHTML = benefits.map(function (b) {
    return '<div class="benefit"><span class="benefit-ico">' + ico(b[0], 22) + '</span><h3>' + b[1] + '</h3><p class="muted">' + b[2] + '</p></div>';
  }).join('');

  document.getElementById('ladder').innerHTML = C.packages.map(function (p, i) {
    var pr = E.packagePrice(cfg, p);
    var ids = p.modules;
    var label = ids.length === 1 ? 'Módulo ' + C.pad(ids[0]) : 'Módulos ' + C.pad(ids[0]) + '–' + C.pad(ids[ids.length - 1]);
    return '<li><span class="step">' + (i + 1) + '</span><div><b>' + esc(p.name) + '</b><span class="muted small">' + label + ' · ' + esc(p.desc) + '</span></div><span class="price">' + (pr.discount ? '<s class="muted small">' + money(pr.list) + '</s> ' : '') + money(pr.total) + '</span><a class="btn sm ghost" href="' + MP.config.link('cotizacion.html?paquete=' + p.id + '#cotizador') + '" aria-label="Aplicar el paquete ' + esc(p.name) + ' en el cotizador">' + ico('arrow-right', 16) + '</a></li>';
  }).join('');

  MP.paintIcons();
  document.body.classList.remove('booting');
})();
