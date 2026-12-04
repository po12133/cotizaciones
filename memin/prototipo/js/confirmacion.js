/* MEMIN ONLINE — confirmación del pedido + resumen de lo que hizo el sistema (para la demostración). */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, money = M.money, icon = M.icon;
  ui.storeShell('seguimiento.html');
  var o0 = S.findForTracking(ui.param('pedido'), ui.param('t'));

  var CH = { wa_staff: ['brand-whatsapp', 'WhatsApp al personal'], email_admin: ['mail', 'Correo a administración'], email_client: ['mail', 'Correo al cliente'], wa_client: ['brand-whatsapp', 'WhatsApp al cliente'] };

  function render() {
    var o = o0 && S.order(o0.id);
    if (!o) { ui.$('#conf').innerHTML = ui.empty('receipt', 'No encontramos este pedido', 'Revisa el enlace de seguimiento.', '<a class="btn" href="seguimiento.html">Buscar mi pedido</a>'); M.paintIcons(); return; }
    if (o.payment.status !== 'confirmed') { location.replace('pago.html?pedido=' + o.id); return; }
    var b = S.branch(o.branchId);
    var notifs = S.db.notifications.filter(function (n) { return n.orderId === o.id && n.event !== 'registered'; });
    var waMod = S.db.settings.modules.waClients;
    var trackUrl = 'seguimiento.html?pedido=' + o.id + '&t=' + o.track;
    var branchChat = 'branch:' + o.branchId;
    ui.$('#conf').innerHTML = '<section class="success">' +
      '<div class="success-ico">' + icon('circle-check', { size: 46 }) + '</div>' +
      '<h1 style="font-size:clamp(1.8rem,5vw,2.6rem)">¡Gracias, ' + esc(o.customer.name.split(' ')[0]) + '! Tu pedido está confirmado</h1>' +
      '<p class="muted">Pagaste <b>' + money(o.total) + '</b> con QR. ' + (o.mode === 'delivery' ? 'Lo llevaremos a ' + esc(o.address) : 'Recógelo en ' + esc(b.name)) + ' en aproximadamente <b>' + o.eta + ' min</b>.</p>' +
      '<div>Pedido <b>#' + esc(o.id) + '</b></div><div class="track-code" aria-label="Código de seguimiento">' + icon('hash', { size: 18 }) + esc(o.track) + '<button class="btn xs ghost" data-copy aria-label="Copiar enlace de seguimiento">' + icon('copy', { size: 14 }) + '</button></div>' +
      '<p class="small muted">Guarda este código: con tu número de pedido puedes consultar el estado cuando quieras.</p>' +
      '<div class="row wrap" style="justify-content:center"><a class="btn" href="' + trackUrl + '">' + icon('route') + 'Seguir mi pedido</a><a class="btn secondary" href="menu.html">Hacer otro pedido</a></div>' +
      '</section>' +
      '<section class="form-card" style="margin-top:18px"><h2>' + icon('bell-ring') + 'Lo que hizo el sistema automáticamente</h2>' +
      '<p class="small muted">Para la demostración: estas notificaciones se generaron al confirmarse el pago. Son simuladas; no se envió nada real.</p>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>Canal</th><th>Destinatario</th><th>Estado</th></tr></thead><tbody>' +
      notifs.map(function (n) { var c = CH[n.channel] || ['bell', n.channel]; return '<tr><td><span class="row" style="gap:6px">' + icon(c[0], { size: 16 }) + esc(c[1]) + '</span></td><td>' + esc(n.toName) + '<br><span class="tiny muted">' + esc(n.to) + '</span></td><td>' + (n.status === 'failed' ? '<span class="badge danger">Falló</span>' : '<span class="badge ok">' + (n.channel.indexOf('wa') === 0 ? 'Entregado' : 'Enviado') + '</span>') + '</td></tr>'; }).join('') +
      (!waMod ? '<tr><td><span class="row" style="gap:6px">' + icon('brand-whatsapp', { size: 16 }) + 'WhatsApp al cliente</span></td><td colspan="2"><span class="badge muted">No enviado</span> <span class="tiny muted">Módulo opcional (800 Bs) no activado</span></td></tr>' : '') +
      (!o.customer.email ? '<tr><td><span class="row" style="gap:6px">' + icon('mail', { size: 16 }) + 'Correo al cliente</span></td><td colspan="2"><span class="badge muted">No enviado</span> <span class="tiny muted">El cliente no indicó correo</span></td></tr>' : '') +
      '</tbody></table></div>' +
      '<div class="next-links">' +
      '<a href="whatsapp.html?chat=' + encodeURIComponent(branchChat) + '" target="_blank">' + icon('brand-whatsapp', { size: 22 }) + '<span>WhatsApp del encargado<small>Ver la notificación recibida</small></span></a>' +
      '<a href="correo.html?buzon=' + (o.customer.email ? 'cliente&para=' + encodeURIComponent(o.customer.email) : 'admin') + '" target="_blank">' + icon('mail', { size: 22 }) + '<span>' + (o.customer.email ? 'Correo del cliente' : 'Correo de administración') + '<small>Abrir la bandeja simulada</small></span></a>' +
      '<a href="admin.html#/pedidos/' + o.id + '" target="_blank">' + icon('layout-dashboard', { size: 22 }) + '<span>Panel administrativo<small>Ver el pedido</small></span></a>' +
      '<a href="pedidos.html" target="_blank">' + icon('square-kanban', { size: 22 }) + '<span>Panel operativo<small>Pedidos en cocina</small></span></a></div></section>';
    M.paintIcons();
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-copy]')) ui.copy(new URL('seguimiento.html?pedido=' + o0.id + '&t=' + o0.track, location.href).href, 'Enlace de seguimiento copiado'); });
  render();
  S.onChange(function (m) { if (m.type === 'db') render(); });
})();
