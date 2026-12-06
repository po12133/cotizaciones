/* Instalación y posventa: instalaciones (27), entregas y conformidad (28), garantías (29),
   costos y rentabilidad (31), reportes gerenciales (32). */
(function () {
  'use strict';
  var MP = window.MP, P = MP.P, U = MP.ui, esc = U.esc, ico = U.ico, $ = P.$, $$ = P.$$;
  var money = function (v) { return U.money(v); };
  var COST_KEYS = ['Materiales', 'Mano de obra', 'Diseño', 'Transporte', 'Instalación', 'Adicionales'];
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }

  // ── Instalaciones (27) ──
  P.view('instalaciones', { title: 'Instalaciones', icon: 'car', module: 27, render: function (el, parts, q) {
    if (parts[0]) return installDetail(el, parts[0]);
    if (q.id) { P.go('app/instalaciones/' + q.id); return; }
    var body = P.page(el, { kicker: 'Módulo 27 · Instalación', title: 'Programación de instalaciones', sub: 'Equipo asignado, herramientas, lista de verificación, registro de horarios, fotos e incidencias.' });
    var installers = P.db.users.filter(function (u) { return u.role === 'instalador'; });
    P.crud({ el: body, search: ['address', 'contact', function (i) { var p = P.project(i.projectId); return p ? p.name : ''; }], filters: [{ k: 'status', label: 'Estado', options: ['Programada', 'En curso', 'Entregada'] }],
      rows: function () { return P.db.installations.slice().sort(function (a, b) { return a.date.localeCompare(b.date); }); },
      columns: [{ label: 'Fecha', html: function (i) { return '<b>' + U.fmtDate(i.date) + '</b> ' + esc(i.time); } }, { label: 'Proyecto', html: function (i) { var p = P.project(i.projectId); return esc(p ? p.name : '—') + '<div class="small muted">' + esc(i.address) + '</div>'; } }, { label: 'Equipo', html: function (i) { return esc(i.team.map(P.userName).join(', ')); } }, { label: 'Checklist', num: true, html: function (i) { return i.checklist.filter(function (c) { return c.done; }).length + '/' + i.checklist.length; } }, { label: 'Estado', html: function (i) { return P.statusBadge(i.status); } }],
      rowActions: function () { return '<button class="btn sm" data-act="open">Abrir</button> '; }, onAction: function (a, i) { if (a === 'open') P.go('app/instalaciones/' + i.id); },
      fields: [{ k: 'projectId', label: 'Proyecto', type: 'select', options: P.projectOptions() }, { k: 'date', label: 'Fecha', type: 'date', required: true }, { k: 'time', label: 'Hora', type: 'time', required: true }, { k: 'lead', label: 'Instalador principal', type: 'select', options: installers.map(function (u) { return [u.id, u.name]; }) }, { k: 'helper', label: 'Ayudante', type: 'select', options: [['', '—']].concat(installers.map(function (u) { return [u.id, u.name]; })) }, { k: 'address', label: 'Dirección', full: true }, { k: 'contact', label: 'Contacto en sitio', full: true }, { k: 'tools', label: 'Herramientas (separadas por coma)', full: true, def: 'Taladro, Nivel láser, Escalera, Tarugos' }],
      newDefaults: function () { var p = P.project('p1'); return { projectId: 'p1', date: U.addDays(U.today(), 7), time: '09:00', lead: 'u11', address: p.address, contact: P.client(p.clientId).contact }; },
      toForm: function (i) { return Object.assign({}, i, { lead: i.team[0], helper: i.team[1] || '', tools: i.tools.join(', ') }); },
      onCreate: function (v) {
        var p = P.project(v.projectId);
        var i = { id: U.uid('in'), projectId: v.projectId, date: v.date, time: v.time, team: [v.lead].concat(v.helper && v.helper !== v.lead ? [v.helper] : []), address: v.address || p.address, contact: v.contact, items: p.rooms.reduce(function (a, r) { return a.concat(r.furniture.map(function (f) { return f.name; })); }, []), tools: v.tools.split(',').map(function (s) { return s.trim(); }).filter(Boolean), checklist: ['Muebles completos según orden', 'Nivelación', 'Fijación a muro', 'Limpieza final', 'Revisión con el cliente'].map(function (t) { return { t: t, done: false }; }), timeLog: [], photos: [], incidents: [], pending: [], signature: null, signedBy: '', status: 'Programada' };
        P.db.installations.push(i);
        if (P.has(7)) P.db.events.push({ id: U.uid('e'), date: v.date, time: v.time, type: 'Instalación', title: 'Instalación · ' + p.name, clientId: p.clientId, projectId: p.id, userId: v.lead, location: i.address, done: false, reminder: true });
        if (p.stage < 19 && p.stage >= 18) p.stage = 19;
        P.sysMessage(p.id, 'Instalación programada para el ' + U.fmtDate(v.date) + ' a las ' + v.time + '.');
        P.log('Programó la instalación de ' + p.code + '.');
      },
      onUpdate: function (i, v) { Object.assign(i, { projectId: v.projectId, date: v.date, time: v.time, team: [v.lead].concat(v.helper && v.helper !== v.lead ? [v.helper] : []), address: v.address, contact: v.contact, tools: v.tools.split(',').map(function (s) { return s.trim(); }).filter(Boolean) }); },
      onDelete: function (i) { P.db.installations = P.db.installations.filter(function (x) { return x !== i; }); }, label: function (i) { return 'instalación del ' + U.fmtDate(i.date); }, addLabel: 'Programar instalación' });
  } });
  function installDetail(el, id) {
    var i = P.find(P.db.installations, id);
    if (!i) { el.innerHTML = '<div class="pad"><div class="empty">Instalación no encontrada.</div></div>'; return; }
    var p = P.project(i.projectId);
    var body = P.page(el, { kicker: (p ? p.code : '') + ' · Módulo 27', title: 'Instalación · ' + (p ? p.name : ''), sub: U.fmtDate(i.date) + ' · ' + esc(i.time) + ' · ' + esc(i.address),
      actions: '<a class="btn" href="#/app/instalaciones">' + ico('arrow-left', 16) + 'Instalaciones</a>' + (P.has(28) ? '<a class="btn primary" href="#/app/entregas?id=' + i.id + '">' + ico('file-signature', 16) + 'Acta de entrega</a>' : '') });
    function draw() {
      body.innerHTML = '<div class="grid g2"><div class="stack"><div class="card"><dl class="kv"><dt>Estado</dt><dd>' + P.statusBadge(i.status) + '</dd><dt>Equipo</dt><dd>' + esc(i.team.map(P.userName).join(', ')) + '</dd><dt>Contacto</dt><dd>' + esc(i.contact) + '</dd><dt>Muebles</dt><dd>' + esc(i.items.join(', ')) + '</dd><dt>Herramientas</dt><dd>' + esc(i.tools.join(', ')) + '</dd></dl></div>' +
        '<div class="card"><h3>Lista de verificación</h3><ul style="list-style:none;padding:0;margin:8px 0">' + i.checklist.map(function (c, k) { return '<li style="padding:5px 0"><label class="check"><input type="checkbox" data-chk="' + k + '"' + (c.done ? ' checked' : '') + '> ' + esc(c.t) + '</label></li>'; }).join('') + '</ul><button class="btn sm" data-addchk>' + ico('plus', 13) + 'Ítem</button></div>' +
        '<div class="card"><h3>Registro de horarios</h3><div class="row" style="margin:8px 0">' + ['Llegada', 'Inicio', 'Pausa', 'Fin de instalación'].map(function (t) { return '<button class="btn sm" data-time="' + t + '">' + ico('clock', 13) + t + '</button>'; }).join('') + '</div><ul class="timeline">' + (i.timeLog.map(function (t) { return '<li class="done">' + esc(t.text) + '<div class="small muted">' + U.fmtDateTime(t.at) + '</div></li>'; }).join('') || '<li class="muted small">Sin registros.</li>') + '</ul></div></div>' +
        '<div class="stack"><div class="card"><h3>Fotos</h3><div class="annot-thumbs" data-photos></div><button class="btn sm" data-photo style="margin-top:8px">' + ico('camera', 13) + 'Agregar foto</button><label class="check small" style="margin-left:8px"><input type="checkbox" data-auth' + (i.authorized ? ' checked' : '') + '> Cliente autoriza mostrar fotos en su portal</label></div>' +
        '<div class="card"><h3>Incidencias</h3><ul class="small">' + (i.incidents.map(function (x) { return '<li>' + U.fmtDateTime(x.date) + ' · ' + esc(x.text) + '</li>'; }).join('') || '<li class="muted">Sin incidencias.</li>') + '</ul><button class="btn sm" data-inc>' + ico('triangle-alert', 13) + 'Registrar incidencia</button></div>' +
        '<div class="card"><h3>Pendientes</h3><ul class="small">' + (i.pending.map(function (x, k) { return '<li>' + esc(x) + ' <button class="btn sm ghost" data-rmpend="' + k + '" aria-label="Quitar">' + ico('x', 12) + '</button></li>'; }).join('') || '<li class="muted">Sin pendientes.</li>') + '</ul><button class="btn sm" data-pend>' + ico('plus', 13) + 'Agregar pendiente</button></div></div></div>';
      MP.paintIcons(body); photos();
    }
    async function photos() {
      var host = $('[data-photos]', body);
      var urls = await Promise.all(i.photos.map(function (ph) { return /^assets\//.test(ph) ? ph : MP.files.url(ph); }));
      host.innerHTML = urls.filter(Boolean).map(function (u) { return '<img src="' + esc(u) + '" alt="Foto de instalación" style="width:100%;border-radius:6px">'; }).join('') || '<p class="small muted">Sin fotos.</p>';
    }
    body.addEventListener('change', function (e) {
      var c = e.target;
      if (c.dataset.chk) { i.checklist[c.dataset.chk].done = c.checked; if (i.status === 'Programada') i.status = 'En curso'; P.save(); }
      if (c.hasAttribute('data-auth')) { i.authorized = c.checked; P.save(); U.toast(c.checked ? 'Fotos visibles en el portal del cliente.' : 'Fotos ocultas para el cliente.', 'ok'); }
    });
    body.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.time) { i.timeLog.push({ at: new Date().toISOString(), text: b.dataset.time }); if (i.status === 'Programada') i.status = 'En curso'; if (p && p.stage < 19) p.stage = 19; P.save(); draw(); }
      if (b.hasAttribute('data-addchk')) { var v = await U.formModal({ title: 'Nuevo ítem', fields: [{ k: 't', label: 'Ítem', required: true, full: true }] }); if (v) { i.checklist.push({ t: v.t, done: false }); P.save(); draw(); } }
      if (b.hasAttribute('data-inc')) { var v2 = await U.formModal({ title: 'Incidencia', fields: [{ k: 'text', label: 'Descripción', type: 'textarea', required: true, full: true }] }); if (v2) { i.incidents.push({ date: new Date().toISOString(), text: v2.text }); P.notify('Incidencia en instalación de ' + (p ? p.name : '') + ': ' + v2.text.slice(0, 60), 'app/instalaciones/' + i.id); P.save(); draw(); } }
      if (b.hasAttribute('data-pend')) { var v3 = await U.formModal({ title: 'Pendiente', fields: [{ k: 't', label: 'Pendiente', required: true, full: true }] }); if (v3) { i.pending.push(v3.t); P.save(); draw(); } }
      if (b.dataset.rmpend) { i.pending.splice(Number(b.dataset.rmpend), 1); P.save(); draw(); }
      if (b.hasAttribute('data-photo')) { var f = await U.pickFile('image/*'); if (!f) return; if (f.size > 8e6) return U.toast('La imagen supera 8 MB.', 'warn'); var fid = U.uid('foto'); await MP.files.put(fid, f); i.photos.push(fid); P.save(); photos(); U.toast('Foto guardada en este navegador.', 'ok'); }
    });
    draw();
  }

  // ── Entregas y conformidad (28) ──
  P.view('entregas', { title: 'Entregas', icon: 'file-signature', module: 28, render: function (el, parts, q) {
    var list = P.db.installations;
    var cur = P.find(list, q.id) || list.filter(function (i) { return i.status !== 'Entregada'; })[0] || list[0];
    var body = P.page(el, { kicker: 'Módulo 28 · Instalación', title: 'Entrega y conformidad', sub: 'Checklist final, observaciones pendientes, firma digital en pantalla y acta imprimible.',
      actions: '<select class="input" style="width:auto" data-inst aria-label="Instalación">' + list.map(function (i) { var p = P.project(i.projectId); return '<option value="' + i.id + '"' + (i === cur ? ' selected' : '') + '>' + esc((p ? p.name : '') + ' · ' + U.fmtDate(i.date)) + '</option>'; }).join('') + '</select>' });
    $('[data-inst]', el).onchange = function () { P.go('app/entregas?id=' + this.value); };
    if (!cur) { body.innerHTML = '<div class="empty">No hay instalaciones.</div>'; return; }
    var p = P.project(cur.projectId), cl = P.client(p.clientId), done = cur.status === 'Entregada';
    body.innerHTML = '<div class="grid g2"><div class="card"><h3>Checklist final</h3><ul style="list-style:none;padding:0">' + cur.checklist.map(function (c) { return '<li style="padding:4px 0">' + (c.done ? ico('circle-check', 16) : ico('circle', 16)) + ' ' + esc(c.t) + '</li>'; }).join('') + '</ul>' +
      '<h4>Observaciones pendientes</h4>' + (cur.pending.length ? '<ul class="small">' + cur.pending.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="small muted">Sin pendientes.</p>') +
      '<label class="field" style="margin-top:8px"><span>Observaciones del cliente</span><textarea data-notes' + (done ? ' readonly' : '') + '>' + esc(cur.clientNotes || '') + '</textarea></label></div>' +
      '<div class="card"><h3>Firma de conformidad</h3>' + (done && cur.signature ? '<img src="' + cur.signature + '" alt="Firma registrada" style="width:100%;border:1px solid var(--line);border-radius:8px;background:#fff"><p class="small">Firmado por <b>' + esc(cur.signedBy) + '</b> el ' + U.fmtDateTime(cur.signedAt || cur.deliveredAt) + '.</p>' : done ? '<p class="small">Entrega registrada el ' + U.fmtDate(cur.deliveredAt) + ' (firma en papel) por ' + esc(cur.signedBy) + '.</p>' :
        '<canvas class="sign-pad" width="600" height="180" aria-label="Área de firma"></canvas><div class="row" style="margin-top:6px"><button class="btn sm" data-clear>' + ico('eraser', 13) + 'Limpiar</button><span class="small muted">Firme con el dedo o el mouse.</span></div>' +
        '<label class="field" style="margin-top:10px"><span>Nombre de quien firma</span><input data-signer value="' + esc(cl.contact || cl.name) + '"></label><label class="check" style="margin-top:8px"><input type="checkbox" data-conf> El cliente declara su conformidad con los muebles entregados e instalados.</label>') +
      '<div class="row" style="margin-top:12px">' + (done ? '' : '<button class="btn primary" data-deliver>' + ico('badge-check', 16) + 'Registrar entrega</button>') + '<button class="btn" data-print>' + ico('printer', 16) + 'Acta imprimible</button></div></div></div>';
    MP.paintIcons(body);
    var cv = $('.sign-pad', body), drawn = false;
    if (cv) {
      var ctx = cv.getContext('2d'), down = false;
      ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.strokeStyle = '#1d1d1f';
      var pos = function (e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
      cv.addEventListener('pointerdown', function (e) { down = true; cv.setPointerCapture(e.pointerId); var p0 = pos(e); ctx.beginPath(); ctx.moveTo(p0.x, p0.y); });
      cv.addEventListener('pointermove', function (e) { if (!down) return; var p1 = pos(e); ctx.lineTo(p1.x, p1.y); ctx.stroke(); drawn = true; });
      cv.addEventListener('pointerup', function () { down = false; });
      P.signPad = { canvas: cv, isDrawn: function () { return drawn; } };
    }
    body.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-clear')) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); drawn = false; }
      if (b.hasAttribute('data-print')) printRecord(cur);
      if (b.hasAttribute('data-deliver')) {
        if (!drawn) return U.toast('Falta la firma del cliente.', 'warn');
        if (!$('[data-conf]', body).checked) return U.toast('Marque la declaración de conformidad.', 'warn');
        var name = $('[data-signer]', body).value.trim(); if (!name) return U.toast('Indique el nombre de quien firma.', 'warn');
        var pend = cur.checklist.filter(function (c) { return !c.done; });
        if (pend.length && !(await U.confirm({ title: 'Checklist incompleto', text: 'Hay ítems sin marcar. ¿Registrar la entrega de todos modos?', list: pend.map(function (c) { return c.t; }), ok: 'Registrar' }))) return;
        cur.signature = cv.toDataURL('image/png'); cur.signedBy = name; cur.signedAt = new Date().toISOString(); cur.deliveredAt = U.today(); cur.status = 'Entregada'; cur.clientNotes = $('[data-notes]', body).value.trim();
        p.stage = Math.max(p.stage, 20); p.deliveredAt = U.today();
        p.rooms.forEach(function (r) { r.furniture.forEach(function (f) { if (cur.items.indexOf(f.name) >= 0) f.status = 'Entregado'; }); });
        if (!P.db.warranties.some(function (w) { return w.projectId === p.id; })) P.db.warranties.push({ id: U.uid('w'), projectId: p.id, deliveredAt: U.today(), months: 12, claims: [] });
        P.sysMessage(p.id, 'Entrega registrada con firma de ' + name + '. Inicia la garantía de 12 meses.');
        P.notify('Entrega firmada: ' + p.name + '.', 'app/entregas?id=' + cur.id);
        P.log('Registró la entrega de ' + p.code + ' con firma digital.');
        P.save(); P.render(); U.toast('Entrega registrada. Se activó la garantía.', 'ok');
      }
    });
  } });
  function printRecord(i) {
    var p = P.project(i.projectId), cl = P.client(p.clientId), cfg = MP.config.get(), w = window.open('', '_blank');
    if (!w) return U.toast('Permita las ventanas emergentes para imprimir.', 'warn');
    w.document.write('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Acta de entrega ' + esc(p.code) + '</title><style>body{font:13px/1.55 Arial,sans-serif;margin:36px;color:#1d1d1f}h1{font:500 24px Georgia,serif;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin:10px 0}td,th{border:1px solid #ccc;padding:5px 8px;text-align:left}.sig{display:flex;justify-content:space-between;margin-top:40px;gap:30px}.sig div{flex:1;text-align:center;border-top:1px solid #333;padding-top:6px}img.s{max-width:260px;display:block;margin:0 auto -10px}</style></head><body>' +
      '<img src="' + esc(new URL(cfg.empresa.logo, location.href).href) + '" style="height:40px"><h1>Acta de entrega y conformidad</h1><p>' + esc(p.code) + ' · ' + esc(p.name) + '<br>Cliente: <b>' + esc(cl.name) + '</b> · ' + esc(i.address) + '<br>Fecha: ' + U.fmtDate(i.deliveredAt || U.today()) + '</p>' +
      '<table><tr><th>Mueble entregado</th></tr>' + i.items.map(function (x) { return '<tr><td>' + esc(x) + '</td></tr>'; }).join('') + '</table>' +
      '<table><tr><th>Verificación</th><th>Estado</th></tr>' + i.checklist.map(function (c) { return '<tr><td>' + esc(c.t) + '</td><td>' + (c.done ? 'Conforme' : 'Pendiente') + '</td></tr>'; }).join('') + '</table>' +
      (i.pending.length ? '<p><b>Pendientes:</b> ' + i.pending.map(esc).join('; ') + '</p>' : '') + (i.clientNotes ? '<p><b>Observaciones del cliente:</b> ' + esc(i.clientNotes) + '</p>' : '') +
      '<p>El cliente declara recibir los muebles detallados a su conformidad. La garantía de 12 meses cubre defectos de fabricación e instalación desde esta fecha.</p>' +
      '<div class="sig"><div>' + (i.signature ? '<img class="s" src="' + i.signature + '" alt="">' : '') + esc(i.signedBy || 'Cliente') + '</div><div>' + esc(cfg.empresa.nombre) + '</div></div><p style="font-size:11px;color:#777;margin-top:30px">Documento generado por el prototipo de demostración.</p><script>window.onload=function(){window.print()}<\/script></body></html>');
    w.document.close();
  }

  // ── Garantías (29) ──
  P.view('garantias', { title: 'Garantías', icon: 'shield-check', module: 29, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 29 · Posventa', title: 'Garantías y posventa', sub: 'Reclamos, visitas técnicas, responsables, historial de soluciones y encuestas de satisfacción.' });
    function draw() {
      var claims = [];
      P.db.warranties.forEach(function (w) { w.claims.forEach(function (c) { claims.push({ w: w, c: c }); }); });
      var avg = P.db.surveys.length ? P.db.surveys.reduce(function (s, x) { return s + x.score; }, 0) / P.db.surveys.length : 0;
      body.innerHTML = '<div class="kpis"><div class="kpi"><span>Garantías vigentes</span><b>' + P.db.warranties.filter(function (w) { var e = new Date(w.deliveredAt); e.setMonth(e.getMonth() + w.months); return e >= new Date(); }).length + '</b></div><div class="kpi"><span>Reclamos abiertos</span><b>' + claims.filter(function (x) { return x.c.status !== 'Resuelta'; }).length + '</b></div><div class="kpi"><span>Satisfacción promedio</span><b>' + avg.toFixed(1) + ' / 5</b></div></div>' +
        '<div class="grid g2"><div class="card"><div class="panel-title"><h3>Garantías</h3></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Proyecto</th><th>Entrega</th><th>Vence</th><th></th></tr></thead><tbody>' + P.db.warranties.map(function (w) { var p = P.project(w.projectId), e = new Date(w.deliveredAt); e.setMonth(e.getMonth() + w.months); return '<tr><td>' + esc(p ? p.name : '—') + '</td><td>' + U.fmtDate(w.deliveredAt) + '</td><td>' + U.fmtDate(e.toISOString().slice(0, 10)) + '</td><td class="actions"><button class="btn sm" data-claim="' + w.id + '">' + ico('plus', 13) + 'Reclamo</button></td></tr>'; }).join('') + '</tbody></table></div></div>' +
        '<div class="card"><h3>Encuestas de satisfacción</h3><ul class="feed">' + P.db.surveys.map(function (s) { return '<li><span class="avatar">' + s.score + '</span><div>' + '★'.repeat(s.score) + '☆'.repeat(5 - s.score) + ' ' + esc(s.comment) + '<div class="small muted">' + U.fmtDate(s.date) + (s.projectId && P.project(s.projectId) ? ' · ' + esc(P.project(s.projectId).name) : '') + '</div></div></li>'; }).join('') + '</ul></div></div>' +
        '<h3 style="margin:18px 0 8px">Reclamos</h3>' + (claims.length ? claims.map(function (x) { var p = P.project(x.w.projectId); return '<div class="room"><header><div><b>' + esc(x.c.desc) + '</b> <span class="small muted">' + esc(p ? p.name : '') + ' · ' + U.fmtDate(x.c.date) + '</span></div><div class="row">' + P.statusBadge(x.c.status) + '<select class="input" style="width:auto" data-cst="' + x.c.id + '" aria-label="Estado del reclamo">' + ['Abierta', 'Visita programada', 'En curso', 'Resuelta'].map(function (s) { return '<option' + (s === x.c.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select><button class="btn sm" data-chist="' + x.c.id + '">' + ico('plus', 13) + 'Seguimiento</button></div></header><div style="padding:10px 14px"><p class="small">Responsable: <b>' + esc(P.userName(x.c.owner)) + '</b>' + (x.c.visit ? ' · visita ' + U.fmtDate(x.c.visit) : '') + '</p><ul class="timeline">' + x.c.history.map(function (h) { return '<li class="done">' + esc(h.text) + '<div class="small muted">' + U.fmtDate(h.date) + '</div></li>'; }).join('') + '</ul></div></div>'; }).join('') : '<div class="empty">Sin reclamos.</div>');
      MP.paintIcons(body);
    }
    function findClaim(id) { var r = null; P.db.warranties.forEach(function (w) { w.claims.forEach(function (c) { if (c.id === id) r = { w: w, c: c }; }); }); return r; }
    body.addEventListener('change', function (e) { var s = e.target.closest('[data-cst]'); if (!s) return; var x = findClaim(s.dataset.cst); x.c.status = s.value; x.c.history.push({ date: U.today(), text: 'Estado: ' + s.value + '.' }); if (s.value === 'Resuelta') P.sysMessage(x.w.projectId, 'Reclamo de garantía resuelto: ' + x.c.desc); P.save(); draw(); });
    body.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.claim) { var w = P.find(P.db.warranties, b.dataset.claim); var v = await U.formModal({ title: 'Nuevo reclamo', fields: [{ k: 'desc', label: 'Descripción', type: 'textarea', required: true, full: true }, { k: 'owner', label: 'Responsable', type: 'select', options: P.userOptions(function (u) { return u.role === 'instalador' || u.role === 'fabrica'; }) }, { k: 'visit', label: 'Visita técnica', type: 'date' }] }); if (v) { w.claims.push({ id: U.uid('cl'), date: U.today(), desc: v.desc, owner: v.owner, status: v.visit ? 'Visita programada' : 'Abierta', visit: v.visit || null, history: [{ date: U.today(), text: 'Reclamo registrado por ' + P.currentUser().name + '.' }] }); P.notify('Nuevo reclamo de garantía: ' + v.desc.slice(0, 60), 'app/garantias'); P.save(); draw(); } }
      if (b.dataset.chist) { var x = findClaim(b.dataset.chist); var h = await U.formModal({ title: 'Seguimiento', fields: [{ k: 'text', label: 'Detalle', type: 'textarea', required: true, full: true }] }); if (h) { x.c.history.push({ date: U.today(), text: h.text }); P.save(); draw(); } }
    });
    draw();
  } });

  // ── Costos y rentabilidad (31) ──
  P.view('costos', { title: 'Costos', icon: 'calculator', module: 31, render: function (el, parts, q) {
    if (!P.can('costs')) { el.innerHTML = '<div class="pad"><div class="empty locked">' + ico('lock', 32) + '<h3>Solo gerencia y administración</h3><p>Los costos internos no son visibles para otros roles ni para el cliente.</p></div></div>'; return; }
    var body = P.page(el, { kicker: 'Módulo 31 · Gerencia', title: 'Costos y rentabilidad', sub: 'Costo presupuestado versus real por proyecto: materiales, mano de obra, diseño, transporte, instalación y adicionales.' });
    function rows() { return P.db.projects.map(function (p) { var c = P.db.costs[p.id]; if (!c) return { p: p }; var b = COST_KEYS.reduce(function (s, k) { return s + (c.budget[k] || 0); }, 0), a = COST_KEYS.reduce(function (s, k) { return s + (c.actual[k] || 0); }, 0); return { p: p, c: c, b: b, a: a, margin: (p.budget - b) / p.budget, realMargin: (p.budget - a) / p.budget }; }); }
    function draw() {
      var rs = rows();
      body.innerHTML = '<div class="table-wrap"><table class="tbl"><thead><tr><th>Proyecto</th><th class="num">Venta</th><th class="num">Costo presupuestado</th><th class="num">Gasto real</th><th class="num">Margen estimado</th><th>Ejecución</th><th></th></tr></thead><tbody>' +
        rs.map(function (r) { return '<tr><td><b>' + esc(r.p.name) + '</b><div class="small muted">' + esc(r.p.code) + ' · ' + esc(P.stages()[r.p.stage]) + '</div></td><td class="num">' + money(r.p.budget) + '</td>' + (r.c ? '<td class="num">' + money(r.b) + '</td><td class="num">' + money(r.a) + '</td><td class="num"><b style="color:' + (r.margin < .25 ? 'var(--bad)' : 'var(--ok)') + '">' + Math.round(r.margin * 100) + ' %</b></td><td style="min-width:120px"><div class="progress"><i style="width:' + Math.min(100, Math.round(r.a / r.b * 100)) + '%;' + (r.a > r.b ? 'background:var(--bad)' : '') + '"></i></div><span class="small muted">' + Math.round(r.a / r.b * 100) + ' % del presupuesto</span></td>' : '<td colspan="4" class="muted">Sin costos cargados</td>') + '<td class="actions"><button class="btn sm" data-edit="' + r.p.id + '">' + ico('pencil', 13) + (r.c ? 'Editar' : 'Cargar') + '</button></td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="card" style="margin-top:14px"><h3>Presupuestado vs. real</h3><div class="chart-box"><canvas id="ch-costs"></canvas></div></div>';
      MP.paintIcons(body);
      var withC = rs.filter(function (r) { return r.c; });
      P.chart($('#ch-costs', body), { type: 'bar', data: { labels: withC.map(function (r) { return r.p.name; }), datasets: [{ label: 'Presupuestado', data: withC.map(function (r) { return r.b; }), backgroundColor: css('--c-primary') }, { label: 'Real a la fecha', data: withC.map(function (r) { return r.a; }), backgroundColor: css('--c-accent') }, { label: 'Venta', data: withC.map(function (r) { return r.p.budget; }), backgroundColor: '#CFC6B8' }] }, options: { maintainAspectRatio: false } });
    }
    body.addEventListener('click', async function (e) {
      var b = e.target.closest('[data-edit]'); if (!b) return;
      var p = P.project(b.dataset.edit), c = P.db.costs[p.id] || { budget: {}, actual: {} };
      var fields = []; COST_KEYS.forEach(function (k) { fields.push({ k: 'b_' + k, label: k + ' · presupuesto', type: 'number', min: 0 }, { k: 'a_' + k, label: k + ' · real', type: 'number', min: 0 }); });
      var vals = {}; COST_KEYS.forEach(function (k) { vals['b_' + k] = c.budget[k] || 0; vals['a_' + k] = c.actual[k] || 0; });
      var v = await U.formModal({ title: 'Costos · ' + p.name, fields: fields, values: vals, size: 'wide' });
      if (!v) return;
      COST_KEYS.forEach(function (k) { c.budget[k] = Number(v['b_' + k]) || 0; c.actual[k] = Number(v['a_' + k]) || 0; });
      P.db.costs[p.id] = c; P.save(); draw(); U.toast('Costos actualizados.', 'ok');
    });
    draw();
    if (q.proyecto && !P.db.costs[q.proyecto]) { var eb = $('[data-edit="' + q.proyecto + '"]', body); if (eb) eb.click(); }
  } });

  // ── Reportes (32) ──
  P.view('reportes', { title: 'Reportes', icon: 'chart-column', module: 32, render: function (el, parts, q) {
    var period = Number(q.meses || MP.store.get('rep-period', 6));
    var body = P.page(el, { kicker: 'Módulo 32 · Gerencia', title: 'Reportes gerenciales', sub: 'Calculados desde los datos de la demostración. Los valores son ficticios.',
      actions: '<div class="seg" role="group" aria-label="Periodo">' + [3, 6, 12].map(function (n) { return '<button data-per="' + n + '" aria-pressed="' + (n === period) + '">' + n + ' meses</button>'; }).join('') + '</div><button class="btn" data-csv>' + ico('download', 16) + 'CSV</button><button class="btn" data-print>' + ico('printer', 16) + 'Imprimir</button>' });
    var hist = P.db.salesHistory.filter(function (h) { return h.month > -period; });
    var monthLabel = function (i) { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + i); return d.toLocaleDateString('es-BO', { month: 'short', year: '2-digit' }); };
    var months = []; for (var i = -period + 1; i <= 0; i++) months.push(i);
    var groupBy = function (k) { var o = {}; hist.forEach(function (h) { o[h[k]] = (o[h[k]] || 0) + h.amount; }); return o; };
    var byType = groupBy('type'), byFurn = groupBy('furniture');
    var consumed = {}; P.db.movements.filter(function (m) { return m.type === 'Salida'; }).forEach(function (m) { var mt = P.material(m.materialId); consumed[mt.name] = (consumed[mt.name] || 0) + m.qty; });
    var late = P.db.orders.filter(function (o) { return o.due < U.today() && o.stage !== 'Terminado'; }).length + P.db.projects.filter(function (p) { return p.due < U.today() && p.stage < 20; }).length;
    var margins = P.db.projects.filter(function (p) { return P.db.costs[p.id]; }).map(function (p) { var c = P.db.costs[p.id], b = COST_KEYS.reduce(function (s, k) { return s + (c.budget[k] || 0); }, 0); return { name: p.name, m: Math.round((p.budget - b) / p.budget * 100) }; });
    var offArea = P.db.offcuts.filter(function (o) { return o.status === 'disponible'; }).reduce(function (s, o) { return s + o.L * o.W; }, 0) / 1e6;
    var total = hist.reduce(function (s, h) { return s + h.amount; }, 0);
    var phaseNames = ['Comercial', 'Diseño', 'Fábrica', 'Instalación', 'Posventa'], phaseRanges = [[0, 3], [4, 9], [10, 17], [18, 20], [21, 21]];
    body.innerHTML = '<div class="kpis"><div class="kpi"><span>Ventas del periodo</span><b>' + money(total) + '</b></div><div class="kpi"><span>Proyectos cerrados</span><b>' + hist.length + '</b></div><div class="kpi"><span>Ticket promedio</span><b>' + money(hist.length ? Math.round(total / hist.length) : 0) + '</b></div><div class="kpi ' + (late ? 'warn' : '') + '"><span>Retrasos activos</span><b>' + late + '</b></div><div class="kpi"><span>Retazos disponibles</span><b>' + offArea.toFixed(2) + ' m²</b></div></div>' +
      '<div class="grid g2">' + [['ch-r1', 'Ventas por mes'], ['ch-r2', 'Ventas por tipo de cliente'], ['ch-r3', 'Ventas por tipo de mueble'], ['ch-r4', 'Proyectos por fase'], ['ch-r5', 'Materiales consumidos (salidas)'], ['ch-r6', 'Rentabilidad estimada por proyecto']].map(function (c) { return '<div class="card"><h3>' + c[1] + '</h3><div class="chart-box sm"><canvas id="' + c[0] + '"></canvas></div></div>'; }).join('') + '</div>' +
      '<div class="card" style="margin-top:14px"><h3>Tiempo por etapa (estimado desde las fechas de los proyectos)</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>Proyecto</th><th>Inicio</th><th>Etapa actual</th><th class="num">Días transcurridos</th><th class="num">Días por etapa</th><th>Situación</th></tr></thead><tbody>' + P.db.projects.map(function (p) { var days = Math.max(1, Math.round((Math.min(Date.now(), p.deliveredAt ? new Date(p.deliveredAt).getTime() : Date.now()) - new Date(p.start).getTime()) / 864e5)); return '<tr><td>' + esc(p.name) + '</td><td>' + U.fmtDate(p.start) + '</td><td>' + esc(P.stages()[p.stage]) + '</td><td class="num">' + days + '</td><td class="num">' + (days / Math.max(1, p.stage)).toFixed(1) + '</td><td>' + (p.due < U.today() && p.stage < 20 ? '<span class="badge bad">Retrasado</span>' : '<span class="badge ok">En plazo</span>') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    MP.paintIcons(body);
    var prim = css('--c-primary'), acc = css('--c-accent'), pal = [prim, acc, '#4B6A8F', '#7C93AE', '#D4A373', '#8E5B3A', '#2E7D4F'];
    var opts = function (extra) { return Object.assign({ maintainAspectRatio: false, plugins: { legend: { display: false } } }, extra || {}); };
    P.chart($('#ch-r1'), { type: 'line', data: { labels: months.map(monthLabel), datasets: [{ data: months.map(function (m) { return hist.filter(function (h) { return h.month === m; }).reduce(function (s, h) { return s + h.amount; }, 0); }), borderColor: prim, backgroundColor: prim, tension: .25, fill: false }] }, options: opts() });
    P.chart($('#ch-r2'), { type: 'doughnut', data: { labels: Object.keys(byType), datasets: [{ data: Object.values(byType), backgroundColor: pal }] }, options: opts({ plugins: { legend: { position: 'right', labels: { boxWidth: 10 } } } }) });
    P.chart($('#ch-r3'), { type: 'bar', data: { labels: Object.keys(byFurn), datasets: [{ data: Object.values(byFurn), backgroundColor: acc, borderRadius: 3 }] }, options: opts({ indexAxis: 'y' }) });
    P.chart($('#ch-r4'), { type: 'bar', data: { labels: phaseNames, datasets: [{ data: phaseRanges.map(function (r) { return P.db.projects.filter(function (p) { return p.stage >= r[0] && p.stage <= r[1]; }).length; }), backgroundColor: prim, borderRadius: 3 }] }, options: opts({ scales: { y: { ticks: { precision: 0 } } } }) });
    P.chart($('#ch-r5'), { type: 'bar', data: { labels: Object.keys(consumed), datasets: [{ data: Object.values(consumed), backgroundColor: '#8E5B3A', borderRadius: 3 }] }, options: opts() });
    P.chart($('#ch-r6'), { type: 'bar', data: { labels: margins.map(function (m) { return m.name; }), datasets: [{ data: margins.map(function (m) { return m.m; }), backgroundColor: margins.map(function (m) { return m.m < 25 ? '#B23A30' : '#2E7D4F'; }), borderRadius: 3 }] }, options: opts({ scales: { y: { ticks: { callback: function (v) { return v + ' %'; } } } } }) });
    $('.pad', el).addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.per) { MP.store.set('rep-period', Number(b.dataset.per)); P.go('app/reportes?meses=' + b.dataset.per); }
      if (b.hasAttribute('data-print')) window.print();
      if (b.hasAttribute('data-csv')) U.download('reporte-ventas-' + period + 'm.csv', '﻿' + U.toCSV([['mes', 'tipo_cliente', 'tipo_mueble', 'monto_bs']].concat(hist.map(function (h) { return [monthLabel(h.month), h.type, h.furniture, h.amount]; }))), 'text/csv');
    });
  } });
})();
