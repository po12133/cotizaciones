/* MEMIN ONLINE — Plantillas de correo electrónico (HTML con tablas y estilos en línea, compatibles con clientes de correo habituales).
   En el sistema definitivo el logo se enviará como PNG alojado en el dominio (muchos clientes de correo bloquean SVG). */
(function (g) {
  'use strict';
  var M = g.MI = g.MI || {};
  var BLUE = '#3D4498', CREAM = '#F5F1DB', PINK = '#EED7E9', INK = '#1F2350';

  function S() { return M.store; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var CLIENT = {
    registered: { subject: 'Recibimos tu pedido #{id} · pendiente de pago', title: '¡Tu pedido está registrado!', lead: 'Para confirmarlo, completa el pago con el QR. Si ya pagaste, te avisaremos en unos segundos.' },
    paid: { subject: 'Pago confirmado · pedido #{id}', title: '¡Pago confirmado!', lead: 'Tu pago se confirmó automáticamente y tu pedido ya está en la sucursal.' },
    received: { subject: 'Tu pedido #{id} fue recibido', title: 'La sucursal recibió tu pedido', lead: 'Nuestro equipo ya lo tiene en pantalla.' },
    preparing: { subject: 'Estamos preparando tu pedido #{id}', title: 'Tu pedido está en preparación', lead: 'Estamos preparando tus bebidas con mucho cariño.' },
    ready: { subject: 'Tu pedido #{id} está listo', title: '¡Tu pedido está listo!', lead: 'Ya puedes pasar a recogerlo. Muestra tu número de pedido en el mostrador.' },
    on_the_way: { subject: 'Tu pedido #{id} va en camino', title: 'Tu pedido va en camino', lead: 'Nuestro repartidor ya salió hacia tu dirección.' },
    delivered: { subject: 'Pedido #{id} entregado · ¡gracias!', title: '¡Que lo disfrutes!', lead: 'Tu pedido fue entregado. Gracias por elegir MEMIN.' },
    cancelled: { subject: 'Tu pedido #{id} fue cancelado', title: 'Tu pedido fue cancelado', lead: 'Si tienes dudas sobre la devolución de tu pago, escríbenos por WhatsApp.' }
  };

  function itemsTable(o) {
    var rows = o.items.map(function (it) {
      var opts = it.labels.map(function (l) { return esc(l.groupId === 'sugar' ? 'Azúcar ' + l.label : l.label) + (l.price ? ' (+' + esc(M.money(l.price)) + ')' : ''); }).join(' · ');
      return '<tr><td style="padding:10px 0;border-bottom:1px solid #ECE8D5;font:600 14px Arial,sans-serif;color:' + INK + '">' + it.qty + ' × ' + esc(it.name) +
        (opts ? '<div style="font:400 12px Arial,sans-serif;color:#5B5F86;margin-top:3px">' + opts + '</div>' : '') +
        (it.note ? '<div style="font:italic 12px Arial,sans-serif;color:#5B5F86;margin-top:3px">Nota: ' + esc(it.note) + '</div>' : '') +
        '</td><td align="right" style="padding:10px 0;border-bottom:1px solid #ECE8D5;font:600 14px Arial,sans-serif;color:' + INK + ';white-space:nowrap">' + esc(M.money(it.total)) + '</td></tr>';
    }).join('');
    var tot = function (label, val, strong) { return '<tr><td style="padding:4px 0;font:' + (strong ? '700 16px' : '400 13px') + ' Arial,sans-serif;color:' + INK + '">' + label + '</td><td align="right" style="padding:4px 0;font:' + (strong ? '700 16px' : '400 13px') + ' Arial,sans-serif;color:' + INK + '">' + val + '</td></tr>'; };
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">' + rows +
      tot('Subtotal', esc(M.money(o.subtotal))) +
      (o.promoDiscount ? tot('Promociones', '-' + esc(M.money(o.promoDiscount))) : '') +
      (o.couponDiscount ? tot('Cupón ' + esc(o.couponCode), '-' + esc(M.money(o.couponDiscount))) : '') +
      (o.mode === 'delivery' ? tot('Delivery', esc(M.money(o.deliveryFee))) : '') +
      tot('Total', esc(M.money(o.total)), true) + '</table>';
  }

  function shell(opts) {
    var s = S().db.settings;
    var logo = g.location ? new URL('../recursos/logos/memin-provisional.svg', g.location.href).href : '';
    return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(opts.subject) + '</title>' +
      '<style>@media (max-width:620px){.wrap{width:100%!important}.pad{padding:20px!important}}</style></head>' +
      '<body style="margin:0;padding:0;background:' + CREAM + '">' +
      '<div style="display:none;max-height:0;overflow:hidden">' + esc(opts.preheader || '') + '</div>' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + CREAM + '"><tr><td align="center" style="padding:24px 12px">' +
      '<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden">' +
      '<tr><td style="background:' + BLUE + ';padding:20px 32px" class="pad"><table role="presentation" width="100%"><tr><td><img src="' + logo + '" width="150" alt="MEMIN" style="display:block;background:' + CREAM + ';border-radius:10px;padding:6px 10px"></td>' +
      '<td align="right" style="font:700 12px Arial,sans-serif;color:' + PINK + ';letter-spacing:1px;text-transform:uppercase">' + esc(opts.badge || '') + '</td></tr></table></td></tr>' +
      '<tr><td class="pad" style="padding:32px">' + opts.body + '</td></tr>' +
      '<tr><td style="background:' + PINK + ';padding:20px 32px;font:400 12px/1.6 Arial,sans-serif;color:' + INK + '" class="pad">' +
      '<strong>MEMIN</strong> · ' + esc(s.tagline) + ' · ' + esc(s.city) + '<br>WhatsApp ' + esc(s.whatsapp) + ' · Instagram @memin.bo · TikTok @meminpoppings<br>' +
      '<span style="color:#5B5F86">Recibes este correo porque realizaste un pedido en MEMIN Online. Mensaje transaccional, no publicitario.</span></td></tr>' +
      '</table><div style="font:400 11px Arial,sans-serif;color:#8A8DA8;padding:12px">Correo simulado generado por el prototipo de MEMIN Online. No se envió a ningún destinatario real.</div></td></tr></table></body></html>';
  }

  function button(href, label) {
    return '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px 0"><tr><td style="background:' + BLUE + ';border-radius:999px"><a href="' + esc(href) + '" target="_blank" style="display:inline-block;padding:13px 26px;font:700 15px Arial,sans-serif;color:#ffffff;text-decoration:none">' + esc(label) + '</a></td></tr></table>';
  }

  function infoBlock(o) {
    var b = S().branch(o.branchId);
    var row = function (k, v) { return '<tr><td style="padding:3px 0;font:400 13px Arial,sans-serif;color:#5B5F86;width:130px">' + k + '</td><td style="padding:3px 0;font:600 13px Arial,sans-serif;color:' + INK + '">' + v + '</td></tr>'; };
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F8F6EC;border-radius:12px;padding:14px 16px;margin:16px 0"><tr><td><table role="presentation" width="100%">' +
      row('Pedido', '#' + esc(o.id)) + row('Cliente', esc(o.customer.name)) + row('Teléfono', esc(o.customer.phone)) +
      row('Sucursal', esc(b ? b.name : '')) + row('Modalidad', o.mode === 'delivery' ? 'Delivery' : 'Recojo en tienda') +
      (o.mode === 'delivery' ? row('Dirección', esc(o.address) + (o.reference ? ' (' + esc(o.reference) + ')' : '')) : '') +
      row('Estado', esc(S().statusLabel(o.status, o))) + row('Pago', esc((S().PAY[o.payment.status] || {}).label || '') + ' · QR PagosYA') +
      row('Tiempo estimado', o.eta + ' min') + (o.notes ? row('Observaciones', esc(o.notes)) : '') +
      '</table></td></tr></table>';
  }

  function clientEmail(event, o) {
    var t = CLIENT[event] || CLIENT.paid;
    var v = S().tplVars(o);
    var subject = t.subject.replace('{id}', o.id);
    var body = '<h1 style="margin:0 0 8px;font:700 24px Arial,sans-serif;color:' + BLUE + '">' + esc(t.title) + '</h1>' +
      '<p style="margin:0 0 4px;font:400 15px/1.6 Arial,sans-serif;color:' + INK + '">Hola ' + esc(o.customer.name.split(' ')[0]) + ', ' + esc(t.lead.charAt(0).toLowerCase() + t.lead.slice(1)) + '</p>' +
      infoBlock(o) + itemsTable(o) + button(v.enlace_seguimiento, 'Seguir mi pedido') +
      '<p style="margin:0;font:400 12px/1.6 Arial,sans-serif;color:#5B5F86">¿Dudas? Escríbenos por WhatsApp al ' + esc(S().db.settings.whatsapp) + ' indicando tu número de pedido.</p>';
    return { subject: subject, html: shell({ subject: subject, preheader: t.lead, badge: S().statusLabel(o.status, o), body: body }) };
  }

  function adminEmail(kind, o, extra) {
    extra = extra || {};
    var subject, title, lead, body;
    if (kind === 'notifError') {
      var f = extra.failed;
      subject = 'Error al enviar una notificación' + (f.orderId ? ' · pedido #' + f.orderId : '');
      body = '<h1 style="margin:0 0 8px;font:700 22px Arial,sans-serif;color:#B42318">Error de notificación</h1>' +
        '<p style="font:400 14px/1.6 Arial,sans-serif;color:' + INK + '">No se pudo entregar un mensaje de WhatsApp a <strong>' + esc(f.toName) + '</strong> (' + esc(f.to) + ').</p>' +
        '<p style="font:400 13px/1.6 Arial,sans-serif;color:#5B5F86">Detalle: ' + esc(f.error) + '<br>Puedes reintentar el envío desde Administración → Notificaciones.</p>';
      return { subject: subject, html: shell({ subject: subject, badge: 'Alerta', body: body }) };
    }
    var v = S().tplVars(o);
    if (kind === 'newOrder') { subject = 'Nuevo pedido confirmado #' + o.id + ' · ' + M.money(o.total); title = 'Nuevo pedido confirmado'; lead = 'El pago se confirmó automáticamente mediante QR. El pedido ya está en el panel operativo.'; }
    else if (kind === 'paymentIssue') { subject = 'Incidencia de pago · pedido #' + o.id; title = 'Incidencia de pago'; lead = (extra.reason || 'Se registró un problema con el pago') + '. Transacción ' + o.payment.txId + '. El cliente puede generar un nuevo QR.'; }
    else { subject = 'Pedido cancelado #' + o.id; title = 'Pedido cancelado'; lead = 'El pedido fue cancelado. Revisa si corresponde una devolución.'; }
    body = '<h1 style="margin:0 0 8px;font:700 22px Arial,sans-serif;color:' + (kind === 'newOrder' ? BLUE : '#B42318') + '">' + esc(title) + '</h1>' +
      '<p style="margin:0;font:400 14px/1.6 Arial,sans-serif;color:' + INK + '">' + esc(lead) + '</p>' + infoBlock(o) + itemsTable(o) + button(v.enlace_administracion, 'Ver pedido en el panel');
    return { subject: subject, html: shell({ subject: subject, badge: 'Administración', body: body }) };
  }

  M.notif = { clientEmail: clientEmail, adminEmail: adminEmail, CLIENT_EVENTS: CLIENT };
})(typeof window !== 'undefined' ? window : globalThis);
