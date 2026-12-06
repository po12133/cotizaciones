/* Núcleo del prototipo: base de datos local, enrutador, espacios, roles simulados, modo de módulos
   contratados, notificaciones, actividad y componentes reutilizables (tabla CRUD, Kanban, gráficos). */
(function () {
  'use strict';
  var MP = window.MP, U = MP.ui, esc = U.esc, ico = U.ico;
  var P = MP.P = {};
  var $ = P.$ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = P.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ── Base de datos local (por empresa) ──
  P.load = function () {
    var db = MP.store.get('db', null);
    if (!db || db.version !== MP.demoData.VERSION) { db = MP.demoData.seed(MP.config.get()); MP.store.set('db', db); }
    P.db = db;
    return db;
  };
  P.save = function () { MP.store.set('db', P.db); try { if (P.channel) P.channel.postMessage('db'); } catch (e) { /* sin canal */ } };
  P.reset = function () {
    return U.confirm({ title: 'Restablecer datos de demostración', text: 'Se borrarán todos los cambios hechos en el prototipo para ' + MP.config.get().empresa.nombre + ' (clientes, proyectos, observaciones, anotaciones, inventario, mensajes, etc.) y se cargarán los datos originales.', ok: 'Restablecer', danger: true }).then(function (ok) {
      if (!ok) return false;
      MP.store.remove('db'); MP.files.clearCompany().then(function () { P.load(); U.toast('Datos de demostración restablecidos.', 'ok'); P.render(); });
      return true;
    });
  };
  P.exportData = function () {
    U.download('prototipo-' + MP.config.get().id + '-' + U.today() + '.json', JSON.stringify({ tipo: 'mp-prototipo', empresa: MP.config.get().id, exportado: new Date().toISOString(), db: P.db }, null, 1), 'application/json');
  };
  P.importData = async function () {
    var f = await U.pickFile('.json,application/json'); if (!f) return;
    try {
      var data = JSON.parse(await U.readText(f, 5 * 1024 * 1024));
      var req = ['users', 'clients', 'projects', 'materials', 'orders', 'cms'];
      if (!data || data.tipo !== 'mp-prototipo' || !data.db || req.some(function (k) { return !data.db[k]; })) throw new Error('El archivo no es una exportación válida del prototipo.');
      if (data.db.version !== MP.demoData.VERSION) throw new Error('La exportación corresponde a otra versión de los datos de demostración (' + data.db.version + ').');
      if (!await U.confirm({ title: 'Importar datos', text: 'Se reemplazarán los datos actuales del prototipo por los del archivo.', ok: 'Importar' })) return;
      P.db = data.db; P.save(); U.toast('Datos importados.', 'ok'); P.render();
    } catch (e) { U.toast(e instanceof SyntaxError ? 'El archivo no contiene JSON válido.' : e.message, 'bad'); }
  };

  // ── Búsquedas ──
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  P.find = find;
  P.user = function (id) { return find(P.db.users, id) || { id: id, name: id ? 'Usuario' : 'Sistema', role: '' }; };
  P.client = function (id) { return find(P.db.clients, id) || { name: '—' }; };
  P.project = function (id) { return find(P.db.projects, id); };
  P.material = function (id) { return find(P.db.materials, id) || { name: '—', code: '' }; };
  P.supplier = function (id) { return find(P.db.suppliers, id) || { name: '—' }; };
  P.location = function (id) { return find(P.db.locations, id) || { name: id || '—' }; };
  P.money = U.money;
  P.uid = U.uid;
  P.stages = function () { return MP.config.get().etapas || MP.catalog.workflow; };
  P.userName = function (id) { return id ? P.user(id).name : 'Sistema'; };
  P.initials = function (n) { return String(n || '?').split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); };

  /* Reglas de avance (demostración):
     - Cada etapa del flujo vale lo mismo: avance = etapa / (total − 1).
     - Entre «Orden de fabricación» y «Control de calidad», el avance de fábrica se interpola con el promedio
       de las órdenes del proyecto (posición de cada orden en el Kanban de 9 columnas).
     - Cuando todas las órdenes llegan a «Terminado», el proyecto pasa automáticamente a «Transporte». */
  var FAB_START = 12, FAB_END = 18;
  P.orderPct = function (o) { return P.db.fstages.indexOf(o.stage) / (P.db.fstages.length - 1); };
  P.projectProgress = function (p) {
    var n = P.stages().length - 1;
    var orders = P.db.orders.filter(function (o) { return o.projectId === p.id; });
    if (p.stage >= FAB_START && p.stage < FAB_END && orders.length) {
      var avg = orders.reduce(function (s, o) { return s + P.orderPct(o); }, 0) / orders.length;
      return Math.round((FAB_START + (FAB_END - FAB_START) * avg) / n * 100);
    }
    return Math.round(Math.min(p.stage, n) / n * 100);
  };
  P.syncProjectFromOrders = function (projectId) {
    var p = P.project(projectId); if (!p) return;
    var orders = P.db.orders.filter(function (o) { return o.projectId === projectId; });
    if (!orders.length) return;
    var stages = P.db.fstages;
    var min = Math.min.apply(null, orders.map(function (o) { return stages.indexOf(o.stage); }));
    var map = { 0: 12, 1: 12, 2: 13, 3: 14, 4: 15, 5: 16, 6: 16, 7: 17, 8: 18 };
    var next = map[min];
    if (p.stage >= FAB_START - 1 && p.stage <= FAB_END && next !== p.stage) {
      p.stage = next;
      P.log('El proyecto ' + p.code + ' pasó a la etapa «' + P.stages()[next] + '» por el avance de fábrica.', null);
      if (next === FAB_END) P.notify('Todas las órdenes de ' + p.name + ' están terminadas: listo para transporte.', 'app/instalaciones');
    }
  };

  P.log = function (text, user) { P.db.activity.unshift({ date: new Date().toISOString(), user: user === undefined ? P.currentUser().id : user, text: text }); P.db.activity = P.db.activity.slice(0, 200); };
  P.notify = function (text, link) { P.db.notifications.unshift({ id: U.uid('n'), date: new Date().toISOString(), text: text, read: false, link: link || '' }); P.updateBell(); };
  P.sysMessage = function (projectId, text) { P.db.messages.push({ id: U.uid('ms'), projectId: projectId, channel: 'sistema', area: 'Sistema', author: null, text: text, date: new Date().toISOString(), mentions: [] }); };

  // ── Roles (simulación de permisos, no seguridad) ──
  var ALL = '*';
  P.ROLES = [
    { id: 'admin', name: 'Administrador', user: 'u1', views: ALL },
    { id: 'gerencia', name: 'Gerencia', user: 'u2', views: ALL },
    { id: 'asesor', name: 'Asesor comercial', user: 'u3', views: ['inicio', 'solicitudes', 'crm', 'agenda', 'proyectos', 'medidas', 'cotizaciones', 'pagos', 'archivos', 'visor', 'observaciones', 'anotaciones', 'versiones', 'mensajes', 'instalaciones', 'garantias', 'notificaciones', 'premium'] },
    { id: 'tecnico', name: 'Técnico de medición', user: 'u4', views: ['inicio', 'agenda', 'proyectos', 'medidas', 'archivos', 'mensajes', 'notificaciones'] },
    { id: 'disenador', name: 'Diseñador', user: 'u5', views: ['inicio', 'proyectos', 'medidas', 'archivos', 'visor', 'observaciones', 'anotaciones', 'versiones', 'materiales', 'despiece', 'mensajes', 'portafolio', 'notificaciones', 'premium'] },
    { id: 'fabrica', name: 'Encargado de fábrica', user: 'u6', views: ['inicio', 'proyectos', 'versiones', 'visor', 'observaciones', 'materiales', 'inventario', 'despiece', 'cortes', 'retazos', 'ordenes', 'fabrica', 'etiquetas', 'mensajes', 'instalaciones', 'notificaciones'] },
    { id: 'operario', name: 'Operario', user: 'u7', views: ['fabrica', 'ordenes', 'etiquetas', 'mensajes'] },
    { id: 'almacen', name: 'Almacén', user: 'u9', views: ['inicio', 'materiales', 'inventario', 'retazos', 'compras', 'etiquetas', 'mensajes', 'notificaciones'] },
    { id: 'compras', name: 'Compras', user: 'u10', views: ['inicio', 'materiales', 'inventario', 'compras', 'mensajes', 'notificaciones'] },
    { id: 'instalador', name: 'Instalador', user: 'u11', views: ['instalaciones', 'entregas', 'garantias', 'etiquetas', 'mensajes'] },
    { id: 'cliente', name: 'Cliente', user: null, views: [] }
  ];
  P.role = function () { var r = MP.store.get('proto-role', 'admin'); return P.ROLES.filter(function (x) { return x.id === r; })[0] || P.ROLES[0]; };
  P.currentUser = function () { var r = P.role(); return r.user ? P.user(r.user) : { id: null, name: 'Cliente', role: 'cliente' }; };
  P.canSee = function (viewId) { var r = P.role(); return r.views === ALL || r.views.indexOf(viewId) >= 0; };
  P.isInternal = function () { return P.role().id !== 'cliente'; };
  P.can = function (action) {
    var r = P.role().id;
    var rules = { costs: ['admin', 'gerencia'], approveDesign: ['admin', 'gerencia', 'cliente'], editPrices: ['admin', 'gerencia', 'asesor'], manageUsers: ['admin'], editCms: ['admin', 'gerencia', 'disenador'] };
    return !rules[action] || rules[action].indexOf(r) >= 0;
  };

  // ── Vistas y navegación ──
  P.views = {};
  P.view = function (id, def) { def.id = id; P.views[id] = def; };
  P.NAV = [
    { title: 'Comercial', items: ['inicio', 'solicitudes', 'crm', 'agenda', 'cotizaciones', 'pagos'] },
    { title: 'Proyectos', items: ['proyectos', 'medidas', 'mensajes'] },
    { title: 'Diseño 3D', items: ['archivos', 'visor', 'observaciones', 'anotaciones', 'versiones'] },
    { title: 'Fábrica y materiales', items: ['materiales', 'inventario', 'compras', 'despiece', 'cortes', 'retazos', 'ordenes', 'fabrica', 'etiquetas'] },
    { title: 'Instalación y posventa', items: ['instalaciones', 'entregas', 'garantias'] },
    { title: 'Gerencia', items: ['costos', 'reportes', 'notificaciones'] },
    { title: 'Página web', items: ['cms', 'portafolio'] },
    { title: 'Administración', items: ['usuarios'] }
  ];

  // ── Modo de módulos contratados ──
  P.mode = function () { return MP.store.get('proto-mode', 'full'); };
  P.contracted = function () { var q = MP.store.get('quote', null); return q && Array.isArray(q.selected) ? q.selected.map(Number) : []; };
  P.has = function (moduleId) { if (!moduleId) return true; return P.mode() === 'full' || P.contracted().indexOf(Number(moduleId)) >= 0; };
  P.viewEnabled = function (v) { return P.has(v.module); };

  // ── Ruta ──
  P.parse = function () {
    var h = location.hash.replace(/^#\/?/, '');
    var qi = h.indexOf('?'), query = {};
    if (qi >= 0) { new URLSearchParams(h.slice(qi + 1)).forEach(function (v, k) { query[k] = v; }); h = h.slice(0, qi); }
    var parts = h.split('/').filter(Boolean).map(decodeURIComponent);
    var space = ['web', 'app', 'portal'].indexOf(parts[0]) >= 0 ? parts[0] : null;
    return { space: space, parts: parts.slice(1), query: query };
  };
  P.go = function (path) { location.hash = '#/' + path; };
  P.href = function (path) { return '#/' + path; };

  var charts = [];
  P.chart = function (canvas, config) {
    if (!window.Chart) { canvas.insertAdjacentHTML('afterend', '<p class="muted small">Gráfico no disponible (Chart.js no cargó).</p>'); return null; }
    var c = new window.Chart(canvas, config); charts.push(c); return c;
  };
  var cleanups = [];
  P.onLeave = function (fn) { cleanups.push(fn); };

  P.render = function () {
    var r = P.parse();
    var role = P.role();
    if (!r.space) { P.go(role.id === 'cliente' ? 'portal' : 'app/inicio'); return; }
    if (r.space === 'app' && role.id === 'cliente') { U.toast('El rol Cliente solo accede al portal. Cambie de rol para ver la plataforma interna.', 'info'); P.go('portal'); return; }
    charts.forEach(function (c) { try { c.destroy(); } catch (e) { /* ya destruido */ } }); charts = [];
    cleanups.splice(0).forEach(function (fn) { try { fn(); } catch (e) { console.warn(e); } });
    document.body.dataset.space = r.space;
    $$('button[data-space]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.space === r.space)); });
    $$('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === P.mode())); });
    renderStrip(r);
    var view = $('#view');
    view.className = 'pmain space-' + r.space;
    view.innerHTML = '';
    if (r.space === 'app') {
      renderSide(r);
      var id = r.parts[0] || 'inicio';
      var v = P.views[id];
      if (!v) { view.innerHTML = '<div class="pad"><div class="empty">' + ico('circle-help', 32) + 'Vista no encontrada.<br><a href="#/app/inicio">Ir al inicio</a></div></div>'; return; }
      if (!P.canSee(id)) { view.innerHTML = '<div class="pad">' + lockedHTML('El rol «' + role.name + '» no tiene acceso a ' + v.title + '.', 'Esta es una simulación de permisos por rol. Cambie el rol en la barra superior.') + '</div>'; return; }
      if (!P.viewEnabled(v)) { view.innerHTML = '<div class="pad">' + notContractedHTML(v.module) + '</div>'; return; }
      document.title = v.title + ' · ' + MP.config.get().plataforma.nombre;
      run(v, view, r);
    } else {
      $('#side').innerHTML = '';
      var mod = r.space === 'web' ? 1 : 17;
      if (!P.has(mod)) { view.innerHTML = '<div class="pad">' + notContractedHTML(mod) + '</div>'; return; }
      document.title = (r.space === 'web' ? 'Web pública' : 'Portal del cliente') + ' · ' + MP.config.get().empresa.nombre;
      run(P.views[r.space], view, r);
    }
    MP.paintIcons(view);
    view.focus({ preventScroll: true });
  };
  function run(v, el, r) {
    try { v.render(el, r.space === 'app' ? r.parts.slice(1) : r.parts, r.query); }
    catch (e) { console.error(e); el.innerHTML = '<div class="pad"><div class="notice bad">' + ico('circle-x') + '<span>Error al mostrar la vista: ' + esc(e.message) + '</span></div></div>'; }
  }
  function lockedHTML(title, text) { return '<div class="empty locked">' + ico('lock', 36) + '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></div>'; }
  function notContractedHTML(moduleId) {
    var m = MP.catalog.byId(moduleId);
    return '<div class="empty locked">' + ico('lock', 36) + '<h3>Módulo ' + MP.catalog.pad(m.id) + ' · ' + esc(m.name) + ' no contratado</h3><p>Está viendo el prototipo en modo «Módulos contratados», que muestra solo lo seleccionado en la cotización.</p><p class="small">' + esc(m.short) + '</p>' +
      '<div class="row" style="justify-content:center"><a class="btn primary" href="' + MP.config.link('cotizacion.html#modulo-' + m.id) + '">' + ico('plus', 16) + 'Agregarlo en la cotización (' + U.money(MP.engine.price(MP.config.get(), m.id)) + ')</a><button class="btn" data-setmode="full">' + ico('eye', 16) + 'Ver demostración completa</button></div></div>';
  }

  function renderStrip(r) {
    var mode = P.mode(), sel = P.contracted();
    var txt = '<span class="demo-tag">Datos de demostración</span> <span>Prototipo con datos ficticios. Roles y permisos simulados: no es seguridad real.</span>';
    if (mode === 'contracted') txt += ' <b class="strip-mode">' + ico('list-checks', 14) + ' Mostrando ' + sel.length + ' módulo(s) seleccionados en la cotización · <a href="' + MP.config.link('cotizacion.html#cotizador') + '">modificar selección</a></b>';
    $('#demo-strip').innerHTML = txt;
  }

  function renderSide(r) {
    var cur = r.parts[0] || 'inicio';
    var html = '';
    P.NAV.forEach(function (sec) {
      var items = sec.items.filter(function (id) { return P.views[id] && P.canSee(id); });
      if (!items.length) return;
      html += '<div class="nav-sec"><span>' + esc(sec.title) + '</span>' + items.map(function (id) {
        var v = P.views[id], on = P.viewEnabled(v);
        return '<a href="#/app/' + id + '" class="' + (id === cur ? 'on' : '') + (on ? '' : ' off') + '"' + (id === cur ? ' aria-current="page"' : '') + '>' + ico(v.icon, 17) + '<span>' + esc(v.title) + '</span>' + (on ? '' : ico('lock', 13)) + (v.module ? '<em>' + MP.catalog.pad(v.module) + '</em>' : '') + '</a>';
      }).join('') + '</div>';
    });
    if (P.canSee('premium')) {
      html += '<div class="nav-sec"><span>Premium</span>' + MP.catalog.premium.map(function (m) {
        var on = P.has(m.id), id = 'premium/' + m.id;
        return '<a href="#/app/' + id + '" class="' + (cur === 'premium' && r.parts[1] === String(m.id) ? 'on' : '') + (on ? '' : ' off') + '">' + ico(m.icon, 17) + '<span>' + esc(m.name) + '</span>' + (on ? '' : ico('lock', 13)) + '<em>' + m.id + '</em></a>';
      }).join('') + '</div>';
    }
    $('#side').innerHTML = '<button class="btn sm side-close" data-side-toggle aria-label="Cerrar menú">' + ico('x', 16) + '</button>' + html;
    MP.paintIcons($('#side'));
  }

  P.updateBell = function () { var n = P.db.notifications.filter(function (x) { return !x.read; }).length; var d = $('#bell-dot'); if (d) { d.hidden = !n; d.textContent = n > 9 ? '9+' : n; } };

  // ── Componentes ──
  P.page = function (el, o) {
    el.innerHTML = '<div class="pad"><div class="vhead"><div><span class="kicker">' + esc(o.kicker || '') + '</span><h1>' + esc(o.title) + '</h1>' + (o.sub ? '<p class="muted">' + o.sub + '</p>' : '') + '</div><div class="row vactions">' + (o.actions || '') + '</div></div><div class="vbody"></div></div>';
    return $('.vbody', el);
  };
  P.statusBadge = function (s) {
    var cls = { Pendiente: 'warn', 'En revisión': 'info', Aceptada: 'ok', Rechazada: 'bad', Corregida: 'info', Resuelta: 'ok', Aprobada: 'ok', 'Cambios solicitados': 'warn', Reemplazada: 'outline', Borrador: 'outline', Enviada: 'info', Vencida: 'bad', Pagado: 'ok', Ganado: 'ok', Perdido: 'bad', Nuevo: 'info', Terminado: 'ok', Programada: 'info', Entregada: 'ok', 'En curso': 'warn', Abierta: 'bad', disponible: 'ok', reservado: 'warn', usado: 'outline', Alta: 'bad', Media: 'warn', Baja: 'outline', Vigente: 'ok', Cerrado: 'outline', Retrasada: 'bad', 'Pendiente de recepción': 'warn', Recibida: 'ok', Solicitud: 'outline' }[s] || '';
    return '<span class="badge ' + cls + '">' + esc(s) + '</span>';
  };
  P.projectOptions = function (withEmpty) { return (withEmpty ? [['', '— Sin proyecto —']] : []).concat(P.db.projects.map(function (p) { return [p.id, p.code + ' · ' + p.name]; })); };
  P.userOptions = function (filter) { return P.db.users.filter(function (u) { return !filter || filter(u); }).map(function (u) { return [u.id, u.name]; }); };

  /* Tabla CRUD genérica.
     o = { el, rows(): [], columns: [{ k, label, html(row), num, cls }], fields: [...form], title, newDefaults(),
           onCreate(values), onUpdate(row, values), onDelete(row), search: ['k'], filters: [{ k, label, options: [[v,t]], test(row, v) }],
           rowActions(row) → html, onAction(name, row, btn), empty, canEdit, canDelete, addLabel } */
  P.crud = function (o) {
    var state = { q: '', f: {} };
    var host = o.el;
    host.innerHTML = '<div class="crud-tools row">' + (o.search ? '<label class="search" style="flex:1;min-width:200px"><span class="sr-only">Buscar</span>' + ico('search', 16) + '<input class="input" type="search" placeholder="Buscar…" data-q></label>' : '') +
      (o.filters || []).map(function (f, i) { return '<select class="input" style="width:auto" data-f="' + i + '" aria-label="' + esc(f.label) + '"><option value="">' + esc(f.label) + ': todos</option>' + f.options.map(function (x) { var v = Array.isArray(x) ? x[0] : x, t = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(v) + '">' + esc(t) + '</option>'; }).join('') + '</select>'; }).join('') +
      (o.fields && o.onCreate && o.canEdit !== false ? '<button class="btn primary" data-new>' + ico('plus', 16) + esc(o.addLabel || 'Nuevo') + '</button>' : '') + (o.toolsExtra || '') + '</div><div class="crud-body"></div>';
    function rows() {
      return o.rows().filter(function (r) {
        if (state.q && !o.search.some(function (k) { var v = typeof k === 'function' ? k(r) : r[k]; return String(v || '').toLowerCase().indexOf(state.q) >= 0; })) return false;
        return (o.filters || []).every(function (f, i) { var v = state.f[i]; return !v || (f.test ? f.test(r, v) : String(r[f.k]) === v); });
      });
    }
    function draw() {
      var list = rows(), body = $('.crud-body', host);
      if (!list.length) { body.innerHTML = '<div class="empty">' + ico(o.emptyIcon || 'inbox', 32) + esc(state.q || Object.keys(state.f).some(function (k) { return state.f[k]; }) ? 'Sin resultados para los filtros aplicados.' : (o.empty || 'Aún no hay registros.')) + '</div>'; return; }
      body.innerHTML = '<div class="table-wrap"><table class="tbl"><thead><tr>' + o.columns.map(function (c) { return '<th class="' + (c.num ? 'num' : '') + '">' + esc(c.label) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
        list.map(function (r) {
          return '<tr data-id="' + esc(r.id) + '">' + o.columns.map(function (c) { return '<td class="' + (c.num ? 'num ' : '') + (c.cls || '') + '">' + (c.html ? c.html(r) : esc(r[c.k])) + '</td>'; }).join('') +
            '<td class="actions">' + (o.rowActions ? o.rowActions(r) : '') + (o.fields && o.onUpdate && o.canEdit !== false ? '<button class="btn icon sm ghost" data-edit aria-label="Editar">' + ico('pencil', 15) + '</button>' : '') + (o.onDelete && o.canDelete !== false ? '<button class="btn icon sm ghost danger" data-del aria-label="Eliminar">' + ico('trash-2', 15) + '</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div><p class="small muted" style="margin-top:6px">' + list.length + ' registro(s)</p>';
      MP.paintIcons(body);
    }
    var q = $('[data-q]', host); if (q) q.addEventListener('input', U.debounce(function () { state.q = q.value.trim().toLowerCase(); draw(); }, 150));
    $$('[data-f]', host).forEach(function (s) { s.onchange = function () { state.f[s.dataset.f] = s.value; draw(); }; });
    host.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b || !host.contains(b)) return;
      var tr = b.closest('tr[data-id]'), row = tr ? o.rows().filter(function (r) { return String(r.id) === tr.dataset.id; })[0] : null;
      if (b.hasAttribute('data-new')) { var v = await U.formModal({ title: o.addLabel || 'Nuevo registro', fields: typeof o.fields === 'function' ? o.fields(null) : o.fields, values: o.newDefaults ? o.newDefaults() : {}, size: o.modalSize, validate: o.validate }); if (v) { o.onCreate(v); P.save(); draw(); U.toast('Registro creado.', 'ok'); if (o.after) o.after(); } }
      else if (b.hasAttribute('data-edit') && row) { var v2 = await U.formModal({ title: 'Editar', fields: typeof o.fields === 'function' ? o.fields(row) : o.fields, values: o.toForm ? o.toForm(row) : row, size: o.modalSize, validate: o.validate }); if (v2) { o.onUpdate(row, v2); P.save(); draw(); U.toast('Cambios guardados.', 'ok'); if (o.after) o.after(); } }
      else if (b.hasAttribute('data-del') && row) { if (await U.confirm({ title: 'Eliminar registro', text: '¿Eliminar «' + (o.label ? o.label(row) : row.name || row.code || row.id) + '»? Esta acción no se puede deshacer.', ok: 'Eliminar', danger: true })) { o.onDelete(row); P.save(); draw(); U.toast('Registro eliminado.', 'ok'); if (o.after) o.after(); } }
      else if (b.dataset.act && row && o.onAction) { await o.onAction(b.dataset.act, row, b); P.save(); draw(); if (o.after) o.after(); }
    });
    draw();
    return { draw: draw };
  };

  /* Kanban con arrastrar y soltar (escritorio) y selector «Mover a» (teclado y móviles).
     o = { el, columns: [names], items(): [], colOf(item), card(item) → html, onMove(item, col), onOpen(item) } */
  P.kanban = function (o) {
    function draw() {
      var items = o.items();
      o.el.innerHTML = '<div class="kanban">' + o.columns.map(function (c) {
        var list = items.filter(function (it) { return o.colOf(it) === c; });
        return '<section class="kcol" data-col="' + esc(c) + '"><header><b>' + esc(c) + '</b><span class="badge outline">' + list.length + '</span></header><div class="kcards">' +
          list.map(function (it) { return '<article class="kcard" draggable="true" data-id="' + esc(it.id) + '" tabindex="0">' + o.card(it) + '<label class="kmove"><span class="sr-only">Mover a</span><select data-move aria-label="Mover a otra columna">' + o.columns.map(function (x) { return '<option' + (x === c ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label></article>'; }).join('') +
          (list.length ? '' : '<p class="kempty">Sin elementos</p>') + '</div></section>';
      }).join('') + '</div>';
      MP.paintIcons(o.el);
    }
    var dragId = null;
    o.el.addEventListener('dragstart', function (e) { var c = e.target.closest('.kcard'); if (!c) return; dragId = c.dataset.id; e.dataTransfer.setData('text/plain', dragId); c.classList.add('dragging'); });
    o.el.addEventListener('dragend', function (e) { var c = e.target.closest('.kcard'); if (c) c.classList.remove('dragging'); $$('.kcol', o.el).forEach(function (k) { k.classList.remove('over'); }); });
    o.el.addEventListener('dragover', function (e) { var col = e.target.closest('.kcol'); if (!col) return; e.preventDefault(); $$('.kcol', o.el).forEach(function (k) { k.classList.toggle('over', k === col); }); });
    o.el.addEventListener('drop', function (e) { var col = e.target.closest('.kcol'); if (!col || !dragId) return; e.preventDefault(); move(dragId, col.dataset.col); dragId = null; });
    o.el.addEventListener('change', function (e) { if (e.target.matches('[data-move]')) move(e.target.closest('.kcard').dataset.id, e.target.value); });
    o.el.addEventListener('click', function (e) { if (e.target.closest('select, button, a, label')) return; var c = e.target.closest('.kcard'); if (c && o.onOpen) o.onOpen(o.items().filter(function (x) { return String(x.id) === c.dataset.id; })[0]); });
    o.el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.classList.contains('kcard') && o.onOpen) o.onOpen(o.items().filter(function (x) { return String(x.id) === e.target.dataset.id; })[0]); });
    function move(id, col) {
      var it = o.items().filter(function (x) { return String(x.id) === String(id); })[0];
      if (!it || o.colOf(it) === col) return;
      var r = o.onMove(it, col);
      if (r === false) { draw(); return; }
      P.save(); draw();
    }
    draw();
    return { draw: draw };
  };

  // ── Carga diferida de scripts y del visualizador 3D ──
  var loaded = {};
  P.loadScript = function (src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('No se pudo cargar ' + src)); }; document.head.appendChild(s); });
    return loaded[src];
  };
  // Con file:// el navegador bloquea los módulos ES: se usa la versión empaquetada (js/viewer3d.bundle.js).
  var viewerP = null;
  P.viewer = function () {
    if (viewerP) return viewerP;
    var bundle = function () { return P.loadScript('js/viewer3d.bundle.js').then(function () { if (!window.MPViewer3D) throw new Error("El visor empaquetado no se inicializó."); return window.MPViewer3D; }); };
    viewerP = location.protocol === 'file:' ? bundle() : import('./viewer3d.js').catch(bundle);
    viewerP.catch(function () { viewerP = null; });
    return viewerP;
  };

  // ── Arranque del armazón ──
  P.initShell = function () {
    var cfg = MP.config.get();
    var role = $('#role');
    role.innerHTML = P.ROLES.map(function (r) { return '<option value="' + r.id + '">' + esc(r.name) + '</option>'; }).join('');
    role.value = P.role().id;
    role.onchange = function () {
      MP.store.set('proto-role', role.value);
      var r = P.role(), cur = P.parse();
      U.toast('Rol simulado: ' + r.name + (r.user ? ' (' + P.user(r.user).name + ')' : ''), 'info');
      if (r.id === 'cliente') P.go('portal');
      else if (cur.space === 'app' && !P.canSee(cur.parts[0] || 'inicio')) P.go('app/' + (P.canSee('inicio') ? 'inicio' : r.views[0]));
      else P.render();
    };
    document.addEventListener('click', function (e) {
      var s = e.target.closest('button[data-space]');
      if (s) { var sp = s.dataset.space; if (sp === 'app' && P.role().id === 'cliente') { MP.store.set('proto-role', 'admin'); $('#role').value = 'admin'; } if (sp === 'portal' && P.role().id !== 'cliente') U.toast('Vista del portal tal como la ve el cliente del proyecto de demostración.', 'info'); P.go(sp === 'app' ? 'app/' + (P.canSee('inicio') ? 'inicio' : P.role().views[0]) : sp); return; }
      var m = e.target.closest('[data-mode], [data-setmode]');
      if (m) {
        var mode = m.dataset.mode || m.dataset.setmode;
        if (mode === 'contracted' && !P.contracted().length) { U.toast('No hay módulos seleccionados en la cotización. Seleccione módulos en el cotizador.', 'warn'); return; }
        MP.store.set('proto-mode', mode); P.render(); return;
      }
      if (e.target.closest('[data-side-toggle]')) { document.body.classList.toggle('side-open'); return; }
      if (e.target.closest('.pside a')) document.body.classList.remove('side-open');
    });
    $('#bell').onclick = function () {
      var list = P.db.notifications.slice(0, 15);
      var m = U.modal({ title: 'Notificaciones', body: list.length ? '<ul class="notif-list">' + list.map(function (n) { return '<li class="' + (n.read ? '' : 'unread') + '"><span>' + esc(n.text) + '</span><small class="muted">' + U.fmtDateTime(n.date) + '</small>' + (n.link ? '<a class="btn sm" href="#/' + esc(n.link) + '" data-close-modal>Ver</a>' : '') + '</li>'; }).join('') + '</ul>' : '<div class="empty">Sin notificaciones.</div>', buttons: [{ label: 'Marcar todas como leídas', onClick: function () { P.db.notifications.forEach(function (n) { n.read = true; }); P.save(); P.updateBell(); } }, { label: 'Cerrar', cls: 'primary' }] });
      m.body.addEventListener('click', function (e) { if (e.target.closest('[data-close-modal]')) m.close(); });
    };
    $('#menu-data').onclick = function () {
      var m = U.modal({ title: 'Datos de demostración', body: '<p class="muted">Los datos del prototipo se guardan en este navegador, separados por empresa (<b>' + esc(cfg.empresa.nombre) + '</b>). Las imágenes y capturas se guardan en IndexedDB. No se guardan datos reales ni credenciales.</p>' +
        '<div class="grid g3"><button class="btn" data-x="export">' + ico('download', 16) + 'Exportar datos</button><button class="btn" data-x="import">' + ico('upload', 16) + 'Importar datos</button><button class="btn danger" data-x="reset">' + ico('rotate-ccw', 16) + 'Restablecer</button></div>', buttons: [{ label: 'Cerrar' }] });
      m.body.addEventListener('click', function (e) { var b = e.target.closest('[data-x]'); if (!b) return; m.close(); if (b.dataset.x === 'export') P.exportData(); if (b.dataset.x === 'import') P.importData(); if (b.dataset.x === 'reset') P.reset(); });
    };
    $('.ptop').insertAdjacentHTML('afterbegin', '<button class="btn icon ghost side-btn" data-side-toggle aria-label="Abrir menú de módulos">' + ico('menu') + '</button>');
    // Sincroniza pestañas abiertas (por ejemplo, plataforma y portal lado a lado).
    try { P.channel = new BroadcastChannel('mp-proto-' + cfg.id); P.channel.onmessage = function () { P.db = MP.store.get('db', P.db); P.updateBell(); if (!document.querySelector('.modal-back') && !document.activeElement.matches('input, textarea, select')) P.render(); }; } catch (e) { /* sin BroadcastChannel */ }
    window.addEventListener('hashchange', P.render);
    P.updateBell();
  };
})();
