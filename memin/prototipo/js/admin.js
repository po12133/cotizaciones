/* MEMIN ONLINE — panel administrativo: estructura, enrutador, dashboard, pedidos, clientes, pagos y reportes. */
(function (g) {
  'use strict';
  var M = g.MI, S = M.store, ui = M.ui, esc = M.esc, money = M.money, icon = M.icon, C = M.charts;
  var A = M.adm = { views: {}, state: { branch: '' } };

  var NAV = [
    ['dashboard', 'Dashboard', 'layout-dashboard'], ['pedidos', 'Pedidos', 'receipt'],
    '#Catálogo', ['productos', 'Productos', 'cup-soda'], ['categorias', 'Categorías', 'layers'], ['promociones', 'Promociones y cupones', 'badge-percent'],
    '#Operación', ['sucursales', 'Sucursales', 'store'], ['clientes', 'Clientes', 'users'], ['pagos', 'Pagos', 'credit-card'], ['notificaciones', 'Notificaciones', 'bell-ring'], ['reportes', 'Reportes', 'chart-column'],
    '#Sistema', ['usuarios', 'Usuarios y roles', 'shield-check'], ['configuracion', 'Configuración', 'settings']
  ];
  var TITLES = {}; NAV.forEach(function (n) { if (typeof n !== 'string') TITLES[n[0]] = n[1]; });

  /* ---------- utilidades ---------- */
  A.branchFilter = function () { var u = S.currentUser(); return u.role === 'admin' ? A.state.branch : u.branchId; };
  A.branchName = function (id) { var b = S.branch(id); return b ? b.name : '—'; };
  A.fmtNum = function (n) { return String(Math.round(n * 100) / 100).replace('.', ','); };
  A.csv = function (name, rows) {
    var cell = function (v) { if (typeof v === 'number') v = String(Math.round(v * 100) / 100).replace('.', ','); v = String(v == null ? '' : v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var txt = '﻿' + rows.map(function (r) { return r.map(cell).join(';'); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
    a.download = name + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    A.lastCsv = { name: name, rows: rows.length, text: txt };
    ui.toast('Exportado ' + name + '.csv (' + (rows.length - 1) + ' filas)');
  };
  A.readForm = function (form) {
    var out = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      if (el.name.slice(-2) === '[]') { var k = el.name.slice(0, -2); out[k] = out[k] || []; if (el.checked) out[k].push(el.value); return; }
      if (el.type === 'checkbox') out[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; }
      else if (el.type === 'number') out[el.name] = el.value === '' ? null : Number(el.value);
      else out[el.name] = el.value.trim();
    });
    return out;
  };
  A.imageToData = function (file, size) {
    return new Promise(function (res, rej) {
      if (!file || !/^image\//.test(file.type)) return rej(new Error('Elige una imagen'));
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = size || 480, c = document.createElement('canvas'), r = Math.min(1, s / Math.max(img.width, img.height));
        c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/webp', 0.82));
      };
      img.onerror = function () { rej(new Error('No se pudo leer la imagen')); };
      img.src = url;
    });
  };
  A.panel = function (title, ico, body, actions) {
    return '<section class="panel"><div class="panel-head"><h2>' + (ico ? icon(ico, { size: 18 }) : '') + esc(title) + '</h2>' + (actions || '') + '</div>' + body + '</section>';
  };
  A.kpi = function (label, value, sub, ico, accent) { return '<div class="kpi' + (accent ? ' accent' : '') + '"><span>' + icon(ico, { size: 14 }) + esc(label) + '</span><b>' + value + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; };
  A.dateRange = function (key, from, to) {
    var now = new Date(), start = new Date(now);
    start.setHours(0, 0, 0, 0);
    if (key === 'today') return { from: start.toISOString() };
    if (key === '7') { start.setDate(start.getDate() - 6); return { from: start.toISOString() }; }
    if (key === '30') { start.setDate(start.getDate() - 29); return { from: start.toISOString() }; }
    if (key === 'month') { start.setDate(1); return { from: start.toISOString() }; }
    if (key === 'custom') { var r = {}; if (from) r.from = new Date(from + 'T00:00:00').toISOString(); if (to) r.to = new Date(to + 'T23:59:59').toISOString(); return r; }
    return {};
  };
  A.query = function () { var h = location.hash.split('?')[1] || ''; return new URLSearchParams(h); };

  /* ---------- estructura ---------- */
  function renderShell() {
    var u = S.currentUser();
    var newCount = S.db.orders.filter(function (o) { return o.status === 'paid' && (!A.branchFilter() || o.branchId === A.branchFilter()); }).length;
    ui.$('#side').innerHTML = '<a class="side-logo" href="#/dashboard"><img src="../recursos/logos/memin-isotipo.svg" alt=""><span><b>MEMIN Online</b><small>Panel administrativo</small></span></a>' +
      NAV.map(function (n) {
        if (typeof n === 'string') return '<div class="sep">' + esc(n.slice(1)) + '</div>';
        if (!S.can(n[0])) return '';
        return '<a class="nav" href="#/' + n[0] + '" data-nav="' + n[0] + '">' + icon(n[2], { size: 18 }) + esc(n[1]) + (n[0] === 'pedidos' && newCount ? '<span class="count">' + newCount + '</span>' : '') + '</a>';
      }).join('') +
      '<div class="sep">Accesos</div><a class="nav" href="pedidos.html" target="_blank">' + icon('square-kanban', { size: 18 }) + 'Panel operativo</a><a class="nav" href="whatsapp.html" target="_blank">' + icon('brand-whatsapp', { size: 18 }) + 'WhatsApp simulado</a><a class="nav" href="correo.html" target="_blank">' + icon('mail', { size: 18 }) + 'Correo simulado</a>' +
      '<div class="side-foot">Sesión: <b>' + esc(u.name) + '</b><br>' + esc(S.ROLES[u.role].label) + (u.branchId ? ' · ' + esc(A.branchName(u.branchId)) : '') + '<br>Desarrollado por Amicornios Soft</div>';
    ui.$('#role').innerHTML = S.db.users.filter(function (x) { return x.active; }).map(function (x) { return '<option value="' + x.id + '"' + (x.id === u.id ? ' selected' : '') + '>' + esc(x.name) + ' · ' + esc(S.ROLES[x.role].label) + '</option>'; }).join('');
    var bf = ui.$('#branch-filter');
    bf.innerHTML = '<option value="">Todas las sucursales</option>' + S.db.branches.map(function (b) { return '<option value="' + b.id + '"' + (A.branchFilter() === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('');
    bf.disabled = u.role !== 'admin';
    bf.title = u.role !== 'admin' ? 'Tu usuario solo ve su sucursal' : '';
    ui.$('#bell').innerHTML = icon('bell') + (newCount ? '<span class="count">' + newCount + '</span>' : '');
    var cur = route().name;
    ui.$$('[data-nav]').forEach(function (a) { if (a.dataset.nav === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }

  function route() {
    var h = (location.hash || '#/dashboard').slice(2).split('?')[0].split('/');
    return { name: h[0] || 'dashboard', arg: h[1] ? decodeURIComponent(h[1]) : null };
  }

  A.render = function () {
    var r = route();
    var u = S.currentUser();
    if (!S.can(r.name)) {
      if (u.role === 'staff' && r.name === 'dashboard') { location.hash = '#/pedidos'; return; }
      renderShell();
      ui.$('#view-title').textContent = 'Acceso restringido';
      ui.$('#view').innerHTML = '<div class="panel denied">' + icon('lock-keyhole', { size: 44 }) + '<h2>Tu rol no tiene acceso a esta sección</h2><p class="muted">' + esc(S.ROLES[u.role].label) + ' puede ver: ' + esc(S.ROLES[u.role].can.map(function (c) { return TITLES[c]; }).join(', ')) + '.</p><p class="small muted">En el prototipo los permisos son una simulación visual; en el sistema definitivo se validan en el servidor.</p><a class="btn" href="#/' + S.ROLES[u.role].can[0] + '">Ir a ' + esc(TITLES[S.ROLES[u.role].can[0]]) + '</a></div>';
      M.paintIcons();
      return;
    }
    renderShell();
    ui.$('#view-title').textContent = r.name === 'pedidos' && r.arg ? 'Pedido #' + r.arg : TITLES[r.name];
    document.title = (TITLES[r.name] || 'Panel') + ' · Panel MEMIN';
    var view = A.views[r.name];
    var note = u.role !== 'admin' ? '<div class="role-note">' + icon('shield', { size: 16 }) + 'Viendo como ' + esc(S.ROLES[u.role].label) + (u.branchId ? ' · solo ' + esc(A.branchName(u.branchId)) : '') + '. Cambia de usuario arriba a la derecha para comparar permisos.</div>' : '';
    ui.$('#view').innerHTML = note + '<div id="v"></div>';
    view(ui.$('#v'), r.arg);
    M.paintIcons();
  };

  A.start = function () {
    g.addEventListener('hashchange', function () { ui.$('#side').classList.remove('open'); A.render(); g.scrollTo(0, 0); });
    ui.$('#menu-btn').addEventListener('click', function (e) { e.stopPropagation(); ui.$('#side').classList.toggle('open'); });
    document.addEventListener('click', function (e) {
      if (ui.$('#side').classList.contains('open') && !e.target.closest('#side')) ui.$('#side').classList.remove('open');
      if (e.target.closest('[data-reset]')) ui.resetDemo();
    });
    ui.$('#role').addEventListener('change', function (e) { S.setUser(e.target.value); ui.toast('Ahora ves el panel como ' + S.currentUser().name); A.render(); });
    ui.$('#branch-filter').addEventListener('change', function (e) { A.state.branch = e.target.value; A.render(); });
    S.onChange(function (m) {
      if (m.local) return;
      if (m.reason === 'order:paid') { var o = S.order(m.orderId); if (o) ui.toast('Nuevo pedido confirmado #' + o.id + ' · ' + money(o.total), 'info'); }
      // No interrumpir si el usuario está escribiendo en un formulario o tiene un modal abierto
      if (document.querySelector('.modal-wrap') || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.closest('#v'))) { renderShell(); return; }
      A.render();
    });
    A.render();
  };

  /* ---------- Dashboard ---------- */
  A.views.dashboard = function (el) {
    var bf = A.branchFilter();
    var st = S.stats({ branchId: bf, from: A.dateRange('month').from, days: 14 });
    var cats = Object.keys(st.byCategory).map(function (k) { return { label: (S.category(k) || { name: k }).name, value: st.byCategory[k] }; }).sort(function (a, b) { return b.value - a.value; });
    var catTop = cats.slice(0, 5); if (cats.length > 5) catTop.push({ label: 'Otras', value: cats.slice(5).reduce(function (s, c) { return s + c.value; }, 0), color: '#9AA0B5' });
    var recent = S.db.orders.filter(function (o) { return !bf || o.branchId === bf; }).slice(0, 8);
    el.innerHTML = '<div class="kpis">' +
      A.kpi('Ventas del día', money(st.salesToday), st.ordersToday + ' pedidos pagados hoy', 'banknote', true) +
      A.kpi('Ventas del mes', money(st.salesMonth), st.ordersMonth + ' pedidos', 'trending-up') +
      A.kpi('Ticket promedio', money(st.avgTicket), 'Mes en curso', 'receipt') +
      A.kpi('Clientes', String(st.customers), 'Con compras este mes · ' + st.customersTotal + ' registrados', 'users') +
      A.kpi('Pedidos por aceptar', String(st.pending), 'Pagados, esperando a la sucursal', 'inbox') +
      A.kpi('En preparación', String(st.preparing), st.ready + ' listos o en camino', 'chef-hat') +
      A.kpi('Entregados hoy', String(st.deliveredToday), st.awaitingPayment + ' esperando pago', 'circle-check') +
      A.kpi('Comisión PagosYA estimada', money(st.commission), st.paymentsConfirmed + ' pagos confirmados este mes', 'percent') +
      '</div>' +
      '<div class="panels two">' + A.panel('Ventas de los últimos 14 días', 'chart-column', C.bars(st.days.map(function (d) { return { label: d.label, value: d.total, title: d.label + ': ' + money(d.total) + ' (' + d.count + ' pedidos)' }; }), { label: 'Ventas diarias' })) +
      A.panel('Productos más vendidos (mes)', 'flame', C.hbars(st.topProducts.slice(0, 7).map(function (p) { return { label: p.name, value: p.qty }; }), { fmt: function (v) { return v + ' u.'; } })) + '</div>' +
      '<div class="panels three">' + A.panel('Ventas por sucursal', 'store', C.hbars(Object.keys(st.byBranch).map(function (k) { return { label: A.branchName(k), value: st.byBranch[k] }; }), { fmt: money })) +
      A.panel('Ventas por categoría', 'layers', C.donut(catTop, { fmt: money, center: money(st.salesRange).replace(' Bs', ''), centerLabel: 'Bs del mes' })) +
      A.panel('Modalidades de entrega', 'bike', C.donut([{ label: 'Recojo en tienda', value: st.byMode.pickup || 0 }, { label: 'Delivery', value: st.byMode.delivery || 0, color: '#B8478F' }], { centerLabel: 'pedidos' })) + '</div>' +
      '<div class="panels two">' + A.panel('Últimos pedidos', 'receipt', ordersTable(recent, true), '<a class="btn sm secondary" href="#/pedidos">Ver todos</a>') +
      A.panel('Origen del tráfico (UTM, mes)', 'globe', C.hbars(Object.keys(st.bySource).map(function (k) { return { label: k, value: st.bySource[k] }; }).sort(function (a, b) { return b.value - a.value; }), { fmt: function (v) { return v + ' pedidos'; } }) + '<p class="tiny muted" style="margin:12px 0 0">Se obtiene de los parámetros utm_source de los enlaces compartidos en Instagram, TikTok o WhatsApp.</p>') + '</div>';
  };

  /* ---------- Pedidos ---------- */
  function ordersTable(list, compact) {
    if (!list.length) return ui.empty('receipt', 'No hay pedidos con estos filtros', 'Prueba con otro rango de fechas o estado.');
    return '<div class="table-wrap mobile-cards"><table class="tbl"><thead><tr><th>Pedido</th>' + (compact ? '' : '<th>Fecha</th>') + '<th>Cliente</th>' + (compact ? '' : '<th>Sucursal</th><th>Modalidad</th>') + '<th class="r">Total</th>' + (compact ? '' : '<th>Pago</th>') + '<th>Estado</th></tr></thead><tbody>' +
      list.map(function (o) {
        return '<tr class="clickable" data-order="' + o.id + '" tabindex="0"><td data-l="Pedido"><b>#' + esc(o.id) + '</b>' + (compact ? '<br><span class="tiny muted">' + esc(S.util.ago(o.createdAt)) + '</span>' : '') + '</td>' +
          (compact ? '' : '<td data-l="Fecha" class="num">' + esc(S.util.fmtDateTime(o.createdAt)) + '</td>') +
          '<td data-l="Cliente">' + esc(o.customer.name) + (compact ? '' : '<br><span class="tiny muted">' + esc(o.customer.phone) + '</span>') + '</td>' +
          (compact ? '' : '<td data-l="Sucursal">' + esc(A.branchName(o.branchId)) + '</td><td data-l="Modalidad">' + (o.mode === 'delivery' ? icon('bike', { size: 14, cls: 'inl' }) + ' Delivery' : icon('store', { size: 14, cls: 'inl' }) + ' Recojo') + '</td>') +
          '<td data-l="Total" class="r num"><b>' + money(o.total) + '</b></td>' + (compact ? '' : '<td data-l="Pago">' + ui.payBadge(o.payment.status) + '</td>') + '<td data-l="Estado">' + ui.statusBadge(o.status, o) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  document.addEventListener('click', function (e) { var tr = e.target.closest('[data-order]'); if (tr && !e.target.closest('a,button')) location.hash = '#/pedidos/' + tr.dataset.order; });
  document.addEventListener('keydown', function (e) { var tr = e.target.closest && e.target.closest('[data-order]'); if (tr && e.key === 'Enter') location.hash = '#/pedidos/' + tr.dataset.order; });

  var ordF = { q: '', date: '7', from: '', to: '', status: '', pay: '' };
  A.views.pedidos = function (el, id) {
    if (id) return orderDetail(el, id);
    var qp = A.query(); if (qp.get('estado')) { ordF.status = qp.get('estado'); ordF.date = 'all'; history.replaceState(null, '', '#/pedidos'); }
    var bf = A.branchFilter();
    var range = A.dateRange(ordF.date, ordF.from, ordF.to);
    var q = ordF.q.toLowerCase();
    var list = S.db.orders.filter(function (o) {
      if (bf && o.branchId !== bf) return false;
      if (range.from && o.createdAt < range.from) return false;
      if (range.to && o.createdAt > range.to) return false;
      if (ordF.status && o.status !== ordF.status) return false;
      if (ordF.pay && o.payment.status !== ordF.pay) return false;
      if (q && (o.id + ' ' + o.customer.name + ' ' + o.customer.phone + ' ' + o.payment.txId).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var total = list.filter(function (o) { return o.payment.status === 'confirmed' && o.status !== 'cancelled'; }).reduce(function (s, o) { return s + o.total; }, 0);
    el.innerHTML = A.panel('Pedidos', 'receipt',
      '<div class="filters-bar"><input class="input search-in" id="of-q" type="search" placeholder="Buscar por número, cliente, teléfono o transacción" value="' + esc(ordF.q) + '" aria-label="Buscar pedidos">' +
      '<select class="select" id="of-date" aria-label="Fecha"><option value="today">Hoy</option><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option><option value="month">Este mes</option><option value="all">Todo</option><option value="custom">Rango…</option></select>' +
      (ordF.date === 'custom' ? '<input class="input" type="date" id="of-from" value="' + ordF.from + '" aria-label="Desde"><input class="input" type="date" id="of-to" value="' + ordF.to + '" aria-label="Hasta">' : '') +
      '<select class="select" id="of-status" aria-label="Estado"><option value="">Todos los estados</option>' + Object.keys(S.STATUS).map(function (k) { return '<option value="' + k + '"' + (ordF.status === k ? ' selected' : '') + '>' + S.STATUS[k].label + '</option>'; }).join('') + '</select>' +
      '<select class="select" id="of-pay" aria-label="Estado de pago"><option value="">Todos los pagos</option>' + Object.keys(S.PAY).map(function (k) { return '<option value="' + k + '"' + (ordF.pay === k ? ' selected' : '') + '>Pago ' + S.PAY[k].label.toLowerCase() + '</option>'; }).join('') + '</select></div>' +
      '<p class="small muted">' + list.length + ' pedidos · ' + money(total) + ' en ventas pagadas</p>' + ordersTable(list),
      '<button class="btn sm secondary" id="of-csv">' + icon('download', { size: 16 }) + 'CSV</button>');
    ui.$('#of-date').value = ordF.date;
    var re = function () { A.views.pedidos(el); M.paintIcons(); };
    var deb;
    ui.$('#of-q').addEventListener('input', function (e) { clearTimeout(deb); deb = setTimeout(function () { ordF.q = e.target.value; re(); var i = ui.$('#of-q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
    ['date', 'status', 'pay', 'from', 'to'].forEach(function (k) { var s = ui.$('#of-' + k); if (s) s.addEventListener('change', function (e) { ordF[k] = e.target.value; re(); }); });
    ui.$('#of-csv').addEventListener('click', function () {
      A.csv('pedidos-memin', [['Pedido', 'Fecha', 'Cliente', 'Teléfono', 'Correo', 'Sucursal', 'Modalidad', 'Dirección', 'Productos', 'Subtotal', 'Descuentos', 'Delivery', 'Total', 'Estado de pago', 'Estado', 'Transacción', 'Origen']].concat(list.map(function (o) {
        return [o.id, S.util.fmtDateTime(o.createdAt), o.customer.name, o.customer.phone, o.customer.email, A.branchName(o.branchId), o.mode === 'delivery' ? 'Delivery' : 'Recojo', o.address, o.items.map(function (i) { return i.qty + 'x ' + i.name; }).join(' | '), o.subtotal, o.promoDiscount + o.couponDiscount, o.deliveryFee, o.total, S.PAY[o.payment.status].label, S.statusLabel(o.status, o), o.payment.txId, o.source];
      })));
    });
  };

  function orderDetail(el, id) {
    var o = S.order(id);
    if (!o || (A.branchFilter() && o.branchId !== A.branchFilter() && S.currentUser().role !== 'admin')) { el.innerHTML = '<div class="panel">' + ui.empty('receipt', 'Pedido no encontrado', 'Puede que pertenezca a otra sucursal.', '<a class="btn" href="#/pedidos">Volver</a>') + '</div>'; return; }
    var nxt = S.nextStatus(o);
    var canAdvance = nxt && o.payment.status === 'confirmed';
    var notifs = S.db.notifications.filter(function (n) { return n.orderId === o.id; });
    var CH = { wa_staff: 'WhatsApp personal', email_admin: 'Correo admin', email_client: 'Correo cliente', wa_client: 'WhatsApp cliente' };
    el.innerHTML = '<p><a href="#/pedidos" class="small">' + icon('arrow-left', { size: 14, cls: 'inl' }) + ' Volver a pedidos</a></p>' +
      '<div class="order-detail"><div class="stack">' +
      A.panel('Pedido #' + o.id, 'receipt', '<div class="row wrap" style="margin-bottom:12px">' + ui.statusBadge(o.status, o) + ui.payBadge(o.payment.status) + '<span class="badge muted">' + (o.mode === 'delivery' ? 'Delivery' : 'Recojo en tienda') + '</span><span class="badge muted">' + esc(A.branchName(o.branchId)) + '</span></div>' +
        '<div class="items-list">' + o.items.map(function (it) { return '<div class="item-row"><img class="thumb" src="' + esc(it.img) + '" alt=""><div style="flex:1"><b>' + it.qty + ' × ' + esc(it.name) + '</b><div class="opts-txt">' + esc(it.labels.map(function (l) { return l.group + ': ' + l.label + (l.price ? ' (+' + money(l.price) + ')' : ''); }).join(' · ')) + '</div>' + (it.note ? '<div class="opts-txt"><b>Nota:</b> ' + esc(it.note) + '</div>' : '') + '</div><b class="num">' + money(it.total) + '</b></div>'; }).join('') + '</div>' +
        '<dl class="dl" style="margin-top:12px"><dt>Subtotal</dt><dd class="num">' + money(o.subtotal) + '</dd>' + (o.promoDiscount ? '<dt>Promociones</dt><dd class="num">-' + money(o.promoDiscount) + ' (' + esc(o.promoLines.map(function (p) { return p.label; }).join(', ')) + ')</dd>' : '') + (o.couponDiscount ? '<dt>Cupón ' + esc(o.couponCode) + '</dt><dd class="num">-' + money(o.couponDiscount) + '</dd>' : '') + (o.mode === 'delivery' ? '<dt>Delivery</dt><dd class="num">' + money(o.deliveryFee) + '</dd>' : '') + '<dt>Total</dt><dd class="num" style="font-size:1.1rem">' + money(o.total) + '</dd></dl>',
        '<button class="btn sm secondary" data-print>' + icon('printer', { size: 16 }) + 'Imprimir comanda</button>') +
      A.panel('Actualizar estado', 'refresh-cw', (o.payment.status !== 'confirmed' ? '<div class="notice warn" style="margin-bottom:10px">' + icon('triangle-alert') + '<p>El pago no está confirmado. El pedido no se puede preparar hasta que PagosYA confirme el pago.</p></div>' : '') +
        '<div class="row wrap">' + (canAdvance ? '<button class="btn" data-adv="' + nxt + '">' + icon(S.STATUS[nxt].icon, { size: 18 }) + 'Marcar: ' + esc(S.statusLabel(nxt, o)) + '</button>' : '') +
        (o.status !== 'cancelled' && o.status !== 'delivered' ? '<label class="sr-only" for="set-st">Cambiar a</label><select class="select" id="set-st" style="width:auto">' + S.flow(o).filter(function (s) { return s !== 'pending_payment' && s !== o.status; }).map(function (s) { return '<option value="' + s + '">' + esc(S.statusLabel(s, o)) + '</option>'; }).join('') + '</select><button class="btn secondary" data-set' + (o.payment.status !== 'confirmed' ? ' disabled' : '') + '>Aplicar</button><button class="btn ghost" data-cancel>' + icon('circle-x', { size: 16 }) + 'Cancelar pedido</button>' : '<span class="muted small">El pedido está cerrado.</span>') + '</div>' +
        '<p class="tiny muted" style="margin:10px 0 0">Cada cambio se refleja al instante en el seguimiento del cliente, el panel operativo y genera las notificaciones configuradas.</p>') +
      A.panel('Historial de cambios', 'history', '<ul class="hist">' + o.history.slice().reverse().map(function (h) { return '<li><time>' + esc(S.util.fmtDateTime(h.at)) + '</time><span><b>' + esc(S.statusLabel(h.status, o)) + '</b> · ' + esc(h.by) + (h.note ? '<br><span class="tiny muted">' + esc(h.note) + '</span>' : '') + '</span></li>'; }).join('') + '</ul>') +
      '</div><div class="stack">' +
      A.panel('Cliente', 'user', '<dl class="dl"><dt>Nombre</dt><dd>' + esc(o.customer.name) + '</dd><dt>WhatsApp</dt><dd>' + esc(o.customer.phone) + '</dd><dt>Correo</dt><dd>' + esc(o.customer.email || '—') + '</dd><dt>Avisos WhatsApp</dt><dd>' + (o.customer.waConsent ? 'Aceptó' : 'No') + '</dd><dt>Origen</dt><dd>' + esc(o.source) + '</dd></dl>') +
      A.panel('Entrega', o.mode === 'delivery' ? 'bike' : 'store', '<dl class="dl"><dt>Sucursal</dt><dd>' + esc(A.branchName(o.branchId)) + '</dd><dt>Modalidad</dt><dd>' + (o.mode === 'delivery' ? 'Delivery' : 'Recojo en tienda') + '</dd>' + (o.mode === 'delivery' ? '<dt>Dirección</dt><dd>' + esc(o.address) + '</dd><dt>Referencia</dt><dd>' + esc(o.reference || '—') + '</dd>' : '') + '<dt>Tiempo estimado</dt><dd>' + o.eta + ' min</dd><dt>Observaciones</dt><dd>' + esc(o.notes || '—') + '</dd><dt>Seguimiento</dt><dd><a href="seguimiento.html?pedido=' + o.id + '&t=' + o.track + '" target="_blank">Ver como cliente ' + icon('external-link', { size: 12, cls: 'inl' }) + '</a></dd></dl>') +
      A.panel('Pago', 'credit-card', '<dl class="dl"><dt>Método</dt><dd>' + esc(o.payment.method) + '</dd><dt>Transacción</dt><dd>' + esc(o.payment.txId) + '</dd><dt>Estado</dt><dd>' + ui.payBadge(o.payment.status) + '</dd>' + (o.payment.confirmedAt ? '<dt>Confirmado</dt><dd>' + esc(S.util.fmtDateTime(o.payment.confirmedAt)) + ' · webhook ' + esc(o.payment.event || '') + '</dd>' : '') + '<dt>Comisión est.</dt><dd>' + money(o.payment.commission || 0) + '</dd><dt>Intentos</dt><dd>' + (o.payment.attempts.length ? esc(o.payment.attempts.map(function (a) { return S.util.fmtTime(a.at) + ' ' + a.outcome; }).join(' · ')) : '—') + '</dd></dl>') +
      A.panel('Notificaciones de este pedido', 'bell-ring', notifs.length ? '<ul class="hist">' + notifs.map(function (n) { return '<li><time>' + S.util.fmtTime(n.at) + '</time><span><b>' + esc(CH[n.channel]) + '</b> → ' + esc(n.toName) + ' ' + (n.status === 'failed' ? '<span class="badge danger">Falló</span>' : '<span class="badge ok">OK</span>') + '</span></li>'; }).join('') + '</ul>' : '<p class="muted small">Sin notificaciones.</p>', '<a class="btn xs secondary" href="#/notificaciones">Ver todas</a>') +
      '</div></div>';
    el.querySelector('[data-print]').addEventListener('click', function () { M.printComanda(o); });
    var adv = el.querySelector('[data-adv]');
    if (adv) adv.addEventListener('click', function () { var r = S.setStatus(o.id, adv.dataset.adv); if (r.ok) ui.toast('Pedido #' + o.id + ': ' + S.statusLabel(adv.dataset.adv, o)); else ui.toast(r.msg || 'No se pudo cambiar', 'error'); A.render(); });
    var set = el.querySelector('[data-set]');
    if (set) set.addEventListener('click', function () { var v = ui.$('#set-st').value; var r = S.setStatus(o.id, v); ui.toast(r.ok ? 'Estado actualizado' : (r.msg || 'No se pudo cambiar'), r.ok ? 'ok' : 'error'); A.render(); });
    var can = el.querySelector('[data-cancel]');
    if (can) can.addEventListener('click', function () { ui.confirm('Cancelar pedido #' + o.id, 'Se notificará al cliente (si dejó su correo) y a administración. Esta acción no se puede deshacer.', 'Cancelar pedido', true).then(function (ok) { if (ok) { S.setStatus(o.id, 'cancelled', null, 'Cancelado desde el panel'); ui.toast('Pedido cancelado', 'warn'); A.render(); } }); });
  }

  /* ---------- Clientes ---------- */
  var cliQ = '';
  A.views.clientes = function (el) {
    var bf = A.branchFilter();
    var list = S.customerStats().filter(function (c) {
      if (bf && !S.db.orders.some(function (o) { return o.customerId === c.id && o.branchId === bf; })) return false;
      return !cliQ || (c.name + ' ' + c.phone + ' ' + c.email).toLowerCase().indexOf(cliQ.toLowerCase()) >= 0;
    }).sort(function (a, b) { return b.total - a.total; });
    el.innerHTML = A.panel('Clientes', 'users', '<div class="filters-bar"><input class="input search-in" id="cq" type="search" placeholder="Buscar por nombre, teléfono o correo" value="' + esc(cliQ) + '" aria-label="Buscar clientes"></div>' +
      '<div class="table-wrap mobile-cards"><table class="tbl"><thead><tr><th>Cliente</th><th>Teléfono</th><th>Correo</th><th class="r">Pedidos</th><th class="r">Total compras</th><th class="r">Ticket prom.</th><th>Última compra</th></tr></thead><tbody>' +
      list.map(function (c) { return '<tr class="clickable" data-cust="' + c.id + '" tabindex="0"><td data-l="Cliente"><b>' + esc(c.name) + '</b></td><td data-l="Teléfono">' + esc(c.phone) + '</td><td data-l="Correo">' + esc(c.email || '—') + '</td><td data-l="Pedidos" class="r num">' + c.orders + '</td><td data-l="Total" class="r num">' + money(c.total) + '</td><td data-l="Ticket" class="r num">' + money(c.avg) + '</td><td data-l="Última compra">' + (c.last ? esc(S.util.fmtDate(c.last)) : '—') + '</td></tr>'; }).join('') +
      '</tbody></table></div>', '<button class="btn sm secondary" id="c-csv">' + icon('download', { size: 16 }) + 'CSV</button>');
    var deb;
    ui.$('#cq').addEventListener('input', function (e) { clearTimeout(deb); deb = setTimeout(function () { cliQ = e.target.value; A.views.clientes(el); M.paintIcons(); var i = ui.$('#cq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
    ui.$('#c-csv').addEventListener('click', function () { A.csv('clientes-memin', [['Cliente', 'Teléfono', 'Correo', 'Pedidos', 'Total', 'Ticket promedio', 'Última compra']].concat(list.map(function (c) { return [c.name, c.phone, c.email, c.orders, c.total, c.avg, c.last ? S.util.fmtDate(c.last) : '']; }))); });
    el.querySelectorAll('[data-cust]').forEach(function (tr) {
      tr.addEventListener('click', function () {
        var c = list.find(function (x) { return x.id === tr.dataset.cust; });
        var orders = S.db.orders.filter(function (o) { return o.customerId === c.id; });
        ui.modal({ title: c.name, wide: true, body: '<dl class="dl" style="margin-bottom:12px"><dt>Teléfono</dt><dd>' + esc(c.phone) + '</dd><dt>Correo</dt><dd>' + esc(c.email || '—') + '</dd><dt>Pedidos pagados</dt><dd>' + c.orders + ' · ' + money(c.total) + ' · ticket ' + money(c.avg) + '</dd></dl><h3 style="font-size:1rem">Historial</h3>' + ordersTable(orders) });
      });
    });
  };

  /* ---------- Pagos ---------- */
  var payF = { date: '30', status: '' };
  A.views.pagos = function (el) {
    var bf = A.branchFilter();
    var range = A.dateRange(payF.date);
    var pct = S.db.settings.pagosya.commissionPct;
    var list = S.db.orders.filter(function (o) { return (!bf || o.branchId === bf) && (!range.from || o.createdAt >= range.from) && (!payF.status || o.payment.status === payF.status); });
    var conf = list.filter(function (o) { return o.payment.status === 'confirmed'; });
    var gross = conf.reduce(function (s, o) { return s + o.total; }, 0);
    var com = conf.reduce(function (s, o) { return s + (o.payment.commission || 0); }, 0);
    el.innerHTML = '<div class="kpis">' + A.kpi('Pagos confirmados', String(conf.length), 'en el periodo', 'badge-check', true) + A.kpi('Importe cobrado', money(gross), 'vía QR PagosYA', 'banknote') + A.kpi('Comisión estimada', money(com), S.db.settings.pagosya.plan === 'comision' ? pct + '% por pago confirmado' : 'Plan fijo: sin comisión', 'percent') + A.kpi('Neto estimado', money(gross - com), 'antes de impuestos', 'wallet') + '</div>' +
      '<div class="panels">' + A.panel('Historial de pagos', 'credit-card', '<div class="filters-bar"><select class="select" id="pf-date" aria-label="Periodo"><option value="today">Hoy</option><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option><option value="month">Este mes</option><option value="all">Todo</option></select>' +
        '<select class="select" id="pf-status" aria-label="Estado"><option value="">Todos los estados</option>' + Object.keys(S.PAY).map(function (k) { return '<option value="' + k + '"' + (payF.status === k ? ' selected' : '') + '>' + S.PAY[k].label + '</option>'; }).join('') + '</select></div>' +
        '<div class="table-wrap mobile-cards"><table class="tbl"><thead><tr><th>Transacción</th><th>Pedido</th><th>Fecha</th><th>Método</th><th>Estado</th><th class="r">Importe</th><th class="r">Comisión</th><th class="r">Neto</th></tr></thead><tbody>' +
        list.slice(0, 300).map(function (o) { var c = o.payment.status === 'confirmed' ? (o.payment.commission || 0) : 0; return '<tr><td data-l="Transacción" class="tiny">' + esc(o.payment.txId) + '</td><td data-l="Pedido"><a href="#/pedidos/' + o.id + '">#' + esc(o.id) + '</a></td><td data-l="Fecha" class="num">' + esc(S.util.fmtDateTime(o.payment.confirmedAt || o.createdAt)) + '</td><td data-l="Método">QR PagosYA</td><td data-l="Estado">' + ui.payBadge(o.payment.status) + '</td><td data-l="Importe" class="r num">' + money(o.total) + '</td><td data-l="Comisión" class="r num">' + money(c) + '</td><td data-l="Neto" class="r num">' + money(o.payment.status === 'confirmed' ? o.total - c : 0) + '</td></tr>'; }).join('') +
        '</tbody></table></div><p class="tiny muted" style="margin:10px 0 0">Comisión calculada según el plan configurado en Configuración → PagosYA. Las condiciones reales dependen del contrato con PagosYA.</p>',
        '<button class="btn sm secondary" id="p-csv">' + icon('download', { size: 16 }) + 'Exportar CSV</button>') + '</div>';
    ui.$('#pf-date').value = payF.date;
    ui.$('#pf-date').addEventListener('change', function (e) { payF.date = e.target.value; A.render(); });
    ui.$('#pf-status').addEventListener('change', function (e) { payF.status = e.target.value; A.render(); });
    ui.$('#p-csv').addEventListener('click', function () {
      A.csv('pagos-memin', [['Transacción', 'Pedido', 'Fecha', 'Método', 'Estado', 'Importe', 'Comisión estimada', 'Neto estimado']].concat(list.map(function (o) { var c = o.payment.status === 'confirmed' ? (o.payment.commission || 0) : 0; return [o.payment.txId, o.id, S.util.fmtDateTime(o.payment.confirmedAt || o.createdAt), 'QR PagosYA', S.PAY[o.payment.status].label, o.total, c, o.payment.status === 'confirmed' ? o.total - c : 0]; })));
    });
  };

  /* ---------- Reportes ---------- */
  var repF = { date: '30', from: '', to: '' };
  A.views.reportes = function (el) {
    var bf = A.branchFilter();
    var range = A.dateRange(repF.date, repF.from, repF.to);
    var filter = Object.assign({ branchId: bf }, range);
    var orders = S.paidOrders(filter);
    var st = S.stats(Object.assign({ days: 30 }, filter));
    var byDate = {};
    orders.forEach(function (o) { var k = o.createdAt.slice(0, 10); var d = byDate[k] || (byDate[k] = { n: 0, t: 0 }); d.n++; d.t += o.total; });
    var dates = Object.keys(byDate).sort().reverse();
    var allOrders = S.db.orders.filter(function (o) { return (!bf || o.branchId === bf) && (!range.from || o.createdAt >= range.from) && (!range.to || o.createdAt <= range.to); });
    var byStatus = {}; allOrders.forEach(function (o) { byStatus[o.status] = (byStatus[o.status] || 0) + 1; });
    var payStat = {}; allOrders.forEach(function (o) { var k = o.payment.status; var p = payStat[k] || (payStat[k] = { n: 0, t: 0 }); p.n++; p.t += o.total; });
    var mode = { pickup: { n: 0, t: 0 }, delivery: { n: 0, t: 0 } }; orders.forEach(function (o) { mode[o.mode].n++; mode[o.mode].t += o.total; });
    var tbl = function (head, rows) { return '<div class="table-wrap"><table class="tbl"><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="r"' : '') + '>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + (rows.length ? rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="r num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + head.length + '" class="muted">Sin datos en el periodo</td></tr>') + '</tbody></table></div>'; };
    var reports = {
      fecha: { t: 'Ventas por fecha', h: ['Fecha', 'Pedidos', 'Ventas', 'Ticket promedio'], r: dates.map(function (d) { return [S.util.fmtDate(d + 'T12:00:00'), byDate[d].n, byDate[d].t, byDate[d].t / byDate[d].n]; }) },
      sucursal: { t: 'Ventas por sucursal', h: ['Sucursal', 'Pedidos', 'Ventas'], r: S.db.branches.map(function (b) { var l = orders.filter(function (o) { return o.branchId === b.id; }); return [b.name, l.length, l.reduce(function (s, o) { return s + o.total; }, 0)]; }).filter(function (r) { return !bf || r[0] === A.branchName(bf); }) },
      producto: { t: 'Ventas por producto', h: ['Producto', 'Unidades', 'Ventas'], r: st.topProducts.map(function (p) { return [p.name, p.qty, p.total]; }) },
      categoria: { t: 'Ventas por categoría', h: ['Categoría', 'Ventas'], r: Object.keys(st.byCategory).map(function (k) { return [(S.category(k) || { name: k }).name, st.byCategory[k]]; }).sort(function (a, b) { return b[1] - a[1]; }) },
      estado: { t: 'Pedidos por estado', h: ['Estado', 'Pedidos'], r: Object.keys(byStatus).map(function (k) { return [S.STATUS[k].label, byStatus[k]]; }) },
      modalidad: { t: 'Modalidades de entrega', h: ['Modalidad', 'Pedidos', 'Ventas'], r: [['Recojo en tienda', mode.pickup.n, mode.pickup.t], ['Delivery', mode.delivery.n, mode.delivery.t]] },
      pagos: { t: 'Resumen de pagos', h: ['Estado del pago', 'Cantidad', 'Importe'], r: Object.keys(payStat).map(function (k) { return [S.PAY[k].label, payStat[k].n, payStat[k].t]; }) }
    };
    var fmtRow = function (key, r) { return r.map(function (c, i) { if (typeof c !== 'number') return esc(c); var money_ = (key === 'fecha' && i >= 2) || ((key === 'sucursal' || key === 'producto' || key === 'modalidad' || key === 'pagos') && i === 2) || (key === 'categoria' && i === 1); return money_ ? money(c) : String(c); }); };
    el.innerHTML = '<div class="panel"><div class="filters-bar" style="margin:0"><select class="select" id="rf-date" aria-label="Periodo"><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option><option value="month">Este mes</option><option value="all">Todo</option><option value="custom">Rango personalizado</option></select>' +
      (repF.date === 'custom' ? '<input class="input" type="date" id="rf-from" value="' + repF.from + '" aria-label="Desde"><input class="input" type="date" id="rf-to" value="' + repF.to + '" aria-label="Hasta">' : '') +
      '<button class="btn sm" id="r-all">' + icon('download', { size: 16 }) + 'Exportar todo (CSV)</button></div></div>' +
      '<div class="kpis" style="margin-top:14px">' + A.kpi('Ventas del periodo', money(st.salesRange), st.ordersRange + ' pedidos pagados', 'banknote', true) + A.kpi('Ticket promedio', money(st.avgTicket), 'del periodo', 'receipt') + A.kpi('Clientes únicos', String(st.customers), 'con compra', 'users') + A.kpi('Comisión estimada', money(st.commission), 'PagosYA', 'percent') + '</div>' +
      '<div class="panels half">' + Object.keys(reports).map(function (k) { var R = reports[k]; return A.panel(R.t, 'chart-column', tbl(R.h, R.r.map(function (r) { return fmtRow(k, r); }).slice(0, 40)), '<button class="btn xs secondary" data-rcsv="' + k + '">' + icon('download', { size: 14 }) + 'CSV</button>'); }).join('') + '</div>';
    ui.$('#rf-date').value = repF.date;
    ui.$('#rf-date').addEventListener('change', function (e) { repF.date = e.target.value; A.render(); });
    ['from', 'to'].forEach(function (k) { var i = ui.$('#rf-' + k); if (i) i.addEventListener('change', function (e) { repF[k] = e.target.value; A.render(); }); });
    el.querySelectorAll('[data-rcsv]').forEach(function (b) { b.addEventListener('click', function () { var R = reports[b.dataset.rcsv]; A.csv('reporte-' + b.dataset.rcsv, [R.h].concat(R.r)); }); });
    ui.$('#r-all').addEventListener('click', function () { var rows = []; Object.keys(reports).forEach(function (k) { rows.push([reports[k].t]); rows.push(reports[k].h); reports[k].r.forEach(function (r) { rows.push(r); }); rows.push([]); }); A.csv('reportes-memin', rows); });
  };
})(window);
