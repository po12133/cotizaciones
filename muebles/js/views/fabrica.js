/* Fábrica y materiales: materiales (18), inventario (19), compras (20), despiece (21), cortes y retazos (22),
   órdenes (23), tablero de fábrica (24), etiquetas QR y ficha de pieza (25). */
(function () {
  'use strict';
  var MP = window.MP, P = MP.P, U = MP.ui, esc = U.esc, ico = U.ico, $ = P.$, $$ = P.$$;
  var money = function (v) { return U.money(v); };
  var CATS = ['Melamina', 'MDF', 'Tapacanto', 'Herraje', 'Tornillería', 'Accesorio'];
  var PIECE_STATES = ['Pendiente', 'Cortada', 'Canteada', 'Perforada', 'Armada', 'Instalada'];
  var PALETTE = ['#C08A4A', '#4B6A8F', '#7C93AE', '#2E7D4F', '#B9824A', '#8E5B3A', '#5E7C6B', '#A0522D', '#6B5B95', '#88A0A8'];
  // Los roles que ven etiquetas pueden abrir la ficha de pieza escaneada.
  P.ROLES.forEach(function (r) { if (Array.isArray(r.views) && r.views.indexOf('etiquetas') >= 0) r.views.push('pieza'); });

  var total = function (m) { return Object.keys(m.stock).reduce(function (s, k) { return s + m.stock[k]; }, 0); };
  P.stockTotal = total;
  function locOpts() { return P.db.locations.map(function (l) { return [l.id, l.name]; }); }
  function matOpts(filter) { return P.db.materials.filter(function (m) { return !filter || filter(m); }).map(function (m) { return [m.id, m.code + ' · ' + m.name]; }); }

  // ── Materiales (18) ──
  P.view('materiales', { title: 'Materiales', icon: 'layers', module: 18, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 18 · Fábrica', title: 'Catálogo de materiales', sub: 'Melaminas, MDF, tapacantos, herrajes y accesorios con medidas, costo, proveedor y stock mínimo.' });
    var fields = [{ k: 'code', label: 'Código', required: true }, { k: 'name', label: 'Nombre', required: true }, { k: 'category', label: 'Categoría', type: 'select', options: CATS }, { k: 'finish', label: 'Color / acabado', type: 'select', options: ['nogal', 'roble', 'cerezo', 'blanco', 'grafito', 'arena', 'azul', 'metal', 'negro', 'led'] }, { k: 'T', label: 'Espesor (mm)', type: 'number', min: 0, step: 'any' }, { k: 'L', label: 'Largo (mm)', type: 'number', min: 0 }, { k: 'W', label: 'Ancho (mm)', type: 'number', min: 0 }, { k: 'unit', label: 'Unidad', required: true }, { k: 'cost', label: 'Costo (Bs)', type: 'number', min: 0, step: 'any', required: true }, { k: 'supplierId', label: 'Proveedor', type: 'select', options: P.db.suppliers.map(function (s) { return [s.id, s.name]; }) }, { k: 'min', label: 'Stock mínimo', type: 'number', min: 0 }, { k: 'sheet', label: 'Ficha técnica', type: 'textarea', full: true }];
    P.crud({ el: body, search: ['code', 'name'], filters: [{ k: 'category', label: 'Categoría', options: CATS }],
      rows: function () { return P.db.materials; },
      columns: [{ label: 'Material', html: function (m) { var tex = ['nogal', 'roble', 'cerezo', 'blanco', 'grafito', 'arena', 'azul'].indexOf(m.finish) >= 0; return '<span class="row" style="gap:8px;flex-wrap:nowrap">' + (tex ? '<img src="assets/textures/' + m.finish + '.png" alt="" width="32" height="32" style="border-radius:4px;border:1px solid var(--line)">' : '<span class="avatar">' + ico('package', 14) + '</span>') + '<span><b>' + esc(m.name) + '</b><div class="small muted"><code>' + esc(m.code) + '</code></div></span></span>'; } },
        { label: 'Categoría', k: 'category' }, { label: 'Medidas', html: function (m) { return m.L ? m.L + ' × ' + m.W + ' × ' + m.T + ' mm' : (m.T ? m.T + ' mm' : '—'); } }, { label: 'Costo', num: true, html: function (m) { return money(m.cost) + '<div class="small muted">por ' + esc(m.unit) + '</div>'; } }, { label: 'Proveedor', html: function (m) { return esc(P.supplier(m.supplierId).name); } },
        { label: 'Stock', num: true, html: function (m) { var t = total(m); return '<b class="' + (t < m.min ? 'bad' : '') + '">' + t + '</b><div class="small muted">mín. ' + m.min + '</div>'; } }],
      rowActions: function () { return '<button class="btn icon sm ghost" data-act="sheet" aria-label="Ficha técnica">' + ico('file-text', 15) + '</button> '; },
      onAction: function (a, m) { if (a === 'sheet') U.modal({ title: m.name, body: '<dl class="kv"><dt>Código</dt><dd>' + esc(m.code) + '</dd><dt>Categoría</dt><dd>' + esc(m.category) + '</dd><dt>Medidas</dt><dd>' + (m.L ? m.L + ' × ' + m.W + ' mm' : '—') + '</dd><dt>Espesor</dt><dd>' + (m.T || '—') + ' mm</dd><dt>Ficha</dt><dd>' + esc(m.sheet || '—') + '</dd><dt>Historial de precios</dt><dd>' + (P.db.priceHistory.filter(function (h) { return h.materialId === m.id; }).map(function (h) { return U.fmtDate(h.date) + ': ' + money(h.cost); }).join('<br>') || '—') + '</dd></dl>', buttons: [{ label: 'Cerrar', cls: 'primary' }] }); },
      fields: fields, onCreate: function (v) { v.id = U.uid('m'); v.stock = { 'alm-mat': 0, fabrica: 0, oficina: 0 }; v.reserved = 0; P.db.materials.push(v); P.log('Creó el material ' + v.code + '.'); },
      onUpdate: function (m, v) { if (Number(v.cost) !== Number(m.cost)) P.db.priceHistory.push({ materialId: m.id, date: U.today(), cost: Number(v.cost) }); Object.assign(m, v); },
      onDelete: function (m) { P.db.materials = P.db.materials.filter(function (x) { return x !== m; }); }, label: function (m) { return m.name; }, addLabel: 'Nuevo material' });
  } });

  // ── Inventario (19) ──
  P.view('inventario', { title: 'Inventario', icon: 'warehouse', module: 19, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 19 · Fábrica', title: 'Inventario por ubicación', sub: 'Entradas, salidas, reservas por proyecto y transferencias entre oficina, fábrica y almacenes. Alertas de stock mínimo.',
      actions: ['Entrada', 'Salida', 'Reserva', 'Transferencia'].map(function (t) { return '<button class="btn' + (t === 'Entrada' ? ' primary' : '') + '" data-mv="' + t + '">' + ico({ Entrada: 'package-plus', Salida: 'package-minus', Reserva: 'bookmark', Transferencia: 'arrow-left-right' }[t], 16) + t + '</button>'; }).join('') });
    var locs = P.db.locations.filter(function (l) { return l.id !== 'alm-ret'; });
    function draw() {
      var low = P.db.materials.filter(function (m) { return total(m) < m.min; });
      body.innerHTML = (low.length ? '<div class="notice warn" style="margin-bottom:12px">' + ico('triangle-alert') + '<span><b>Stock bajo el mínimo:</b> ' + low.map(function (m) { return esc(m.name) + ' (' + total(m) + ' / ' + m.min + ')'; }).join(', ') + '.' + (P.has(20) ? ' <a href="#/app/compras">Generar solicitud de compra</a>' : '') + '</span></div>' : '') +
        '<div class="table-wrap"><table class="tbl"><thead><tr><th>Material</th>' + locs.map(function (l) { return '<th class="num">' + esc(l.name) + '</th>'; }).join('') + '<th class="num">Total</th><th class="num">Reservado</th><th class="num">Disponible</th><th class="num">Mínimo</th></tr></thead><tbody>' +
        P.db.materials.map(function (m) { var t = total(m); return '<tr><td><b>' + esc(m.name) + '</b><div class="small muted">' + esc(m.unit) + '</div></td>' + locs.map(function (l) { return '<td class="num">' + (m.stock[l.id] || 0) + '</td>'; }).join('') + '<td class="num"><b>' + t + '</b></td><td class="num">' + m.reserved + '</td><td class="num">' + (t - m.reserved) + '</td><td class="num">' + (t < m.min ? '<span class="badge bad">' + m.min + '</span>' : m.min) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<h3 style="margin:20px 0 8px">Movimientos</h3><div data-mvs></div>';
      P.crud({ el: $('[data-mvs]', body), search: [function (r) { return P.material(r.materialId).name; }, 'note'], filters: [{ k: 'type', label: 'Tipo', options: ['Entrada', 'Salida', 'Reserva', 'Liberación', 'Transferencia'] }, { k: 'projectId', label: 'Proyecto', options: P.projectOptions() }],
        rows: function () { return P.db.movements.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }); },
        columns: [{ label: 'Fecha', html: function (r) { return U.fmtDateTime(r.date); } }, { label: 'Tipo', html: function (r) { return '<span class="badge outline">' + esc(r.type) + '</span>'; } }, { label: 'Material', html: function (r) { return esc(P.material(r.materialId).name); } }, { label: 'Cant.', num: true, k: 'qty' }, { label: 'Origen → destino', html: function (r) { return esc(r.from ? P.location(r.from).name : '—') + ' → ' + esc(r.to ? P.location(r.to).name : '—'); } }, { label: 'Proyecto', html: function (r) { var p = r.projectId && P.project(r.projectId); return esc(p ? p.code : '—'); } }, { label: 'Usuario', html: function (r) { return esc(P.userName(r.user)); } }, { label: 'Nota', k: 'note' }] });
    }
    $('.pad', el).addEventListener('click', async function (e) {
      var b = e.target.closest('[data-mv]'); if (!b) return;
      var t = b.dataset.mv;
      var fields = [{ k: 'materialId', label: 'Material', type: 'select', options: matOpts() }, { k: 'qty', label: 'Cantidad', type: 'number', min: 1, required: true, def: 1 }];
      if (t === 'Entrada') fields.push({ k: 'to', label: 'Ubicación de destino', type: 'select', options: locOpts(), def: 'alm-mat' });
      if (t === 'Salida') fields.push({ k: 'from', label: 'Desde', type: 'select', options: locOpts(), def: 'alm-mat' }, { k: 'projectId', label: 'Proyecto', type: 'select', options: P.projectOptions(true) });
      if (t === 'Reserva') fields.push({ k: 'projectId', label: 'Proyecto', type: 'select', options: P.projectOptions(), required: true }, { k: 'release', label: 'Liberar reserva (en lugar de reservar)', type: 'checkbox' });
      if (t === 'Transferencia') fields.push({ k: 'from', label: 'Desde', type: 'select', options: locOpts(), def: 'alm-mat' }, { k: 'to', label: 'Hacia', type: 'select', options: locOpts(), def: 'fabrica' });
      fields.push({ k: 'note', label: 'Nota', full: true });
      var v = await U.formModal({ title: 'Registrar ' + t.toLowerCase(), fields: fields, validate: function (v) {
        var m = P.material(v.materialId);
        if ((t === 'Salida' || t === 'Transferencia') && (m.stock[v.from] || 0) < v.qty) return 'Stock insuficiente en ' + P.location(v.from).name + ' (' + (m.stock[v.from] || 0) + ').';
        if (t === 'Transferencia' && v.from === v.to) return 'Origen y destino deben ser distintos.';
        if (t === 'Reserva' && !v.release && total(m) - m.reserved < v.qty) return 'No hay disponible suficiente para reservar (' + (total(m) - m.reserved) + ').';
        if (t === 'Reserva' && v.release && m.reserved < v.qty) return 'Solo hay ' + m.reserved + ' reservado(s).';
        return null; } });
      if (!v) return;
      var m = P.material(v.materialId), type = t === 'Reserva' && v.release ? 'Liberación' : t;
      if (t === 'Entrada') m.stock[v.to] = (m.stock[v.to] || 0) + v.qty;
      if (t === 'Salida') { m.stock[v.from] -= v.qty; if (v.projectId && m.reserved) m.reserved = Math.max(0, m.reserved - v.qty); }
      if (t === 'Reserva') m.reserved += v.release ? -v.qty : v.qty;
      if (t === 'Transferencia') { m.stock[v.from] -= v.qty; m.stock[v.to] = (m.stock[v.to] || 0) + v.qty; }
      P.db.movements.push({ id: U.uid('mv'), date: new Date().toISOString(), type: type, materialId: m.id, qty: v.qty, from: v.from || (t === 'Reserva' ? 'alm-mat' : ''), to: v.to || '', projectId: v.projectId || '', user: P.currentUser().id, note: v.note || '' });
      if (total(m) < m.min) P.notify('Stock bajo: ' + m.name + ' (' + total(m) + ' de mínimo ' + m.min + ').', 'app/inventario');
      P.log('Registró ' + type.toLowerCase() + ' de ' + v.qty + ' ' + m.unit + ' de ' + m.name + '.');
      P.save(); draw(); U.toast(type + ' registrada.', 'ok');
    });
    draw();
  } });

  // ── Compras y proveedores (20) ──
  P.view('compras', { title: 'Compras', icon: 'shopping-cart', module: 20, render: function (el, parts, q) {
    var tab = q.tab || 'ordenes';
    var body = P.page(el, { kicker: 'Módulo 20 · Fábrica', title: 'Compras y proveedores', sub: 'Solicitudes, órdenes de compra, recepción de materiales e historial de precios.', actions: '<nav class="tabs" aria-label="Secciones">' + [['ordenes', 'Órdenes'], ['proveedores', 'Proveedores'], ['precios', 'Precios']].map(function (t) { return '<a href="#/app/compras?tab=' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join('') + '</nav>' });
    var sum = function (o) { return o.items.reduce(function (s, i) { return s + i.qty * i.cost; }, 0); };
    if (tab === 'proveedores') {
      P.crud({ el: body, search: ['name', 'contact', 'category'], rows: function () { return P.db.suppliers; },
        columns: [{ label: 'Proveedor', html: function (s) { return '<b>' + esc(s.name) + '</b><div class="small muted">' + esc(s.category) + '</div>'; } }, { label: 'Contacto', html: function (s) { return esc(s.contact) + '<div class="small muted">' + esc(s.phone) + ' · ' + esc(s.email) + '</div>'; } }, { label: 'Entrega', html: function (s) { return s.leadDays + ' días'; } }, { label: 'Compras', num: true, html: function (s) { return money(P.db.purchases.filter(function (o) { return o.supplierId === s.id; }).reduce(function (a, o) { return a + sum(o); }, 0)); } }],
        fields: [{ k: 'name', label: 'Nombre', required: true }, { k: 'category', label: 'Rubro' }, { k: 'contact', label: 'Contacto' }, { k: 'phone', label: 'Teléfono' }, { k: 'email', label: 'Correo', type: 'email' }, { k: 'leadDays', label: 'Plazo de entrega (días)', type: 'number', min: 0 }],
        onCreate: function (v) { v.id = U.uid('s'); P.db.suppliers.push(v); }, onUpdate: function (s, v) { Object.assign(s, v); }, onDelete: function (s) { P.db.suppliers = P.db.suppliers.filter(function (x) { return x !== s; }); }, addLabel: 'Nuevo proveedor' });
      return;
    }
    if (tab === 'precios') {
      body.innerHTML = '<div class="grid g2"><div class="card"><h3>Evolución del costo</h3><div class="chart-box"><canvas id="ch-price"></canvas></div></div><div class="card"><h3>Comparación por categoría</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>Material</th><th>Proveedor</th><th class="num">Costo actual</th><th class="num">Variación</th></tr></thead><tbody>' +
        P.db.materials.map(function (m) { var h = P.db.priceHistory.filter(function (x) { return x.materialId === m.id; }); var first = h.length ? h[0].cost : m.cost, d = (m.cost - first) / first; return '<tr><td>' + esc(m.name) + '</td><td>' + esc(P.supplier(m.supplierId).name) + '</td><td class="num">' + money(m.cost) + '</td><td class="num">' + (d ? (d > 0 ? '+' : '') + (d * 100).toFixed(1) + ' %' : '—') + '</td></tr>'; }).join('') + '</tbody></table></div></div></div>';
      var ids = Object.keys(P.db.priceHistory.reduce(function (a, h) { a[h.materialId] = 1; return a; }, {}));
      P.chart($('#ch-price'), { type: 'line', data: { datasets: ids.map(function (id, i) { return { label: P.material(id).name, data: P.db.priceHistory.filter(function (h) { return h.materialId === id; }).map(function (h) { return { x: U.fmtDate(h.date), y: h.cost }; }), borderColor: PALETTE[i], backgroundColor: PALETTE[i], tension: .2 }; }) }, options: { maintainAspectRatio: false, parsing: { xAxisKey: 'x', yAxisKey: 'y' }, scales: { x: { type: 'category', labels: P.db.priceHistory.map(function (h) { return U.fmtDate(h.date); }).filter(function (x, i, a) { return a.indexOf(x) === i; }) } } } });
      return;
    }
    P.crud({ el: body, search: ['code', function (o) { return P.supplier(o.supplierId).name; }], filters: [{ k: 'status', label: 'Estado', options: ['Solicitud', 'Pendiente de recepción', 'Recibida'] }],
      rows: function () { return P.db.purchases.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }); },
      columns: [{ label: 'Código', html: function (o) { return '<b>' + esc(o.code) + '</b><div class="small muted">' + U.fmtDate(o.date) + '</div>'; } }, { label: 'Proveedor', html: function (o) { return esc(P.supplier(o.supplierId).name); } }, { label: 'Ítems', html: function (o) { return o.items.map(function (i) { return i.qty + ' × ' + esc(P.material(i.materialId).name); }).join('<br>'); } }, { label: 'Proyecto', html: function (o) { var p = o.projectId && P.project(o.projectId); return esc(p ? p.code : '—'); } }, { label: 'Llegada', html: function (o) { return o.expected ? U.fmtDate(o.expected) : '—'; } }, { label: 'Total', num: true, html: function (o) { return money(sum(o)); } }, { label: 'Estado', html: function (o) { return P.statusBadge(o.status); } }],
      rowActions: function (o) { return o.status === 'Solicitud' ? '<button class="btn sm" data-act="order">Emitir orden</button> ' : o.status === 'Pendiente de recepción' ? '<button class="btn sm primary" data-act="receive">Recibir</button> ' : ''; },
      onAction: function (a, o) {
        if (a === 'order') { o.status = 'Pendiente de recepción'; o.code = o.code.replace(/^SC/, 'OC'); o.expected = U.addDays(U.today(), P.supplier(o.supplierId).leadDays || 3); P.log('Emitió la orden de compra ' + o.code + '.'); U.toast('Orden ' + o.code + ' emitida (simulación, no se envía al proveedor).', 'ok'); }
        if (a === 'receive') {
          o.status = 'Recibida'; o.received = U.today();
          o.items.forEach(function (i) { var m = P.material(i.materialId); m.stock['alm-mat'] = (m.stock['alm-mat'] || 0) + i.qty; if (Number(i.cost) !== Number(m.cost)) { m.cost = Number(i.cost); P.db.priceHistory.push({ materialId: m.id, date: U.today(), cost: m.cost }); } P.db.movements.push({ id: U.uid('mv'), date: new Date().toISOString(), type: 'Entrada', materialId: m.id, qty: i.qty, from: '', to: 'alm-mat', projectId: o.projectId || '', user: P.currentUser().id, note: 'Recepción ' + o.code }); });
          P.log('Recibió la orden ' + o.code + ' en almacén.'); U.toast('Mercadería ingresada al almacén de materiales.', 'ok');
        }
      },
      toolsExtra: '<button class="btn primary" data-newpo>' + ico('plus', 16) + 'Nueva solicitud</button><button class="btn" data-lowpo>' + ico('package-minus', 16) + 'Solicitar faltantes</button>',
      onDelete: function (o) { P.db.purchases = P.db.purchases.filter(function (x) { return x !== o; }); }, label: function (o) { return o.code; } });
    function nextCode(prefix) { return prefix + '-' + String(P.db.purchases.reduce(function (m, o) { return Math.max(m, Number(o.code.replace(/\D/g, '')) || 0); }, 0) + 1).padStart(4, '0'); }
    $('[data-newpo]', body).onclick = async function () {
      var v = await U.formModal({ title: 'Nueva solicitud de compra', fields: [{ k: 'supplierId', label: 'Proveedor', type: 'select', options: P.db.suppliers.map(function (s) { return [s.id, s.name]; }) }, { k: 'materialId', label: 'Material', type: 'select', options: matOpts() }, { k: 'qty', label: 'Cantidad', type: 'number', min: 1, required: true }, { k: 'cost', label: 'Costo unitario (Bs)', type: 'number', min: 0, step: 'any', hint: 'Vacío = costo actual' }, { k: 'projectId', label: 'Proyecto', type: 'select', options: P.projectOptions(true) }] });
      if (!v) return;
      P.db.purchases.push({ id: U.uid('oc'), code: nextCode('SC'), supplierId: v.supplierId, status: 'Solicitud', date: U.today(), expected: null, projectId: v.projectId || null, items: [{ materialId: v.materialId, qty: v.qty, cost: v.cost === '' ? P.material(v.materialId).cost : v.cost }] });
      P.save(); P.render(); U.toast('Solicitud creada.', 'ok');
    };
    $('[data-lowpo]', body).onclick = function () {
      var low = P.db.materials.filter(function (m) { return total(m) < m.min; });
      if (!low.length) return U.toast('No hay materiales bajo el mínimo.', 'ok');
      var by = {};
      low.forEach(function (m) { (by[m.supplierId] = by[m.supplierId] || []).push({ materialId: m.id, qty: m.min * 2 - total(m), cost: m.cost }); });
      Object.keys(by).forEach(function (s) { P.db.purchases.push({ id: U.uid('oc'), code: nextCode('SC'), supplierId: s, status: 'Solicitud', date: U.today(), expected: null, projectId: null, items: by[s] }); });
      P.save(); P.render(); U.toast(Object.keys(by).length + ' solicitud(es) generada(s) por stock bajo.', 'ok');
    };
  } });

  // ── Despiece (21) ──
  var CSV_HEAD = ['proyecto', 'ambiente', 'mueble', 'pieza', 'largo', 'ancho', 'espesor', 'cantidad', 'material', 'veta', 'cantos', 'rotar'];
  P.view('despiece', { title: 'Despiece', icon: 'list-tree', module: 21, render: function (el, parts, q) {
    var body = P.page(el, { kicker: 'Módulo 21 · Fábrica', title: 'Despiece de muebles', sub: 'Piezas por proyecto, ambiente y mueble. Importación CSV compatible con el formato de plantilla (exportaciones de OpenCutList u otros: se validan antes de importar).',
      actions: '<button class="btn" data-tpl>' + ico('file-down', 16) + 'Plantilla CSV</button><button class="btn" data-imp>' + ico('file-up', 16) + 'Importar CSV</button><button class="btn" data-exp>' + ico('download', 16) + 'Exportar</button>' });
    var fields = [{ k: 'projectId', label: 'Proyecto', type: 'select', options: P.projectOptions() }, { k: 'room', label: 'Ambiente' }, { k: 'furniture', label: 'Mueble', required: true }, { k: 'name', label: 'Pieza', required: true }, { k: 'L', label: 'Largo (mm)', type: 'number', min: 1, required: true }, { k: 'W', label: 'Ancho (mm)', type: 'number', min: 1, required: true }, { k: 'T', label: 'Espesor (mm)', type: 'number', min: 1, def: 18 }, { k: 'qty', label: 'Cantidad', type: 'number', min: 1, def: 1, required: true }, { k: 'materialId', label: 'Material', type: 'select', options: matOpts(function (m) { return m.L; }) }, { k: 'edges', label: 'Cantos (L1 L2 A1 A2)' }, { k: 'grain', label: 'Respeta veta', type: 'checkbox' }, { k: 'rotate', label: 'Permite rotar', type: 'checkbox', def: true }, { k: 'status', label: 'Estado', type: 'select', options: PIECE_STATES }];
    var c = P.crud({ el: body, search: ['code', 'name', 'furniture', 'room'], filters: [{ k: 'projectId', label: 'Proyecto', options: P.projectOptions() }, { k: 'materialId', label: 'Material', options: matOpts(function (m) { return m.L; }) }, { k: 'status', label: 'Estado', options: PIECE_STATES }],
      rows: function () { return P.db.pieces.filter(function (x) { return !q.proyecto || x.projectId === q.proyecto; }); },
      columns: [{ label: 'Código', html: function (x) { return '<code>' + esc(x.code) + '</code>'; } }, { label: 'Pieza', html: function (x) { return '<b>' + esc(x.name) + '</b><div class="small muted">' + esc(x.furniture) + ' · ' + esc(x.room) + '</div>'; } }, { label: 'L × A × E', html: function (x) { return x.L + ' × ' + x.W + ' × ' + x.T; } }, { label: 'Cant.', num: true, k: 'qty' }, { label: 'Material', html: function (x) { return esc(P.material(x.materialId).name); } }, { label: 'Veta / rotar', html: function (x) { return (x.grain ? 'Veta' : '—') + ' · ' + (x.rotate && !x.grain ? 'Rota' : 'Fija'); } }, { label: 'Cantos', k: 'edges' }, { label: 'Estado', html: function (x) { return P.statusBadge(x.status); } }],
      fields: fields, newDefaults: function () { return { projectId: q.proyecto || 'p1', materialId: 'm1', T: 18, qty: 1, rotate: true, status: 'Pendiente' }; },
      onCreate: function (v) { v.id = U.uid('pz'); v.code = nextPiece(); P.db.pieces.push(v); }, onUpdate: function (x, v) { Object.assign(x, v); }, onDelete: function (x) { P.db.pieces = P.db.pieces.filter(function (y) { return y !== x; }); }, label: function (x) { return x.code + ' ' + x.name; }, addLabel: 'Nueva pieza' });
    function nextPiece() { return 'PZ-' + String(P.db.pieces.reduce(function (m, x) { return Math.max(m, Number(x.code.replace(/\D/g, '')) || 0); }, 0) + 1).padStart(4, '0'); }
    $('[data-tpl]', el).onclick = function () { U.download('plantilla-despiece.csv', '﻿' + U.toCSV([CSV_HEAD, ['P-2026-031', 'Gerencia', 'Escritorio ejecutivo', 'Tablero superior', 1800, 800, 18, 1, 'MEL-NOG-18', 'si', 'L1 L2 A1 A2', 'no'], ['P-2026-031', 'Gerencia', 'Escritorio ejecutivo', 'Lateral', 714, 760, 18, 2, 'MEL-NOG-18', 'si', 'L1', 'no']]), 'text/csv'); };
    $('[data-exp]', el).onclick = function () { U.download('despiece.csv', '﻿' + U.toCSV([CSV_HEAD].concat(P.db.pieces.map(function (x) { var p = P.project(x.projectId); return [p ? p.code : '', x.room, x.furniture, x.name, x.L, x.W, x.T, x.qty, P.material(x.materialId).code, x.grain ? 'si' : 'no', x.edges, x.rotate ? 'si' : 'no']; }))), 'text/csv'); };
    $('[data-imp]', el).onclick = async function () {
      var f = await U.pickFile('.csv,text/csv'); if (!f) return;
      var text; try { text = await U.readText(f, 2e6); } catch (e) { return U.toast(e.message, 'bad'); }
      var rows = U.parseCSV(text.replace(/^﻿/, '')); if (rows.length < 2) return U.toast('El CSV no tiene filas.', 'warn');
      var head = rows[0].map(function (h) { return h.trim().toLowerCase(); }), idx = {}, errs = [], ok = [];
      CSV_HEAD.forEach(function (h) { idx[h] = head.indexOf(h); });
      var miss = ['pieza', 'largo', 'ancho', 'cantidad'].filter(function (h) { return idx[h] < 0; });
      if (miss.length) return U.toast('Faltan columnas obligatorias: ' + miss.join(', '), 'bad');
      var g = function (r, k) { return idx[k] >= 0 ? String(r[idx[k]] || '').trim() : ''; };
      rows.slice(1).forEach(function (r, i) {
        if (!r.join('').trim()) return;
        var L = Number(g(r, 'largo').replace(',', '.')), W = Number(g(r, 'ancho').replace(',', '.')), Q = Number(g(r, 'cantidad'));
        var proj = P.db.projects.filter(function (p) { return p.code === g(r, 'proyecto'); })[0], mat = P.db.materials.filter(function (m) { return m.code === g(r, 'material'); })[0];
        var e = [];
        if (!g(r, 'pieza')) e.push('sin nombre'); if (!(L > 0)) e.push('largo inválido'); if (!(W > 0)) e.push('ancho inválido'); if (!(Q >= 1)) e.push('cantidad inválida');
        if (g(r, 'material') && !mat) e.push('material «' + g(r, 'material') + '» no existe');
        if (e.length) { errs.push('Fila ' + (i + 2) + ': ' + e.join(', ')); return; }
        ok.push({ id: U.uid('pz'), code: '', projectId: proj ? proj.id : (q.proyecto || 'p1'), room: g(r, 'ambiente') || 'General', furniture: g(r, 'mueble') || 'Sin mueble', name: g(r, 'pieza'), L: L, W: W, T: Number(g(r, 'espesor')) || 18, qty: Q, materialId: mat ? mat.id : 'm2', grain: /^s/i.test(g(r, 'veta')), edges: g(r, 'cantos'), rotate: !/^n/i.test(g(r, 'rotar')), status: 'Pendiente' });
      });
      var go = await U.confirm({ title: 'Importar despiece', text: ok.length + ' pieza(s) válidas' + (errs.length ? ' y ' + errs.length + ' fila(s) con errores (se omitirán):' : '.'), list: errs.slice(0, 12), ok: 'Importar ' + ok.length });
      if (!go || !ok.length) return;
      ok.forEach(function (x) { x.code = nextPiece(); P.db.pieces.push(x); });
      P.log('Importó ' + ok.length + ' piezas desde CSV.'); P.save(); c.draw(); U.toast(ok.length + ' piezas importadas.', 'ok');
    };
  } });

  // ── Planificación de cortes (22) ──
  P.view('cortes', { title: 'Cortes', icon: 'layout-grid', module: 22, render: function (el, parts, q) {
    var body = P.page(el, { kicker: 'Módulo 22 · Fábrica', title: 'Planificación de cortes', sub: 'Optimización heurística para piezas rectangulares (MaxRects o guillotina). Es una ayuda de planificación: no es un plano industrial certificado; verifique antes de cortar.' });
    var st = MP.store.get('cut-opts', { projectId: q.proyecto || 'p1', materialId: 'm1', kerf: 4, margin: 10, algorithm: 'maxrects', minL: 300, minW: 100 });
    if (q.proyecto) st.projectId = q.proyecto;
    body.innerHTML = '<div class="cut-layout"><div class="card stack" data-cfg></div><div data-out><div class="empty">' + ico('layout-grid', 32) + 'Configure y pulse «Optimizar».</div></div></div>';
    var last = null;
    function cfg() {
      var mats = P.db.materials.filter(function (m) { return m.L; });
      var pcs = P.db.pieces.filter(function (x) { return x.projectId === st.projectId && x.materialId === st.materialId; });
      var m = P.material(st.materialId);
      $('[data-cfg]', body).innerHTML = '<label class="field"><span>Proyecto</span><select data-o="projectId">' + P.projectOptions().map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === st.projectId ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>' +
        '<label class="field"><span>Material (lámina)</span><select data-o="materialId">' + mats.map(function (x) { return '<option value="' + x.id + '"' + (x.id === st.materialId ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></label>' +
        '<div class="form-grid"><label class="field"><span>Lámina (mm)</span><input readonly value="' + m.L + ' × ' + m.W + '"></label><label class="field"><span>Algoritmo</span><select data-o="algorithm"><option value="maxrects"' + (st.algorithm === 'maxrects' ? ' selected' : '') + '>MaxRects</option><option value="guillotina"' + (st.algorithm === 'guillotina' ? ' selected' : '') + '>Guillotina</option></select></label>' +
        '<label class="field"><span>Corte de sierra (mm)</span><input type="number" min="0" max="10" step="0.5" data-o="kerf" value="' + st.kerf + '"></label><label class="field"><span>Margen (mm)</span><input type="number" min="0" max="50" data-o="margin" value="' + st.margin + '"></label>' +
        '<label class="field"><span>Retazo mín. largo</span><input type="number" min="50" data-o="minL" value="' + st.minL + '"></label><label class="field"><span>Retazo mín. ancho</span><input type="number" min="50" data-o="minW" value="' + st.minW + '"></label></div>' +
        '<p class="small"><b>' + pcs.length + '</b> tipo(s) de pieza · <b>' + pcs.reduce(function (s, x) { return s + Number(x.qty); }, 0) + '</b> unidades en este material.' + (pcs.length ? '' : ' <a href="#/app/despiece?proyecto=' + st.projectId + '">Agregar piezas</a>') + '</p>' +
        '<button class="btn primary" data-run' + (pcs.length ? '' : ' disabled') + '>' + ico('sparkles', 16) + 'Optimizar</button>';
      MP.paintIcons($('[data-cfg]', body));
    }
    function run() {
      var pcs = P.db.pieces.filter(function (x) { return x.projectId === st.projectId && x.materialId === st.materialId; });
      var m = P.material(st.materialId);
      last = MP.cutting.optimize({ sheet: { L: m.L, W: m.W }, kerf: st.kerf, margin: st.margin, algorithm: st.algorithm, minOffcut: { L: st.minL, W: st.minW }, pieces: pcs.map(function (x, i) { return { id: x.code, name: x.name, L: x.L, W: x.W, qty: x.qty, grain: x.grain, rotate: x.rotate, color: PALETTE[i % PALETTE.length] }; }) });
      var errs = MP.cutting.validate(last), s = last.stats;
      var offUse = pcs.map(function (x) { var mm = MP.cutting.matchOffcuts(P.db.offcuts, x); return mm.length ? '<li>' + esc(x.name) + ' (' + x.L + ' × ' + x.W + '): ' + mm.slice(0, 3).map(function (o) { return '<code>' + esc(o.code) + '</code> ' + o.L + ' × ' + o.W; }).join(', ') + '</li>' : ''; }).join('');
      $('[data-out]', body).innerHTML = '<div class="cut-stats">' + [['Láminas', s.sheets], ['Piezas colocadas', s.pieces], ['Aprovechamiento', (s.utilization * 100).toFixed(1) + ' %'], ['Retazos útiles', (s.offcutArea / 1e6).toFixed(2) + ' m²'], ['Desperdicio', (s.waste * 100).toFixed(1) + ' %'], ['Costo material', money(s.sheets * m.cost)]].map(function (x) { return '<div class="kpi"><span>' + x[0] + '</span><b style="font-size:1.2rem">' + x[1] + '</b></div>'; }).join('') + '</div>' +
        (errs.length ? '<div class="notice bad">' + ico('circle-x') + '<span>' + errs.map(esc).join('<br>') + '</span></div>' : '<div class="notice ok" style="margin-bottom:10px">' + ico('circle-check') + '<span>Verificación: sin superposiciones, dentro de márgenes y veta respetada.</span></div>') +
        (last.unplaced.length ? '<div class="notice warn" style="margin-bottom:10px">' + ico('triangle-alert') + '<span>Sin colocar: ' + last.unplaced.map(function (u) { return esc(u.piece.name) + ' (' + esc(u.reason) + ')'; }).join(', ') + '</span></div>' : '') +
        (offUse ? '<details class="card tight" style="margin-bottom:10px"><summary><b>Retazos compatibles en inventario</b></summary><ul class="small">' + offUse + '</ul></details>' : '') +
        '<div class="row" style="margin-bottom:10px"><button class="btn" data-saveoff>' + ico('archive', 16) + 'Guardar ' + last.sheets.reduce(function (a, x) { return a + x.offcuts.length; }, 0) + ' retazo(s) en inventario</button><button class="btn" data-print>' + ico('printer', 16) + 'Imprimir plan</button></div>' +
        last.sheets.map(function (sh) { return '<div class="sheet-svg"><div class="row between small"><b>Lámina ' + sh.index + ' · ' + esc(m.name) + '</b><span>' + (sh.utilization * 100).toFixed(1) + ' % aprovechado · ' + sh.placements.length + ' piezas</span></div>' + sheetSVG(sh, last) + '</div>'; }).join('') +
        '<p class="small muted">Líneas punteadas verdes: retazos aprovechables (≥ ' + st.minL + ' × ' + st.minW + ' mm). Flecha ↔: pieza con veta. «R»: pieza rotada.</p>';
      MP.paintIcons($('[data-out]', body));
    }
    function sheetSVG(sh, r) {
      var L = r.sheet.L, W = r.sheet.W, fs = L / 48;
      return '<svg viewBox="-10 -10 ' + (L + 20) + ' ' + (W + 20) + '" role="img" aria-label="Plano de corte lámina ' + sh.index + '"><defs><pattern id="hatch' + sh.index + '" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="40" stroke="#2E7D4F" stroke-width="6" opacity=".25"/></pattern></defs>' +
        '<rect x="0" y="0" width="' + L + '" height="' + W + '" fill="#F3EFE8" stroke="#1d1d1f" stroke-width="4"/>' +
        sh.offcuts.map(function (o) { return '<rect x="' + o.x + '" y="' + o.y + '" width="' + o.w + '" height="' + o.h + '" fill="url(#hatch' + sh.index + ')" stroke="#2E7D4F" stroke-width="3" stroke-dasharray="14 10"/><text x="' + (o.x + o.w / 2) + '" y="' + (o.y + o.h / 2) + '" font-size="' + fs * 0.8 + '" text-anchor="middle" fill="#2E7D4F">' + Math.round(o.w) + ' × ' + Math.round(o.h) + '</text>'; }).join('') +
        sh.placements.map(function (p) { var small = Math.min(p.w, p.h) < fs * 3; return '<g><rect x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + p.h + '" fill="' + p.color + '" fill-opacity=".75" stroke="#1d1d1f" stroke-width="2"/>' + (small ? '' : '<text x="' + (p.x + p.w / 2) + '" y="' + (p.y + p.h / 2 - fs * 0.3) + '" font-size="' + fs + '" text-anchor="middle" fill="#fff" font-weight="600">' + esc(p.name) + (p.rotated ? ' · R' : '') + (p.grain ? ' ↔' : '') + '</text><text x="' + (p.x + p.w / 2) + '" y="' + (p.y + p.h / 2 + fs * 0.9) + '" font-size="' + fs * 0.85 + '" text-anchor="middle" fill="#fff">' + p.w + ' × ' + p.h + '</text>') + '<title>' + esc(p.id + ' ' + p.name + ' #' + p.n + ' · ' + p.w + ' × ' + p.h + ' mm') + '</title></g>'; }).join('') + '</svg>';
    }
    $('.pad', el).addEventListener('change', function (e) { var i = e.target.closest('[data-o]'); if (!i) return; st[i.dataset.o] = i.type === 'number' ? Math.max(0, Number(i.value) || 0) : i.value; MP.store.set('cut-opts', st); cfg(); });
    $('.pad', el).addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-run')) run();
      if (b.hasAttribute('data-print')) window.print();
      if (b.hasAttribute('data-saveoff') && last) {
        var m = P.material(st.materialId), n = P.db.offcuts.reduce(function (mx, o) { return Math.max(mx, Number(o.code.replace(/\D/g, '')) || 0); }, 0), added = 0;
        last.sheets.forEach(function (sh) { sh.offcuts.forEach(function (o) { n++; added++; P.db.offcuts.push({ id: U.uid('rt'), code: 'RT-' + String(n).padStart(4, '0'), materialId: m.id, color: (MP.P.FINISH_NAMES || {})[m.finish] || m.finish, T: m.T, L: Math.round(Math.max(o.w, o.h)), W: Math.round(Math.min(o.w, o.h)), date: U.today(), location: 'alm-ret', status: 'disponible', projectId: st.projectId, grain: m.category === 'Melamina' && m.finish !== 'blanco' }); }); });
        P.log('Registró ' + added + ' retazos del plan de corte.'); P.save(); b.disabled = true; U.toast(added + ' retazo(s) agregados al almacén de retazos.', 'ok');
      }
    });
    cfg();
    if (q.auto) run();
  } });

  // ── Retazos (22) ──
  P.view('retazos', { title: 'Retazos', icon: 'archive', module: 22, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 22 · Fábrica', title: 'Retazos aprovechables', sub: 'Inventario de sobrantes con medidas, material y ubicación. Busque retazos compatibles con una pieza nueva.' });
    body.innerHTML = '<div class="card" style="margin-bottom:14px"><h3>Buscar retazo compatible</h3><div class="form-grid" data-find><label class="field"><span>Material</span><select name="materialId">' + matOpts(function (m) { return m.L; }).map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('') + '</select></label><label class="field"><span>Largo (mm)</span><input type="number" name="L" min="1" value="600"></label><label class="field"><span>Ancho (mm)</span><input type="number" name="W" min="1" value="300"></label><label class="field"><span>Espesor (mm)</span><input type="number" name="T" min="1" value="18"></label><label class="check"><input type="checkbox" name="grain"> Respeta veta</label><label class="check"><input type="checkbox" name="rotate" checked> Permite rotar</label></div><div data-res style="margin-top:10px"></div></div><div data-list></div>';
    function find() {
      var f = $('[data-find]', body), piece = { materialId: f.querySelector('[name=materialId]').value, L: Number(f.querySelector('[name=L]').value), W: Number(f.querySelector('[name=W]').value), T: Number(f.querySelector('[name=T]').value), grain: f.querySelector('[name=grain]').checked, rotate: f.querySelector('[name=rotate]').checked };
      var r = MP.cutting.matchOffcuts(P.db.offcuts, piece);
      $('[data-res]', body).innerHTML = r.length ? '<p class="small"><b>' + r.length + '</b> retazo(s) compatible(s), del más pequeño al más grande:</p><ul class="small">' + r.map(function (o) { return '<li><code>' + esc(o.code) + '</code> ' + o.L + ' × ' + o.W + ' × ' + o.T + ' mm · ' + esc(P.location(o.location).name) + '</li>'; }).join('') + '</ul>' : '<p class="small muted">No hay retazos compatibles: use una lámina nueva.</p>';
    }
    $('[data-find]', body).addEventListener('input', find);
    P.crud({ el: $('[data-list]', body), search: ['code', 'color'], filters: [{ k: 'status', label: 'Estado', options: ['disponible', 'reservado', 'usado'] }, { k: 'materialId', label: 'Material', options: matOpts(function (m) { return m.L; }) }],
      rows: function () { return P.db.offcuts; },
      columns: [{ label: 'Código', html: function (o) { return '<code>' + esc(o.code) + '</code>'; } }, { label: 'Material', html: function (o) { return esc(P.material(o.materialId).name); } }, { label: 'Medidas', html: function (o) { return o.L + ' × ' + o.W + ' × ' + o.T + ' mm'; } }, { label: 'Veta', html: function (o) { return o.grain ? 'Sí' : 'No'; } }, { label: 'Origen', html: function (o) { var p = o.projectId && P.project(o.projectId); return esc(p ? p.code : '—') + '<div class="small muted">' + U.fmtDate(o.date) + '</div>'; } }, { label: 'Ubicación', html: function (o) { return esc(P.location(o.location).name); } }, { label: 'Estado', html: function (o) { return P.statusBadge(o.status); } }],
      fields: [{ k: 'materialId', label: 'Material', type: 'select', options: matOpts(function (m) { return m.L; }) }, { k: 'L', label: 'Largo (mm)', type: 'number', min: 1, required: true }, { k: 'W', label: 'Ancho (mm)', type: 'number', min: 1, required: true }, { k: 'T', label: 'Espesor (mm)', type: 'number', min: 1, def: 18 }, { k: 'location', label: 'Ubicación', type: 'select', options: locOpts(), def: 'alm-ret' }, { k: 'status', label: 'Estado', type: 'select', options: ['disponible', 'reservado', 'usado'] }, { k: 'grain', label: 'Tiene veta', type: 'checkbox' }],
      onCreate: function (v) { v.id = U.uid('rt'); v.code = 'RT-' + String(P.db.offcuts.length + 101).padStart(4, '0'); v.date = U.today(); v.color = (P.FINISH_NAMES || {})[P.material(v.materialId).finish] || ''; v.projectId = null; P.db.offcuts.push(v); },
      onUpdate: function (o, v) { Object.assign(o, v); }, onDelete: function (o) { P.db.offcuts = P.db.offcuts.filter(function (x) { return x !== o; }); }, label: function (o) { return o.code; }, addLabel: 'Registrar retazo' });
    find();
  } });

  // ── Órdenes de fabricación (23) ──
  P.view('ordenes', { title: 'Órdenes', icon: 'clipboard-list', module: 23, render: function (el, parts, q) {
    var body = P.page(el, { kicker: 'Módulo 23 · Fábrica', title: 'Órdenes de fabricación', sub: 'Generadas desde proyectos con diseño aprobado. Incluyen muebles, materiales, operarios, instrucciones e incidencias.', actions: '<button class="btn primary" data-neworder>' + ico('plus', 16) + 'Generar desde proyecto</button>' });
    var c = P.crud({ el: body, search: ['code', function (o) { return P.project(o.projectId) ? P.project(o.projectId).name : ''; }], filters: [{ k: 'stage', label: 'Etapa', options: P.db.fstages }, { k: 'priority', label: 'Prioridad', options: ['Alta', 'Media', 'Baja'] }],
      rows: function () { return P.db.orders; },
      columns: [{ label: 'Orden', html: function (o) { return '<b>' + esc(o.code) + '</b>' + (o.versionApproved ? ' <span class="badge ok" title="Diseño aprobado">' + ico('badge-check', 11) + '</span>' : ''); } }, { label: 'Proyecto', html: function (o) { var p = P.project(o.projectId); return p ? '<a href="#/app/proyectos/' + p.id + '/fabricacion">' + esc(p.name) + '</a><div class="small muted">' + esc(o.furniture.join(', ')) + '</div>' : '—'; } }, { label: 'Etapa', html: function (o) { return esc(o.stage) + '<div class="progress" style="margin-top:4px"><i style="width:' + Math.round(P.orderPct(o) * 100) + '%"></i></div>'; } }, { label: 'Prioridad', html: function (o) { return P.statusBadge(o.priority); } }, { label: 'Operarios', html: function (o) { return esc(o.operators.map(P.userName).join(', ') || '—'); } }, { label: 'Fecha límite', html: function (o) { var late = o.due < U.today() && o.stage !== 'Terminado'; return U.fmtDate(o.due) + (late ? ' <span class="badge bad">Retrasada</span>' : ''); } }],
      rowActions: function () { return '<button class="btn sm" data-act="open">Abrir</button> '; }, onAction: function (a, o) { if (a === 'open') openOrder(o, c.draw); },
      onDelete: function (o) { P.db.orders = P.db.orders.filter(function (x) { return x !== o; }); }, label: function (o) { return o.code; } });
    $('[data-neworder]', el).onclick = async function () {
      var v = await U.formModal({ title: 'Generar orden de fabricación', intro: 'Si el módulo de versiones está activo, el proyecto debe tener una versión aprobada.', fields: [{ k: 'projectId', label: 'Proyecto', type: 'select', options: P.projectOptions() }] });
      if (v) { var o = P.design.createOrder(P.project(v.projectId)); if (o) { c.draw(); openOrder(o, c.draw); } }
    };
    if (q.id) { var o = P.find(P.db.orders, q.id); if (o) openOrder(o, c.draw); }
  } });
  function openOrder(o, after) {
    var p = P.project(o.projectId);
    var m = U.modal({ title: 'Orden ' + o.code + ' · ' + (p ? p.name : ''), size: 'wide', body: '<div data-ob></div>', buttons: [{ label: 'Imprimir', icon: 'printer', onClick: function () { printOrder(o); return false; } }, { label: 'Cerrar', cls: 'primary' }], onClose: function () { if (after) after(); } });
    var box = $('[data-ob]', m.body);
    function draw() {
      box.innerHTML = '<div class="grid g2"><div><div class="form-grid"><label class="field"><span>Etapa</span><select data-k="stage">' + P.db.fstages.map(function (s) { return '<option' + (s === o.stage ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label><label class="field"><span>Prioridad</span><select data-k="priority">' + ['Alta', 'Media', 'Baja'].map(function (s) { return '<option' + (s === o.priority ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label><label class="field"><span>Inicio</span><input type="date" data-k="start" value="' + o.start + '"></label><label class="field"><span>Fecha límite</span><input type="date" data-k="due" value="' + o.due + '"></label><label class="field full"><span>Instrucciones</span><textarea data-k="instructions">' + esc(o.instructions) + '</textarea></label></div>' +
        '<h4 style="margin-top:12px">Operarios</h4><div class="row">' + P.db.users.filter(function (u) { return u.role === 'operario' || u.role === 'fabrica'; }).map(function (u) { return '<label class="check"><input type="checkbox" data-op="' + u.id + '"' + (o.operators.indexOf(u.id) >= 0 ? ' checked' : '') + '> ' + esc(u.name) + '</label>'; }).join('') + '</div>' +
        '<p class="small muted" style="margin-top:8px">' + (o.versionApproved ? ico('badge-check', 13) + ' Basada en diseño aprobado.' : 'Sin versión aprobada registrada.') + '</p></div>' +
        '<div><h4>Muebles</h4><ul class="small">' + o.furniture.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul><h4>Materiales asignados</h4><ul class="small">' + (o.materials.map(function (x, i) { return '<li>' + x.qty + ' × ' + esc(P.material(x.materialId).name) + ' <button class="btn sm ghost" data-rmmat="' + i + '" aria-label="Quitar">' + ico('x', 12) + '</button></li>'; }).join('') || '<li class="muted">Sin materiales.</li>') + '</ul><button class="btn sm" data-addmat>' + ico('plus', 13) + 'Asignar material (reserva)</button>' +
        '<h4 style="margin-top:12px">Incidencias</h4><ul class="small">' + (o.incidents.map(function (x, i) { return '<li>' + U.fmtDateTime(x.date) + ' · ' + esc(x.text) + ' ' + P.statusBadge(x.status) + (x.status === 'Abierta' ? ' <button class="btn sm ghost" data-resolve="' + i + '">Resolver</button>' : '') + '</li>'; }).join('') || '<li class="muted">Sin incidencias.</li>') + '</ul><button class="btn sm" data-addinc>' + ico('triangle-alert', 13) + 'Registrar incidencia</button></div></div>';
      MP.paintIcons(box);
    }
    box.addEventListener('change', function (e) {
      var k = e.target.dataset.k, op = e.target.dataset.op;
      if (k) { o[k] = e.target.value; if (k === 'stage') { stageChanged(o); } }
      if (op) { if (e.target.checked) o.operators.push(op); else o.operators = o.operators.filter(function (x) { return x !== op; }); }
      P.save();
    });
    box.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-addmat')) { var v = await U.formModal({ title: 'Asignar material', intro: 'Se registra como reserva en el inventario.', fields: [{ k: 'materialId', label: 'Material', type: 'select', options: matOpts() }, { k: 'qty', label: 'Cantidad', type: 'number', min: 1, required: true }], validate: function (v) { var mm = P.material(v.materialId); return total(mm) - mm.reserved < v.qty ? 'Disponible insuficiente (' + (total(mm) - mm.reserved) + '). Genere una compra.' : null; } }); if (v) { o.materials.push({ materialId: v.materialId, qty: v.qty }); var mm = P.material(v.materialId); mm.reserved += v.qty; P.db.movements.push({ id: U.uid('mv'), date: new Date().toISOString(), type: 'Reserva', materialId: mm.id, qty: v.qty, from: 'alm-mat', to: '', projectId: o.projectId, user: P.currentUser().id, note: 'Reserva para ' + o.code }); P.save(); draw(); } }
      if (b.dataset.rmmat) { var x = o.materials.splice(Number(b.dataset.rmmat), 1)[0]; var mt = P.material(x.materialId); mt.reserved = Math.max(0, mt.reserved - x.qty); P.save(); draw(); }
      if (b.hasAttribute('data-addinc')) { var i = await U.formModal({ title: 'Registrar incidencia', fields: [{ k: 'text', label: 'Descripción', type: 'textarea', required: true, full: true }] }); if (i) { o.incidents.push({ date: new Date().toISOString(), text: i.text, status: 'Abierta' }); P.notify('Incidencia en ' + o.code + ': ' + i.text.slice(0, 60), 'app/ordenes?id=' + o.id); P.save(); draw(); } }
      if (b.dataset.resolve) { o.incidents[b.dataset.resolve].status = 'Resuelta'; P.save(); draw(); }
    });
    draw();
  }
  function stageChanged(o) {
    if (o.stage === 'Terminado') { o.finishedAt = U.today(); var p = P.project(o.projectId); if (p) p.rooms.forEach(function (r) { r.furniture.forEach(function (f) { if (o.furniture.indexOf(f.name) >= 0) f.status = 'Terminado'; }); }); }
    P.sysMessage(o.projectId, 'Orden ' + o.code + ' pasó a «' + o.stage + '».');
    P.log('Movió ' + o.code + ' a «' + o.stage + '».');
    P.syncProjectFromOrders(o.projectId);
  }
  P.orderStageChanged = stageChanged;
  function printOrder(o) {
    var p = P.project(o.projectId), cfg = MP.config.get(), w = window.open('', '_blank');
    if (!w) return U.toast('Permita las ventanas emergentes para imprimir.', 'warn');
    var pcs = P.db.pieces.filter(function (x) { return x.projectId === o.projectId && o.furniture.indexOf(x.furniture) >= 0; });
    w.document.write('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>' + esc(o.code) + '</title><style>body{font:13px/1.5 Arial,sans-serif;margin:28px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ccc;padding:5px 7px;text-align:left}h1{margin:0}</style></head><body><h1>Orden de fabricación ' + esc(o.code) + '</h1><p>' + esc(cfg.empresa.nombre) + ' · ' + esc(p ? p.code + ' ' + p.name : '') + ' · prioridad ' + esc(o.priority) + ' · límite ' + U.fmtDate(o.due) + '</p><p><b>Instrucciones:</b> ' + esc(o.instructions) + '</p><p><b>Operarios:</b> ' + esc(o.operators.map(P.userName).join(', ') || '—') + '</p>' +
      '<h3>Piezas</h3><table><tr><th>Código</th><th>Pieza</th><th>Mueble</th><th>L × A × E</th><th>Cant.</th><th>Material</th><th>Cantos</th></tr>' + pcs.map(function (x) { return '<tr><td>' + esc(x.code) + '</td><td>' + esc(x.name) + '</td><td>' + esc(x.furniture) + '</td><td>' + x.L + ' × ' + x.W + ' × ' + x.T + '</td><td>' + x.qty + '</td><td>' + esc(P.material(x.materialId).name) + '</td><td>' + esc(x.edges) + '</td></tr>'; }).join('') + '</table>' +
      '<h3>Materiales</h3><ul>' + o.materials.map(function (x) { return '<li>' + x.qty + ' × ' + esc(P.material(x.materialId).name) + '</li>'; }).join('') + '</ul><p style="font-size:11px;color:#777">Documento de demostración.</p><script>window.print()<\/script></body></html>');
    w.document.close();
  }

  // ── Tablero de fábrica (24) ──
  P.view('fabrica', { title: 'Tablero de fábrica', icon: 'kanban', module: 24, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 24 · Fábrica', title: 'Tablero de producción', sub: 'Arrastre las órdenes entre etapas (o use «Mover a» en celulares). El avance actualiza el proyecto y el portal del cliente.', actions: '<label class="check"><input type="checkbox" data-late> Solo retrasadas</label>' });
    var onlyLate = false, host = document.createElement('div'); body.appendChild(host);
    var kb = P.kanban({ el: host, columns: P.db.fstages, items: function () { return P.db.orders.filter(function (o) { return !onlyLate || (o.due < U.today() && o.stage !== 'Terminado'); }); }, colOf: function (o) { return o.stage; },
      card: function (o) { var p = P.project(o.projectId), late = o.due < U.today() && o.stage !== 'Terminado'; return '<b>' + esc(o.code) + '</b> ' + P.statusBadge(o.priority) + (late ? ' <span class="badge bad">Retrasada</span>' : '') + '<div class="kmeta">' + esc(p ? p.name : '') + '</div><div class="kmeta">' + esc(o.furniture.join(', ')) + '</div><div class="kmeta">' + ico('calendar-clock', 12) + U.fmtDate(o.due) + ' · ' + esc(o.operators.map(function (id) { return P.userName(id).split(' ')[0]; }).join(', ') || 'sin asignar') + '</div>' + (o.incidents.some(function (i) { return i.status === 'Abierta'; }) ? '<div class="kmeta bad">' + ico('triangle-alert', 12) + 'Incidencia abierta</div>' : ''); },
      onMove: function (o, col) {
        if (!o.versionApproved && P.has(16) && P.db.fstages.indexOf(col) >= 2) { U.toast('La orden no tiene una versión de diseño aprobada.', 'warn'); return false; }
        var prevStage = P.project(o.projectId) ? P.project(o.projectId).stage : null;
        o.stage = col; stageChanged(o);
        var p = P.project(o.projectId);
        U.toast(o.code + ' → ' + col + (p && p.stage !== prevStage ? ' · proyecto en «' + P.stages()[p.stage] + '»' : '') + ' · avance ' + (p ? P.projectProgress(p) : 0) + ' %', 'ok');
      },
      onOpen: function (o) { openOrder(o, function () { kb.draw(); }); } });
    $('[data-late]', el).onchange = function () { onlyLate = this.checked; kb.draw(); };
  } });

  // ── Etiquetas QR (25) ──
  P.pieceURL = function (code) { return location.origin + location.pathname + '?empresa=' + encodeURIComponent(MP.config.get().id) + '#/app/pieza/' + encodeURIComponent(code); };
  function qrSVG(text) { var qr = window.qrcode(0, 'M'); qr.addData(text); qr.make(); return qr.createSvgTag({ cellSize: 3, margin: 0, scalable: true }); }
  P.qrSVG = qrSVG;
  P.view('etiquetas', { title: 'Etiquetas QR', icon: 'qr-code', module: 25, render: function (el, parts, q) {
    var pid = q.proyecto || 'p2';
    var body = P.page(el, { kicker: 'Módulo 25 · Fábrica', title: 'Etiquetas QR de piezas', sub: 'Cada etiqueta enlaza con la ficha de la pieza. Imprima y pegue en la pieza; al escanear se abre su estado y ubicación.',
      actions: '<select class="input" style="width:auto" data-proj aria-label="Proyecto">' + P.projectOptions().map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === pid ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select><button class="btn" data-scan>' + ico('scan-line', 16) + 'Escanear</button><button class="btn primary" data-print>' + ico('printer', 16) + 'Imprimir</button>' });
    var pcs = P.db.pieces.filter(function (x) { return x.projectId === pid; }), p = P.project(pid);
    body.innerHTML = '<form class="row" data-code style="margin-bottom:12px"><label class="field" style="flex:1;max-width:320px"><span>Abrir pieza por código</span><input name="code" placeholder="PZ-0001" required pattern="[A-Za-z]{2}-[0-9]{1,6}"></label><button class="btn" style="align-self:end">' + ico('arrow-right', 16) + 'Abrir</button></form>' +
      (pcs.length ? '<div class="labels">' + pcs.map(function (x) { var url = P.pieceURL(x.code); var svg; try { svg = qrSVG(url); } catch (e) { svg = '<span class="small">QR no disponible</span>'; } return '<div class="label-card">' + svg + '<div><b>' + esc(x.code) + '</b>' + esc(x.name) + '<br>' + x.L + ' × ' + x.W + ' × ' + x.T + ' mm · ' + x.qty + ' u.<br>' + esc(P.material(x.materialId).name) + '<br><span class="muted">' + esc(p.code) + ' · ' + esc(x.room) + ' · ' + esc(x.furniture) + '</span><br>Cantos: ' + esc(x.edges || '—') + (x.grain ? ' · Veta ↔' : '') + '</div></div>'; }).join('') + '</div>' : '<div class="empty">Este proyecto no tiene piezas. <a href="#/app/despiece?proyecto=' + pid + '">Agregar despiece</a></div>');
    $('[data-proj]', el).onchange = function () { P.go('app/etiquetas?proyecto=' + this.value); };
    $('[data-print]', el).onclick = function () { document.body.classList.add('print-labels'); window.print(); setTimeout(function () { document.body.classList.remove('print-labels'); }, 500); };
    $('[data-code]', body).onsubmit = function (e) { e.preventDefault(); P.go('app/pieza/' + this.code.value.trim().toUpperCase()); };
    $('[data-scan]', el).onclick = scan;
  } });
  async function scan() {
    if (!('BarcodeDetector' in window) || !navigator.mediaDevices) return U.toast('Este navegador no permite escanear desde la cámara. Use la cámara del celular (abre el enlace del QR) o escriba el código.', 'info');
    var stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch (e) { return U.toast('No se pudo acceder a la cámara.', 'warn'); }
    var det = new window.BarcodeDetector({ formats: ['qr_code'] }), stop = false;
    var m = U.modal({ title: 'Escanear etiqueta', body: '<video autoplay playsinline muted style="width:100%;border-radius:8px;background:#000"></video><p class="small muted">Apunte la cámara al código QR de la pieza.</p>', buttons: [{ label: 'Cancelar' }], onClose: function () { stop = true; stream.getTracks().forEach(function (t) { t.stop(); }); } });
    var video = $('video', m.body); video.srcObject = stream;
    (function loop() { if (stop) return; det.detect(video).then(function (codes) { if (codes.length) { var raw = codes[0].rawValue, mm = raw.match(/pieza\/([^?#]+)/); m.close(); if (mm) P.go('app/pieza/' + decodeURIComponent(mm[1])); else U.toast('QR no reconocido: ' + raw.slice(0, 60), 'warn'); } else requestAnimationFrame(loop); }).catch(function () { requestAnimationFrame(loop); }); })();
  }

  P.view('pieza', { title: 'Ficha de pieza', icon: 'qr-code', module: 25, render: function (el, parts) {
    var code = (parts[0] || '').toUpperCase(), x = P.db.pieces.filter(function (y) { return y.code === code; })[0];
    if (!x) { el.innerHTML = '<div class="pad"><div class="empty">' + ico('circle-help', 32) + 'No existe la pieza «' + esc(code) + '».<br><a href="#/app/etiquetas">Volver a etiquetas</a></div></div>'; return; }
    var p = P.project(x.projectId), o = P.db.orders.filter(function (y) { return y.projectId === x.projectId && y.furniture.indexOf(x.furniture) >= 0; })[0];
    var body = P.page(el, { kicker: 'Pieza escaneada · ' + (p ? p.code : ''), title: x.code + ' · ' + x.name, sub: esc(x.furniture) + ' · ' + esc(x.room), actions: '<a class="btn" href="#/app/etiquetas?proyecto=' + x.projectId + '">' + ico('arrow-left', 16) + 'Etiquetas</a>' });
    body.innerHTML = '<div class="grid g2"><div class="card"><dl class="kv"><dt>Proyecto</dt><dd>' + esc(p ? p.name : '—') + '</dd><dt>Medidas</dt><dd>' + x.L + ' × ' + x.W + ' × ' + x.T + ' mm</dd><dt>Cantidad</dt><dd>' + x.qty + '</dd><dt>Material</dt><dd>' + esc(P.material(x.materialId).name) + '</dd><dt>Cantos</dt><dd>' + esc(x.edges || '—') + '</dd><dt>Veta</dt><dd>' + (x.grain ? 'Sí (no rotar)' : 'No') + '</dd><dt>Orden</dt><dd>' + (o ? esc(o.code) + ' · ' + esc(o.stage) : '—') + '</dd><dt>Estado</dt><dd>' + P.statusBadge(x.status) + '</dd></dl></div>' +
      '<div class="card"><h3>Actualizar estado</h3><div class="grid g2" style="margin-top:8px">' + PIECE_STATES.map(function (s) { return '<button class="btn' + (s === x.status ? ' primary' : '') + '" data-st="' + s + '">' + esc(s) + '</button>'; }).join('') + '</div><p class="small muted" style="margin-top:8px">Pensado para usarse desde el celular del operario al escanear la etiqueta.</p></div></div>';
    body.addEventListener('click', function (e) { var b = e.target.closest('[data-st]'); if (!b) return; x.status = b.dataset.st; P.log('Pieza ' + x.code + ' marcada como «' + x.status + '».'); P.save(); P.render(); U.toast('Estado actualizado.', 'ok'); });
  } });
})();
