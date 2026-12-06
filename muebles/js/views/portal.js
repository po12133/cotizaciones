/* Portal del cliente (módulo 17). Muestra solo información del proyecto del cliente:
   nunca costos internos, márgenes, mensajes internos ni observaciones internas. */
(function () {
  'use strict';
  var MP = window.MP, P = MP.P, U = MP.ui, esc = U.esc, ico = U.ico, $ = P.$, $$ = P.$$;
  var money = function (v) { return U.money(v); };
  var MILESTONES = [['Contacto', 0, 2], ['Medición', 3, 3], ['Diseño 3D', 4, 6], ['Cotización y aprobación', 7, 9], ['Fabricación', 10, 17], ['Transporte e instalación', 18, 19], ['Entrega', 20, 20], ['Garantía', 21, 21]];
  var TABS = [['resumen', 'Resumen', 'layout-dashboard', null], ['disenos', 'Diseños 3D', 'move-3d', 13], ['versiones', 'Versiones', 'git-compare-arrows', 16], ['cotizaciones', 'Cotizaciones', 'receipt', 10], ['pagos', 'Pagos', 'wallet', 11], ['mensajes', 'Mensajes', 'messages-square', 26], ['instalacion', 'Instalación', 'car', 27], ['documentos', 'Documentos', 'file-text', null], ['garantia', 'Garantía', 'shield-check', 29]];

  P.view('portal', { title: 'Portal del cliente', icon: 'user-round-check', module: 17, render: function (el, parts, q) {
    var pid = MP.store.get('portal-project', 'p1');
    var p = P.project(pid) || P.db.projects[0];
    var tab = parts[0] || 'resumen', cl = P.client(p.clientId), cfg = MP.config.get();
    var t = TABS.filter(function (x) { return x[0] === tab; })[0] || TABS[0];
    el.innerHTML = '<div class="portal-head"><div class="wrap"><div class="row between"><img src="' + esc(cfg.empresa.logoClaro || cfg.empresa.logo) + '" alt="' + esc(cfg.empresa.nombre) + '" style="height:34px"><label class="small portal-pick" style="color:rgba(255,255,255,.75)">Demostración · ver como cliente de: <select class="input" data-pp style="width:auto;display:inline-block;margin-left:6px">' + P.db.projects.map(function (x) { return '<option value="' + x.id + '"' + (x === p ? ' selected' : '') + '>' + esc(P.client(x.clientId).name + ' · ' + x.name) + '</option>'; }).join('') + '</select></label></div>' +
      '<span class="kicker" style="color:rgba(255,255,255,.7);display:block;margin-top:22px">Portal de clientes · ' + esc(p.code) + '</span><h1>Hola, ' + esc((cl.contact || cl.name).replace(/^(Ing|Lic|Dr|Dra|Abg)\.\s*/, '').split(' ')[0]) + '</h1><p class="muted">' + esc(p.name) + ' · ' + esc(p.address || '') + '</p></div></div>' +
      '<div class="wrap portal-body"><nav class="portal-nav" aria-label="Secciones del portal">' + TABS.map(function (x) { var on = !x[3] || P.has(x[3]); return '<a href="#/portal/' + x[0] + '" class="' + (x === t ? 'on' : '') + (on ? '' : ' off') + '"' + (x === t ? ' aria-current="page"' : '') + '>' + ico(x[2], 15) + x[1] + (on ? '' : ' ' + ico('lock', 11)) + '</a>'; }).join('') + '</nav><div data-pbody></div>' +
      '<p class="small muted" style="margin-top:18px;text-align:center">Acceso simulado para la demostración: en la plataforma final cada cliente ingresa con su propia cuenta y solo ve sus proyectos.</p></div>';
    $('[data-pp]', el).onchange = function () { MP.store.set('portal-project', this.value); P.render(); };
    var b = $('[data-pbody]', el);
    if (t[3] && !P.has(t[3])) { b.innerHTML = '<div class="portal-card"><div class="empty locked">' + ico('lock', 30) + '<h3>Sección no incluida</h3><p>Requiere el módulo ' + MP.catalog.pad(t[3]) + ' · ' + esc(MP.catalog.byId(t[3]).name) + '.</p></div></div>'; return; }
    VIEWS[t[0]](b, p, cl, q);
    MP.paintIcons(el);
  } });

  function card(title, inner, extra) { return '<div class="portal-card"' + (extra || '') + '>' + (title ? '<h2 style="font-size:1.25rem;margin-bottom:10px">' + title + '</h2>' : '') + inner + '</div>'; }
  function tbl(head, rows, empty) { return rows.length ? '<div class="table-wrap"><table class="tbl"><thead><tr>' + head.map(function (h) { return '<th' + (/^#/.test(h) ? ' class="num"' : '') + '>' + esc(h.replace(/^#/, '')) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' : '<p class="muted small">' + esc(empty) + '</p>'; }

  var VIEWS = {
    resumen: function (b, p) {
      var pr = P.projectProgress(p), st = P.stages();
      var nextInst = P.db.installations.filter(function (i) { return i.projectId === p.id && i.status !== 'Entregada'; })[0];
      var pendingVer = P.versionsOf(p.id).filter(function (v) { return v.status === 'En revisión'; })[0];
      var bal = P.db.payments.filter(function (x) { return x.projectId === p.id && !x.paidAt; });
      b.innerHTML = '<div class="grid g2">' + card('', '<div class="big-progress"><div class="ring" style="--p:' + pr + '"><b>' + pr + '%</b></div><div><span class="kicker">Etapa actual</span><h2 style="margin:2px 0">' + esc(st[p.stage]) + '</h2><p class="small muted">Entrega estimada: <b>' + U.fmtDate(p.due) + '</b></p></div></div>' +
          '<ul class="timeline" style="margin-top:16px">' + MILESTONES.map(function (m) { var cls = p.stage > m[2] ? 'done' : (p.stage >= m[1] ? 'cur' : ''); return '<li class="' + cls + '">' + esc(m[0]) + (cls === 'cur' ? ' <span class="badge info">En curso</span>' : '') + '</li>'; }).join('') + '</ul>') +
        '<div class="stack">' + (pendingVer && P.has(13) ? card('Tiene un diseño por revisar', '<p>La <b>versión ' + pendingVer.n + '</b> está lista. Revísela en 3D, deje observaciones o apruébela.</p><a class="btn primary" href="#/portal/disenos">' + ico('move-3d', 16) + 'Revisar diseño</a>') : '') +
          (nextInst && P.has(27) ? card('Instalación', '<p>' + ico('calendar-days', 15) + ' <b>' + U.fmtDate(nextInst.date) + '</b> a las ' + esc(nextInst.time) + '</p><p class="small muted">' + esc(nextInst.address) + '</p>') : '') +
          (bal.length && P.has(11) ? card('Próximo pago', '<p><b>' + money(bal[0].amount) + '</b> · ' + esc(bal[0].concept) + '<br><span class="small muted">Vence el ' + U.fmtDate(bal[0].due) + '</span></p><a class="btn" href="#/portal/pagos">Ver pagos</a>') : '') +
          card('Ambientes y muebles', p.rooms.map(function (r) { return '<h3 style="font-size:1rem;margin-top:8px">' + esc(r.name) + '</h3><ul class="small">' + r.furniture.map(function (f) { return '<li>' + esc(f.name) + ' · <span class="muted">' + esc(f.status) + '</span></li>'; }).join('') + '</ul>'; }).join('') || '<p class="muted small">Aún sin muebles definidos.</p>') + '</div></div>' +
        (p.clientVisibleImages && p.clientVisibleImages.length ? card('Imágenes del proyecto', '<div class="wb-gallery">' + p.clientVisibleImages.map(function (u) { return '<img src="' + esc(u) + '" alt="Imagen del proyecto" loading="lazy" style="border-radius:8px">'; }).join('') + '</div><p class="illus-note">Renders ilustrativos de la demostración.</p>', ' style="margin-top:14px"') : '');
    },
    disenos: function (b, p) {
      var vs = P.versionsOf(p.id), v = vs[vs.length - 1];
      if (!v) { b.innerHTML = card('Diseños 3D', '<p class="muted">El diseño 3D estará disponible cuando el diseñador publique la primera versión.</p>'); return; }
      b.innerHTML = card('Diseño 3D · versión ' + v.n + ' ' + P.statusBadge(v.status), '<p class="small muted">' + esc(v.changes) + '</p><div data-mount></div>' +
        (P.has(16) && v.status !== 'Aprobada' ? '<div class="row" style="margin-top:12px"><button class="btn primary" data-approve>' + ico('badge-check', 16) + 'Aprobar diseño</button><button class="btn" data-changes>' + ico('message-square-dot', 16) + 'Solicitar cambios</button></div>' : '') +
        '<p class="small muted" style="margin-top:8px">' + (P.has(14) ? 'Use «Agregar observación» y toque el punto exacto del mueble. ' : '') + (P.has(15) ? 'Use el botón de captura para dibujar sobre la imagen.' : '') + '</p>');
      P.design.mount($('[data-mount]', b), { projectId: p.id, versionId: v.id, asClient: true, allowObs: P.has(14), allowAnnot: P.has(15) });
      b.onclick = async function (e) {
        if (e.target.closest('[data-approve]')) { if (await P.design.approve(v, true)) P.render(); }
        if (e.target.closest('[data-changes]')) { if (await P.design.requestChanges(v, true)) P.render(); }
      };
    },
    versiones: function (b, p) {
      var vs = P.versionsOf(p.id).slice().reverse();
      b.innerHTML = card('Historial de versiones', tbl(['Versión', 'Cambios', 'Estado', 'Aprobación'], vs.map(function (v) { return '<tr><td><b>v' + v.n + '</b><div class="small muted">' + U.fmtDate(v.date) + '</div></td><td>' + esc(v.changes) + '</td><td>' + P.statusBadge(v.status) + '</td><td>' + (v.approvedBy ? esc(v.approvedBy) + '<div class="small muted">' + U.fmtDateTime(v.approvedAt) + '</div>' : (v.status === 'En revisión' ? '<a class="btn sm primary" href="#/portal/disenos">Revisar</a>' : '—')) + '</td></tr>'; }), 'Sin versiones publicadas.'));
    },
    cotizaciones: function (b, p) {
      var qs = P.db.quotes.filter(function (x) { return x.projectId === p.id && x.status !== 'Borrador'; });
      b.innerHTML = qs.length ? qs.map(function (x) { var t = P.quoteTotals(x); return card(esc(x.code) + ' · versión ' + x.version + ' ' + P.statusBadge(x.status), tbl(['Ambiente', 'Mueble', 'Material', '#Cant.', '#Subtotal'], x.items.map(function (i) { return '<tr><td>' + esc(i.room) + '</td><td>' + esc(i.desc) + '</td><td>' + esc(i.material) + '</td><td class="num">' + i.qty + '</td><td class="num">' + money(i.qty * i.price) + '</td></tr>'; }), '') + '<table class="sum-lines" style="margin-left:auto;margin-top:10px"><tr><td>Subtotal</td><td class="num">' + money(t.sub) + '</td></tr>' + (t.disc ? '<tr><td>Descuento</td><td class="num">' + money(-t.disc) + '</td></tr>' : '') + '<tr><td>Instalación y transporte</td><td class="num">' + money(t.extra) + '</td></tr><tr><td><b>Total</b></td><td class="num"><b>' + money(t.total) + '</b></td></tr></table><p class="small muted">' + esc(x.conditions) + '</p>' +
        (x.status === 'Enviada' ? '<div class="row"><button class="btn primary" data-qok="' + x.id + '">Aceptar cotización</button></div>' : ''), ' style="margin-bottom:12px"'); }).join('') : card('Cotizaciones', '<p class="muted">Aún no hay cotizaciones enviadas.</p>');
      b.onclick = async function (e) { var k = e.target.closest('[data-qok]'); if (!k) return; var x = P.find(P.db.quotes, k.dataset.qok); if (await U.confirm({ title: 'Aceptar cotización', text: '¿Acepta la cotización ' + x.code + ' por ' + money(P.quoteTotals(x).total) + '?', ok: 'Aceptar' })) { x.status = 'Aceptada'; P.sysMessage(p.id, 'El cliente aceptó la cotización ' + x.code + ' desde el portal.'); P.notify('El cliente aceptó la cotización ' + x.code + '.', 'app/cotizaciones'); P.save(); P.render(); U.toast('Cotización aceptada.', 'ok'); } };
    },
    pagos: function (b, p) {
      var ks = P.db.contracts.filter(function (k) { return k.projectId === p.id; }), ps = P.db.payments.filter(function (x) { return x.projectId === p.id; });
      var paid = ps.filter(function (x) { return x.paidAt; }).reduce(function (s, x) { return s + x.amount; }, 0), tot = ks.reduce(function (s, k) { return s + k.total; }, 0);
      b.innerHTML = '<div class="kpis"><div class="kpi"><span>Total del contrato</span><b>' + money(tot) + '</b></div><div class="kpi"><span>Pagado</span><b>' + money(paid) + '</b></div><div class="kpi"><span>Saldo</span><b>' + money(tot - paid) + '</b></div></div>' +
        card('Plan de pagos', tbl(['Concepto', 'Vence', '#Importe', 'Estado', 'Comprobante'], ps.map(function (x) { return '<tr><td>' + esc(x.concept) + '</td><td>' + U.fmtDate(x.due) + '</td><td class="num">' + money(x.amount) + '</td><td>' + P.statusBadge(P.payStatus(x)) + '</td><td>' + esc(x.receipt || '—') + '</td></tr>'; }), 'Sin pagos programados.') + '<p class="small muted" style="margin-top:8px">Para pagar, coordine con su asesor. El portal de la demostración no procesa pagos.</p>');
    },
    mensajes: function (b, p, cl) {
      function draw() {
        var ms = P.db.messages.filter(function (m) { return m.projectId === p.id && m.channel === 'cliente'; }).sort(function (a, c) { return a.date.localeCompare(c.date); });
        b.innerHTML = card('Mensajes con ' + esc(MP.config.get().empresa.nombre), '<div class="chat-msgs" style="max-height:50vh">' + (ms.map(function (m) { var mine = !m.author; return '<div class="msg ' + (mine ? 'mine' : '') + '"><div class="who"><b>' + esc(mine ? (m.clientName || 'Usted') : P.userName(m.author)) + '</b><span>' + U.fmtDateTime(m.date) + '</span></div>' + esc(m.text) + '</div>'; }).join('') || '<p class="muted small">Sin mensajes.</p>') + '</div><form class="row" data-send style="margin-top:10px"><textarea class="input" name="text" rows="2" style="flex:1" placeholder="Escriba su mensaje…" aria-label="Mensaje" required></textarea><button class="btn primary">' + ico('send', 16) + 'Enviar</button></form>');
        MP.paintIcons(b); var box = $('.chat-msgs', b); box.scrollTop = box.scrollHeight;
        $('[data-send]', b).onsubmit = function (e) { e.preventDefault(); var t = this.text.value.trim(); if (!t) return; P.db.messages.push({ id: U.uid('ms'), projectId: p.id, channel: 'cliente', area: 'Cliente', author: null, clientName: cl.contact || cl.name, text: t, date: new Date().toISOString(), mentions: [] }); P.notify('Mensaje del cliente en ' + p.name + ': «' + t.slice(0, 60) + '»', 'app/mensajes?proyecto=' + p.id + '&canal=cliente'); P.save(); draw(); U.toast('Mensaje enviado.', 'ok'); };
      }
      draw();
    },
    instalacion: function (b, p) {
      var is = P.db.installations.filter(function (i) { return i.projectId === p.id; });
      if (!is.length) { b.innerHTML = card('Instalación', '<p class="muted">La fecha de instalación se coordinará cuando los muebles estén terminados.</p>'); return; }
      b.innerHTML = is.map(function (i) { return card('Instalación del ' + U.fmtDate(i.date) + ' ' + P.statusBadge(i.status), '<dl class="kv"><dt>Hora</dt><dd>' + esc(i.time) + '</dd><dt>Dirección</dt><dd>' + esc(i.address) + '</dd><dt>Equipo</dt><dd>' + esc(i.team.map(P.userName).join(', ')) + '</dd><dt>Muebles</dt><dd>' + esc(i.items.join(', ')) + '</dd></dl>' + (i.status === 'Entregada' ? '<p class="small">Entregado y firmado por ' + esc(i.signedBy) + '.</p>' : '') + '<div data-ev="' + i.id + '"></div>', ' style="margin-bottom:12px"'); }).join('');
      is.forEach(function (i) {
        var host = $('[data-ev="' + i.id + '"]', b);
        var ph = (i.authorized || i.status === 'Entregada') ? i.photos : [];
        if (!ph.length) { host.innerHTML = '<p class="small muted">Las fotos de evidencia se muestran cuando usted autoriza su publicación.</p>'; return; }
        Promise.all(ph.map(function (x) { return /^assets\//.test(x) ? x : MP.files.url(x); })).then(function (urls) { host.innerHTML = '<h3 style="font-size:1rem">Evidencias</h3><div class="wb-gallery">' + urls.filter(Boolean).map(function (u) { return '<img src="' + esc(u) + '" alt="Evidencia de instalación" style="border-radius:8px">'; }).join('') + '</div>'; });
      });
    },
    documentos: function (b, p) {
      var docs = [];
      if (P.has(10)) P.db.quotes.filter(function (x) { return x.projectId === p.id && x.status !== 'Borrador'; }).forEach(function (x) { docs.push(['receipt', 'Cotización ' + x.code + ' v' + x.version, U.fmtDate(x.date), '#/portal/cotizaciones']); });
      if (P.has(11)) P.db.contracts.filter(function (k) { return k.projectId === p.id; }).forEach(function (k) { docs.push(['file-signature', 'Contrato ' + k.code, U.fmtDate(k.signedAt), '#/portal/pagos']); });
      P.versionsOf(p.id).filter(function (v) { return v.status === 'Aprobada'; }).forEach(function (v) { docs.push(['badge-check', 'Diseño aprobado · versión ' + v.n, U.fmtDate(v.approvedAt), '#/portal/versiones']); });
      P.db.installations.filter(function (i) { return i.projectId === p.id && i.status === 'Entregada'; }).forEach(function (i) { docs.push(['clipboard-check', 'Acta de entrega', U.fmtDate(i.deliveredAt), '#/portal/instalacion']); });
      b.innerHTML = card('Documentos', docs.length ? '<ul class="feed">' + docs.map(function (d) { return '<li><span class="avatar">' + ico(d[0], 14) + '</span><div><a href="' + d[3] + '"><b>' + esc(d[1]) + '</b></a><div class="small muted">' + d[2] + '</div></div></li>'; }).join('') + '</ul>' : '<p class="muted">Sin documentos todavía.</p>');
    },
    garantia: function (b, p) {
      var w = P.db.warranties.filter(function (x) { return x.projectId === p.id; })[0];
      if (!w) { b.innerHTML = card('Garantía', '<p class="muted">La garantía se activa al firmar el acta de entrega.</p>'); return; }
      var end = new Date(w.deliveredAt); end.setMonth(end.getMonth() + w.months);
      var surveyed = P.db.surveys.some(function (s) { return s.projectId === p.id; });
      b.innerHTML = '<div class="grid g2">' + card('Garantía vigente', '<p>' + ico('shield-check', 16) + ' Hasta el <b>' + U.fmtDate(end.toISOString().slice(0, 10)) + '</b> (' + w.months + ' meses desde la entrega).</p>' + tbl(['Fecha', 'Solicitud', 'Estado'], w.claims.map(function (c) { return '<tr><td>' + U.fmtDate(c.date) + '</td><td>' + esc(c.desc) + '</td><td>' + P.statusBadge(c.status) + '</td></tr>'; }), 'Sin solicitudes.') +
        '<form data-claim class="stack" style="margin-top:12px"><label class="field"><span>Solicitar atención de garantía</span><textarea name="desc" required placeholder="Describa el problema…"></textarea></label><button class="btn primary">' + ico('send', 16) + 'Enviar solicitud</button></form>') +
        card('Encuesta de satisfacción', surveyed ? '<p>' + ico('circle-check-big', 16) + ' ¡Gracias por su opinión!</p>' : '<form data-survey class="stack"><div class="row" role="radiogroup" aria-label="Calificación">' + [1, 2, 3, 4, 5].map(function (n) { return '<label class="check"><input type="radio" name="score" value="' + n + '"' + (n === 5 ? ' checked' : '') + '> ' + n + ' ★</label>'; }).join('') + '</div><label class="field"><span>Comentario</span><textarea name="comment"></textarea></label><button class="btn">Enviar encuesta</button></form>') + '</div>';
      var fc = $('[data-claim]', b); fc.onsubmit = function (e) { e.preventDefault(); var d = fc.desc.value.trim(); if (!d) return U.toast('Describa el problema.', 'warn'); w.claims.push({ id: U.uid('cl'), date: U.today(), desc: d, owner: 'u11', status: 'Abierta', visit: null, history: [{ date: U.today(), text: 'Solicitud registrada por el cliente desde el portal.' }] }); P.sysMessage(p.id, 'El cliente solicitó atención de garantía: «' + d.slice(0, 80) + '»'); P.notify('Nueva solicitud de garantía de ' + P.client(p.clientId).name + '.', 'app/garantias'); P.save(); P.render(); U.toast('Solicitud enviada.', 'ok'); };
      var fs = $('[data-survey]', b); if (fs) fs.onsubmit = function (e) { e.preventDefault(); P.db.surveys.push({ id: U.uid('sv'), projectId: p.id, date: U.today(), score: Number(fs.score.value), comment: fs.comment.value.trim() }); P.save(); P.render(); U.toast('Gracias por su opinión.', 'ok'); };
    }
  };
})();
