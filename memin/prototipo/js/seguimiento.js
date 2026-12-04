/* MEMIN ONLINE — seguimiento del pedido (línea de tiempo en vivo) y "Mis pedidos". */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, money = M.money, icon = M.icon;
  ui.storeShell('seguimiento.html');
  var current = null;
  var lastStatus = null;

  function lookup() {
    var o = S.findForTracking(ui.param('pedido'), ui.param('t'));
    return o ? o.id : null;
  }

  function renderList() {
    var mine = S.myOrders();
    ui.$('#trk').innerHTML = '<div class="page-head"><span class="eyebrow">Mis pedidos</span><h1>Sigue tu pedido</h1></div>' +
      '<div class="track"><section class="form-card"><h2>' + icon('receipt') + 'Pedidos en este dispositivo</h2>' +
      (mine.length ? '<div class="my-orders">' + mine.map(function (o) {
        return '<a class="my-order" href="seguimiento.html?pedido=' + o.id + '&t=' + o.track + '"><img src="' + esc(o.items[0].img) + '" alt="" width="54" height="54" style="border-radius:10px"><div style="flex:1;min-width:0"><b>#' + esc(o.id) + '</b> · ' + money(o.total) + '<br><span class="tiny muted">' + esc(S.util.fmtDateTime(o.createdAt)) + ' · ' + esc(S.branch(o.branchId).name) + '</span></div>' + ui.statusBadge(o.status, o) + '</a>';
      }).join('') + '</div>' : ui.empty('receipt', 'Todavía no hiciste pedidos aquí', 'Los pedidos que hagas desde este navegador aparecerán en esta lista.', '<a class="btn" href="menu.html">Hacer un pedido</a>')) + '</section>' +
      '<section class="form-card"><h2>' + icon('search') + 'Buscar un pedido</h2><form id="find" novalidate>' +
      '<label class="field"><span>Número de pedido</span><input class="input" name="id" placeholder="MEM-0001" required></label>' +
      '<label class="field"><span>Código de seguimiento</span><input class="input" name="t" placeholder="6 caracteres" required maxlength="6" style="text-transform:uppercase"></label>' +
      '<span class="err" id="find-err" role="alert"></span><button class="btn block">Consultar estado</button></form>' +
      '<p class="tiny muted" style="margin:10px 0 0">El código aparece en la confirmación y en los mensajes de tu pedido. Así nadie más puede ver tus datos.</p></section></div>';
    M.paintIcons();
  }

  function renderOrder(o) {
    var b = S.branch(o.branchId);
    var flow = S.flow(o);
    var cancelled = o.status === 'cancelled';
    var idx = flow.indexOf(o.status);
    var histAt = function (st) { var h = o.history.filter(function (x) { return x.status === st; }).pop(); return h ? h.at : null; };
    var steps = flow.map(function (st, i) {
      var at = histAt(st);
      var cls = cancelled ? (at ? 'done' : 'todo') : i < idx ? 'done' : i === idx ? (st === 'delivered' ? 'done' : 'current') : 'todo';
      return '<li class="' + cls + '"><span class="tl-ico">' + icon(S.STATUS[st].icon, { size: 18 }) + '</span><div><b>' + esc(S.statusLabel(st, o)) + '</b><small>' + (at ? esc(S.util.fmtDateTime(at)) : (cls === 'todo' ? 'Pendiente' : '')) + '</small></div></li>';
    });
    if (cancelled) steps.push('<li class="cancel"><span class="tl-ico">' + icon('circle-x', { size: 18 }) + '</span><div><b>Cancelado</b><small>' + esc(S.util.fmtDateTime(histAt('cancelled'))) + '</small></div></li>');
    var etaAt = new Date(new Date(o.payment.confirmedAt || o.createdAt).getTime() + o.eta * 60000);
    ui.$('#trk').innerHTML = '<div class="page-head"><a href="seguimiento.html" class="small">' + icon('arrow-left', { size: 14, cls: 'inl' }) + ' Mis pedidos</a></div>' +
      '<div class="order-head"><div class="row wrap" style="justify-content:space-between"><div><span class="tiny" style="opacity:.8;font-weight:800;letter-spacing:.1em">PEDIDO</span><h1>#' + esc(o.id) + '</h1></div><span class="badge" id="cur-status">' + esc(S.statusLabel(o.status, o)) + '</span></div>' +
      '<p style="margin:8px 0 0">' + (o.mode === 'delivery' ? 'Delivery a ' + esc(o.address) : 'Recojo en ' + esc(b.name)) + (cancelled || o.status === 'delivered' ? '' : ' · Hora estimada: <b>' + S.util.fmtTime(etaAt) + '</b> (' + o.eta + ' min)') + '</p></div>' +
      '<div class="track"><section class="form-card" aria-live="polite"><h2>' + icon('route') + 'Estado del pedido</h2><ol class="timeline">' + steps.join('') + '</ol>' +
      '<p class="tiny muted" style="margin:0">Esta página se actualiza sola cuando la sucursal cambia el estado.</p></section>' +
      '<section class="form-card"><h2>' + icon('receipt') + 'Detalle</h2><div class="mini-lines">' + o.items.map(function (l) { return '<div><span>' + l.qty + ' × ' + esc(l.name) + '<small>' + esc(l.labels.map(function (x) { return (x.groupId === 'sugar' ? 'Azúcar ' : '') + x.label; }).join(' · ')) + (l.note ? ' · Nota: ' + esc(l.note) : '') + '</small></span><b class="num">' + money(l.total) + '</b></div>'; }).join('') +
      (o.promoDiscount ? '<div><span>Promociones</span><b class="num">-' + money(o.promoDiscount) + '</b></div>' : '') + (o.couponDiscount ? '<div><span>Cupón ' + esc(o.couponCode) + '</span><b class="num">-' + money(o.couponDiscount) + '</b></div>' : '') +
      (o.mode === 'delivery' ? '<div><span>Delivery</span><b class="num">' + money(o.deliveryFee) + '</b></div>' : '') + '<div><span><b>Total pagado</b></span><b class="num">' + money(o.total) + '</b></div></div>' +
      '<dl class="pay-meta"><dt>Sucursal</dt><dd>' + esc(b.name) + '</dd><dt>Modalidad</dt><dd>' + (o.mode === 'delivery' ? 'Delivery' : 'Recojo en tienda') + '</dd><dt>Pago</dt><dd>' + esc((S.PAY[o.payment.status] || {}).label) + ' · QR</dd><dt>Contacto</dt><dd>' + esc(b.phone) + '</dd>' + (o.notes ? '<dt>Observaciones</dt><dd>' + esc(o.notes) + '</dd>' : '') + '</dl>' +
      (o.status === 'pending_payment' ? '<a class="btn block" href="pago.html?pedido=' + o.id + '">' + icon('qr-code') + 'Completar el pago</a>' : '') + '</section></div>';
    M.paintIcons();
  }

  function render() {
    current = lookup();
    var o = current && S.order(current);
    if (o) {
      if (lastStatus && lastStatus !== o.status) ui.toast('Tu pedido ahora está: ' + S.statusLabel(o.status, o), 'info');
      lastStatus = o.status;
      renderOrder(o);
    } else if (ui.param('pedido')) {
      renderList();
      ui.$('#find [name=id]').value = ui.param('pedido');
      ui.$('#find-err').textContent = 'No encontramos un pedido con esos datos.';
    } else renderList();
  }

  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'find') return;
    e.preventDefault();
    var f = e.target;
    var o = S.findForTracking(f.id.value, f.t.value);
    if (!o) { ui.$('#find-err').textContent = 'No encontramos un pedido con ese número y código.'; return; }
    location.href = 'seguimiento.html?pedido=' + o.id + '&t=' + o.track;
  });

  render();
  S.onChange(function (m) { if (m.type === 'db') render(); });
})();
