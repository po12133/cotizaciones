/* Proyectos (8): lista y ficha con 20 pestañas; medidas y croquis 2D (9); comunicación interna (26). */
(function () {
  'use strict';
  var MP = window.MP, P = MP.P, U = MP.ui, esc = U.esc, ico = U.ico, $ = P.$, $$ = P.$$;
  var money = function (v) { return U.money(v); };
  var FURN_STATES = ['Por diseñar', 'En diseño', 'Aprobado', 'En fabricación', 'Terminado', 'Instalado', 'Entregado'];
  var MODEL_OPTS = [['escritorio', 'Escritorio'], ['estanteria', 'Estantería / biblioteca'], ['archivador', 'Archivador'], ['recepcion', 'Mostrador'], ['mesa', 'Mesa'], ['auxiliar', 'Mueble auxiliar'], ['ropero', 'Ropero'], ['cocina', 'Cocina'], ['rack', 'Mueble de TV']];

  function stageLine(p) {
    var st = P.stages();
    return '<div class="stage-line" aria-hidden="true">' + st.map(function (s, i) { return '<i class="' + (i < p.stage ? 'done' : i === p.stage ? 'cur' : '') + '" title="' + esc(s) + '"></i>'; }).join('') + '</div>';
  }
  P.stageLine = stageLine;

  // ── Lista de proyectos ──
  P.view('proyectos', { title: 'Proyectos', icon: 'folder-kanban', module: 8, render: function (el, parts, q) {
    if (parts[0]) return detail(el, parts[0], parts[1] || 'resumen');
    var st = P.stages();
    var body = P.page(el, { kicker: 'Módulo 08 · Proyectos', title: 'Gestión de proyectos', sub: 'Cada proyecto concentra cliente, ambientes, muebles, medidas, diseños, versiones, cotizaciones, pagos, fabricación, instalación y garantía.' });
    P.crud({ el: body, search: ['code', 'name', 'address', function (p) { return P.client(p.clientId).name; }],
      filters: [{ k: 'phase', label: 'Fase', options: [['0-3', 'Comercial'], ['4-9', 'Diseño'], ['10-17', 'Fábrica'], ['18-20', 'Instalación'], ['21-21', 'Posventa']], test: function (p, v) { var r = v.split('-').map(Number); return p.stage >= r[0] && p.stage <= r[1]; } }, { k: 'type', label: 'Tipo', options: ['Hogar', 'Oficina', 'Empresa', 'Negocio'] }],
      rows: function () { return P.db.projects; },
      columns: [{ label: 'Proyecto', html: function (p) { return '<a href="#/app/proyectos/' + p.id + '"><b>' + esc(p.name) + '</b></a><div class="small muted">' + esc(p.code) + ' · ' + esc(P.client(p.clientId).name) + '</div>'; } },
        { label: 'Etapa', html: function (p) { return esc(st[p.stage]) + '<div style="min-width:140px">' + stageLine(p) + '</div>'; } },
        { label: 'Avance', num: true, html: function (p) { return '<b>' + P.projectProgress(p) + ' %</b>'; } },
        { label: 'Entrega', html: function (p) { var late = p.due < U.today() && p.stage < 20; return '<span class="' + (late ? 'bad' : '') + '">' + U.fmtDate(p.due) + '</span>' + (late ? ' <span class="badge bad">Retrasado</span>' : ''); } },
        { label: 'Responsable', html: function (p) { return esc(P.userName(p.owner)); } },
        { label: 'Presupuesto', num: true, html: function (p) { return money(p.budget); } }],
      rowActions: function () { return '<button class="btn sm" data-act="open">Abrir</button> '; },
      onAction: function (a, p) { if (a === 'open') P.go('app/proyectos/' + p.id); },
      toolsExtra: P.has(6) ? '<button class="btn primary" data-newproj>' + ico('folder-plus', 16) + 'Nuevo proyecto</button>' : '',
      onDelete: P.can('costs') ? function (p) { P.db.projects = P.db.projects.filter(function (x) { return x !== p; }); P.log('Eliminó el proyecto ' + p.code + '.'); } : null,
      label: function (p) { return p.code + ' · ' + p.name; } });
    var nb = $('[data-newproj]', body);
    if (nb) nb.onclick = async function () {
      var v = await U.formModal({ title: 'Nuevo proyecto', intro: 'Elija el cliente (se crea desde el CRM).', fields: [{ k: 'clientId', label: 'Cliente', type: 'select', options: P.db.clients.map(function (c) { return [c.id, c.name + (c.isClient ? '' : ' (interesado)')]; }) }] });
      if (v) P.newProject(P.client(v.clientId));
    };
  } });

  // ── Ficha del proyecto ──
  var TABS = [
    ['resumen', 'Resumen', null], ['cliente', 'Cliente', null], ['ambientes', 'Ambientes', null], ['muebles', 'Muebles', null], ['medidas', 'Medidas', 9],
    ['disenos', 'Diseños', 12], ['versiones', 'Versiones', 16], ['observaciones', 'Observaciones', 14], ['cotizaciones', 'Cotizaciones', 10], ['contratos', 'Contratos', 11],
    ['pagos', 'Pagos', 11], ['materiales', 'Materiales', 18], ['despiece', 'Despiece', 21], ['fabricacion', 'Fabricación', 23], ['comunicacion', 'Comunicación', 26],
    ['instalaciones', 'Instalaciones', 27], ['documentos', 'Documentos', null], ['costos', 'Costos', 31], ['garantia', 'Garantía', 29], ['historial', 'Historial', null]
  ];
  function detail(el, id, tab) {
    var p = P.project(id);
    if (!p) { el.innerHTML = '<div class="pad"><div class="empty">Proyecto no encontrado. <a href="#/app/proyectos">Volver</a></div></div>'; return; }
    var st = P.stages(), cl = P.client(p.clientId), pr = P.projectProgress(p);
    var body = P.page(el, { kicker: p.code + ' · ' + cl.name, title: p.name, sub: esc(p.type) + ' · ' + esc(p.address || 'sin dirección'),
      actions: '<a class="btn" href="#/app/proyectos">' + ico('arrow-left', 16) + 'Proyectos</a>' + (P.has(13) ? '<a class="btn" href="#/app/visor?proyecto=' + p.id + '">' + ico('move-3d', 16) + 'Ver en 3D</a>' : '') + (P.has(17) ? '<a class="btn" href="#/portal" title="Ver lo que ve el cliente">' + ico('user-round-check', 16) + 'Vista del cliente</a>' : '') });
    body.insertAdjacentHTML('beforebegin', '<div class="proj-head"><div><div class="row between"><b>Etapa ' + (p.stage + 1) + ' de ' + st.length + ': ' + esc(st[p.stage]) + '</b><span class="small">Avance <b>' + pr + ' %</b></span></div>' + stageLine(p) +
      '<p class="rule-note">Regla de avance: cada etapa del flujo suma por igual; durante la fabricación el avance se calcula con la posición de las órdenes en el tablero de fábrica, y al terminar todas el proyecto pasa a «Transporte».</p></div>' +
      '<div class="row"><label class="field" style="min-width:220px"><span>Cambiar etapa manualmente</span><select data-stage>' + st.map(function (s, i) { return '<option value="' + i + '"' + (i === p.stage ? ' selected' : '') + '>' + (i + 1) + '. ' + esc(s) + '</option>'; }).join('') + '</select></label></div></div>' +
      '<nav class="tabs ptabs" aria-label="Secciones del proyecto">' + TABS.filter(function (t) { return t[0] !== 'costos' || P.can('costs'); }).map(function (t) { return '<a href="#/app/proyectos/' + p.id + '/' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + esc(t[1]) + (t[2] && !P.has(t[2]) ? ' ' + ico('lock', 11) : '') + '</a>'; }).join('') + '</nav>');
    $('[data-stage]', el).onchange = function () { var prev = p.stage; p.stage = Number(this.value); P.sysMessage(p.id, 'Etapa cambiada: ' + st[prev] + ' → ' + st[p.stage] + '.'); P.log('Cambió la etapa de ' + p.code + ' a «' + st[p.stage] + '».'); P.save(); P.render(); U.toast('Etapa actualizada.', 'ok'); };
    var t = TABS.filter(function (x) { return x[0] === tab; })[0] || TABS[0];
    if (t[2] && !P.has(t[2])) { body.innerHTML = '<div class="empty locked">' + ico('lock', 30) + '<h3>Requiere el módulo ' + MP.catalog.pad(t[2]) + ' · ' + esc(MP.catalog.byId(t[2]).name) + '</h3><p><a href="' + MP.config.link('cotizacion.html#modulo-' + t[2]) + '">Ver en la cotización</a></p></div>'; return; }
    if (t[0] === 'costos' && !P.can('costs')) { body.innerHTML = '<div class="empty locked">' + ico('lock', 30) + 'Solo gerencia y administración ven costos.</div>'; return; }
    TAB[t[0]](body, p);
    MP.paintIcons(el);
  }
  function tbl(head, rows, empty) {
    if (!rows.length) return '<div class="empty small">' + esc(empty || 'Sin registros.') + '</div>';
    return '<div class="table-wrap"><table class="tbl"><thead><tr>' + head.map(function (h) { return '<th' + (/^#/.test(h) ? ' class="num"' : '') + '>' + esc(h.replace(/^#/, '')) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
  function allFurniture(p) { return p.rooms.reduce(function (a, r) { return a.concat(r.furniture.map(function (f) { return Object.assign({ room: r.name, roomId: r.id }, f); })); }, []); }

  var TAB = {
    resumen: function (b, p) {
      var vs = P.versionsOf(p.id), lastV = vs[vs.length - 1], orders = P.db.orders.filter(function (o) { return o.projectId === p.id; });
      var paid = P.db.payments.filter(function (x) { return x.projectId === p.id && x.paidAt; }).reduce(function (s, x) { return s + x.amount; }, 0);
      var tot = P.db.payments.filter(function (x) { return x.projectId === p.id; }).reduce(function (s, x) { return s + x.amount; }, 0);
      b.innerHTML = '<div class="grid g2"><div class="stack"><div class="card"><dl class="kv"><dt>Cliente</dt><dd>' + esc(P.client(p.clientId).name) + '</dd><dt>Tipo</dt><dd>' + esc(p.type) + '</dd><dt>Responsable</dt><dd>' + esc(P.userName(p.owner)) + '</dd><dt>Diseñador</dt><dd>' + esc(P.userName(p.designer)) + '</dd><dt>Técnico</dt><dd>' + esc(P.userName(p.technician)) + '</dd><dt>Inicio</dt><dd>' + U.fmtDate(p.start) + '</dd><dt>Entrega comprometida</dt><dd>' + U.fmtDate(p.due) + '</dd><dt>Presupuesto</dt><dd>' + money(p.budget) + '</dd></dl>' +
        '<div class="row" style="margin-top:10px"><button class="btn sm" data-editp>' + ico('pencil', 14) + 'Editar datos</button></div></div>' +
        '<div class="grid g3">' + [['Ambientes', p.rooms.length], ['Muebles', allFurniture(p).length], ['Versiones', vs.length], ['Órdenes', orders.length], ['Cobrado', tot ? Math.round(paid / tot * 100) + ' %' : '—'], ['Último diseño', lastV ? 'v' + lastV.n + ' · ' + lastV.status : '—']].map(function (x) { return '<div class="kpi"><span>' + x[0] + '</span><b style="font-size:1.1rem">' + esc(String(x[1])) + '</b></div>'; }).join('') + '</div></div>' +
        '<div class="card"><div class="panel-title"><h3>Tareas y subtareas</h3><button class="btn sm" data-addtask>' + ico('plus', 14) + 'Tarea</button></div><ul class="tasks" style="list-style:none;padding:0;margin:8px 0 0">' +
        (p.tasks.length ? p.tasks.map(function (t, i) { return '<li style="padding:8px 0;border-bottom:1px solid var(--line)"><label class="check"><input type="checkbox" data-task="' + i + '"' + (t.done ? ' checked' : '') + '> <span style="' + (t.done ? 'text-decoration:line-through;color:var(--muted)' : '') + '">' + esc(t.text) + '</span></label><div class="small muted" style="margin-left:25px">' + esc(P.userName(t.owner)) + ' · vence ' + U.fmtDate(t.due) + (t.due < U.today() && !t.done ? ' <span class="badge bad">Vencida</span>' : '') + ' <button class="btn sm ghost" data-delt="' + i + '" aria-label="Eliminar tarea">' + ico('trash-2', 13) + '</button></div>' +
          (t.sub && t.sub.length ? '<ul style="list-style:none;margin:4px 0 0 25px;padding:0">' + t.sub.map(function (s, j) { return '<li><label class="check small"><input type="checkbox" data-sub="' + i + '.' + j + '"' + (s.done ? ' checked' : '') + '> ' + esc(s.text) + '</label></li>'; }).join('') + '</ul>' : '') + '<button class="btn sm ghost" data-addsub="' + i + '" style="margin-left:20px">' + ico('plus', 12) + 'Subtarea</button></li>'; }).join('') : '<li class="muted small">Sin tareas.</li>') + '</ul></div></div>';
      b.onchange = function (e) {
        var c = e.target;
        if (c.dataset.task) { p.tasks[c.dataset.task].done = c.checked; }
        if (c.dataset.sub) { var ij = c.dataset.sub.split('.'); p.tasks[ij[0]].sub[ij[1]].done = c.checked; }
        P.save(); TAB.resumen(b, p); MP.paintIcons(b);
      };
      b.onclick = async function (e) {
        var x = e.target.closest('button'); if (!x) return;
        if (x.hasAttribute('data-addtask')) { var v = await U.formModal({ title: 'Nueva tarea', fields: [{ k: 'text', label: 'Tarea', required: true, full: true }, { k: 'owner', label: 'Responsable', type: 'select', options: P.userOptions() }, { k: 'due', label: 'Vence', type: 'date', def: U.addDays(U.today(), 7) }] }); if (v) { p.tasks.push({ id: U.uid('t'), text: v.text, owner: v.owner, due: v.due, done: false, sub: [] }); P.save(); TAB.resumen(b, p); MP.paintIcons(b); } }
        if (x.dataset.addsub) { var s = await U.formModal({ title: 'Nueva subtarea', fields: [{ k: 'text', label: 'Subtarea', required: true, full: true }] }); if (s) { p.tasks[x.dataset.addsub].sub = p.tasks[x.dataset.addsub].sub || []; p.tasks[x.dataset.addsub].sub.push({ text: s.text, done: false }); P.save(); TAB.resumen(b, p); MP.paintIcons(b); } }
        if (x.dataset.delt) { if (await U.confirm({ title: 'Eliminar tarea', text: '¿Eliminar «' + p.tasks[x.dataset.delt].text + '»?', ok: 'Eliminar', danger: true })) { p.tasks.splice(Number(x.dataset.delt), 1); P.save(); TAB.resumen(b, p); MP.paintIcons(b); } }
        if (x.hasAttribute('data-editp')) { var d = await U.formModal({ title: 'Editar proyecto', fields: [{ k: 'name', label: 'Nombre', required: true }, { k: 'type', label: 'Tipo', type: 'select', options: ['Hogar', 'Oficina', 'Empresa', 'Negocio'] }, { k: 'address', label: 'Dirección', full: true }, { k: 'due', label: 'Entrega comprometida', type: 'date' }, { k: 'budget', label: 'Presupuesto (Bs)', type: 'number', min: 0 }, { k: 'owner', label: 'Responsable', type: 'select', options: P.userOptions() }, { k: 'designer', label: 'Diseñador', type: 'select', options: P.userOptions(function (u) { return u.role === 'disenador'; }) }, { k: 'technician', label: 'Técnico', type: 'select', options: P.userOptions(function (u) { return u.role === 'tecnico'; }) }], values: p }); if (d) { Object.assign(p, d); P.log('Editó los datos de ' + p.code + '.'); P.save(); P.render(); } }
      };
    },
    cliente: function (b, p) {
      var c = P.client(p.clientId);
      b.innerHTML = '<div class="card"><dl class="kv"><dt>Nombre</dt><dd>' + esc(c.name) + '</dd><dt>Contacto</dt><dd>' + esc(c.contact || '—') + '</dd><dt>Teléfono</dt><dd>' + esc(c.phone || '—') + '</dd><dt>Correo</dt><dd>' + esc(c.email || '—') + '</dd><dt>Procedencia</dt><dd>' + esc(c.source || '—') + '</dd><dt>Estado CRM</dt><dd>' + P.statusBadge(c.status || '—') + '</dd></dl>' +
        '<h4 style="margin-top:14px">Otros proyectos</h4><ul>' + P.db.projects.filter(function (x) { return x.clientId === c.id && x !== p; }).map(function (x) { return '<li><a href="#/app/proyectos/' + x.id + '">' + esc(x.code + ' · ' + x.name) + '</a></li>'; }).join('') + '</ul>' + (P.has(6) ? '<a class="btn sm" href="#/app/crm?id=' + c.id + '">' + ico('contact', 14) + 'Abrir en el CRM</a>' : '') + '</div>';
    },
    ambientes: function (b, p) {
      P.crud({ el: b, rows: function () { return p.rooms; }, columns: [{ label: 'Ambiente', html: function (r) { return '<b>' + esc(r.name) + '</b>'; } }, { label: 'Ancho × fondo × alto', html: function (r) { return r.w + ' × ' + r.d + ' × ' + r.h + ' mm'; } }, { label: 'Muebles', num: true, html: function (r) { return r.furniture.length; } }, { label: 'Monto', num: true, html: function (r) { return money(r.furniture.reduce(function (s, f) { return s + (f.price || 0); }, 0)); } }],
        fields: [{ k: 'name', label: 'Nombre del ambiente', required: true }, { k: 'w', label: 'Ancho (mm)', type: 'number', min: 100 }, { k: 'd', label: 'Fondo (mm)', type: 'number', min: 100 }, { k: 'h', label: 'Alto (mm)', type: 'number', min: 100 }],
        onCreate: function (v) { p.rooms.push({ id: U.uid('r'), name: v.name, w: v.w || 3000, d: v.d || 3000, h: v.h || 2600, furniture: [] }); }, onUpdate: function (r, v) { Object.assign(r, v); },
        onDelete: function (r) { p.rooms = p.rooms.filter(function (x) { return x !== r; }); }, addLabel: 'Nuevo ambiente', empty: 'Agregue los ambientes del proyecto.' });
    },
    muebles: function (b, p) {
      var fields = [{ k: 'roomId', label: 'Ambiente', type: 'select', options: p.rooms.map(function (r) { return [r.id, r.name]; }) }, { k: 'name', label: 'Mueble', required: true }, { k: 'model', label: 'Tipo (modelo 3D de referencia)', type: 'select', options: MODEL_OPTS }, { k: 'w', label: 'Ancho (mm)', type: 'number', min: 1 }, { k: 'h', label: 'Alto (mm)', type: 'number', min: 1 }, { k: 'd', label: 'Fondo (mm)', type: 'number', min: 1 }, { k: 'material', label: 'Material', full: true }, { k: 'status', label: 'Estado', type: 'select', options: FURN_STATES }, { k: 'price', label: 'Precio (Bs)', type: 'number', min: 0 }];
      var findF = function (row) { var r = P.find(p.rooms, row.roomId); return { room: r, f: P.find(r.furniture, row.id) }; };
      P.crud({ el: b, rows: function () { return allFurniture(p); }, search: ['name', 'room', 'material'], filters: [{ k: 'status', label: 'Estado', options: FURN_STATES }],
        columns: [{ label: 'Mueble', html: function (f) { return '<b>' + esc(f.name) + '</b><div class="small muted">' + esc(f.room) + '</div>'; } }, { label: 'Medidas', html: function (f) { return f.w + ' × ' + f.h + ' × ' + f.d + ' mm'; } }, { label: 'Material', k: 'material' }, { label: 'Estado', html: function (f) { return P.statusBadge(f.status); } }, { label: 'Precio', num: true, html: function (f) { return money(f.price); } }],
        rowActions: function (f) { return P.has(13) ? '<a class="btn icon sm ghost" href="#/app/visor?modelo=' + esc(f.model) + '" aria-label="Ver tipo en 3D">' + ico('box', 15) + '</a> ' : ''; },
        fields: fields, toForm: function (f) { return f; },
        onCreate: function (v) { if (!p.rooms.length) return U.toast('Primero cree un ambiente.', 'warn'); var r = P.find(p.rooms, v.roomId); r.furniture.push({ id: U.uid('f'), name: v.name, model: v.model, w: v.w, h: v.h, d: v.d, material: v.material, status: v.status, price: v.price || 0 }); },
        onUpdate: function (row, v) { var x = findF(row); var data = { name: v.name, model: v.model, w: v.w, h: v.h, d: v.d, material: v.material, status: v.status, price: v.price || 0 }; if (v.roomId !== row.roomId) { x.room.furniture = x.room.furniture.filter(function (f) { return f !== x.f; }); P.find(p.rooms, v.roomId).furniture.push(Object.assign(x.f, data)); } else Object.assign(x.f, data); },
        onDelete: function (row) { var x = findF(row); x.room.furniture = x.room.furniture.filter(function (f) { return f !== x.f; }); }, addLabel: 'Nuevo mueble', empty: 'Sin muebles.' });
    },
    medidas: function (b, p) {
      var ms = P.db.measures.filter(function (m) { return m.projectId === p.id; });
      b.innerHTML = tbl(['Ambiente', 'Medidas', 'Técnico', 'Fecha', 'Estado', ''], ms.map(function (m) { return '<tr><td>' + esc(m.room) + '</td><td>' + m.w + ' × ' + m.d + ' × ' + m.h + ' mm</td><td>' + esc(P.userName(m.by)) + '</td><td>' + U.fmtDate(m.date) + '</td><td>' + (m.final ? '<span class="badge ok">Definitiva</span>' : '<span class="badge warn">Borrador</span>') + '</td><td class="actions"><a class="btn sm" href="#/app/medidas/' + m.id + '">Abrir croquis</a></td></tr>'; }), 'Aún no hay levantamiento de medidas.') + '<a class="btn primary" style="margin-top:10px" href="#/app/medidas?proyecto=' + p.id + '&nuevo=1">' + ico('ruler', 16) + 'Registrar medidas</a>';
    },
    disenos: function (b, p) {
      var fs = P.db.files.filter(function (f) { return f.projectId === p.id; });
      b.innerHTML = tbl(['Archivo', 'Ambiente / mueble', 'Versión', 'Subido', ''], fs.map(function (f) { return '<tr><td><b>' + esc(f.name) + '</b><div class="small muted">' + esc(f.type.toUpperCase()) + ' · ' + (f.size / 1e6).toFixed(1) + ' MB</div></td><td>' + esc(f.room) + ' · ' + esc(f.furniture) + '</td><td>v' + f.version + '</td><td>' + esc(P.userName(f.by)) + ' · ' + U.fmtDate(f.date) + '</td><td class="actions">' + (f.type === 'glb' && P.has(13) ? '<a class="btn sm" href="#/app/visor?proyecto=' + p.id + '&archivo=' + f.id + '">' + ico('move-3d', 14) + 'Ver en 3D</a>' : f.url ? '<a class="btn sm" href="' + esc(f.url) + '" target="_blank" rel="noopener">Abrir</a>' : '<span class="small muted">Registro</span>') + '</td></tr>'; }), 'Sin archivos de diseño.') + '<a class="btn" style="margin-top:10px" href="#/app/archivos?proyecto=' + p.id + '">' + ico('folder-open', 16) + 'Gestionar archivos</a>';
    },
    versiones: function (b, p) {
      var vs = P.versionsOf(p.id);
      b.innerHTML = tbl(['Versión', 'Cambios', 'Estado', 'Aprobación'], vs.slice().reverse().map(function (v) { return '<tr><td><b>v' + v.n + '</b><div class="small muted">' + U.fmtDate(v.date) + '</div></td><td>' + esc(v.changes) + '</td><td>' + P.statusBadge(v.status) + '</td><td>' + (v.approvedBy ? esc(v.approvedBy) + '<div class="small muted">' + U.fmtDateTime(v.approvedAt) + '</div>' : '—') + '</td></tr>'; }), 'Sin versiones.') + '<a class="btn primary" style="margin-top:10px" href="#/app/versiones?proyecto=' + p.id + '">' + ico('git-compare-arrows', 16) + 'Comparar y aprobar</a>';
    },
    observaciones: function (b, p) {
      var os = P.db.observations.filter(function (o) { return o.projectId === p.id; });
      b.innerHTML = tbl(['#', 'Observación', 'Mueble / componente', 'Autor', 'Estado', ''], os.map(function (o) { var v = P.find(P.db.versions, o.versionId); return '<tr><td>v' + (v ? v.n : '?') + '·' + o.n + '</td><td>' + esc(o.text) + '</td><td>' + esc(o.furniture) + '<div class="small muted">' + esc(o.component) + '</div></td><td>' + esc(o.author) + '</td><td>' + P.statusBadge(o.status) + '</td><td class="actions">' + (P.has(13) ? '<a class="btn sm" href="#/app/visor?proyecto=' + p.id + '&version=' + o.versionId + '&obs=' + o.id + '">Ver en 3D</a>' : '') + '</td></tr>'; }), 'Sin observaciones.');
    },
    cotizaciones: function (b, p) {
      var qs = P.db.quotes.filter(function (q) { return q.projectId === p.id; });
      b.innerHTML = tbl(['Código', 'Fecha', 'Estado', '#Total'], qs.map(function (q) { return '<tr><td><b>' + esc(q.code) + '</b> v' + q.version + '</td><td>' + U.fmtDate(q.date) + '</td><td>' + P.statusBadge(q.status) + '</td><td class="num">' + money(P.quoteTotals(q).total) + '</td></tr>'; }), 'Sin cotizaciones.') + '<a class="btn" style="margin-top:10px" href="#/app/cotizaciones">' + ico('receipt', 16) + 'Ir a cotizaciones</a>';
    },
    contratos: function (b, p) {
      var ks = P.db.contracts.filter(function (k) { return k.projectId === p.id; });
      b.innerHTML = tbl(['Contrato', 'Plantilla', 'Firmado', 'Estado', '#Total'], ks.map(function (k) { return '<tr><td><b>' + esc(k.code) + '</b></td><td>' + esc(k.template) + '</td><td>' + U.fmtDate(k.signedAt) + '</td><td>' + P.statusBadge(k.status) + '</td><td class="num">' + money(k.total) + '</td></tr>'; }), 'Sin contratos.') + '<a class="btn" style="margin-top:10px" href="#/app/pagos">' + ico('file-signature', 16) + 'Contratos y pagos</a>';
    },
    pagos: function (b, p) {
      var ps = P.db.payments.filter(function (x) { return x.projectId === p.id; });
      var paid = ps.filter(function (x) { return x.paidAt; }).reduce(function (s, x) { return s + x.amount; }, 0), tot = ps.reduce(function (s, x) { return s + x.amount; }, 0);
      b.innerHTML = '<div class="kpis"><div class="kpi"><span>Total</span><b>' + money(tot) + '</b></div><div class="kpi"><span>Pagado</span><b>' + money(paid) + '</b></div><div class="kpi"><span>Saldo</span><b>' + money(tot - paid) + '</b></div></div>' +
        tbl(['Concepto', 'Vence', '#Importe', 'Estado', 'Comprobante'], ps.map(function (x) { return '<tr><td>' + esc(x.concept) + '</td><td>' + U.fmtDate(x.due) + '</td><td class="num">' + money(x.amount) + '</td><td>' + P.statusBadge(P.payStatus(x)) + '</td><td>' + esc(x.receipt || '—') + '</td></tr>'; }), 'Sin pagos.');
    },
    materiales: function (b, p) {
      var agg = {};
      P.db.orders.filter(function (o) { return o.projectId === p.id; }).forEach(function (o) { o.materials.forEach(function (m) { agg[m.materialId] = (agg[m.materialId] || 0) + m.qty; }); });
      var mv = P.db.movements.filter(function (m) { return m.projectId === p.id; });
      b.innerHTML = '<h4>Materiales asignados a órdenes</h4>' + tbl(['Material', '#Cantidad', 'Unidad', '#Costo estimado'], Object.keys(agg).map(function (k) { var m = P.material(k); return '<tr><td>' + esc(m.name) + '</td><td class="num">' + agg[k] + '</td><td>' + esc(m.unit) + '</td><td class="num">' + money(agg[k] * m.cost) + '</td></tr>'; }), 'Aún no hay materiales asignados.') +
        '<h4 style="margin-top:14px">Movimientos de inventario del proyecto</h4>' + tbl(['Fecha', 'Tipo', 'Material', '#Cant.', 'Nota'], mv.map(function (m) { return '<tr><td>' + U.fmtDateTime(m.date) + '</td><td>' + esc(m.type) + '</td><td>' + esc(P.material(m.materialId).name) + '</td><td class="num">' + m.qty + '</td><td>' + esc(m.note) + '</td></tr>'; }), 'Sin movimientos.');
    },
    despiece: function (b, p) {
      var ps = P.db.pieces.filter(function (x) { return x.projectId === p.id; });
      b.innerHTML = tbl(['Código', 'Pieza', 'Mueble', 'Medidas', '#Cant.', 'Estado'], ps.map(function (x) { return '<tr><td><code>' + esc(x.code) + '</code></td><td>' + esc(x.name) + '</td><td>' + esc(x.furniture) + '</td><td>' + x.L + ' × ' + x.W + ' × ' + x.T + '</td><td class="num">' + x.qty + '</td><td>' + P.statusBadge(x.status) + '</td></tr>'; }), 'Sin piezas registradas.') + '<div class="row" style="margin-top:10px"><a class="btn" href="#/app/despiece?proyecto=' + p.id + '">' + ico('list-tree', 16) + 'Editar despiece</a>' + (P.has(22) ? '<a class="btn" href="#/app/cortes?proyecto=' + p.id + '">' + ico('layout-grid', 16) + 'Planificar cortes</a>' : '') + '</div>';
    },
    fabricacion: function (b, p) {
      var os = P.db.orders.filter(function (o) { return o.projectId === p.id; });
      b.innerHTML = tbl(['Orden', 'Muebles', 'Etapa', 'Prioridad', 'Fecha límite', '#Avance'], os.map(function (o) { return '<tr><td><b>' + esc(o.code) + '</b></td><td>' + esc(o.furniture.join(', ')) + '</td><td>' + esc(o.stage) + '</td><td>' + P.statusBadge(o.priority) + '</td><td>' + U.fmtDate(o.due) + '</td><td class="num">' + Math.round(P.orderPct(o) * 100) + ' %</td></tr>'; }), 'Sin órdenes de fabricación.') +
        '<div class="row" style="margin-top:10px"><button class="btn primary" data-mkorder>' + ico('factory', 16) + 'Generar orden de fabricación</button>' + (P.has(24) ? '<a class="btn" href="#/app/fabrica">' + ico('kanban', 16) + 'Tablero de fábrica</a>' : '') + '</div>';
      $('[data-mkorder]', b).onclick = function () { var o = P.design.createOrder(p); if (o) P.render(); };
    },
    comunicacion: function (b, p) {
      var ms = P.db.messages.filter(function (m) { return m.projectId === p.id; }).slice(-6);
      b.innerHTML = '<div class="card"><div class="chat-msgs" style="max-height:none">' + ms.map(msgHTML).join('') + '</div></div><a class="btn primary" style="margin-top:10px" href="#/app/mensajes?proyecto=' + p.id + '">' + ico('messages-square', 16) + 'Abrir conversación completa</a>';
    },
    instalaciones: function (b, p) {
      var is = P.db.installations.filter(function (i) { return i.projectId === p.id; });
      b.innerHTML = tbl(['Fecha', 'Equipo', 'Muebles', 'Estado', ''], is.map(function (i) { return '<tr><td>' + U.fmtDate(i.date) + ' ' + esc(i.time) + '</td><td>' + esc(i.team.map(P.userName).join(', ')) + '</td><td>' + esc(i.items.join(', ')) + '</td><td>' + P.statusBadge(i.status) + '</td><td class="actions"><a class="btn sm" href="#/app/instalaciones?id=' + i.id + '">Abrir</a></td></tr>'; }), 'Sin instalaciones programadas.');
    },
    documentos: function (b, p) {
      var fs = P.db.files.filter(function (f) { return f.projectId === p.id; }), an = P.db.annotations.filter(function (a) { return a.projectId === p.id; });
      var docs = [['Cotizaciones', P.db.quotes.filter(function (q) { return q.projectId === p.id; }).map(function (q) { return q.code + ' v' + q.version; })], ['Contratos', P.db.contracts.filter(function (k) { return k.projectId === p.id; }).map(function (k) { return k.code; })], ['Archivos de diseño', fs.map(function (f) { return f.name; })], ['Anotaciones', an.map(function (a) { return 'Anotación del ' + U.fmtDate(a.date); })], ['Actas de entrega', P.db.installations.filter(function (i) { return i.projectId === p.id && i.status === 'Entregada'; }).map(function (i) { return 'Acta ' + U.fmtDate(i.deliveredAt || i.date); })]];
      b.innerHTML = '<div class="grid g2">' + docs.map(function (d) { return '<div class="card tight"><h4>' + d[0] + ' <span class="badge outline">' + d[1].length + '</span></h4>' + (d[1].length ? '<ul class="small">' + d[1].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="small muted">Sin documentos.</p>') + '</div>'; }).join('') + '</div>';
    },
    costos: function (b, p) {
      var c = P.db.costs[p.id];
      if (!c) { b.innerHTML = '<div class="empty">Sin presupuesto de costos. <a href="#/app/costos?proyecto=' + p.id + '">Crear</a></div>'; return; }
      var bt = 0, at = 0;
      b.innerHTML = tbl(['Concepto', '#Presupuestado', '#Real', '#Diferencia'], Object.keys(c.budget).map(function (k) { bt += c.budget[k]; at += c.actual[k] || 0; var d = (c.actual[k] || 0) - c.budget[k]; return '<tr><td>' + esc(k) + '</td><td class="num">' + money(c.budget[k]) + '</td><td class="num">' + money(c.actual[k] || 0) + '</td><td class="num" style="color:' + (d > 0 ? 'var(--bad)' : 'inherit') + '">' + money(d) + '</td></tr>'; })) +
        '<div class="kpis" style="margin-top:12px"><div class="kpi"><span>Precio de venta</span><b>' + money(p.budget) + '</b></div><div class="kpi"><span>Costo presupuestado</span><b>' + money(bt) + '</b></div><div class="kpi"><span>Margen estimado</span><b>' + Math.round((p.budget - bt) / p.budget * 100) + ' %</b></div><div class="kpi"><span>Gasto real a la fecha</span><b>' + money(at) + '</b></div></div><p class="small muted">Datos internos: no se muestran en el portal del cliente.</p>';
    },
    garantia: function (b, p) {
      var w = P.db.warranties.filter(function (x) { return x.projectId === p.id; })[0];
      if (!w) { b.innerHTML = '<div class="empty">La garantía se activa al registrar la entrega del proyecto.</div>'; return; }
      var end = new Date(w.deliveredAt); end.setMonth(end.getMonth() + w.months);
      b.innerHTML = '<div class="card"><dl class="kv"><dt>Entregado</dt><dd>' + U.fmtDate(w.deliveredAt) + '</dd><dt>Vigencia</dt><dd>' + w.months + ' meses, hasta ' + U.fmtDate(end.toISOString().slice(0, 10)) + '</dd><dt>Reclamos</dt><dd>' + w.claims.length + '</dd></dl></div>' + tbl(['Fecha', 'Descripción', 'Estado'], w.claims.map(function (c) { return '<tr><td>' + U.fmtDate(c.date) + '</td><td>' + esc(c.desc) + '</td><td>' + P.statusBadge(c.status) + '</td></tr>'; }), 'Sin reclamos.');
    },
    historial: function (b, p) {
      var items = P.db.messages.filter(function (m) { return m.projectId === p.id && m.channel === 'sistema'; }).map(function (m) { return { date: m.date, text: m.text }; })
        .concat(P.db.activity.filter(function (a) { return a.text.indexOf(p.code) >= 0 || a.text.indexOf(p.name) >= 0; }).map(function (a) { return { date: a.date, text: a.text + (a.user ? ' (' + P.userName(a.user) + ')' : '') }; }))
        .sort(function (a, c) { return c.date.localeCompare(a.date); });
      b.innerHTML = '<div class="card"><ul class="timeline">' + (items.map(function (i) { return '<li class="done">' + esc(i.text) + '<div class="small muted">' + U.fmtDateTime(i.date) + '</div></li>'; }).join('') || '<li>Sin historial.</li>') + '</ul></div>';
    }
  };

  // ── Medidas y croquis 2D (9) ──
  var SK_TYPES = { mueble: ['#C08A4A', 'Mueble'], columna: ['#6B6B6B', 'Columna'], puerta: ['#2E7D4F', 'Puerta'], ventana: ['#3B82C4', 'Ventana'], toma: ['#D62828', 'Toma'], obstaculo: ['#7A4A07', 'Obstáculo'] };
  var MFIELDS = [{ k: 'room', label: 'Ambiente', required: true }, { k: 'w', label: 'Ancho (mm)', type: 'number', min: 100, required: true }, { k: 'd', label: 'Fondo (mm)', type: 'number', min: 100, required: true }, { k: 'h', label: 'Alto (mm)', type: 'number', min: 100, required: true },
    { k: 'walls', label: 'Paredes', full: true }, { k: 'columns', label: 'Columnas' }, { k: 'doors', label: 'Puertas' }, { k: 'windows', label: 'Ventanas' }, { k: 'outlets', label: 'Tomacorrientes' }, { k: 'water', label: 'Conexiones de agua' }, { k: 'obstacles', label: 'Obstáculos' }, { k: 'levels', label: 'Desniveles' }, { k: 'notes', label: 'Observaciones técnicas', type: 'textarea', full: true }];
  P.view('medidas', { title: 'Medidas', icon: 'ruler', module: 9, render: function (el, parts, q) {
    if (parts[0]) return measureDetail(el, parts[0]);
    var body = P.page(el, { kicker: 'Módulo 09 · Proyectos', title: 'Levantamiento de medidas', sub: 'Formulario adaptable a celular para el técnico en obra, con fotos y croquis 2D editable.' });
    P.crud({ el: body, search: ['room', 'notes', function (m) { var p = P.project(m.projectId); return p ? p.name : ''; }], filters: [{ k: 'projectId', label: 'Proyecto', options: P.projectOptions() }],
      rows: function () { return P.db.measures; },
      columns: [{ label: 'Proyecto / ambiente', html: function (m) { var p = P.project(m.projectId); return '<b>' + esc(m.room) + '</b><div class="small muted">' + esc(p ? p.name : '—') + '</div>'; } }, { label: 'Medidas', html: function (m) { return m.w + ' × ' + m.d + ' × ' + m.h + ' mm'; } }, { label: 'Técnico', html: function (m) { return esc(P.userName(m.by)); } }, { label: 'Fecha', html: function (m) { return U.fmtDate(m.date); } }, { label: 'Estado', html: function (m) { return m.final ? '<span class="badge ok">Definitiva</span>' : '<span class="badge warn">Borrador</span>'; } }],
      rowActions: function () { return '<button class="btn sm" data-act="open">' + ico('pencil-ruler', 14) + 'Croquis</button> '; }, onAction: function (a, m) { if (a === 'open') P.go('app/medidas/' + m.id); },
      fields: [{ k: 'projectId', label: 'Proyecto', type: 'select', options: P.projectOptions() }].concat(MFIELDS),
      newDefaults: function () { return { projectId: q.proyecto || 'p1', w: 3000, d: 3000, h: 2600 }; },
      onCreate: function (v) { var m = Object.assign({ id: U.uid('me'), final: false, by: P.currentUser().id || 'u4', date: U.today(), photos: [], sketch: { W: v.w, D: v.d, items: [] } }, v); P.db.measures.unshift(m); P.log('Registró medidas de ' + v.room + '.'); setTimeout(function () { P.go('app/medidas/' + m.id); }, 0); },
      onUpdate: function (m, v) { Object.assign(m, v); m.sketch.W = v.w; m.sketch.D = v.d; }, onDelete: function (m) { P.db.measures = P.db.measures.filter(function (x) { return x !== m; }); }, label: function (m) { return m.room; }, addLabel: 'Registrar medidas' });
    if (q.nuevo) { var nb = $('[data-new]', body); if (nb) nb.click(); }
  } });
  function measureDetail(el, id) {
    var m = P.find(P.db.measures, id);
    if (!m) { el.innerHTML = '<div class="pad"><div class="empty">Registro no encontrado.</div></div>'; return; }
    var p = P.project(m.projectId), sel = null;
    var body = P.page(el, { kicker: (p ? p.code + ' · ' + p.name : '') + ' · Módulo 09', title: 'Medidas · ' + m.room, sub: 'Arrastre los elementos del croquis. Las medidas se expresan en milímetros.',
      actions: '<a class="btn" href="#/app/medidas">' + ico('arrow-left', 16) + 'Medidas</a><button class="btn" data-svg>' + ico('download', 16) + 'Descargar croquis</button><button class="btn ' + (m.final ? '' : 'primary') + '" data-final>' + ico('badge-check', 16) + (m.final ? 'Reabrir como borrador' : 'Marcar como definitiva') + '</button>' });
    body.innerHTML = '<div class="sketch-wrap"><div class="sketch"><div class="row" style="margin-bottom:8px" data-addbar>' + Object.keys(SK_TYPES).map(function (k) { return '<button class="btn sm" data-add="' + k + '"><span style="display:inline-block;width:10px;height:10px;background:' + SK_TYPES[k][0] + ';border-radius:2px"></span>' + SK_TYPES[k][1] + '</button>'; }).join('') + '</div><div data-svgbox></div></div>' +
      '<aside class="stack"><div class="card tight" data-props></div><div class="card tight"><h4>Fotos del ambiente</h4><div class="annot-thumbs" data-photos></div><button class="btn sm" data-photo style="margin-top:8px">' + ico('camera', 14) + 'Agregar foto</button><p class="small muted">Se guardan en este navegador (IndexedDB).</p></div></aside></div>' +
      '<div class="card" style="margin-top:14px"><h3>Datos del ambiente</h3><div data-form>' + U.formHTML(MFIELDS, m) + '</div><div class="row" style="margin-top:10px"><button class="btn primary" data-saveform>' + ico('save', 16) + 'Guardar datos</button></div></div>';
    var sk = m.sketch, box = $('[data-svgbox]', body);
    function drawSvg() {
      var pad = 300, vb = (-pad) + ' ' + (-pad) + ' ' + (sk.W + pad * 2) + ' ' + (sk.D + pad * 2), fs = Math.max(sk.W, sk.D) / 40;
      var grid = '';
      for (var x = 0; x <= sk.W; x += 500) grid += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + sk.D + '" stroke="#eee" stroke-width="' + fs / 10 + '"/>';
      for (var y = 0; y <= sk.D; y += 500) grid += '<line x1="0" y1="' + y + '" x2="' + sk.W + '" y2="' + y + '" stroke="#eee" stroke-width="' + fs / 10 + '"/>';
      box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" role="img" aria-label="Croquis de ' + esc(m.room) + '">' + grid +
        '<rect x="0" y="0" width="' + sk.W + '" height="' + sk.D + '" fill="none" stroke="#1d1d1f" stroke-width="' + fs / 2 + '"/>' +
        '<text x="' + sk.W / 2 + '" y="' + (-fs) + '" text-anchor="middle" font-size="' + fs + '" fill="#555">' + sk.W + ' mm</text><text x="' + (-fs * 2) + '" y="' + sk.D / 2 + '" text-anchor="middle" font-size="' + fs + '" fill="#555" transform="rotate(-90 ' + (-fs * 2) + ' ' + sk.D / 2 + ')">' + sk.D + ' mm</text>' +
        sk.items.map(function (it) { var c = (SK_TYPES[it.type] || SK_TYPES.mueble)[0]; return '<g class="it' + (sel === it.id ? ' sel' : '') + '" data-it="' + esc(it.id) + '"><rect x="' + it.x + '" y="' + it.y + '" width="' + it.w + '" height="' + it.h + '" fill="' + c + '" fill-opacity=".35" stroke="' + c + '" stroke-width="' + fs / 5 + '"/><text x="' + (it.x + it.w / 2) + '" y="' + (it.y + it.h / 2) + '" text-anchor="middle" dominant-baseline="middle" font-size="' + fs * 0.8 + '" fill="#1d1d1f" pointer-events="none">' + esc(it.label) + '</text></g>'; }).join('') + '</svg>';
    }
    function draw() { drawSvg(); props(); }
    function props() {
      var it = sel ? P.find(sk.items, sel) : null, pr = $('[data-props]', body);
      if (!it) { pr.innerHTML = '<h4>Elemento</h4><p class="small muted">Seleccione un elemento del croquis para editar su etiqueta y medidas, o agregue uno con los botones superiores.</p><p class="small">' + sk.items.length + ' elemento(s).</p>'; return; }
      pr.innerHTML = '<h4>' + esc((SK_TYPES[it.type] || ['', 'Elemento'])[1]) + '</h4><div class="form-grid">' + [['label', 'Etiqueta', 'text'], ['x', 'X (mm)', 'number'], ['y', 'Y (mm)', 'number'], ['w', 'Ancho (mm)', 'number'], ['h', 'Fondo (mm)', 'number']].map(function (f) { return '<label class="field' + (f[0] === 'label' ? ' full' : '') + '"><span>' + f[1] + '</span><input type="' + f[2] + '" data-prop="' + f[0] + '" value="' + esc(it[f[0]]) + '"' + (f[2] === 'number' ? ' min="0"' : '') + '></label>'; }).join('') + '</div><button class="btn sm danger" data-rmit style="margin-top:8px">' + ico('trash-2', 14) + 'Quitar</button>';
      MP.paintIcons(pr);
    }
    body.addEventListener('input', function (e) {
      var i = e.target.closest('[data-prop]'); if (!i) return; var it = P.find(sk.items, sel); if (!it) return;
      it[i.dataset.prop] = i.type === 'number' ? Math.max(0, Number(i.value) || 0) : i.value;
      drawSvg(); P.save();
    });
    // Arrastre con puntero (mouse y táctil)
    var drag = null;
    box.addEventListener('pointerdown', function (e) {
      var g = e.target.closest('[data-it]'); var svg = $('svg', box);
      if (!g) { sel = null; draw(); return; }
      sel = g.dataset.it; var it = P.find(sk.items, sel); var pt = toSvg(svg, e);
      drag = { it: it, dx: pt.x - it.x, dy: pt.y - it.y, moved: false }; draw();
      $('svg', box).setPointerCapture(e.pointerId);
    });
    box.addEventListener('pointermove', function (e) {
      if (!drag) return; var svg = $('svg', box), pt = toSvg(svg, e);
      drag.it.x = Math.round(Math.max(-200, Math.min(sk.W, pt.x - drag.dx)) / 10) * 10; drag.it.y = Math.round(Math.max(-200, Math.min(sk.D, pt.y - drag.dy)) / 10) * 10; drag.moved = true;
      var g = $('[data-it="' + drag.it.id + '"]', box), r = $('rect', g), t = $('text', g);
      r.setAttribute('x', drag.it.x); r.setAttribute('y', drag.it.y); t.setAttribute('x', drag.it.x + drag.it.w / 2); t.setAttribute('y', drag.it.y + drag.it.h / 2);
    });
    box.addEventListener('pointerup', function () { if (drag && drag.moved) { P.save(); props(); } drag = null; });
    function toSvg(svg, e) { var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
    $('.pad', el).addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.add) { var t = b.dataset.add, dims = { mueble: [1200, 600], columna: [300, 300], puerta: [900, 80], ventana: [1200, 80], toma: [120, 120], obstaculo: [500, 500] }[t]; var it = { id: U.uid('k'), type: t, label: SK_TYPES[t][1], x: Math.round(sk.W / 2 - dims[0] / 2), y: Math.round(sk.D / 2 - dims[1] / 2), w: dims[0], h: dims[1] }; sk.items.push(it); sel = it.id; P.save(); draw(); }
      if (b.hasAttribute('data-rmit')) { sk.items = sk.items.filter(function (x) { return x.id !== sel; }); sel = null; P.save(); draw(); }
      if (b.hasAttribute('data-saveform')) { var v = U.readForm($('[data-form]', body), MFIELDS); if (!v) return U.toast('Revise los campos marcados.', 'warn'); Object.assign(m, v); sk.W = v.w; sk.D = v.d; P.save(); draw(); U.toast('Datos guardados.', 'ok'); }
      if (b.hasAttribute('data-final')) { m.final = !m.final; if (m.final && p && p.stage < 4) p.stage = 4; P.log((m.final ? 'Marcó como definitivas' : 'Reabrió') + ' las medidas de ' + m.room + '.'); P.save(); P.render(); }
      if (b.hasAttribute('data-svg')) U.download('croquis-' + m.room.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.svg', $('svg', box).outerHTML, 'image/svg+xml');
      if (b.hasAttribute('data-photo')) { var f = await U.pickFile('image/*'); if (!f) return; if (f.size > 8e6) return U.toast('La imagen supera 8 MB.', 'warn'); var fid = U.uid('foto'); await MP.files.put(fid, f); m.photos.push(fid); P.save(); photos(); U.toast('Foto guardada.', 'ok'); }
      if (b.dataset.rmphoto) { await MP.files.del(b.dataset.rmphoto); m.photos = m.photos.filter(function (x) { return x !== b.dataset.rmphoto; }); P.save(); photos(); }
    });
    async function photos() {
      var host = $('[data-photos]', body); if (!m.photos.length) { host.innerHTML = '<p class="small muted">Sin fotos.</p>'; return; }
      var urls = await Promise.all(m.photos.map(function (id) { return MP.files.url(id); }));
      host.innerHTML = urls.map(function (u, i) { return u ? '<figure style="margin:0;position:relative"><img src="' + u + '" alt="Foto del ambiente" style="width:100%;border-radius:6px"><button class="btn icon sm danger" data-rmphoto="' + esc(m.photos[i]) + '" style="position:absolute;top:4px;right:4px" aria-label="Quitar foto">' + ico('x', 12) + '</button></figure>' : ''; }).join('');
      P.onLeave(function () { urls.forEach(function (u) { if (u) URL.revokeObjectURL(u); }); });
    }
    draw(); photos();
  }

  // ── Comunicación interna (26) ──
  var AREAS = ['Oficina', 'Diseño', 'Fábrica', 'Almacén', 'Instalación', 'Gerencia'];
  function fmtText(t) { return esc(t).replace(/@([A-Za-zÁÉÍÓÚÑáéíóúñ]+)/g, '<span class="mention">@$1</span>'); }
  function msgHTML(m) {
    var me = P.currentUser().id;
    if (m.channel === 'sistema') return '<div class="msg sistema">' + ico('info', 12) + ' ' + esc(m.text) + ' · ' + U.fmtDateTime(m.date) + '</div>';
    var who = m.author ? P.userName(m.author) : (m.clientName || 'Cliente');
    return '<div class="msg ' + (m.author && m.author === me ? 'mine ' : '') + (m.channel === 'cliente' ? 'cliente' : '') + '"><div class="who"><b>' + esc(who) + '</b><span>' + esc(m.area || '') + '</span>' + (m.channel === 'cliente' ? '<span class="badge ok">Visible al cliente</span>' : '<span class="badge outline">Interno</span>') + '<span>' + U.fmtDateTime(m.date) + '</span></div>' + fmtText(m.text) + (m.file ? '<div class="small">' + ico('paperclip', 12) + ' ' + esc(m.file) + '</div>' : '') + '</div>';
  }
  P.msgHTML = msgHTML;
  P.view('mensajes', { title: 'Comunicación', icon: 'messages-square', module: 26, render: function (el, parts, q) {
    var pid = q.proyecto || P.db.projects[0].id, chan = q.canal || 'interno';
    var body = P.page(el, { kicker: 'Módulo 26 · Proyectos', title: 'Comunicación por proyecto', sub: 'Mensajes internos entre oficina, diseño, fábrica, almacén e instalación, separados de los mensajes visibles al cliente. Las menciones (@nombre) generan notificaciones.' });
    function draw() {
      var proj = P.project(pid);
      var ms = P.db.messages.filter(function (m) { return m.projectId === pid && (chan === 'todos' || m.channel === chan || m.channel === 'sistema'); }).sort(function (a, b) { return a.date.localeCompare(b.date); });
      body.innerHTML = '<div class="chat"><div class="chat-list" role="list">' + P.db.projects.map(function (p) { var n = P.db.messages.filter(function (m) { return m.projectId === p.id; }).length; return '<button role="listitem" class="' + (p.id === pid ? 'on' : '') + '" data-p="' + p.id + '"><b>' + esc(p.name) + '</b><div class="small muted">' + esc(p.code) + ' · ' + n + ' mensaje(s)</div></button>'; }).join('') + '</div>' +
        '<div class="chat-main"><div class="row" style="padding:10px;border-bottom:1px solid var(--line)"><b style="flex:1">' + esc(proj.name) + '</b><div class="seg" role="group" aria-label="Canal">' + [['interno', 'Interno'], ['cliente', 'Con el cliente'], ['todos', 'Todos']].map(function (c) { return '<button data-ch="' + c[0] + '" aria-pressed="' + (chan === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="chat-msgs" data-msgs>' + (ms.map(msgHTML).join('') || '<p class="muted small">Sin mensajes.</p>') + '</div>' +
        '<form class="chat-form" data-form><div class="row"><select class="input" style="width:auto" name="channel" aria-label="Canal del mensaje"><option value="interno"' + (chan !== 'cliente' ? ' selected' : '') + '>Interno (no lo ve el cliente)</option><option value="cliente"' + (chan === 'cliente' ? ' selected' : '') + '>Visible al cliente</option></select><select class="input" style="width:auto" name="area" aria-label="Área">' + AREAS.map(function (a) { return '<option' + (a === (P.currentUser().area || 'Oficina') ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select><button type="button" class="btn sm" data-attach>' + ico('paperclip', 14) + 'Adjuntar</button><span class="small muted" data-att></span></div><div class="row"><textarea class="input" name="text" rows="2" style="flex:1" placeholder="Escriba un mensaje… use @nombre para mencionar" aria-label="Mensaje" required></textarea><button class="btn primary" type="submit">' + ico('send', 16) + 'Enviar</button></div></form></div></div>';
      MP.paintIcons(body);
      var mm = $('[data-msgs]', body); mm.scrollTop = mm.scrollHeight;
    }
    var attached = null;
    $('.pad', el).addEventListener('click', async function (e) {
      var b = e.target.closest('[data-p]'); if (b) { pid = b.dataset.p; attached = null; draw(); return; }
      var c = e.target.closest('[data-ch]'); if (c) { chan = c.dataset.ch; draw(); return; }
      if (e.target.closest('[data-attach]')) { var f = await U.pickFile(''); if (f) { if (f.size > 15e6) return U.toast('El archivo supera 15 MB.', 'warn'); var fid = U.uid('adj'); await MP.files.put(fid, f); attached = { id: fid, name: f.name }; $('[data-att]', body).textContent = f.name; } }
    });
    $('.pad', el).addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, text = f.text.value.trim(); if (!text) return;
      var mentions = [];
      (text.match(/@([A-Za-zÁÉÍÓÚÑáéíóúñ]+)/g) || []).forEach(function (t) { var n = t.slice(1).toLowerCase(); P.db.users.forEach(function (u) { if (u.name.split(' ')[0].toLowerCase() === n && mentions.indexOf(u.id) < 0) mentions.push(u.id); }); });
      var u = P.currentUser();
      P.db.messages.push({ id: U.uid('ms'), projectId: pid, channel: f.channel.value, area: f.area.value, author: u.id, text: text, date: new Date().toISOString(), mentions: mentions, file: attached ? attached.name : null, fileId: attached ? attached.id : null });
      mentions.forEach(function (id) { P.notify(u.name + ' te mencionó en ' + P.project(pid).name + ': «' + text.slice(0, 60) + '»', 'app/mensajes?proyecto=' + pid); });
      if (f.channel.value === 'cliente') P.notify('Mensaje enviado al cliente de ' + P.project(pid).name + ' (visible en su portal).', 'portal');
      attached = null; P.save(); draw();
      U.toast(mentions.length ? 'Mensaje enviado; ' + mentions.length + ' mención(es) notificada(s).' : 'Mensaje enviado.', 'ok');
    });
    draw();
  } });
})();
