/* MEMIN ONLINE — panel operativo (Kanban) para el personal: alertas, tiempos, avance de estados y comandas. */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, money = M.money, icon = M.icon;
  var PREF = 'memin:ops-branch';
  var u = S.currentUser();
  var branch = sessionStorage.getItem(PREF) || (u.branchId || '');
  var audio = null, soundOn = false;
  var fresh = {}; // pedidos recién llegados (resaltados)

  var COLS = [
    { id: 'new', title: 'Nuevos', ico: 'bell-ring', st: ['paid', 'received'] },
    { id: 'prep', title: 'En preparación', ico: 'chef-hat', st: ['preparing'] },
    { id: 'ready', title: 'Listos', ico: 'package', st: ['ready', 'on_the_way'] },
    { id: 'done', title: 'Entregados', ico: 'circle-check', st: ['delivered'] }
  ];
  var ACTION = {
    paid: ['received', 'Aceptar pedido', 'check'],
    received: ['preparing', 'Iniciar preparación', 'chef-hat'],
    preparing: ['ready', 'Marcar como listo', 'package'],
    on_the_way: ['delivered', 'Marcar entregado', 'circle-check']
  };

  function since(o) { var t = o.payment.confirmedAt || o.createdAt; return Math.max(0, Math.floor((Date.now() - new Date(t)) / 1000)); }
  function mmss(s) { var m = Math.floor(s / 60); return m >= 60 ? Math.floor(m / 60) + 'h ' + S.util.pad(m % 60) : m + ':' + S.util.pad(s % 60); }

  function ticket(o) {
    var a = o.status === 'ready' ? (o.mode === 'delivery' ? ['on_the_way', 'Enviar con repartidor', 'bike'] : ['delivered', 'Entregado al cliente', 'circle-check']) : ACTION[o.status];
    var el = since(o), late = o.status !== 'delivered' && el > o.eta * 60;
    var b = S.branch(o.branchId);
    return '<article class="ticket' + (fresh[o.id] ? ' is-new' : '') + (late ? ' late' : '') + (o.status === 'delivered' ? ' done' : '') + '" data-id="' + o.id + '">' +
      '<div class="t-head"><b>#' + esc(o.id.replace('MEM-', '')) + '</b>' + ui.statusBadge(o.status, o) + '<span class="t-time" data-since="' + (o.payment.confirmedAt || o.createdAt) + '" data-eta="' + o.eta + '" title="Tiempo desde la confirmación del pago">' + (o.status === 'delivered' ? S.util.fmtTime(o.history[o.history.length - 1].at) : mmss(el)) + '</span></div>' +
      '<div class="t-meta"><span>' + icon('clock', { size: 12, cls: 'inl' }) + ' ' + S.util.fmtTime(o.payment.confirmedAt || o.createdAt) + '</span><span>' + icon('user', { size: 12, cls: 'inl' }) + ' ' + esc(o.customer.name) + '</span><span>' + (o.mode === 'delivery' ? icon('bike', { size: 12, cls: 'inl' }) + ' Delivery' : icon('store', { size: 12, cls: 'inl' }) + ' Recojo') + '</span>' + (branch ? '' : '<span>' + icon('map-pin', { size: 12, cls: 'inl' }) + ' ' + esc(b.name) + '</span>') + '<span class="badge ' + (o.payment.status === 'confirmed' ? 'ok' : 'warn') + '">' + (o.payment.status === 'confirmed' ? 'Pagado QR' : 'Pago ' + S.PAY[o.payment.status].label) + '</span></div>' +
      '<ul class="t-items">' + o.items.map(function (it) { return '<li><span class="q">' + it.qty + '×</span>' + esc(it.name) + '<small>' + esc(it.labels.map(function (l) { return (l.groupId === 'sugar' ? 'Azúcar ' : '') + l.label; }).join(' · ')) + '</small>' + (it.note ? '<small><b>Nota:</b> ' + esc(it.note) + '</small>' : '') + '</li>'; }).join('') + '</ul>' +
      (o.notes ? '<div class="t-note">' + icon('triangle-alert', { size: 12, cls: 'inl' }) + ' ' + esc(o.notes) + '</div>' : '') +
      (o.mode === 'delivery' && o.status !== 'delivered' ? '<div class="t-meta">' + icon('map-pin', { size: 12, cls: 'inl' }) + ' ' + esc(o.address) + '</div>' : '') +
      '<div class="t-actions">' + (a ? '<button class="btn sm" data-adv="' + a[0] + '">' + icon(a[2], { size: 16 }) + esc(a[1]) + '</button>' : '') + '<button class="btn sm secondary icon" data-print aria-label="Imprimir comanda">' + icon('printer', { size: 16 }) + '</button></div></article>';
  }

  function render() {
    var today = new Date();
    var orders = S.db.orders.filter(function (o) { return (!branch || o.branchId === branch) && o.payment.status === 'confirmed'; });
    ui.$('#board').innerHTML = COLS.map(function (c) {
      var list = orders.filter(function (o) { return c.st.indexOf(o.status) >= 0 && (c.id !== 'done' || S.util.sameDay(o.history[o.history.length - 1].at, today)); });
      list.sort(function (a, b) { return c.id === 'done' ? (b.history[b.history.length - 1].at > a.history[a.history.length - 1].at ? 1 : -1) : (a.payment.confirmedAt > b.payment.confirmedAt ? 1 : -1); });
      if (c.id === 'done') list = list.slice(0, 8);
      return '<section class="col ' + c.id + '" aria-label="' + c.title + '"><div class="col-head">' + icon(c.ico, { size: 20 }) + c.title + '<span class="n">' + list.length + '</span></div>' +
        (list.length ? list.map(ticket).join('') : '<div class="col-empty">' + (c.id === 'new' ? 'Sin pedidos nuevos. Te avisaremos al llegar uno.' : 'Vacío') + '</div>') + '</section>';
    }).join('');
    M.paintIcons();
  }

  function tickTimes() {
    ui.$('#clock').textContent = S.util.fmtTime(new Date());
    ui.$$('.t-time[data-since]').forEach(function (el) {
      var t = el.closest('.ticket');
      if (t.classList.contains('done')) return;
      var s = Math.max(0, Math.floor((Date.now() - new Date(el.dataset.since)) / 1000));
      el.textContent = mmss(s);
      t.classList.toggle('late', s > Number(el.dataset.eta) * 60);
    });
  }

  function beep() {
    if (!soundOn || !audio) return;
    var t = audio.currentTime;
    [880, 1175, 1568].forEach(function (f, i) {
      var o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + i * 0.16); g.gain.exponentialRampToValueAtTime(0.3, t + i * 0.16 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.16 + 0.3);
      o.connect(g); g.connect(audio.destination); o.start(t + i * 0.16); o.stop(t + i * 0.16 + 0.32);
    });
  }

  ui.$('#ops-branch').innerHTML = '<option value="">Todas las sucursales</option>' + S.db.branches.map(function (b) { return '<option value="' + b.id + '">' + esc(b.name) + '</option>'; }).join('');
  ui.$('#ops-branch').value = branch;
  ui.$('#ops-branch').addEventListener('change', function (e) { branch = e.target.value; sessionStorage.setItem(PREF, branch); render(); });
  ui.$('#sound').addEventListener('click', function (e) {
    var b = e.currentTarget;
    if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (err) { ui.toast('Este navegador no permite sonido', 'error'); return; } }
    soundOn = !soundOn;
    if (soundOn) { audio.resume(); beep(); }
    b.setAttribute('aria-pressed', soundOn);
    b.classList.toggle('sound-off', !soundOn);
    b.innerHTML = icon(soundOn ? 'volume-2' : 'volume-x', { size: 16 }) + (soundOn ? 'Sonido activo' : 'Activar sonido');
  });
  ui.$('#fs').addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () { ui.toast('Pantalla completa no disponible', 'warn'); });
  });
  document.addEventListener('fullscreenchange', function () { ui.$('#fs').innerHTML = icon(document.fullscreenElement ? 'minimize' : 'maximize', { size: 16 }) + (document.fullscreenElement ? 'Salir' : 'Pantalla completa'); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-id]'); if (!t) return;
    var o = S.order(t.dataset.id);
    delete fresh[o.id];
    var adv = e.target.closest('[data-adv]');
    if (adv) { var r = S.setStatus(o.id, adv.dataset.adv, S.currentUser().name); if (r.ok) ui.toast('#' + o.id + ' → ' + S.statusLabel(adv.dataset.adv, o)); else ui.toast(r.msg || 'No se pudo actualizar', 'error'); render(); }
    if (e.target.closest('[data-print]')) M.printComanda(o);
  });

  S.onChange(function (m) {
    if (m.reason === 'order:paid' && !m.local) {
      var o = S.order(m.orderId);
      if (o && (!branch || o.branchId === branch)) { fresh[o.id] = true; beep(); ui.toast('Nuevo pedido #' + o.id + ' · ' + money(o.total), 'info'); setTimeout(function () { delete fresh[o.id]; render(); }, 30000); }
    }
    if (m.type === 'db') render();
  });
  render();
  tickTimes();
  setInterval(tickTimes, 1000);
})();
