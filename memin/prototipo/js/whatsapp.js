/* MEMIN ONLINE — simulador de WhatsApp: muestra las notificaciones wa_staff y wa_client como chats. No envía nada. */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, icon = M.icon, U = S.util;
  var current = ui.param('chat') || '';
  var query = '';

  function chats() {
    var map = {};
    S.db.notifications.forEach(function (n) {
      if (n.channel !== 'wa_staff' && n.channel !== 'wa_client') return;
      var id = n.chat || (n.channel === 'wa_staff' ? 'admin' : 'client:' + n.to);
      var c = map[id] || (map[id] = { id: id, kind: id === 'test' || id === 'client:test' ? 't' : (n.channel === 'wa_client' ? 'c' : 's'), name: n.toName, to: n.to, msgs: [], unread: 0, failed: 0 });
      c.msgs.push(n);
      if (!n.read) c.unread++;
      if (n.status === 'failed') c.failed++;
    });
    return Object.keys(map).map(function (k) {
      var c = map[k];
      c.msgs.sort(function (a, b) { return a.at < b.at ? -1 : 1; });
      c.last = c.msgs[c.msgs.length - 1];
      return c;
    }).sort(function (a, b) { return a.last.at < b.last.at ? 1 : -1; });
  }

  function initials(name) { return String(name || '?').replace(/[·].*$/, '').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
  function preview(n) { return String(n.body || '').replace(/\*/g, '').split('\n')[0]; }
  function fmtBody(t) { return esc(t).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/_([^_\n]+)_/g, '<i>$1</i>'); }
  function ticks(n) {
    if (n.status === 'failed') return '<span class="err" title="No entregado">' + icon('circle-x', { size: 14 }) + '</span>';
    if (n.status === 'delivered') return '<span class="' + (n.read ? 'read' : '') + '" title="' + (n.read ? 'Leído' : 'Entregado') + '">' + icon('check-check', { size: 15 }) + '</span>';
    return '<span title="Enviado">' + icon('check', { size: 15 }) + '</span>';
  }

  function renderList(all) {
    var q = query.toLowerCase();
    var groups = [['s', 'Personal de MEMIN'], ['c', 'Clientes · módulo opcional'], ['t', 'Mensajes de prueba']];
    var html = groups.map(function (g) {
      var items = all.filter(function (c) { return c.kind === g[0] && (!q || (c.name + ' ' + c.to + ' ' + c.msgs.map(function (m) { return m.orderId || ''; }).join(' ')).toLowerCase().indexOf(q) >= 0); });
      if (!items.length && g[0] !== 'c') return '';
      return '<div class="sim-group">' + g[1] + '</div>' + (items.length ? items.map(function (c) {
        return '<button class="sim-item" data-chat="' + esc(c.id) + '" aria-current="' + (c.id === current) + '"><span class="av ' + c.kind + '">' + esc(initials(c.name)) + '</span><span class="txt"><span class="top"><b>' + esc(c.name) + '</b><small>' + U.fmtTime(c.last.at) + '</small></span><span class="prev">' + ticks(c.last) + '<span>' + esc(preview(c.last)) + '</span>' + (c.failed ? '<span class="err" title="' + c.failed + ' sin entregar">' + icon('triangle-alert', { size: 14 }) + '</span>' : '') + (c.unread ? '<span class="unread">' + c.unread + '</span>' : '') + '</span></span></button>';
      }).join('') : '<div class="sim-empty" style="padding:14px;font-size:.82rem">' + (S.db.settings.modules.waClients ? 'Aún no hay mensajes a clientes. Solo se envían si el cliente acepta recibirlos en el checkout.' : 'El módulo opcional de WhatsApp a clientes está desactivado. Actívalo en Notificaciones para probarlo.') + '</div>');
    }).join('');
    ui.$('#list').innerHTML = html || '<div class="sim-empty">Sin resultados</div>';
  }

  function renderChat(all) {
    var c = all.find(function (x) { return x.id === current; });
    ui.$('#app').classList.toggle('has-open', !!c);
    if (!c) { ui.$('#main').innerHTML = '<div class="sim-empty"><div>' + icon('message-circle', { size: 56 }) + '<p><b>Elige un chat</b><br>Cada pedido pagado genera un aviso al administrador y al encargado de la sucursal.</p></div></div>'; return; }
    var lastDay = '';
    var rows = c.msgs.map(function (n) {
      var d = U.fmtDate(n.at), day = d !== lastDay ? '<div class="wa-day">' + (U.sameDay(n.at, new Date()) ? 'Hoy' : d) + '</div>' : '';
      lastDay = d;
      return day + '<div class="wa-msg' + (n.status === 'failed' ? ' failed' : '') + '" data-n="' + n.id + '">' +
        '<span class="tag">' + (n.test ? 'Mensaje de prueba' : (n.channel === 'wa_client' ? 'Plantilla de utilidad · cliente' : 'Plantilla de utilidad · personal')) + '</span>' +
        '<div class="body">' + fmtBody(n.body) + '</div>' +
        '<div class="meta">' + U.fmtTime(n.at) + ticks(n) + '</div>' +
        (n.link ? '<a class="cta" href="' + esc(n.link) + '" target="_blank" rel="noopener">' + icon('external-link', { size: 15 }) + (n.channel === 'wa_client' ? 'Ver mi pedido' : 'Abrir en el panel') + '</a>' : '') +
        (n.status === 'failed' ? '<div class="wa-fail">' + icon('triangle-alert', { size: 14 }) + '<span>' + esc(n.error) + (n.attempts > 1 ? ' · intentos: ' + n.attempts : '') + '</span><button class="btn sm secondary" data-retry="' + n.id + '">' + icon('refresh-cw', { size: 14 }) + 'Reintentar</button></div>' : '') +
        (n.retriedAt ? '<div class="tiny muted">Reenviado ' + U.fmtTime(n.retriedAt) + ' · intento ' + n.attempts + '</div>' : '') +
        '</div>';
    }).join('');
    ui.$('#main').innerHTML = '<div class="sim-main-head"><button class="btn sm ghost icon sim-back" data-back aria-label="Volver a los chats">' + icon('arrow-left', { size: 18 }) + '</button><span class="av" style="background:' + (c.kind === 'c' ? '#B8478F' : c.kind === 't' ? '#6B7280' : 'var(--blue)') + '">' + esc(initials(c.name)) + '</span><span class="who"><b>' + esc(c.name) + '</b><small>' + esc(c.to) + ' · ' + c.msgs.length + ' mensaje' + (c.msgs.length === 1 ? '' : 's') + '</small></span></div>' +
      '<div class="wa-thread" id="thread"><div class="wa-sys">' + icon('lock', { size: 12, cls: 'inl' }) + ' Mensajes automáticos de <b>MEMIN Online</b> mediante la API oficial de WhatsApp Business (simulado). ' + (c.kind === 'c' ? 'El cliente aceptó recibirlos en el checkout.' : 'Destinatario configurado en el panel.') + '</div>' + rows + '</div>' +
      '<div class="wa-compose">' + icon('info', { size: 16 }) + '<span class="fake">Canal solo de notificaciones automáticas</span></div>';
    var th = ui.$('#thread'); th.scrollTop = th.scrollHeight;
    // marcar como leídos (sin re-renderizar en bucle)
    var changed = false;
    c.msgs.forEach(function (n) { if (!n.read && n.status !== 'failed') { n.read = true; changed = true; } });
    if (changed) S.save('notif:read');
  }

  function render() {
    var all = chats();
    if (!current && all.length && window.innerWidth > 820) current = all[0].id;
    renderList(all);
    renderChat(all);
    M.paintIcons();
  }

  function open(id) {
    current = id;
    var url = new URL(location.href);
    if (id) url.searchParams.set('chat', id); else url.searchParams.delete('chat');
    history.replaceState(null, '', url);
    render();
  }

  document.addEventListener('click', function (e) {
    var it = e.target.closest('[data-chat]'); if (it) return open(it.dataset.chat);
    if (e.target.closest('[data-back]')) return open('');
    var r = e.target.closest('[data-retry]');
    if (r) { var res = S.retryNotif(r.dataset.retry); ui.toast(res.ok ? 'Mensaje reenviado (simulado)' : 'No se pudo reintentar', res.ok ? 'ok' : 'error'); render(); }
  });
  ui.$('#q').addEventListener('input', function (e) { query = e.target.value.trim(); renderList(chats()); M.paintIcons(); });
  S.onChange(function (m) { if (m.type === 'db' && !(m.local && m.reason === 'notif:read')) render(); });
  render();
})();
