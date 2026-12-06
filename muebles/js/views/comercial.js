/* Comercial y administración: dashboard, solicitudes (4), usuarios (5), CRM (6), agenda (7),
   cotizaciones de muebles (10), contratos y pagos (11), notificaciones (30). */
(function () {
  'use strict';
  var MP = window.MP, P = MP.P, U = MP.ui, esc = U.esc, ico = U.ico, $ = P.$, $$ = P.$$;
  var money = function (v) { return U.money(v); };
  var CRM_STATES = ['Nuevo', 'Contactado', 'Visita programada', 'En evaluación', 'Cotización enviada', 'Negociación', 'Ganado', 'Perdido'];
  var SOURCES = ['Página web', 'Instagram', 'Facebook', 'TikTok', 'WhatsApp', 'Recomendación', 'Feria', 'Otro'];
  var TYPES = ['Hogar', 'Oficina', 'Empresa', 'Negocio'];
  P.CRM_STATES = CRM_STATES;

  function payStatus(p) { if (p.paidAt) return 'Pagado'; return p.due < U.today() ? 'Vencida' : 'Pendiente'; }
  P.payStatus = payStatus;
  function quoteTotals(q) {
    var sub = q.items.reduce(function (s, i) { return s + (Number(i.qty) || 0) * (Number(i.price) || 0); }, 0);
    var disc = Math.round(sub * (Number(q.discountPct) || 0) / 100);
    return { sub: sub, disc: disc, extra: (Number(q.install) || 0) + (Number(q.transport) || 0), total: sub - disc + (Number(q.install) || 0) + (Number(q.transport) || 0) };
  }
  P.quoteTotals = quoteTotals;
  P.kpis = function () {
    var db = P.db, today = U.today();
    var stock = function (m) { return Object.keys(m.stock).reduce(function (s, k) { return s + m.stock[k]; }, 0); };
    var month = today.slice(0, 7);
    var margins = db.projects.filter(function (p) { return db.costs[p.id]; }).map(function (p) { var c = db.costs[p.id], b = Object.keys(c.budget).reduce(function (s, k) { return s + c.budget[k]; }, 0); return (p.budget - b) / p.budget; });
    return {
      newLeads: db.clients.filter(function (c) { return c.status === 'Nuevo'; }).length + db.requests.filter(function (r) { return r.status === 'Nueva'; }).length,
      activeClients: db.clients.filter(function (c) { return c.isClient && db.projects.some(function (p) { return p.clientId === c.id && p.stage < 20; }); }).length,
      pendingQuotes: db.quotes.filter(function (q) { return q.status === 'Enviada' || q.status === 'Borrador'; }).length,
      inDesign: db.projects.filter(function (p) { return p.stage >= 3 && p.stage <= 8; }).length,
      pendingApproval: db.versions.filter(function (v) { return v.status === 'En revisión'; }).length,
      inFactory: db.projects.filter(function (p) { return p.stage >= 12 && p.stage <= 17; }).length,
      installs: db.installations.filter(function (i) { return i.status === 'Programada'; }).length,
      finished: db.projects.filter(function (p) { return p.stage >= 20; }).length,
      monthSales: db.salesHistory.filter(function (h) { return h.month === 0; }).reduce(function (s, h) { return s + h.amount; }, 0),
      balance: db.payments.filter(function (p) { return !p.paidAt; }).reduce(function (s, p) { return s + p.amount; }, 0),
      overdue: db.payments.filter(function (p) { return payStatus(p) === 'Vencida'; }),
      margin: margins.length ? margins.reduce(function (s, x) { return s + x; }, 0) / margins.length : 0,
      lowStock: db.materials.filter(function (m) { return stock(m) < m.min; }),
      lateOrders: db.orders.filter(function (o) { return o.due < today && o.stage !== 'Terminado'; })
    };
  };

  // ── Dashboard ──
  P.view('inicio', { title: 'Inicio', icon: 'layout-dashboard', module: null, render: function (el) {
    var k = P.kpis(), cu = P.currentUser();
    var body = P.page(el, { kicker: 'Panel principal · datos de demostración', title: 'Buen día, ' + cu.name.split(' ')[0], sub: 'Resumen operativo calculado desde los registros de la demostración. Solo se muestran indicadores de módulos contratados.' });
    var K = function (mod, label, val, sub, link, cls) { if (mod && !P.has(mod)) return ''; return '<a class="kpi ' + (cls || '') + '" href="#/app/' + link + '"><span>' + label + '</span><b>' + val + '</b><small>' + sub + '</small></a>'; };
    body.innerHTML = '<div class="kpis">' +
      K(6, 'Interesados nuevos', k.newLeads, 'CRM y solicitudes web', 'crm') + K(6, 'Clientes activos', k.activeClients, 'con proyectos en curso', 'crm') +
      K(10, 'Cotizaciones pendientes', k.pendingQuotes, 'enviadas o en borrador', 'cotizaciones') + K(8, 'Proyectos en diseño', k.inDesign, 'medición a aprobación', 'proyectos') +
      K(16, 'Diseños por aprobar', k.pendingApproval, 'versiones en revisión', 'versiones', k.pendingApproval ? 'warn' : '') + K(8, 'En fabricación', k.inFactory, 'proyectos en fábrica', 'fabrica') +
      K(27, 'Instalaciones programadas', k.installs, 'próximas', 'instalaciones') + K(8, 'Proyectos finalizados', k.finished, 'entregados', 'proyectos') +
      K(11, 'Ventas del mes', money(k.monthSales), 'proyectos cerrados este mes', 'reportes') + K(11, 'Saldos pendientes', money(k.balance), k.overdue.length + ' cuota(s) vencida(s)', 'pagos', k.overdue.length ? 'warn' : '') +
      K(31, 'Rentabilidad estimada', Math.round(k.margin * 100) + ' %', 'margen presupuestado promedio', 'costos') + K(19, 'Stock bajo', k.lowStock.length, 'materiales bajo el mínimo', 'inventario', k.lowStock.length ? 'warn' : '') +
      K(24, 'Órdenes retrasadas', k.lateOrders.length, 'fecha límite vencida', 'fabrica', k.lateOrders.length ? 'bad' : '') + '</div>' +
      '<div class="dash"><div class="stack">' +
      '<div class="card"><div class="panel-title"><h3>Ventas por mes</h3><span class="demo-tag">Demostración</span></div><div class="chart-box"><canvas id="ch-sales" aria-label="Ventas por mes"></canvas></div></div>' +
      '<div class="grid g2"><div class="card"><h3>Proyectos por fase</h3><div class="chart-box sm"><canvas id="ch-stage"></canvas></div></div><div class="card"><h3>Embudo comercial</h3><div class="chart-box sm"><canvas id="ch-funnel"></canvas></div></div></div>' +
      '<div class="card"><div class="panel-title"><h3>Actividad reciente</h3></div><ul class="feed">' + P.db.activity.slice(0, 8).map(function (a) { var u = a.user ? P.user(a.user) : null; return '<li><span class="avatar">' + (u ? P.initials(u.name) : ico('bell-ring', 13)) + '</span><div>' + esc(a.text) + '<div class="small muted">' + (u ? esc(u.name) + ' · ' : '') + U.fmtDateTime(a.date) + '</div></div></li>'; }).join('') + '</ul></div>' +
      '</div><div class="stack">' +
      '<div class="card"><h3>Alertas</h3><ul class="alert-list">' + alerts(k) + '</ul></div>' +
      '<div class="card"><h3>Calendario</h3>' + miniCal() + '<ul class="feed" style="margin-top:8px">' + P.db.events.filter(function (e) { return e.date >= U.today() && !e.done; }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); }).slice(0, 4).map(function (e) { return '<li><span class="avatar">' + ico(e.type === 'Instalación' ? 'car' : e.type === 'Visita técnica' ? 'ruler' : 'calendar-days', 13) + '</span><div><b>' + esc(e.title) + '</b><div class="small muted">' + U.fmtDate(e.date) + ' · ' + esc(e.time) + '</div></div></li>'; }).join('') + '</ul></div>' +
      '<div class="card"><h3>Accesos rápidos</h3><div class="quick">' + [['crm', 'user-plus', 'Nuevo interesado'], ['agenda', 'calendar-days', 'Agendar visita'], ['visor', 'move-3d', 'Visualizador 3D'], ['cortes', 'layout-grid', 'Planificar cortes'], ['fabrica', 'kanban', 'Tablero de fábrica'], ['reportes', 'chart-column', 'Reportes']].filter(function (x) { return P.canSee(x[0]) && P.viewEnabled(P.views[x[0]]); }).map(function (x) { return '<a href="#/app/' + x[0] + '">' + ico(x[1], 18) + x[2] + '</a>'; }).join('') + '</div></div>' +
      '</div></div>';
    var months = [], vals = [];
    for (var i = -5; i <= 0; i++) { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + i); months.push(d.toLocaleDateString('es-BO', { month: 'short' })); vals.push(P.db.salesHistory.filter(function (h) { return h.month === i; }).reduce(function (s, h) { return s + h.amount; }, 0)); }
    var css = getComputedStyle(document.documentElement), prim = css.getPropertyValue('--c-primary').trim(), acc = css.getPropertyValue('--c-accent').trim(), wood = css.getPropertyValue('--c-walnut').trim();
    P.chart($('#ch-sales'), { type: 'bar', data: { labels: months, datasets: [{ label: 'Ventas (Bs)', data: vals, backgroundColor: prim, borderRadius: 3 }] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { ticks: { callback: function (v) { return (v / 1000) + ' mil'; } } } } } });
    var phases = [['Comercial', 0, 3], ['Diseño', 4, 9], ['Fábrica', 10, 17], ['Instalación', 18, 20], ['Posventa', 21, 21]];
    P.chart($('#ch-stage'), { type: 'bar', data: { labels: phases.map(function (p) { return p[0]; }), datasets: [{ data: phases.map(function (p) { return P.db.projects.filter(function (x) { return x.stage >= p[1] && x.stage <= p[2]; }).length; }), backgroundColor: acc, borderRadius: 3 }] }, options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { precision: 0 } } } } });
    P.chart($('#ch-funnel'), { type: 'doughnut', data: { labels: CRM_STATES, datasets: [{ data: CRM_STATES.map(function (s) { return P.db.clients.filter(function (c) { return c.status === s; }).length; }), backgroundColor: [prim, '#4B6A8F', '#7C93AE', acc, '#D4A373', wood, '#2E7D4F', '#B23A30'] }] }, options: { maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { boxWidth: 10, font: { size: 10 } } } } } });
  } });
  function alerts(k) {
    var out = [];
    if (P.has(24)) k.lateOrders.forEach(function (o) { out.push('<li class="bad"><a href="#/app/fabrica">' + ico('timer', 15) + 'Orden ' + esc(o.code) + ' retrasada (' + esc(o.stage) + ')</a></li>'); });
    if (P.has(19)) k.lowStock.forEach(function (m) { out.push('<li><a href="#/app/inventario">' + ico('package-minus', 15) + 'Stock bajo: ' + esc(m.name) + '</a></li>'); });
    if (P.has(11)) k.overdue.forEach(function (p) { out.push('<li><a href="#/app/pagos">' + ico('wallet', 15) + 'Pago vencido: ' + esc(P.project(p.projectId).name) + ' · ' + money(p.amount) + '</a></li>'); });
    if (P.has(16)) P.db.versions.filter(function (v) { return v.status === 'En revisión'; }).forEach(function (v) { out.push('<li><a href="#/app/versiones?proyecto=' + v.projectId + '">' + ico('git-compare-arrows', 15) + 'Diseño por aprobar: ' + esc(P.project(v.projectId).name) + ' v' + v.n + '</a></li>'); });
    return out.join('') || '<li class="muted small">Sin alertas.</li>';
  }
  function miniCal(base) {
    var d = base ? new Date(base) : new Date(); d.setDate(1);
    var start = (d.getDay() + 6) % 7, days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), t = U.today();
    var html = '<div class="mini-cal">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function (x) { return '<b>' + x + '</b>'; }).join('');
    for (var i = 0; i < start; i++) html += '<span class="out"></span>';
    for (var n = 1; n <= days; n++) { var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(n).padStart(2, '0'); html += '<span class="' + (iso === t ? 'today ' : '') + (P.db.events.some(function (e) { return e.date === iso; }) ? 'has' : '') + '">' + n + '</span>'; }
    return html + '</div>';
  }

  // ── Solicitudes web (4) ──
  P.view('solicitudes', { title: 'Solicitudes web', icon: 'inbox', module: 4, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 04 · Página web', title: 'Solicitudes de cotización', sub: 'Llegan desde el formulario de la página web pública. Las notificaciones por correo se simulan: no se envía ningún correo real.', actions: '<a class="btn" href="#/web?ir=cotizar">' + ico('external-link', 16) + 'Ver formulario público</a>' });
    P.crud({ el: body, search: ['name', 'type', 'message', 'phone'], filters: [{ k: 'status', label: 'Estado', options: ['Nueva', 'Atendida', 'Convertida en interesado', 'Descartada'] }],
      rows: function () { return P.db.requests.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }); },
      columns: [{ label: 'Fecha', html: function (r) { return U.fmtDateTime(r.date); } }, { label: 'Interesado', html: function (r) { return '<b>' + esc(r.name) + '</b><div class="small muted">' + esc(r.phone) + (r.email ? ' · ' + esc(r.email) : '') + '</div>'; } }, { label: 'Mueble', html: function (r) { return esc(r.type) + '<div class="small muted">' + esc(r.dims) + '</div>'; } }, { label: 'Presupuesto', k: 'budget' }, { label: 'Mensaje', html: function (r) { return esc(r.message) + (r.photos ? '<div class="small muted">' + ico('image', 12) + ' ' + r.photos + ' foto(s) de referencia</div>' : ''); } }, { label: 'Estado', html: function (r) { return P.statusBadge(r.status); } }],
      rowActions: function (r) { return r.status === 'Nueva' ? (P.has(6) ? '<button class="btn sm primary" data-act="lead">' + ico('user-plus', 14) + 'Crear interesado</button> ' : '<button class="btn sm" data-act="done">Marcar atendida</button> ') : (r.leadId ? '<a class="btn sm" href="#/app/crm?id=' + r.leadId + '">Ver en CRM</a> ' : ''); },
      onAction: function (a, r) {
        if (a === 'done') { r.status = 'Atendida'; U.toast('Solicitud marcada como atendida.', 'ok'); }
        if (a === 'lead') { var c = P.leadFromRequest(r); U.toast('Interesado creado en el CRM: ' + c.name, 'ok'); }
      },
      onDelete: function (r) { P.db.requests = P.db.requests.filter(function (x) { return x !== r; }); }, label: function (r) { return r.name; }, empty: 'No hay solicitudes. Envíe una desde la web pública.' });
  } });
  P.leadFromRequest = function (r) {
    var c = { id: U.uid('c'), name: r.name, type: /oficina|escritorio/i.test(r.type) ? 'Oficina' : 'Hogar', contact: r.name, phone: r.phone, email: r.email, source: 'Página web', status: 'Nuevo', owner: 'u3', budget: Number(String(r.budget).replace(/\D.*$/, '').replace(/\./g, '')) || 0, next: { date: U.today(), text: 'Primer contacto' }, isClient: false, created: U.today(), history: [{ date: U.today(), text: 'Solicitud web: ' + r.type + ' (' + r.dims + '). ' + r.message }] };
    P.db.clients.unshift(c); r.status = 'Convertida en interesado'; r.leadId = c.id;
    P.log('Convirtió la solicitud de ' + r.name + ' en interesado.');
    return c;
  };

  // ── CRM (6) ──
  P.view('crm', { title: 'CRM', icon: 'contact', module: 6, render: function (el, parts, q) {
    var mode = MP.store.get('crm-view', 'kanban');
    var body = P.page(el, { kicker: 'Módulo 06 · Comercial', title: 'Clientes e interesados', sub: 'Embudo comercial con historial de contactos, responsable, próxima actividad, procedencia y presupuesto.',
      actions: '<div class="seg" role="group" aria-label="Vista"><button data-crmview="tabla" aria-pressed="' + (mode === 'tabla') + '">' + ico('table-2', 15) + 'Tabla</button><button data-crmview="kanban" aria-pressed="' + (mode === 'kanban') + '">' + ico('kanban', 15) + 'Kanban</button></div><button class="btn primary" data-newlead>' + ico('user-plus', 16) + 'Nuevo interesado</button>' });
    var fields = [{ k: 'name', label: 'Nombre / empresa', required: true }, { k: 'type', label: 'Tipo de cliente', type: 'select', options: TYPES }, { k: 'contact', label: 'Persona de contacto' }, { k: 'phone', label: 'Teléfono', type: 'tel' }, { k: 'email', label: 'Correo', type: 'email' }, { k: 'source', label: 'Procedencia', type: 'select', options: SOURCES }, { k: 'status', label: 'Estado', type: 'select', options: CRM_STATES }, { k: 'owner', label: 'Responsable comercial', type: 'select', options: P.userOptions(function (u) { return ['asesor', 'gerencia', 'admin'].indexOf(u.role) >= 0; }) }, { k: 'budget', label: 'Presupuesto estimado (Bs)', type: 'number', min: 0 }, { k: 'nextDate', label: 'Próxima actividad (fecha)', type: 'date' }, { k: 'nextText', label: 'Próxima actividad', full: true }];
    var toForm = function (c) { return Object.assign({}, c, { nextDate: c.next ? c.next.date : '', nextText: c.next ? c.next.text : '' }); };
    var apply = function (c, v) { Object.assign(c, { name: v.name, type: v.type, contact: v.contact, phone: v.phone, email: v.email, source: v.source, status: v.status, owner: v.owner, budget: v.budget || 0, next: v.nextDate ? { date: v.nextDate, text: v.nextText || 'Seguimiento' } : null }); if (v.status === 'Ganado') c.isClient = true; };
    var host = document.createElement('div'); body.appendChild(host);
    function draw() {
      if (mode === 'kanban') {
        P.kanban({ el: host, columns: CRM_STATES, items: function () { return P.db.clients; }, colOf: function (c) { return c.status; },
          card: function (c) { return '<b>' + esc(c.name) + '</b><div class="kmeta"><span class="badge outline">' + esc(c.type) + '</span><span>' + esc(c.source) + '</span></div><div class="kmeta">' + ico('wallet', 12) + money(c.budget) + ' · ' + esc(P.userName(c.owner).split(' ')[0]) + '</div>' + (c.next ? '<div class="kmeta">' + ico('calendar-clock', 12) + U.fmtDate(c.next.date) + ' · ' + esc(c.next.text) + '</div>' : ''); },
          onMove: function (c, col) { var prev = c.status; c.status = col; c.history.unshift({ date: U.today(), text: 'Cambio de estado: ' + prev + ' → ' + col + '.' }); if (col === 'Ganado') c.isClient = true; U.toast(c.name + ' → ' + col, 'ok'); },
          onOpen: openClient });
      } else {
        P.crud({ el: host, search: ['name', 'contact', 'phone', 'email'], filters: [{ k: 'status', label: 'Estado', options: CRM_STATES }, { k: 'source', label: 'Procedencia', options: SOURCES }, { k: 'type', label: 'Tipo', options: TYPES }, { k: 'isClient', label: 'Condición', options: [['true', 'Clientes'], ['false', 'Interesados']], test: function (r, v) { return String(!!r.isClient) === v; } }],
          rows: function () { return P.db.clients; }, columns: [{ label: 'Nombre', html: function (c) { return '<b>' + esc(c.name) + '</b><div class="small muted">' + esc(c.contact || '') + ' · ' + esc(c.phone || '') + '</div>'; } }, { label: 'Tipo', k: 'type' }, { label: 'Estado', html: function (c) { return P.statusBadge(c.status) + (c.isClient ? ' <span class="badge dark">Cliente</span>' : ''); } }, { label: 'Procedencia', k: 'source' }, { label: 'Responsable', html: function (c) { return esc(P.userName(c.owner)); } }, { label: 'Próxima actividad', html: function (c) { return c.next ? U.fmtDate(c.next.date) + '<div class="small muted">' + esc(c.next.text) + '</div>' : '—'; } }, { label: 'Presupuesto', num: true, html: function (c) { return money(c.budget); } }],
          rowActions: function () { return '<button class="btn sm" data-act="open">Abrir</button> '; }, onAction: function (a, c) { if (a === 'open') openClient(c); },
          fields: fields, toForm: toForm, onUpdate: apply, onDelete: function (c) { P.db.clients = P.db.clients.filter(function (x) { return x !== c; }); }, empty: 'Sin interesados.' });
      }
    }
    async function openClient(c) {
      if (!c) return;
      var projs = P.db.projects.filter(function (p) { return p.clientId === c.id; });
      var m = U.modal({ title: c.name, size: 'wide', body: '<div class="grid g2"><dl class="kv"><dt>Estado</dt><dd>' + P.statusBadge(c.status) + (c.isClient ? ' <span class="badge dark">Cliente</span>' : ' <span class="badge outline">Interesado</span>') + '</dd><dt>Tipo</dt><dd>' + esc(c.type) + '</dd><dt>Contacto</dt><dd>' + esc(c.contact || '—') + '</dd><dt>Teléfono</dt><dd>' + esc(c.phone || '—') + '</dd><dt>Correo</dt><dd>' + esc(c.email || '—') + '</dd><dt>Procedencia</dt><dd>' + esc(c.source) + '</dd><dt>Responsable</dt><dd>' + esc(P.userName(c.owner)) + '</dd><dt>Presupuesto</dt><dd>' + money(c.budget) + '</dd><dt>Próxima</dt><dd>' + (c.next ? U.fmtDate(c.next.date) + ' · ' + esc(c.next.text) : '—') + '</dd></dl>' +
        '<div><h4>Proyectos</h4>' + (projs.length ? '<ul>' + projs.map(function (p) { return '<li><a href="#/app/proyectos/' + p.id + '" data-close>' + esc(p.code + ' · ' + p.name) + '</a></li>'; }).join('') + '</ul>' : '<p class="muted small">Sin proyectos.</p>') + '</div></div>' +
        '<h4 style="margin-top:14px">Historial de contactos</h4><ul class="timeline">' + (c.history.length ? c.history.map(function (h) { return '<li class="done">' + esc(h.text) + '<div class="small muted">' + U.fmtDate(h.date) + '</div></li>'; }).join('') : '<li>Sin registros.</li>') + '</ul>',
        buttons: [{ label: 'Registrar contacto', icon: 'message-circle', onClick: function () { U.formModal({ title: 'Registrar contacto', fields: [{ k: 'text', label: 'Detalle', type: 'textarea', required: true, full: true }, { k: 'date', label: 'Fecha', type: 'date', def: U.today() }] }).then(function (v) { if (v) { c.history.unshift({ date: v.date || U.today(), text: v.text }); if (c.status === 'Nuevo') c.status = 'Contactado'; P.save(); m.close(); draw(); openClient(c); } }); return false; } },
          { label: 'Editar', icon: 'pencil', onClick: function () { U.formModal({ title: 'Editar ' + c.name, fields: fields, values: toForm(c) }).then(function (v) { if (v) { apply(c, v); P.save(); m.close(); draw(); } }); return false; } },
          c.isClient ? { label: 'Crear proyecto', cls: 'primary', icon: 'folder-kanban', onClick: function () { m.close(); P.newProject(c); return false; } } : { label: 'Convertir en cliente', cls: 'primary', icon: 'user-round-check', onClick: function () { c.isClient = true; c.status = 'Ganado'; c.history.unshift({ date: U.today(), text: 'Convertido en cliente.' }); P.log('Convirtió a ' + c.name + ' en cliente.'); P.save(); m.close(); draw(); U.toast(c.name + ' ahora es cliente.', 'ok'); return false; } }] });
      m.body.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) m.close(); });
    }
    $('.pad', el).addEventListener('click', async function (e) {
      var b = e.target.closest('[data-crmview]');
      if (b) { mode = b.dataset.crmview; MP.store.set('crm-view', mode); $$('[data-crmview]', el).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); draw(); return; }
      if (e.target.closest('[data-newlead]')) { var v = await U.formModal({ title: 'Nuevo interesado', fields: fields, values: { type: 'Hogar', source: 'WhatsApp', status: 'Nuevo', owner: 'u3', nextDate: U.today(), nextText: 'Primer contacto' } }); if (v) { var c = { id: U.uid('c'), history: [{ date: U.today(), text: 'Registro manual.' }], isClient: false, created: U.today() }; apply(c, v); P.db.clients.unshift(c); P.log('Registró al interesado ' + c.name + '.'); P.save(); draw(); U.toast('Interesado registrado.', 'ok'); } }
    });
    draw();
    if (q.id) openClient(P.find(P.db.clients, q.id));
  } });
  P.newProject = async function (c) {
    var v = await U.formModal({ title: 'Nuevo proyecto para ' + c.name, fields: [{ k: 'name', label: 'Nombre del proyecto', required: true }, { k: 'type', label: 'Tipo', type: 'select', options: TYPES, def: c.type }, { k: 'address', label: 'Dirección', full: true }, { k: 'due', label: 'Fecha comprometida', type: 'date', def: U.addDays(U.today(), 45) }, { k: 'budget', label: 'Presupuesto (Bs)', type: 'number', min: 0, def: c.budget }, { k: 'designer', label: 'Diseñador', type: 'select', options: P.userOptions(function (u) { return u.role === 'disenador'; }) }] });
    if (!v) return null;
    var n = P.db.projects.length + 31;
    var p = { id: U.uid('p'), code: 'P-' + new Date().getFullYear() + '-' + String(n).padStart(3, '0'), name: v.name, clientId: c.id, type: v.type, stage: 1, owner: c.owner || 'u3', designer: v.designer, technician: 'u4', start: U.today(), due: v.due, address: v.address, budget: v.budget || 0, rooms: [], image: 'assets/images/gerencia.webp', clientVisibleImages: [], tasks: [] };
    P.db.projects.unshift(p); P.sysMessage(p.id, 'Proyecto creado.'); P.log('Creó el proyecto ' + p.code + ' para ' + c.name + '.'); P.save();
    U.toast('Proyecto ' + p.code + ' creado.', 'ok'); P.go('app/proyectos/' + p.id);
    return p;
  };

  // ── Agenda (7) ──
  P.view('agenda', { title: 'Agenda', icon: 'calendar-days', module: 7, render: function (el, parts, q) {
    var base = q.mes ? new Date(q.mes + '-01T12:00:00') : new Date(); base.setDate(1);
    var ym = base.getFullYear() + '-' + String(base.getMonth() + 1).padStart(2, '0');
    var prev = new Date(base); prev.setMonth(prev.getMonth() - 1); var next = new Date(base); next.setMonth(next.getMonth() + 1);
    var f = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
    var body = P.page(el, { kicker: 'Módulo 07 · Comercial', title: 'Agenda y visitas técnicas', sub: 'Reuniones, visitas, instalaciones y recordatorios con técnicos asignados.', actions: '<a class="btn icon" href="#/app/agenda?mes=' + f(prev) + '" aria-label="Mes anterior">' + ico('chevron-left') + '</a><b style="min-width:150px;text-align:center">' + base.toLocaleDateString('es-BO', { month: 'long', year: 'numeric' }) + '</b><a class="btn icon" href="#/app/agenda?mes=' + f(next) + '" aria-label="Mes siguiente">' + ico('chevron-right') + '</a><button class="btn primary" data-newev>' + ico('plus', 16) + 'Nuevo evento</button>' });
    var fields = [{ k: 'title', label: 'Título', required: true, full: true }, { k: 'type', label: 'Tipo', type: 'select', options: ['Reunión', 'Visita técnica', 'Instalación', 'Entrega', 'Recordatorio'] }, { k: 'date', label: 'Fecha', type: 'date', required: true }, { k: 'time', label: 'Hora', type: 'time', required: true }, { k: 'userId', label: 'Responsable / técnico', type: 'select', options: P.userOptions() }, { k: 'clientId', label: 'Cliente', type: 'select', options: [['', '—']].concat(P.db.clients.map(function (c) { return [c.id, c.name]; })) }, { k: 'projectId', label: 'Proyecto', type: 'select', options: P.projectOptions(true) }, { k: 'location', label: 'Ubicación', full: true }, { k: 'reminder', label: 'Recordatorio 24 h antes (simulado)', type: 'checkbox', def: true }];
    function draw() {
      var start = (base.getDay() + 6) % 7, days = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate(), t = U.today();
      var cells = '';
      for (var i = 0; i < start; i++) cells += '<div class="cal-cell out"></div>';
      for (var n = 1; n <= days; n++) {
        var iso = ym + '-' + String(n).padStart(2, '0');
        var evs = P.db.events.filter(function (e) { return e.date === iso; }).sort(function (a, b) { return a.time.localeCompare(b.time); });
        cells += '<div class="cal-cell' + (iso === t ? ' today' : '') + '"><span class="d">' + n + '</span>' + evs.map(function (e) { return '<button class="cal-ev t-' + e.type.replace(/\s/g, '') + (e.done ? ' done' : '') + '" data-ev="' + e.id + '">' + esc(e.time) + ' ' + esc(e.title) + '</button>'; }).join('') + '</div>';
      }
      var upcoming = P.db.events.filter(function (e) { return e.date.slice(0, 7) === ym; }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
      body.innerHTML = '<div class="cal"><div class="cal-head">' + ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(function (d) { return '<b>' + d + '</b>'; }).join('') + '</div><div class="cal-grid">' + cells + '</div></div>' +
        '<h3 style="margin:18px 0 8px">Eventos del mes</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Evento</th><th>Tipo</th><th>Responsable</th><th>Ubicación</th><th></th></tr></thead><tbody>' + (upcoming.map(function (e) { return '<tr><td>' + U.fmtDate(e.date) + ' ' + esc(e.time) + '</td><td>' + esc(e.title) + (e.reminder !== false ? ' <span title="Recordatorio">' + ico('bell-ring', 12) + '</span>' : '') + '</td><td><span class="badge outline">' + esc(e.type) + '</span></td><td>' + esc(P.userName(e.userId)) + '</td><td>' + esc(e.location || '') + '</td><td class="actions"><button class="btn sm" data-ev="' + e.id + '">Abrir</button></td></tr>'; }).join('') || '<tr><td colspan="6" class="muted">Sin eventos este mes.</td></tr>') + '</tbody></table></div>';
      MP.paintIcons(body);
    }
    $('.pad', el).addEventListener('click', async function (e) {
      if (e.target.closest('[data-newev]')) { var v = await U.formModal({ title: 'Nuevo evento', fields: fields, values: { type: 'Visita técnica', date: U.today(), time: '10:00', userId: 'u4' } }); if (v) { v.id = U.uid('e'); v.done = false; P.db.events.push(v); P.log('Agendó «' + v.title + '».'); P.save(); draw(); U.toast('Evento agendado' + (v.reminder ? ' con recordatorio simulado.' : '.'), 'ok'); } }
      var b = e.target.closest('[data-ev]');
      if (b) {
        var ev = P.find(P.db.events, b.dataset.ev);
        var m = U.modal({ title: ev.title, body: '<dl class="kv"><dt>Tipo</dt><dd>' + esc(ev.type) + '</dd><dt>Fecha</dt><dd>' + U.fmtDate(ev.date) + ' · ' + esc(ev.time) + '</dd><dt>Responsable</dt><dd>' + esc(P.userName(ev.userId)) + '</dd><dt>Cliente</dt><dd>' + esc(ev.clientId ? P.client(ev.clientId).name : '—') + '</dd><dt>Proyecto</dt><dd>' + esc(ev.projectId && P.project(ev.projectId) ? P.project(ev.projectId).name : '—') + '</dd><dt>Ubicación</dt><dd>' + esc(ev.location || '—') + '</dd><dt>Estado</dt><dd>' + (ev.done ? 'Realizado' : 'Pendiente') + '</dd></dl>',
          buttons: [{ label: 'Eliminar', cls: 'danger', onClick: function () { U.confirm({ title: 'Eliminar evento', text: '¿Eliminar «' + ev.title + '»?', ok: 'Eliminar', danger: true }).then(function (ok) { if (ok) { P.db.events = P.db.events.filter(function (x) { return x !== ev; }); P.save(); m.close(); draw(); } }); return false; } },
            { label: 'Editar', onClick: function () { U.formModal({ title: 'Editar evento', fields: fields, values: ev }).then(function (v) { if (v) { Object.assign(ev, v); P.save(); m.close(); draw(); } }); return false; } },
            { label: ev.done ? 'Marcar pendiente' : 'Marcar realizado', cls: 'primary', onClick: function () { ev.done = !ev.done; P.save(); draw(); return true; } }] });
      }
    });
    draw();
  } });

  // ── Cotizaciones de muebles (10) ──
  P.view('cotizaciones', { title: 'Cotizaciones', icon: 'receipt', module: 10, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 10 · Comercial', title: 'Cotizaciones de muebles', sub: 'Cotizaciones de ' + esc(MP.config.get().empresa.nombre) + ' a sus clientes (independientes de esta propuesta comercial).', actions: '<button class="btn primary" data-newq>' + ico('plus', 16) + 'Nueva cotización</button>' });
    var c = P.crud({ el: body, search: ['code', function (r) { return r.projectId ? P.project(r.projectId).name : P.client(r.clientId).name; }], filters: [{ k: 'status', label: 'Estado', options: ['Borrador', 'Enviada', 'Aceptada', 'Rechazada', 'Vencida'] }],
      rows: function () { return P.db.quotes; },
      columns: [{ label: 'Código', html: function (r) { return '<b>' + esc(r.code) + '</b><div class="small muted">versión ' + r.version + '</div>'; } }, { label: 'Cliente / proyecto', html: function (r) { var p = r.projectId ? P.project(r.projectId) : null; return esc(p ? P.client(p.clientId).name : P.client(r.clientId).name) + '<div class="small muted">' + esc(p ? p.name : 'Sin proyecto') + '</div>'; } }, { label: 'Fecha', html: function (r) { return U.fmtDate(r.date) + '<div class="small muted">válida ' + r.validDays + ' días</div>'; } }, { label: 'Ítems', num: true, html: function (r) { return r.items.length; } }, { label: 'Total', num: true, html: function (r) { return '<b>' + money(quoteTotals(r).total) + '</b>'; } }, { label: 'Estado', html: function (r) { return P.statusBadge(r.status); } }],
      rowActions: function () { return '<button class="btn sm" data-act="edit">Abrir</button> <button class="btn icon sm ghost" data-act="print" aria-label="Imprimir">' + ico('printer', 15) + '</button> <button class="btn icon sm ghost" data-act="ver" aria-label="Nueva versión">' + ico('copy', 15) + '</button>'; },
      onAction: function (a, r) {
        if (a === 'edit') editQuote(r, c.draw);
        if (a === 'print') printQuote(r);
        if (a === 'ver') { var nq = JSON.parse(JSON.stringify(r)); nq.id = U.uid('q'); nq.version = r.version + 1; nq.status = 'Borrador'; nq.date = U.today(); P.db.quotes.unshift(nq); U.toast('Versión ' + nq.version + ' creada como borrador.', 'ok'); }
      },
      onDelete: function (r) { P.db.quotes = P.db.quotes.filter(function (x) { return x !== r; }); }, label: function (r) { return r.code; } });
    $('[data-newq]', el).onclick = function () {
      var n = P.db.quotes.reduce(function (m, q) { return Math.max(m, Number(q.code.replace(/\D/g, '')) || 0); }, 0) + 1;
      var q = { id: U.uid('q'), code: 'COT-M-' + String(n).padStart(4, '0'), projectId: 'p5', version: 1, date: U.today(), validDays: 15, status: 'Borrador', discountPct: 0, install: 0, transport: 0, conditions: 'Anticipo del 50 %, saldo contra entrega.', items: [] };
      P.db.quotes.unshift(q); P.save(); editQuote(q, c.draw);
    };
  } });
  function editQuote(q, after) {
    var mats = P.db.materials.filter(function (m) { return m.category === 'Melamina'; }).map(function (m) { return m.name; });
    var m = U.modal({ title: q.code + ' · versión ' + q.version, size: 'wide', body: '<div data-q></div>', buttons: [
      { label: 'Imprimir', icon: 'printer', onClick: function () { read(); printQuote(q); return false; } },
      { label: 'Copiar enlace', icon: 'link', onClick: function () { var url = location.href.split('#')[0] + '#/portal/cotizaciones'; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { U.toast('Enlace al portal copiado (demostración).', 'ok'); }, function () { U.toast(url, 'info'); }); return false; } },
      { label: 'Rechazada', onClick: function () { read(); q.status = 'Rechazada'; P.save(); after(); return true; } },
      { label: 'Aceptada', onClick: function () { read(); q.status = 'Aceptada'; if (q.projectId) { var p = P.project(q.projectId); if (p.stage < 7) p.stage = 7; P.sysMessage(p.id, 'Cotización ' + q.code + ' aceptada.'); } P.save(); after(); U.toast('Cotización aceptada.', 'ok'); return true; } },
      { label: 'Guardar', cls: 'primary', icon: 'save', onClick: function () { read(); if (q.status === 'Borrador' && q.items.length) q.status = 'Enviada'; P.save(); after(); U.toast('Cotización guardada' + (q.status === 'Enviada' ? ' y marcada como enviada.' : '.'), 'ok'); return true; } }] });
    var box = $('[data-q]', m.body);
    function draw() {
      var t = quoteTotals(q);
      box.innerHTML = '<div class="form-grid"><label class="field"><span>Proyecto</span><select data-k="projectId">' + P.projectOptions(true).map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === (q.projectId || '') ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label><label class="field"><span>Fecha</span><input type="date" data-k="date" value="' + q.date + '"></label><label class="field"><span>Validez (días)</span><input type="number" min="1" data-k="validDays" value="' + q.validDays + '"></label><label class="field"><span>Estado</span><input readonly value="' + esc(q.status) + '"></label></div>' +
        '<div class="table-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Ambiente</th><th>Mueble</th><th>Material</th><th class="num">Cant.</th><th class="num">Precio</th><th class="num">Subtotal</th><th></th></tr></thead><tbody>' +
        q.items.map(function (it, i) { return '<tr><td><input class="input" data-i="' + i + '" data-f="room" value="' + esc(it.room) + '"></td><td><input class="input" data-i="' + i + '" data-f="desc" value="' + esc(it.desc) + '"></td><td><input class="input" list="mats" data-i="' + i + '" data-f="material" value="' + esc(it.material) + '"></td><td class="num"><input class="input" style="width:64px" type="number" min="1" data-i="' + i + '" data-f="qty" value="' + it.qty + '"></td><td class="num"><input class="input" style="width:100px" type="number" min="0" data-i="' + i + '" data-f="price" value="' + it.price + '"></td><td class="num">' + money(it.qty * it.price) + '</td><td><button class="btn icon sm ghost danger" data-rm="' + i + '" aria-label="Quitar">' + ico('x', 14) + '</button></td></tr>'; }).join('') +
        '</tbody></table></div><datalist id="mats">' + mats.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist><button class="btn sm" data-add style="margin-top:8px">' + ico('plus', 14) + 'Agregar mueble</button>' +
        '<div class="grid g2" style="margin-top:14px"><div class="form-grid"><label class="field"><span>Descuento (%)</span><input type="number" min="0" max="50" data-k="discountPct" value="' + q.discountPct + '"></label><label class="field"><span>Instalación (Bs)</span><input type="number" min="0" data-k="install" value="' + q.install + '"></label><label class="field"><span>Transporte (Bs)</span><input type="number" min="0" data-k="transport" value="' + q.transport + '"></label><label class="field full"><span>Condiciones</span><textarea data-k="conditions">' + esc(q.conditions) + '</textarea></label></div>' +
        '<table class="sum-lines" style="width:100%"><tr><td>Subtotal muebles</td><td class="num">' + money(t.sub) + '</td></tr><tr><td>Descuento</td><td class="num">' + money(-t.disc) + '</td></tr><tr><td>Instalación y transporte</td><td class="num">' + money(t.extra) + '</td></tr><tr><td><b>Total</b></td><td class="num"><b style="font-size:1.3rem">' + money(t.total) + '</b></td></tr></table></div>';
      MP.paintIcons(box);
    }
    function read() {
      $$('[data-k]', box).forEach(function (i) { q[i.dataset.k] = i.type === 'number' ? Math.max(0, Number(i.value) || 0) : i.value || null; });
      $$('[data-i]', box).forEach(function (i) { var it = q.items[i.dataset.i]; it[i.dataset.f] = i.type === 'number' ? Math.max(0, Number(i.value) || 0) : i.value; });
    }
    box.addEventListener('change', function () { read(); draw(); });
    box.addEventListener('click', function (e) {
      if (e.target.closest('[data-add]')) { read(); q.items.push({ room: 'General', desc: 'Nuevo mueble', material: mats[0], qty: 1, price: 0 }); draw(); }
      var rm = e.target.closest('[data-rm]'); if (rm) { read(); q.items.splice(Number(rm.dataset.rm), 1); draw(); }
    });
    draw();
  }
  function printQuote(q) {
    var cfg = MP.config.get(), t = quoteTotals(q), p = q.projectId ? P.project(q.projectId) : null, cl = p ? P.client(p.clientId) : P.client(q.clientId);
    var w = window.open('', '_blank');
    if (!w) return U.toast('Permita las ventanas emergentes para imprimir.', 'warn');
    w.document.write('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>' + esc(q.code) + '</title><style>body{font:13px/1.5 Inter,Arial,sans-serif;color:#1d1d1f;margin:32px}h1{font:500 26px Georgia,serif;margin:0}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border-bottom:1px solid #ddd;padding:6px 8px;text-align:left}td.n,th.n{text-align:right}.tag{display:inline-block;border:1px dashed #b9824a;padding:2px 8px;font-size:11px;color:#5c3a21}.tot{font-size:16px;font-weight:700}header{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #1d1d1f;padding-bottom:12px}</style></head><body>' +
      '<header><img src="' + esc(new URL(cfg.empresa.logo, location.href).href) + '" style="height:44px"><div style="text-align:right"><h1>Cotización ' + esc(q.code) + '</h1><div>Versión ' + q.version + ' · ' + U.fmtDate(q.date) + ' · válida ' + q.validDays + ' días</div></div></header>' +
      '<p><b>Cliente:</b> ' + esc(cl.name) + (p ? '<br><b>Proyecto:</b> ' + esc(p.name) + ' · ' + esc(p.address || '') : '') + '</p><span class="tag">Documento de demostración</span>' +
      '<table><thead><tr><th>Ambiente</th><th>Mueble</th><th>Material</th><th class="n">Cant.</th><th class="n">Precio</th><th class="n">Subtotal</th></tr></thead><tbody>' + q.items.map(function (i) { return '<tr><td>' + esc(i.room) + '</td><td>' + esc(i.desc) + '</td><td>' + esc(i.material) + '</td><td class="n">' + i.qty + '</td><td class="n">' + money(i.price) + '</td><td class="n">' + money(i.qty * i.price) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<table style="width:320px;margin-left:auto"><tr><td>Subtotal</td><td class="n">' + money(t.sub) + '</td></tr><tr><td>Descuento ' + q.discountPct + ' %</td><td class="n">' + money(-t.disc) + '</td></tr><tr><td>Instalación</td><td class="n">' + money(q.install) + '</td></tr><tr><td>Transporte</td><td class="n">' + money(q.transport) + '</td></tr><tr><td class="tot">Total</td><td class="n tot">' + money(t.total) + '</td></tr></table>' +
      '<p><b>Condiciones:</b> ' + esc(q.conditions) + '</p><p style="margin-top:60px;display:flex;justify-content:space-between"><span>______________________<br>' + esc(cfg.empresa.nombre) + '</span><span>______________________<br>Cliente</span></p><script>window.onload=function(){window.print()}<\/script></body></html>');
    w.document.close();
  }

  // ── Contratos y pagos (11) ──
  P.view('pagos', { title: 'Contratos y pagos', icon: 'file-signature', module: 11, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 11 · Comercial', title: 'Contratos y control de pagos', sub: 'Anticipos, pagos parciales, comprobantes, saldos y vencimientos. Simulación: no se procesan transacciones bancarias reales.' });
    function draw() {
      var rows = P.db.contracts.map(function (k) { var ps = P.db.payments.filter(function (p) { return p.contractId === k.id; }); var paid = ps.filter(function (p) { return p.paidAt; }).reduce(function (s, p) { return s + p.amount; }, 0); return { k: k, ps: ps, paid: paid, bal: k.total - paid }; });
      body.innerHTML = '<div class="kpis">' + [['Contratado', rows.reduce(function (s, r) { return s + r.k.total; }, 0)], ['Cobrado', rows.reduce(function (s, r) { return s + r.paid; }, 0)], ['Saldo pendiente', rows.reduce(function (s, r) { return s + r.bal; }, 0)]].map(function (x) { return '<div class="kpi"><span>' + x[0] + '</span><b>' + money(x[1]) + '</b></div>'; }).join('') + '<div class="kpi ' + (P.kpis().overdue.length ? 'warn' : '') + '"><span>Cuotas vencidas</span><b>' + P.kpis().overdue.length + '</b></div></div>' +
        rows.map(function (r) {
          var p = P.project(r.k.projectId);
          return '<div class="room"><header><div><b>' + esc(r.k.code) + ' · ' + esc(p ? p.name : '') + '</b> <span class="muted small">' + esc(p ? P.client(p.clientId).name : '') + ' · firmado ' + U.fmtDate(r.k.signedAt) + '</span></div><div class="row">' + P.statusBadge(r.k.status) + '<span class="small">Total <b>' + money(r.k.total) + '</b> · Saldo <b>' + money(r.bal) + '</b></span><button class="btn sm" data-contract="' + r.k.id + '">' + ico('file-text', 14) + 'Contrato</button><button class="btn sm" data-addpay="' + r.k.id + '">' + ico('plus', 14) + 'Cuota</button></div></header>' +
            '<div class="progress" style="margin:0 14px"><i style="width:' + Math.round(r.paid / r.k.total * 100) + '%"></i></div><div class="table-wrap" style="border:0"><table class="tbl"><thead><tr><th>Concepto</th><th>Vencimiento</th><th class="num">Importe</th><th>Estado</th><th>Comprobante</th><th></th></tr></thead><tbody>' +
            r.ps.map(function (pg) { var st = payStatus(pg); return '<tr><td>' + esc(pg.concept) + '</td><td>' + U.fmtDate(pg.due) + '</td><td class="num">' + money(pg.amount) + '</td><td>' + P.statusBadge(st) + '</td><td>' + (pg.paidAt ? esc(pg.receipt) + ' · ' + esc(pg.method) + '<div class="small muted">' + U.fmtDate(pg.paidAt) + '</div>' : '—') + '</td><td class="actions">' + (pg.paidAt ? '<button class="btn sm ghost" data-receipt="' + pg.id + '">' + ico('printer', 14) + '</button>' : '<button class="btn sm primary" data-pay="' + pg.id + '">Registrar pago</button>') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
        }).join('');
      MP.paintIcons(body);
    }
    body.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pay) { var pg = P.find(P.db.payments, b.dataset.pay); var v = await U.formModal({ title: 'Registrar pago · ' + pg.concept, intro: 'Registro simulado. No se procesa ningún pago real.', fields: [{ k: 'paidAt', label: 'Fecha de pago', type: 'date', def: U.today(), required: true }, { k: 'method', label: 'Medio', type: 'select', options: ['Transferencia', 'QR', 'Efectivo', 'Cheque'] }, { k: 'amount', label: 'Importe (Bs)', type: 'number', min: 1, def: pg.amount, required: true }, { k: 'receipt', label: 'N.º de comprobante', def: 'REC-' + (1300 + P.db.payments.filter(function (x) { return x.paidAt; }).length), required: true }] }); if (v) { if (v.amount < pg.amount) { P.db.payments.push({ id: U.uid('pg'), contractId: pg.contractId, projectId: pg.projectId, concept: pg.concept + ' (saldo)', amount: pg.amount - v.amount, due: pg.due, paidAt: null, method: '', receipt: '' }); pg.amount = v.amount; } Object.assign(pg, { paidAt: v.paidAt, method: v.method, receipt: v.receipt }); P.sysMessage(pg.projectId, 'Pago registrado: ' + pg.concept + ' por ' + money(pg.amount) + '.'); P.log('Registró el pago ' + v.receipt + '.'); P.save(); draw(); U.toast('Pago registrado.', 'ok'); } }
      if (b.dataset.addpay) { var k = P.find(P.db.contracts, b.dataset.addpay); var v2 = await U.formModal({ title: 'Nueva cuota · ' + k.code, fields: [{ k: 'concept', label: 'Concepto', required: true, def: 'Pago parcial' }, { k: 'amount', label: 'Importe (Bs)', type: 'number', min: 1, required: true }, { k: 'due', label: 'Vencimiento', type: 'date', def: U.addDays(U.today(), 15), required: true }] }); if (v2) { P.db.payments.push({ id: U.uid('pg'), contractId: k.id, projectId: k.projectId, concept: v2.concept, amount: v2.amount, due: v2.due, paidAt: null, method: '', receipt: '' }); P.save(); draw(); } }
      if (b.dataset.contract) { var k2 = P.find(P.db.contracts, b.dataset.contract), p = P.project(k2.projectId), cl = P.client(p.clientId), cfg = MP.config.get(); U.modal({ title: 'Contrato ' + k2.code + ' (plantilla de demostración)', size: 'wide', body: '<div class="prose"><p><b>' + esc(k2.template) + '</b></p><p>Entre <b>' + esc(cfg.empresa.nombre) + '</b> («el fabricante») y <b>' + esc(cl.name) + '</b> («el cliente») se acuerda la fabricación e instalación de los muebles del proyecto <b>' + esc(p.name) + '</b> (' + esc(p.code) + '), según el diseño aprobado, por un total de <b>' + money(k2.total) + '</b>.</p><p><b>Forma de pago:</b> ' + P.db.payments.filter(function (x) { return x.contractId === k2.id; }).map(function (x) { return esc(x.concept) + ' (' + money(x.amount) + ', vence ' + U.fmtDate(x.due) + ')'; }).join('; ') + '.</p><p><b>Plazo:</b> hasta el ' + U.fmtDate(p.due) + ', contado desde la aprobación del diseño y el pago del anticipo.</p><p><b>Garantía:</b> 12 meses contra defectos de fabricación e instalación.</p><p class="muted small">Texto de ejemplo para la demostración; no constituye un contrato real.</p></div>', buttons: [{ label: 'Imprimir', icon: 'printer', onClick: function (mm) { var w = window.open('', '_blank'); if (w) { w.document.write('<html><head><meta charset="utf-8"><title>' + esc(k2.code) + '</title></head><body style="font:14px/1.6 Georgia,serif;margin:40px">' + mm.body.innerHTML + '<script>window.print()<\/script></body></html>'); w.document.close(); } return false; } }, { label: 'Cerrar', cls: 'primary' }] }); }
      if (b.dataset.receipt) { var pg2 = P.find(P.db.payments, b.dataset.receipt); U.modal({ title: 'Comprobante ' + pg2.receipt, body: '<dl class="kv"><dt>Proyecto</dt><dd>' + esc(P.project(pg2.projectId).name) + '</dd><dt>Concepto</dt><dd>' + esc(pg2.concept) + '</dd><dt>Importe</dt><dd><b>' + money(pg2.amount) + '</b></dd><dt>Medio</dt><dd>' + esc(pg2.method) + '</dd><dt>Fecha</dt><dd>' + U.fmtDate(pg2.paidAt) + '</dd></dl><p class="small muted" style="margin-top:10px">Comprobante simulado de la demostración.</p>', buttons: [{ label: 'Imprimir', icon: 'printer', onClick: function () { window.print(); return false; } }, { label: 'Cerrar', cls: 'primary' }] }); }
    });
    draw();
  } });

  // ── Usuarios, roles y permisos (5) ──
  P.view('usuarios', { title: 'Usuarios y roles', icon: 'users', module: 5, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 05 · Administración', title: 'Usuarios, roles y permisos', sub: 'Trabajadores por ubicación (oficina, fábrica, almacenes) y permisos por módulo. En el prototipo los permisos son una simulación.' });
    var roleOpts = P.ROLES.filter(function (r) { return r.id !== 'cliente'; }).map(function (r) { return [r.id, r.name]; });
    var host = document.createElement('div'); body.appendChild(host);
    P.crud({ el: host, search: ['name', 'email', 'area'], filters: [{ k: 'role', label: 'Rol', options: roleOpts }, { k: 'location', label: 'Ubicación', options: P.db.locations.map(function (l) { return [l.id, l.name]; }) }],
      rows: function () { return P.db.users; }, canEdit: P.can('manageUsers'), canDelete: P.can('manageUsers'),
      columns: [{ label: 'Nombre', html: function (u) { return '<span class="row" style="gap:8px"><span class="avatar">' + P.initials(u.name) + '</span><span><b>' + esc(u.name) + '</b><div class="small muted">' + esc(u.email || 'sin correo') + '</div></span></span>'; } }, { label: 'Rol', html: function (u) { var r = P.ROLES.filter(function (x) { return x.id === u.role; })[0]; return esc(r ? r.name : u.role); } }, { label: 'Área', k: 'area' }, { label: 'Ubicación', html: function (u) { return esc(P.location(u.location).name); } }, { label: 'Estado', html: function (u) { return u.active ? '<span class="badge ok">Activo</span>' : '<span class="badge outline">Inactivo</span>'; } }],
      fields: [{ k: 'name', label: 'Nombre', required: true }, { k: 'email', label: 'Correo', type: 'email' }, { k: 'role', label: 'Rol', type: 'select', options: roleOpts }, { k: 'area', label: 'Área' }, { k: 'location', label: 'Ubicación', type: 'select', options: P.db.locations.map(function (l) { return [l.id, l.name]; }) }, { k: 'active', label: 'Activo', type: 'checkbox', def: true }],
      onCreate: function (v) { v.id = U.uid('u'); P.db.users.push(v); P.log('Creó el usuario ' + v.name + '.'); }, onUpdate: function (u, v) { Object.assign(u, v); P.log('Editó el usuario ' + u.name + '.'); }, onDelete: function (u) { P.db.users = P.db.users.filter(function (x) { return x !== u; }); }, addLabel: 'Nuevo usuario' });
    var views = Object.keys(P.views).filter(function (k) { return P.views[k].module; });
    body.insertAdjacentHTML('beforeend', '<h3 style="margin:22px 0 8px">Matriz de permisos por rol (simulación)</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>Módulo</th>' + P.ROLES.filter(function (r) { return r.id !== 'cliente'; }).map(function (r) { return '<th title="' + esc(r.name) + '">' + esc(r.name.split(' ')[0]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      views.map(function (k) { return '<tr><td>' + esc(P.views[k].title) + '</td>' + P.ROLES.filter(function (r) { return r.id !== 'cliente'; }).map(function (r) { var ok = r.views === '*' || r.views.indexOf(k) >= 0; return '<td>' + (ok ? ico('check', 15) : '<span class="muted">—</span>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
      '<h3 style="margin:22px 0 8px">Historial de actividades</h3><ul class="feed card">' + P.db.activity.slice(0, 15).map(function (a) { return '<li><span class="avatar">' + (a.user ? P.initials(P.userName(a.user)) : '·') + '</span><div>' + esc(a.text) + '<div class="small muted">' + esc(P.userName(a.user)) + ' · ' + U.fmtDateTime(a.date) + '</div></div></li>'; }).join('') + '</ul>' +
      '<h3 style="margin:22px 0 8px">Ubicaciones</h3><div class="grid g4">' + P.db.locations.map(function (l) { return '<div class="card tight"><span class="badge outline">' + esc(l.type) + '</span><h3 style="margin-top:6px">' + esc(l.name) + '</h3><p class="small muted" style="margin:0">' + esc(l.note) + '</p></div>'; }).join('') + '</div>');
    MP.paintIcons(body);
  } });

  // ── Notificaciones avanzadas (30) ──
  P.view('notificaciones', { title: 'Notificaciones', icon: 'bell-ring', module: 30, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 30 · Gerencia', title: 'Notificaciones avanzadas', sub: 'Notificaciones internas, correos automáticos, push web y alertas configurables por evento. Los correos se simulan y no se envían.', actions: '<button class="btn" data-push>' + ico('bell-ring', 16) + 'Probar push web</button><button class="btn" data-check>' + ico('timer', 16) + 'Revisar retrasos ahora</button>' });
    function draw() {
      body.innerHTML = '<div class="grid g2"><div class="card"><h3>Configuración de eventos</h3><div class="table-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>Evento</th><th>Interna</th><th>Correo</th><th>Push</th></tr></thead><tbody>' + P.db.notifEvents.map(function (e) { return '<tr><td>' + esc(e.name) + '</td>' + ['internal', 'email', 'push'].map(function (k) { return '<td><input type="checkbox" data-ne="' + e.id + '.' + k + '"' + (e[k] ? ' checked' : '') + ' aria-label="' + esc(e.name) + ' ' + k + '"></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>' +
        '<div class="card"><div class="panel-title"><h3>Bandeja</h3><button class="btn sm" data-readall>Marcar todo como leído</button></div><ul class="notif-list">' + P.db.notifications.slice(0, 20).map(function (n) { return '<li class="' + (n.read ? '' : 'unread') + '"><span>' + esc(n.text) + '</span><small class="muted">' + U.fmtDateTime(n.date) + '</small>' + (n.link ? '<a class="btn sm" href="#/' + esc(n.link) + '">Ver</a>' : '') + '</li>'; }).join('') + '</ul></div></div>' +
        '<div class="card" style="margin-top:14px"><h3>Correos automáticos (simulados)</h3><p class="small muted">Vista previa de los correos que enviaría la plataforma final. No se envía ningún correo real.</p><ul class="feed">' + P.db.notifications.slice(0, 5).map(function (n) { return '<li><span class="avatar">' + ico('mail', 13) + '</span><div><b>Para: responsable del evento</b> · Asunto: ' + esc(n.text.slice(0, 70)) + '<div class="small muted">' + U.fmtDateTime(n.date) + ' · estado: simulado</div></div></li>'; }).join('') + '</ul></div>';
      MP.paintIcons(body);
    }
    body.addEventListener('change', function (e) { var c = e.target.closest('[data-ne]'); if (!c) return; var p = c.dataset.ne.split('.'); P.find(P.db.notifEvents, p[0])[p[1]] = c.checked; P.save(); U.toast('Preferencia guardada.', 'ok'); });
    body.addEventListener('click', function (e) { if (e.target.closest('[data-readall]')) { P.db.notifications.forEach(function (n) { n.read = true; }); P.save(); P.updateBell(); draw(); } });
    $('[data-push]', el).onclick = function () {
      var text = 'Prueba de notificación push de ' + MP.config.get().plataforma.nombre;
      if (!('Notification' in window)) { P.notify(text + ' (el navegador no admite push web).'); P.save(); draw(); return U.toast('Este navegador no admite notificaciones; se registró como notificación interna.', 'info'); }
      Notification.requestPermission().then(function (perm) {
        if (perm === 'granted') { new Notification(MP.config.get().plataforma.nombre, { body: text, icon: 'assets/icons/favicon.svg' }); U.toast('Notificación enviada por el navegador (local).', 'ok'); }
        else U.toast('Permiso de notificaciones no concedido; se registró como notificación interna.', 'info');
        P.notify(text + '.'); P.save(); draw();
      });
    };
    $('[data-check]', el).onclick = function () {
      var k = P.kpis(), n = 0;
      k.lateOrders.forEach(function (o) { P.notify('Alerta de retraso: orden ' + o.code + ' vencida el ' + U.fmtDate(o.due) + '.', 'app/fabrica'); n++; });
      k.overdue.forEach(function (p) { P.notify('Pago vencido: ' + P.project(p.projectId).name + ' · ' + p.concept + '.', 'app/pagos'); n++; });
      P.save(); draw(); U.toast(n ? n + ' alerta(s) generada(s).' : 'Sin retrasos.', n ? 'warn' : 'ok');
    };
    draw();
  } });
})();
