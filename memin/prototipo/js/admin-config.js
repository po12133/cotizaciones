/* MEMIN ONLINE — panel: notificaciones (WhatsApp personal, correo, WhatsApp clientes opcional), usuarios/roles y configuración. */
(function (g) {
  'use strict';
  var M = g.MI, S = M.store, ui = M.ui, esc = M.esc, money = M.money, icon = M.icon, A = M.adm;
  var EVENTS = { registered: 'Pedido registrado', paid: 'Pago confirmado', received: 'Pedido recibido', preparing: 'En preparación', ready: 'Listo para recoger', on_the_way: 'En camino', delivered: 'Entregado', cancelled: 'Cancelado' };
  var ADMIN_EVENTS = { newOrder: 'Nuevo pedido confirmado', paymentIssue: 'Incidencias de pago', cancelled: 'Cancelación de pedido', notifError: 'Errores de notificaciones' };
  var CH = { wa_staff: 'WhatsApp personal', email_admin: 'Correo administración', email_client: 'Correo cliente', wa_client: 'WhatsApp cliente' };

  /* ---------- Notificaciones ---------- */
  var nTab = 'wa_staff';
  A.views.notificaciones = function (el) {
    var s = S.db.settings;
    var isAdmin = S.currentUser().role === 'admin';
    var tabs = '<div class="tabs" role="tablist" style="margin-bottom:14px">' +
      '<button class="tab" role="tab" data-nt="wa_staff" aria-selected="' + (nTab === 'wa_staff') + '">' + icon('brand-whatsapp', { size: 16 }) + 'WhatsApp al personal <span class="badge ok">Incluido</span></button>' +
      '<button class="tab" role="tab" data-nt="email" aria-selected="' + (nTab === 'email') + '">' + icon('mail', { size: 16 }) + 'Correo electrónico <span class="badge ok">Incluido</span></button>' +
      '<button class="tab" role="tab" data-nt="wa_client" aria-selected="' + (nTab === 'wa_client') + '">' + icon('brand-whatsapp', { size: 16 }) + 'WhatsApp a clientes <span class="badge pink">Opcional · 800 Bs</span></button></div>';
    var histFor = function (channels) {
      var list = S.db.notifications.filter(function (n) { return channels.indexOf(n.channel) >= 0; }).slice(0, 60);
      return A.panel('Historial de envíos', 'history', list.length ? '<div class="table-wrap mobile-cards"><table class="tbl"><thead><tr><th>Fecha</th><th>Canal</th><th>Evento</th><th>Destinatario</th><th>Pedido</th><th>Estado</th><th class="r"></th></tr></thead><tbody>' +
        list.map(function (n) { return '<tr data-nid="' + n.id + '"><td data-l="Fecha" class="num">' + esc(S.util.fmtDateTime(n.at)) + '</td><td data-l="Canal">' + esc(CH[n.channel]) + '</td><td data-l="Evento">' + esc(EVENTS[n.event] || ADMIN_EVENTS[n.event] || (n.event === 'test' ? 'Prueba' : String(n.event).split(':')[0] === 'paymentIssue' ? 'Incidencia de pago' : n.event)) + '</td><td data-l="Destinatario">' + esc(n.toName) + '<br><span class="tiny muted">' + esc(n.to) + '</span></td><td data-l="Pedido">' + (n.orderId ? '<a href="#/pedidos/' + n.orderId + '">#' + n.orderId + '</a>' : '—') + '</td><td data-l="Estado">' + (n.status === 'failed' ? '<span class="badge danger" title="' + esc(n.error) + '">Falló</span><br><span class="tiny muted">' + esc(n.error) + '</span>' : '<span class="badge ok">' + (n.channel.indexOf('wa') === 0 ? 'Entregado' : 'Enviado') + '</span>' + (n.attempts > 1 ? ' <span class="tiny muted">(' + n.attempts + ' intentos)</span>' : '')) + '</td><td data-l="Acciones" class="r"><div class="actions">' + (n.status === 'failed' ? '<button class="btn xs" data-retry>' + icon('rotate-ccw', { size: 14 }) + 'Reintentar</button>' : '') + '<button class="btn xs ghost" data-view aria-label="Ver mensaje">' + icon('eye', { size: 14 }) + '</button></div></td></tr>'; }).join('') +
        '</tbody></table></div>' : ui.empty('inbox', 'Sin envíos todavía', 'Aparecerán cuando se confirmen pedidos.'));
    };
    var errToggle = '<label class="switch"><input type="checkbox" id="sim-fail"' + (s.simulateFailures ? ' checked' : '') + (isAdmin ? '' : ' disabled') + '><span class="track"></span>Simular errores de envío de WhatsApp</label>';
    var body = '';
    if (nTab === 'wa_staff') {
      var vars = S.tplVars(S.db.orders.find(function (o) { return o.payment.status === 'confirmed'; }));
      body = '<div class="panels two">' + A.panel('Configuración', 'settings',
        '<div class="row wrap" style="margin-bottom:12px"><label class="switch"><input type="checkbox" id="wa-on"' + (s.waConfig.enabled ? ' checked' : '') + '><span class="track"></span>Notificaciones activas</label>' + errToggle + '</div>' +
        '<div class="form-grid"><label class="field"><span>Número emisor (comercial)</span><input class="input" id="wa-sender" value="' + esc(s.waConfig.sender) + '"><span class="hint">Número de WhatsApp Business conectado a la API.</span></label><label class="field"><span>Proveedor</span><input class="input" id="wa-prov" value="' + esc(s.waConfig.provider) + '"></label>' +
        '<label class="field"><span>Administrador general</span><input class="input" id="wa-adm-name" value="' + esc(s.waConfig.adminName) + '"></label><label class="field"><span>WhatsApp del administrador</span><input class="input" id="wa-adm" value="' + esc(s.waConfig.adminWa) + '"></label>' +
        '<label class="check field full"><input type="checkbox" id="wa-adm-on"' + (s.waConfig.notifyAdmin ? ' checked' : '') + '>Enviar al administrador general</label></div>' +
        '<div class="field-label">Encargados por sucursal</div><div class="table-wrap"><table class="tbl"><thead><tr><th>Sucursal</th><th>Encargado</th><th>WhatsApp</th><th>Habilitado</th></tr></thead><tbody>' + S.db.branches.map(function (b) { return '<tr data-brw="' + b.id + '"><td>' + esc(b.name) + '</td><td><input class="input" data-mn value="' + esc(b.managerName) + '" aria-label="Encargado"></td><td><input class="input" data-mw value="' + esc(b.managerWa) + '" aria-label="WhatsApp"></td><td><label class="switch"><input type="checkbox" data-mon' + (b.notifyManager ? ' checked' : '') + '><span class="track"></span><span class="sr-only">Habilitado</span></label></td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="row wrap" style="margin-top:12px"><button class="btn" id="wa-save">' + icon('check', { size: 16 }) + 'Guardar</button><button class="btn secondary" id="wa-test">' + icon('send', { size: 16 }) + 'Enviar prueba al administrador</button><a class="btn ghost" href="whatsapp.html" target="_blank">' + icon('external-link', { size: 16 }) + 'Abrir WhatsApp simulado</a></div>' +
        '<p class="tiny muted" style="margin:10px 0 0">Evento: se envía cuando PagosYA confirma el pago de un pedido. El costo por mensaje de Meta o de un proveedor no está incluido en el desarrollo.</p>') +
        A.panel('Plantilla y vista previa', 'file-text', '<label class="field"><span>Plantilla del mensaje</span><textarea class="textarea tpl" id="tpl-staff">' + esc(s.templates.waStaff) + '</textarea></label>' +
          '<div class="field-label">Variables (clic para insertar)</div><div class="vars" data-target="tpl-staff">' + S.VARIABLES.map(function (v) { return '<button type="button" data-var="' + v + '">{{' + v + '}}</button>'; }).join('') + '</div>' +
          '<div class="field-label" style="margin-top:14px">Vista previa con un pedido real de la demo</div><div class="wa-preview"><div class="bubble" id="prev-staff">' + esc(S.renderTemplate(s.templates.waStaff, vars)) + '</div></div>' +
          '<button class="btn sm" id="tpl-staff-save" style="margin-top:12px">' + icon('check', { size: 16 }) + 'Guardar plantilla</button>') + '</div>' + histFor(['wa_staff']);
    } else if (nTab === 'email') {
      var demo = S.db.orders.find(function (o) { return o.payment.status === 'confirmed' && o.customer.email; }) || S.db.orders[0];
      body = '<div class="panels two">' + A.panel('Configuración de correo', 'mail',
        '<label class="switch" style="margin-bottom:12px"><input type="checkbox" id="em-on"' + (s.mail.enabled ? ' checked' : '') + '><span class="track"></span>Correos activos</label>' +
        '<div class="form-grid"><label class="field"><span>Proveedor</span><input class="input" id="em-prov" value="' + esc(s.mail.provider) + '"></label><label class="field"><span>Remitente</span><input class="input" id="em-from" value="' + esc(s.mail.from) + '"></label>' +
        '<label class="field full"><span>Correos de administración (separados por coma)</span><input class="input" id="em-admin" value="' + esc(s.mail.adminEmails) + '"></label></div>' +
        '<fieldset class="fieldset"><legend>Eventos para clientes (si dejaron su correo)</legend><div class="chk-grid">' + Object.keys(EVENTS).map(function (k) { return '<label class="check"><input type="checkbox" data-ce="' + k + '"' + (s.clientEvents.email[k] ? ' checked' : '') + '>' + EVENTS[k] + '</label>'; }).join('') + '</div></fieldset>' +
        '<fieldset class="fieldset"><legend>Eventos para administradores</legend><div class="chk-grid">' + Object.keys(ADMIN_EVENTS).map(function (k) { return '<label class="check"><input type="checkbox" data-ae="' + k + '"' + (s.adminEvents[k] ? ' checked' : '') + '>' + ADMIN_EVENTS[k] + '</label>'; }).join('') + '</div></fieldset>' +
        '<fieldset class="fieldset"><legend>Entregabilidad del dominio</legend><div class="row wrap">' + ['spf', 'dkim', 'dmarc'].map(function (k) { return '<span class="badge ' + (s.mail[k] === 'ok' ? 'ok' : 'warn') + '">' + k.toUpperCase() + ': ' + (s.mail[k] === 'ok' ? 'configurado' : 'pendiente') + '</span>'; }).join('') + '</div><p class="tiny muted" style="margin:8px 0 0">Se configuran en el DNS del dominio de MEMIN cuando exista acceso. En el prototipo es informativo.</p></fieldset>' +
        '<div class="row wrap"><button class="btn" id="em-save">' + icon('check', { size: 16 }) + 'Guardar</button><button class="btn secondary" id="em-test">' + icon('send', { size: 16 }) + 'Enviar correo de prueba</button><a class="btn ghost" href="correo.html" target="_blank">' + icon('external-link', { size: 16 }) + 'Abrir bandeja simulada</a></div>') +
        A.panel('Vista previa: pago confirmado (cliente)', 'eye', '<iframe title="Vista previa del correo" style="width:100%;height:560px;border:1px solid var(--line);border-radius:12px;background:#fff" srcdoc="' + esc(M.notif.clientEmail('paid', demo).html) + '"></iframe>') + '</div>' + histFor(['email_client', 'email_admin']);
    } else {
      var on = s.modules.waClients;
      body = '<div class="module-lock" style="margin-bottom:14px"><div class="row wrap"><div style="flex:1;min-width:240px"><h2 style="font-size:1.15rem;margin:0 0 4px">' + icon('brand-whatsapp', { size: 18, cls: 'inl' }) + ' Notificaciones WhatsApp a clientes · módulo opcional</h2><p class="small" style="margin:0">No forma parte del desarrollo base de 5.000 Bs. Implementación: <b>800 Bs</b> (total 5.800 Bs). El consumo de mensajes de WhatsApp Business se paga aparte.</p></div>' +
        '<label class="switch"><input type="checkbox" id="mod-on"' + (on ? ' checked' : '') + (isAdmin ? '' : ' disabled') + '><span class="track"></span>' + (on ? 'Habilitado (demo)' : 'Habilitar para la demostración') + '</label></div></div>' +
        (on ? '<div class="panels two">' + A.panel('Eventos y consentimiento', 'settings', '<p class="small muted">Recomendado para controlar costos: Pago confirmado, Listo para recoger y En camino. Solo se envía a clientes que marcaron el consentimiento en el checkout.</p><div class="chk-grid">' + Object.keys(EVENTS).map(function (k) { return '<label class="check"><input type="checkbox" data-we="' + k + '"' + (s.clientEvents.wa[k] ? ' checked' : '') + '>' + EVENTS[k] + (['paid', 'ready', 'on_the_way'].indexOf(k) >= 0 ? ' <span class="badge info">Recomendado</span>' : '') + '</label>'; }).join('') + '</div>' +
          '<div class="row wrap" style="margin-top:12px">' + errToggle + '</div><div class="row wrap" style="margin-top:12px"><button class="btn" id="we-save">' + icon('check', { size: 16 }) + 'Guardar eventos</button><button class="btn secondary" id="wc-test">' + icon('send', { size: 16 }) + 'Enviar prueba</button></div>') +
          A.panel('Plantilla', 'file-text', '<textarea class="textarea tpl" id="tpl-client" style="min-height:140px">' + esc(s.templates.waClient) + '</textarea><div class="vars" data-target="tpl-client" style="margin-top:8px">' + S.VARIABLES.map(function (v) { return '<button type="button" data-var="' + v + '">{{' + v + '}}</button>'; }).join('') + '</div>' +
            '<div class="wa-preview" style="margin-top:12px"><div class="bubble" id="prev-client">' + esc(S.renderTemplate(s.templates.waClient, S.tplVars(S.db.orders.find(function (o) { return o.status === 'ready'; }) || S.db.orders[0]))) + '</div></div><button class="btn sm" id="tpl-client-save" style="margin-top:12px">Guardar plantilla</button><p class="tiny muted" style="margin:8px 0 0">En producción, cada plantilla debe ser aprobada por Meta en la categoría "utilidad".</p>') + '</div>' + histFor(['wa_client'])
          : '<div class="panel">' + ui.empty('lock-keyhole', 'Módulo no habilitado', 'Con el alcance base, el cliente recibe la confirmación por correo (si lo indica) y puede consultar el seguimiento en la web. Habilita el módulo para ver la diferencia en la demostración.') + '</div>');
    }
    el.innerHTML = tabs + body;
    el.querySelectorAll('[data-nt]').forEach(function (b) { b.addEventListener('click', function () { nTab = b.dataset.nt; A.render(); }); });
    var bind = function (id, fn, ev) { var x = ui.$('#' + id); if (x) x.addEventListener(ev || 'click', fn); };
    bind('sim-fail', function (e) { s.simulateFailures = e.target.checked; S.save('settings'); ui.toast(e.target.checked ? 'Los próximos WhatsApp fallarán (simulado) para probar los reintentos' : 'Envíos normales', e.target.checked ? 'warn' : 'ok'); }, 'change');
    bind('wa-on', function (e) { s.waConfig.enabled = e.target.checked; S.save('settings'); }, 'change');
    bind('wa-save', function () {
      Object.assign(s.waConfig, { sender: ui.$('#wa-sender').value.trim(), provider: ui.$('#wa-prov').value.trim(), adminName: ui.$('#wa-adm-name').value.trim(), adminWa: ui.$('#wa-adm').value.trim(), notifyAdmin: ui.$('#wa-adm-on').checked });
      el.querySelectorAll('[data-brw]').forEach(function (r) { var b = S.branch(r.dataset.brw); b.managerName = r.querySelector('[data-mn]').value.trim(); b.managerWa = r.querySelector('[data-mw]').value.trim(); b.notifyManager = r.querySelector('[data-mon]').checked; });
      S.save('settings'); ui.toast('Destinatarios guardados');
    });
    bind('wa-test', function () { var r = S.sendTest('wa_staff', s.waConfig.adminWa, s.waConfig.adminName + ' (prueba)'); ui.toast(r && r.status === 'failed' ? 'La prueba falló (simulado). Reinténtala desde el historial.' : 'Mensaje de prueba enviado al WhatsApp simulado', r && r.status === 'failed' ? 'warn' : 'ok'); A.render(); });
    ['staff', 'client'].forEach(function (k) {
      var ta = ui.$('#tpl-' + k); if (!ta) return;
      var demoOrder = k === 'staff' ? S.db.orders.find(function (o) { return o.payment.status === 'confirmed'; }) : (S.db.orders.find(function (o) { return o.status === 'ready'; }) || S.db.orders[0]);
      ta.addEventListener('input', function () { ui.$('#prev-' + k).textContent = S.renderTemplate(ta.value, S.tplVars(demoOrder)); });
      bind('tpl-' + k + '-save', function () { s.templates[k === 'staff' ? 'waStaff' : 'waClient'] = ta.value; S.save('settings'); ui.toast('Plantilla guardada'); });
    });
    el.querySelectorAll('[data-var]').forEach(function (b) { b.addEventListener('click', function () { var ta = ui.$('#' + b.parentNode.dataset.target); var p = ta.selectionStart || ta.value.length; ta.value = ta.value.slice(0, p) + '{{' + b.dataset.var + '}}' + ta.value.slice(p); ta.dispatchEvent(new Event('input')); ta.focus(); }); });
    bind('em-on', function (e) { s.mail.enabled = e.target.checked; S.save('settings'); }, 'change');
    bind('em-save', function () {
      Object.assign(s.mail, { provider: ui.$('#em-prov').value.trim(), from: ui.$('#em-from').value.trim(), adminEmails: ui.$('#em-admin').value.trim() });
      el.querySelectorAll('[data-ce]').forEach(function (c) { s.clientEvents.email[c.dataset.ce] = c.checked; });
      el.querySelectorAll('[data-ae]').forEach(function (c) { s.adminEvents[c.dataset.ae] = c.checked; });
      S.save('settings'); ui.toast('Configuración de correo guardada');
    });
    bind('em-test', function () { S.sendTest('email_admin', s.mail.adminEmails, 'Administración (prueba)'); ui.toast('Correo de prueba enviado a la bandeja simulada'); A.render(); });
    bind('mod-on', function (e) { s.modules.waClients = e.target.checked; S.save('settings'); ui.toast(e.target.checked ? 'Módulo WhatsApp a clientes habilitado para la demo' : 'Módulo deshabilitado: solo alcance base', 'info'); A.render(); }, 'change');
    bind('we-save', function () { el.querySelectorAll('[data-we]').forEach(function (c) { s.clientEvents.wa[c.dataset.we] = c.checked; }); S.save('settings'); ui.toast('Eventos guardados'); });
    bind('wc-test', function () { S.sendTest('wa_client', '+591 70000099', 'Cliente de prueba'); ui.toast('Prueba enviada al WhatsApp simulado del cliente'); A.render(); });
    el.querySelectorAll('[data-nid]').forEach(function (row) {
      var n = S.db.notifications.find(function (x) { return x.id === row.dataset.nid; });
      var r = row.querySelector('[data-retry]');
      if (r) r.addEventListener('click', function () { S.retryNotif(n.id); ui.toast('Reenviado correctamente'); A.render(); });
      row.querySelector('[data-view]').addEventListener('click', function () {
        ui.modal({ title: CH[n.channel] + ' · ' + n.toName, wide: !!n.html, body: n.html ? '<iframe title="Correo" style="width:100%;height:560px;border:1px solid var(--line);border-radius:12px" srcdoc="' + esc(n.html) + '"></iframe>' : '<div class="wa-preview"><div class="bubble">' + esc(n.body) + '</div></div>' });
      });
    });
  };

  /* ---------- Usuarios y roles ---------- */
  A.views.usuarios = function (el) {
    var sections = ['dashboard', 'pedidos', 'productos', 'categorias', 'promociones', 'sucursales', 'clientes', 'pagos', 'notificaciones', 'reportes', 'usuarios', 'configuracion'];
    el.innerHTML = '<div class="notice warn" style="margin-bottom:14px">' + icon('shield-alert') + '<p>Seguridad simulada: en el prototipo no hay contraseñas y el cambio de usuario es libre para demostrar los permisos. El sistema definitivo usa autenticación segura y valida los permisos en el servidor.</p></div>' +
      '<div class="panels two">' + A.panel('Usuarios', 'users', '<div class="table-wrap mobile-cards"><table class="tbl"><thead><tr><th>Nombre</th><th>Rol</th><th>Sucursal</th><th>Estado</th><th class="r"></th></tr></thead><tbody>' +
        S.db.users.map(function (u) { return '<tr data-uid="' + u.id + '"><td data-l="Nombre"><b>' + esc(u.name) + '</b><br><span class="tiny muted">' + esc(u.email) + '</span></td><td data-l="Rol">' + esc(S.ROLES[u.role].label) + '</td><td data-l="Sucursal">' + esc(u.branchId ? A.branchName(u.branchId) : 'Todas') + '</td><td data-l="Estado">' + (u.active ? '<span class="badge ok">Activo</span>' : '<span class="badge muted">Inactivo</span>') + '</td><td data-l="Acciones"><div class="actions"><button class="btn xs secondary" data-as>Ver como</button><button class="btn xs" data-uedit aria-label="Editar">' + icon('pencil', { size: 14 }) + '</button></div></td></tr>'; }).join('') +
        '</tbody></table></div>', '<button class="btn sm" id="new-user">' + icon('user-plus', { size: 16 }) + 'Nuevo usuario</button>') +
      A.panel('Permisos por rol', 'shield-check', '<div class="table-wrap"><table class="tbl"><thead><tr><th>Sección</th>' + Object.keys(S.ROLES).map(function (r) { return '<th>' + esc(S.ROLES[r].label) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        sections.map(function (sec) { return '<tr><td>' + esc(sec.charAt(0).toUpperCase() + sec.slice(1)) + '</td>' + Object.keys(S.ROLES).map(function (r) { return '<td>' + (S.ROLES[r].can.indexOf(sec) >= 0 ? '<span class="badge ok">' + icon('check', { size: 12 }) + 'Sí</span>' : '<span class="badge muted">No</span>') + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div><p class="tiny muted" style="margin:10px 0 0">El encargado ve y opera solo su sucursal. El personal de preparación usa el panel operativo.</p>') + '</div>';
    el.querySelectorAll('[data-uid]').forEach(function (row) {
      var u = S.db.users.find(function (x) { return x.id === row.dataset.uid; });
      row.querySelector('[data-as]').addEventListener('click', function () { S.setUser(u.id); ui.toast('Ahora ves el panel como ' + u.name); location.hash = '#/' + S.ROLES[u.role].can[0]; A.render(); });
      row.querySelector('[data-uedit]').addEventListener('click', function () { userForm(u); });
    });
    ui.$('#new-user').addEventListener('click', function () { userForm(null); });
  };
  function userForm(u) {
    var isNew = !u;
    u = u || { name: '', email: '', role: 'staff', branchId: 'b1', active: true };
    var m = ui.modal({
      title: isNew ? 'Nuevo usuario' : 'Editar usuario',
      body: '<form id="uf" novalidate><label class="field"><span>Nombre</span><input class="input" name="name" value="' + esc(u.name) + '"></label><label class="field"><span>Correo</span><input class="input" type="email" name="email" value="' + esc(u.email) + '"></label>' +
        '<label class="field"><span>Rol</span><select class="select" name="role">' + Object.keys(S.ROLES).map(function (r) { return '<option value="' + r + '"' + (u.role === r ? ' selected' : '') + '>' + esc(S.ROLES[r].label) + '</option>'; }).join('') + '</select></label>' +
        '<label class="field"><span>Sucursal (encargado y personal)</span><select class="select" name="branchId">' + S.db.branches.map(function (b) { return '<option value="' + b.id + '"' + (u.branchId === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select></label>' +
        '<label class="check"><input type="checkbox" name="active"' + (u.active ? ' checked' : '') + '>Activo</label></form>',
      foot: '<button class="btn secondary" data-close>Cancelar</button><button class="btn" data-save>Guardar</button>'
    });
    m.el.querySelector('[data-save]').addEventListener('click', function () {
      var f = A.readForm(m.el.querySelector('#uf'));
      if (f.name.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return ui.toast('Completa nombre y un correo válido', 'warn');
      if (!isNew && u.id === S.currentUser().id && (!f.active || f.role !== 'admin') && u.role === 'admin' && S.db.users.filter(function (x) { return x.role === 'admin' && x.active; }).length === 1) return ui.toast('Debe quedar al menos un administrador activo', 'warn');
      var t = isNew ? { id: 'u' + Date.now().toString(36) } : u;
      Object.assign(t, { name: f.name, email: f.email, role: f.role, branchId: f.role === 'admin' ? null : f.branchId, active: f.active });
      if (isNew) S.db.users.push(t);
      S.save('users'); ui.toast('Usuario guardado'); m.close(); A.render();
    });
  }

  /* ---------- Configuración ---------- */
  A.views.configuracion = function (el) {
    var s = S.db.settings, p = s.pagosya;
    var ev = (S.db.analytics || []).slice(0, 12);
    el.innerHTML = '<div class="panels half">' +
      A.panel('Datos del negocio', 'store', '<form id="cf-gen" class="form-grid"><label class="field"><span>Nombre comercial</span><input class="input" name="businessName" value="' + esc(s.businessName) + '"></label><label class="field"><span>Frase</span><input class="input" name="tagline" value="' + esc(s.tagline) + '"></label>' +
        '<label class="field"><span>WhatsApp de contacto</span><input class="input" name="whatsapp" value="' + esc(s.whatsapp) + '"></label><label class="field"><span>Correo de contacto</span><input class="input" name="email" value="' + esc(s.email) + '"></label>' +
        '<label class="field"><span>Ciudad</span><input class="input" name="city" value="' + esc(s.city) + '"></label><label class="field"><span>Instagram</span><input class="input" name="instagram" value="' + esc(s.instagram) + '"></label><label class="field"><span>TikTok</span><input class="input" name="tiktok" value="' + esc(s.tiktok) + '"></label></form>' +
        '<button class="btn sm" data-save="gen">' + icon('check', { size: 16 }) + 'Guardar</button>') +
      A.panel('Parámetros de pedidos', 'sliders-horizontal', '<form id="cf-ord"><label class="switch" style="margin-bottom:10px"><input type="checkbox" name="paused"' + (s.paused ? ' checked' : '') + '><span class="track"></span>Pausar todos los pedidos online</label><br><label class="switch" style="margin-bottom:10px"><input type="checkbox" name="demoForceOpen"' + (s.demoForceOpen ? ' checked' : '') + '><span class="track"></span>Modo demostración: ignorar horarios</label>' +
        '<label class="field"><span>Tiempo de preparación por defecto (min)</span><input class="input" type="number" min="1" name="prepDefault" value="' + s.prepDefault + '"></label><p class="tiny muted">Las tarifas de delivery, el pedido mínimo y los horarios se configuran por sucursal.</p></form><div class="row wrap"><button class="btn sm" data-save="ord">' + icon('check', { size: 16 }) + 'Guardar</button><a class="btn sm secondary" href="#/sucursales">Ir a sucursales</a></div>') +
      A.panel('Banners de la página de inicio', 'image', s.banners.map(function (b, i) { return '<fieldset class="fieldset" data-bn="' + i + '"><legend>Banner ' + (i + 1) + '</legend><div class="form-grid"><label class="field"><span>Título</span><input class="input" data-k="title" value="' + esc(b.title) + '"></label><label class="field"><span>Etiqueta</span><input class="input" data-k="eyebrow" value="' + esc(b.eyebrow) + '"></label><label class="field full"><span>Texto</span><input class="input" data-k="text" value="' + esc(b.text) + '"></label><label class="field"><span>Botón</span><input class="input" data-k="cta" value="' + esc(b.cta) + '"></label><label class="field"><span>Enlace</span><input class="input" data-k="link" value="' + esc(b.link) + '"></label><label class="check"><input type="checkbox" data-k="active"' + (b.active ? ' checked' : '') + '>Visible</label></div></fieldset>'; }).join('') + '<button class="btn sm" data-save="bn">' + icon('check', { size: 16 }) + 'Guardar banners</button>') +
      A.panel('PagosYA (configuración simulada)', 'qr-code', '<form id="cf-py" class="form-grid"><label class="field"><span>Entorno</span><select class="select" name="env"><option value="sandbox"' + (p.env === 'sandbox' ? ' selected' : '') + '>Sandbox (pruebas)</option><option value="production"' + (p.env === 'production' ? ' selected' : '') + '>Producción</option></select></label>' +
        '<label class="field"><span>Plan</span><select class="select" name="plan"><option value="comision"' + (p.plan === 'comision' ? ' selected' : '') + '>Por comisión</option><option value="fijo"' + (p.plan === 'fijo' ? ' selected' : '') + '>Mensualidad fija</option></select></label>' +
        '<label class="field"><span>Comisión (%)</span><input class="input" type="number" step="0.1" min="0" name="commissionPct" value="' + p.commissionPct + '"></label><label class="field"><span>Vencimiento del QR (min)</span><input class="input" type="number" min="1" max="30" name="expirationMin" value="' + p.expirationMin + '"><span class="hint">PagosYA indica un máximo de 5 min en producción.</span></label>' +
        '<label class="field full"><span>API key</span><input class="input" name="apiKey" value="' + esc(p.apiKey) + '" autocomplete="off"><span class="hint">En el sistema real se guarda cifrada en el servidor, nunca en el navegador.</span></label><label class="field full"><span>URL del webhook</span><input class="input" name="webhookUrl" value="' + esc(p.webhookUrl) + '"><span class="hint">Recibe "checkout.completed" firmado (cabecera X-PagosYa-Signature, HMAC-SHA256).</span></label></form><button class="btn sm" data-save="py">' + icon('check', { size: 16 }) + 'Guardar</button>') +
      A.panel('Integraciones de mensajería', 'send', '<dl class="dl"><dt>WhatsApp</dt><dd>' + esc(s.waConfig.provider) + ' · emisor ' + esc(s.waConfig.sender) + '</dd><dt>Correo</dt><dd>' + esc(s.mail.provider) + ' · ' + esc(s.mail.from) + '</dd><dt>WhatsApp a clientes</dt><dd>' + (s.modules.waClients ? 'Habilitado (demo)' : 'No contratado (opcional 800 Bs)') + '</dd></dl><a class="btn sm secondary" href="#/notificaciones" style="margin-top:12px">Configurar notificaciones</a>') +
      A.panel('Analítica (Google Analytics 4, simulada)', 'chart-line', '<p class="small muted">Eventos que la tienda envía a GA4 en el sistema definitivo (requiere la cuenta del cliente): view_item, add_to_cart, begin_checkout y purchase, con el origen UTM.</p>' +
        (ev.length ? '<ul class="hist">' + ev.map(function (e) { return '<li><time>' + S.util.fmtTime(e.at) + '</time><span><b>' + esc(e.type) + '</b> · ' + esc(e.productId || e.orderId || '') + (e.value ? ' · ' + money(e.value) : '') + ' · origen: ' + esc(e.source) + '</span></li>'; }).join('') + '</ul>' : '<p class="small">Todavía no hay eventos. Navega la tienda y vuelve aquí.</p>')) +
      A.panel('Datos de demostración', 'rotate-ccw', '<p class="small">Restablece productos, pedidos, notificaciones y configuración a los valores iniciales de la demo.</p><button class="btn danger sm" data-reset>' + icon('rotate-ccw', { size: 16 }) + 'Restablecer demo</button>') +
      '</div>';
    el.querySelectorAll('[data-save]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.save;
        if (k === 'gen') Object.assign(s, A.readForm(ui.$('#cf-gen')));
        if (k === 'ord') { var f = A.readForm(ui.$('#cf-ord')); s.paused = f.paused; s.demoForceOpen = f.demoForceOpen; s.prepDefault = f.prepDefault || 15; }
        if (k === 'py') { var py = A.readForm(ui.$('#cf-py')); Object.assign(p, py, { expirationMin: Math.max(1, py.expirationMin || 5) }); }
        if (k === 'bn') el.querySelectorAll('[data-bn]').forEach(function (fs) { var bn = s.banners[fs.dataset.bn]; fs.querySelectorAll('[data-k]').forEach(function (i) { bn[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value.trim(); }); });
        S.save('settings'); ui.toast('Configuración guardada');
      });
    });
  };
})(window);
