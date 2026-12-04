/* MEMIN ONLINE — bandeja de correo simulada: correos al cliente y a administración. No envía nada. */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, icon = M.icon, U = S.util;
  var box = ui.param('buzon') === 'cliente' ? 'cliente' : 'admin';
  var para = ui.param('para') || '';
  var current = ui.param('id') || '';
  var query = '';

  var STATUS = { sent: ['Entregado al servidor', 'ok'], failed: ['Rebotado', 'danger'], delivered: ['Entregado', 'ok'] };

  function mails() {
    var ch = box === 'admin' ? 'email_admin' : 'email_client';
    return S.db.notifications.filter(function (n) { return n.channel === ch; });
  }
  function recipients(list) {
    var seen = {}, out = [];
    list.forEach(function (n) { if (!seen[n.to]) { seen[n.to] = 1; out.push({ to: n.to, name: n.toName }); } });
    return out;
  }
  function sync() {
    var url = new URL(location.href);
    url.searchParams.set('buzon', box);
    if (para) url.searchParams.set('para', para); else url.searchParams.delete('para');
    if (current) url.searchParams.set('id', current); else url.searchParams.delete('id');
    history.replaceState(null, '', url);
  }

  function render() {
    var all = mails();
    ui.$$('[data-box]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.box === box); });
    var rs = recipients(all);
    if (para && !rs.some(function (r) { return r.to === para; })) rs.unshift({ to: para, name: para });
    ui.$('#para').innerHTML = '<option value="">' + (box === 'admin' ? 'Todos los destinatarios' : 'Todos los clientes (' + rs.length + ')') + '</option>' + rs.map(function (r) { return '<option value="' + esc(r.to) + '">' + esc(r.name && r.name !== r.to ? r.name + ' · ' + r.to : r.to) + '</option>'; }).join('');
    ui.$('#para').value = para;
    var q = query.toLowerCase();
    var list = all.filter(function (n) { return (!para || n.to === para) && (!q || ((n.subject || '') + ' ' + (n.orderId || '') + ' ' + n.toName).toLowerCase().indexOf(q) >= 0); });
    if (!current && list.length && window.innerWidth > 820) current = list[0].id;
    ui.$('#list').innerHTML = list.length ? list.slice(0, 150).map(function (n) {
      return '<button class="sim-item mail-item' + (n.read ? '' : ' unseen') + '" data-mail="' + n.id + '" aria-current="' + (n.id === current) + '"><span class="av">' + icon(n.event === 'notifError' ? 'triangle-alert' : 'mail', { size: 18 }) + '</span><span class="txt"><span class="top"><b>MEMIN Online</b><small>' + (U.sameDay(n.at, new Date()) ? U.fmtTime(n.at) : U.fmtDate(n.at)) + '</small></span><span class="subj">' + esc(n.subject) + '</span><span class="prev"><span>Para: ' + esc(n.toName || n.to) + '</span>' + (n.status === 'failed' ? '<span class="err">' + icon('circle-x', { size: 14 }) + '</span>' : '') + '</span></span></button>';
    }).join('') + (list.length > 150 ? '<div class="sim-empty tiny">Mostrando los 150 más recientes</div>' : '') :
      '<div class="sim-empty"><div>' + icon('inbox', { size: 40 }) + '<p>' + (box === 'cliente' ? 'No hay correos para este cliente. Se envían solo si deja su correo en el checkout.' : 'Sin correos de administración.') + '</p></div></div>';

    var n = all.find(function (x) { return x.id === current; });
    ui.$('#app').classList.toggle('has-open', !!n);
    if (!n) { ui.$('#main').innerHTML = '<div class="sim-empty"><div>' + icon('mail', { size: 56 }) + '<p><b>Selecciona un correo</b><br>Aquí se ve tal como lo recibiría el destinatario.</p></div></div>'; M.paintIcons(); sync(); return; }
    var st = STATUS[n.status] || [n.status, 'muted'];
    ui.$('#main').innerHTML = '<div class="mail-head"><div class="row" style="gap:8px;align-items:flex-start"><button class="btn sm ghost icon sim-back" data-back aria-label="Volver a la bandeja">' + icon('arrow-left', { size: 18 }) + '</button><h2 style="flex:1">' + esc(n.subject) + '</h2><span class="badge ' + st[1] + '">' + st[0] + '</span></div>' +
      '<dl><dt>De</dt><dd>' + esc(S.db.settings.mail.from) + '</dd><dt>Para</dt><dd>' + esc(n.toName ? n.toName + ' <' + n.to + '>' : n.to) + '</dd><dt>Fecha</dt><dd>' + U.fmtDateTime(n.at) + '</dd>' + (n.orderId ? '<dt>Pedido</dt><dd><a href="admin.html#/pedidos/' + esc(n.orderId) + '" target="_blank">' + esc(n.orderId) + '</a></dd>' : '') + (n.test ? '<dt>Tipo</dt><dd>Correo de prueba</dd>' : '') + '</dl></div>' +
      '<iframe class="mail-frame" id="frame" title="Contenido del correo" sandbox="allow-popups allow-popups-to-escape-sandbox"></iframe>';
    var html = n.html || '<p>(sin contenido)</p>';
    ui.$('#frame').srcdoc = '<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank"></head><body style="margin:0;background:#F3F4F8">' + html + '</body></html>';
    if (!n.read) { n.read = true; S.save('notif:read'); }
    M.paintIcons();
    sync();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-box]');
    if (b) { box = b.dataset.box; para = ''; current = ''; render(); return; }
    var m = e.target.closest('[data-mail]');
    if (m) { current = m.dataset.mail; render(); return; }
    if (e.target.closest('[data-back]')) { current = ''; render(); }
  });
  ui.$('#para').addEventListener('change', function (e) { para = e.target.value; current = ''; render(); });
  ui.$('#q').addEventListener('input', function (e) { query = e.target.value.trim(); current = ''; render(); });
  S.onChange(function (m) { if (m.type === 'db' && !(m.local && m.reason === 'notif:read')) render(); });
  render();
})();
