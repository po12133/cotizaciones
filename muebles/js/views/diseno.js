/* Diseño 3D: archivos SketchUp (12), visualizador (13), observaciones en 3D (14), anotaciones (15),
   versiones y aprobación (16). P.design.mount() también lo usan la web pública y el portal del cliente. */
(function () {
  'use strict';
  var MP = window.MP, P = MP.P, U = MP.ui, esc = U.esc, ico = U.ico, $ = P.$, $$ = P.$$;
  var OBS_STATES = ['Pendiente', 'En revisión', 'Aceptada', 'Rechazada', 'Corregida', 'Resuelta'];
  P.OBS_STATES = OBS_STATES;

  function versionsOf(pid) { return P.db.versions.filter(function (v) { return v.projectId === pid; }).sort(function (a, b) { return a.n - b.n; }); }
  function latestVersion(pid) { var vs = versionsOf(pid); var ap = vs.filter(function (v) { return v.status === 'Aprobada'; })[0]; return ap || vs[vs.length - 1] || null; }
  P.versionsOf = versionsOf; P.latestVersion = latestVersion;
  function projectModel(p) { var f = P.db.files.filter(function (x) { return x.projectId === p.id && x.builtin; })[0]; return f ? f.builtin : 'oficina'; }

  /* Monta visor + panel + observaciones.
     o = { projectId, versionId, model, params, glbFileId, allowObs, allowAnnot, asClient, focusObs, panel: true } */
  P.design = {};
  P.design.mount = async function (el, o) {
    var proj = o.projectId ? P.project(o.projectId) : null;
    var ver = o.versionId ? P.find(P.db.versions, o.versionId) : null;
    var locked = ver && ver.status === 'Aprobada';
    el.innerHTML = '<div class="viewer-layout"><div><div class="row" style="margin-bottom:8px" data-obsbar></div><div data-v3d></div></div><aside data-side></aside></div>';
    var side = $('[data-side]', el);
    var panelEl = document.createElement('div'); side.appendChild(panelEl);
    var obsEl = document.createElement('div'); obsEl.className = 'vpanel'; obsEl.style.marginTop = '12px';
    if (o.allowObs !== false) side.appendChild(obsEl);
    var mod;
    try { mod = await P.viewer(); } catch (e) { $('[data-v3d]', el).innerHTML = '<div class="notice bad">No se pudo cargar el visualizador 3D: ' + esc(e.message) + '</div>'; return null; }
    var opts = { toolbar: true, panel: o.panel === false ? null : panelEl, model: o.model || (proj ? projectModel(proj) : 'oficina'), params: o.params || (ver ? ver.params : {}) };
    if (o.glbFileId) { var blob = await MP.files.get(o.glbFileId); if (blob) { opts.glb = await blob.arrayBuffer(); opts.glbName = o.glbName; } }
    var v;
    try { v = await mod.createViewer($('[data-v3d]', el), opts); }
    catch (e) { $('[data-v3d]', el).innerHTML = '<div class="notice bad">' + esc(e.message) + '</div>'; return null; }
    P.onLeave(function () { v.dispose(); });
    P.design.current = v;
    var selObs = o.focusObs || null, filter = '';
    var key = ver ? ver.id : 'muestra-' + opts.model;
    // En el portal, el cliente solo ve sus observaciones (las internas de fábrica o diseño quedan ocultas).
    var obsList = function () { return P.db.observations.filter(function (x) { return x.versionId === key && (!o.asClient || x.role === 'cliente'); }); };

    // Barra de observaciones
    var bar = $('[data-obsbar]', el);
    if (o.allowObs !== false && P.has(14)) {
      bar.innerHTML = '<button class="btn" data-obsmode aria-pressed="false">' + ico('message-square-dot', 16) + 'Agregar observación</button>' +
        (ver ? '<span class="small muted">Versión ' + ver.n + ' · ' + P.statusBadge(ver.status) + '</span>' : '<span class="small muted">Modelo de muestra (sin proyecto)</span>') +
        (locked ? '<span class="badge dark">' + ico('lock', 12) + ' Versión aprobada y bloqueada</span>' : '');
      $('[data-obsmode]', bar).onclick = function () {
        if (locked) return U.toast('La versión aprobada está bloqueada. Cree una nueva revisión para continuar observando.', 'warn');
        var on = !v.state.obsMode; v.setObsMode(on); this.classList.toggle('on', on); this.setAttribute('aria-pressed', String(on));
        var ban = $('.obs-mode-banner', el);
        if (on && !ban) $('[data-v3d]', el).insertAdjacentHTML('beforeend', '<div class="obs-mode-banner">Toque el punto del modelo donde va la observación · Esc para salir</div>');
        if (!on && ban) ban.remove();
      };
    } else if (o.allowObs !== false) {
      bar.innerHTML = '<span class="small muted">' + ico('lock', 14) + ' Las observaciones en 3D requieren el módulo 14.</span>';
    }
    function exitObs() { v.setObsMode(false); var b = $('[data-obsmode]', el); if (b) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); } var ban = $('.obs-mode-banner', el); if (ban) ban.remove(); }
    var onKey = function (e) { if (e.key === 'Escape' && v.state.obsMode) exitObs(); };
    document.addEventListener('keydown', onKey); P.onLeave(function () { document.removeEventListener('keydown', onKey); });

    v.on('point', async function (pt) {
      exitObs();
      var fields = [{ k: 'text', label: 'Observación', type: 'textarea', required: true, full: true }];
      if (!o.asClient) fields.push({ k: 'assignee', label: 'Responsable', type: 'select', options: P.userOptions(function (u) { return ['disenador', 'fabrica', 'asesor', 'admin'].indexOf(u.role) >= 0; }), def: 'u5' }, { k: 'status', label: 'Estado', type: 'select', options: OBS_STATES, def: 'Pendiente' });
      var val = await U.formModal({ title: 'Nueva observación · ' + (pt.furniture ? pt.furniture + ' › ' : '') + pt.component, intro: 'Se guardará la coordenada del punto, la pieza seleccionada y la posición de la cámara.', fields: fields, ok: 'Guardar observación' });
      if (!val) return;
      var n = obsList().reduce(function (mx, x) { return Math.max(mx, x.n); }, 0) + 1;
      var me = P.currentUser();
      var ob = { id: U.uid('o'), projectId: proj ? proj.id : null, versionId: key, n: n, point: pt.point, component: pt.component, furniture: pt.furniture, camera: pt.camera, text: val.text, author: o.asClient ? (proj ? P.client(proj.clientId).contact + ' (cliente)' : 'Cliente') : me.name, role: o.asClient ? 'cliente' : P.role().id, status: val.status || 'Pendiente', assignee: val.assignee || 'u5', date: new Date().toISOString(), replies: [] };
      P.db.observations.push(ob);
      if (proj) { P.sysMessage(proj.id, 'Nueva observación n.º ' + n + ' en ' + (pt.furniture || 'el modelo') + ': «' + val.text.slice(0, 80) + '»'); P.notify((o.asClient ? 'El cliente' : me.name) + ' agregó una observación en ' + proj.name + (ver ? ' (versión ' + ver.n + ')' : '') + '.', 'app/visor?proyecto=' + proj.id + '&version=' + key + '&obs=' + ob.id); }
      P.log('Observación n.º ' + n + ' creada en ' + (proj ? proj.code : 'modelo de muestra') + '.');
      P.save(); selObs = ob.id; drawObs(); U.toast('Observación guardada con la vista de cámara.', 'ok');
    });
    v.on('marker', function (ob) { focus(ob.id); });
    v.on('screenshot', async function (url) {
      if (!P.has(15) || o.allowAnnot === false) { U.download('captura-' + U.today() + '.png', U.dataURLtoBlob(url)); U.toast('Captura descargada.', 'ok'); return; }
      var res = await MP.annotate.open({ image: url, title: 'Anotar captura' + (proj ? ' · ' + proj.name : '') });
      if (!res) return;
      var id = U.uid('an');
      try { await MP.files.put(id, res.blob); } catch (e) { U.toast('No se pudo guardar la imagen en IndexedDB.', 'bad'); return; }
      P.db.annotations.unshift({ id: id, projectId: proj ? proj.id : null, versionId: key, comment: res.comment, author: o.asClient ? 'Cliente' : P.currentUser().name, date: new Date().toISOString(), camera: v.getCamera(), objects: res.objects });
      if (proj) P.sysMessage(proj.id, 'Nueva anotación gráfica sobre captura' + (res.comment ? ': «' + res.comment.slice(0, 80) + '»' : '.'));
      P.save(); drawObs(); U.toast('Anotación guardada en el historial de observaciones.', 'ok');
    });

    function focus(id) {
      var ob = P.find(P.db.observations, id); if (!ob) return;
      selObs = id; v.setCamera(ob.camera, true); drawObs();
      var it = $('[data-ob="' + id + '"]', obsEl); if (it) it.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    function drawObs() {
      var list = obsList();
      v.setMarkers(list.filter(function (x) { return !filter || x.status === filter; }), selObs);
      if (o.allowObs === false) return;
      var anns = P.db.annotations.filter(function (a) { return a.versionId === key; });
      obsEl.innerHTML = '<section><div class="row between"><h4 style="margin:0">Observaciones (' + list.length + ')</h4><select class="input" style="width:auto;min-height:28px;padding:2px 6px;font-size:.78rem" data-ofilter aria-label="Filtrar por estado"><option value="">Todos los estados</option>' + OBS_STATES.map(function (s) { return '<option' + (s === filter ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div></section><section><ul class="obs-list">' +
        (list.filter(function (x) { return !filter || x.status === filter; }).map(function (ob) {
          var mine = !o.asClient || ob.role === 'cliente';
          return '<li class="obs-item' + (ob.id === selObs ? ' sel' : '') + '" data-ob="' + ob.id + '" tabindex="0"><div class="row between"><span><span class="n">' + ob.n + '</span><b>' + esc(ob.furniture || '') + '</b> <span class="muted">› ' + esc(ob.component) + '</span></span>' + P.statusBadge(ob.status) + '</div><p style="margin:6px 0">' + esc(ob.text) + '</p><div class="small muted">' + esc(ob.author) + ' · ' + U.fmtDateTime(ob.date) + (o.asClient ? '' : ' · Resp.: ' + esc(P.userName(ob.assignee))) + '</div>' +
            (ob.ref ? '<div class="small">' + ico('paperclip', 13) + ' Referencia adjunta <button class="btn sm ghost" data-oref="' + ob.id + '">Ver</button></div>' : '') +
            (ob.replies.length ? '<div class="replies">' + ob.replies.map(function (r) { return '<div class="small"><b>' + esc(r.author) + ':</b> ' + esc(r.text) + ' <span class="muted">' + U.fmtDateTime(r.date) + '</span></div>'; }).join('') + '</div>' : '') +
            '<div class="row" style="margin-top:6px;gap:4px"><button class="btn sm" data-oreply="' + ob.id + '">' + ico('reply', 13) + 'Responder</button>' +
            (!o.asClient ? '<select class="input" style="width:auto;min-height:28px;padding:2px 6px;font-size:.76rem" data-ostatus="' + ob.id + '" aria-label="Cambiar estado">' + OBS_STATES.map(function (s) { return '<option' + (s === ob.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' : '') +
            (mine ? '<button class="btn icon sm ghost" data-oedit="' + ob.id + '" aria-label="Editar">' + ico('pencil', 13) + '</button><button class="btn icon sm ghost danger" data-odel="' + ob.id + '" aria-label="Eliminar">' + ico('trash-2', 13) + '</button>' : '') +
            (!o.asClient ? '<button class="btn icon sm ghost" data-oattach="' + ob.id + '" aria-label="Adjuntar referencia">' + ico('paperclip', 13) + '</button>' : '') + '</div></li>';
        }).join('') || '<li class="muted small">Sin observaciones' + (filter ? ' con ese estado' : '') + '. Use «Agregar observación» y toque el modelo.</li>') + '</ul></section>' +
        (anns.length ? '<section><h4>Anotaciones gráficas (' + anns.length + ')</h4>' + anns.map(function (a) { return '<div class="small" style="margin-bottom:6px">' + ico('pen-tool', 13) + ' ' + esc(a.comment || 'Sin comentario') + ' <span class="muted">· ' + esc(a.author) + ' · ' + U.fmtDateTime(a.date) + '</span> <button class="btn sm ghost" data-aview="' + a.id + '">Ver</button></div>'; }).join('') + '</section>' : '');
      MP.paintIcons(obsEl);
    }
    obsEl.addEventListener('change', function (e) {
      if (e.target.matches('[data-ofilter]')) { filter = e.target.value; drawObs(); }
      if (e.target.matches('[data-ostatus]')) { var ob = P.find(P.db.observations, e.target.dataset.ostatus); ob.status = e.target.value; ob.replies.push({ author: P.currentUser().name, text: 'Cambió el estado a «' + ob.status + '».', date: new Date().toISOString() }); P.save(); drawObs(); U.toast('Estado actualizado.', 'ok'); }
    });
    obsEl.addEventListener('click', async function (e) {
      var b = e.target.closest('button');
      var item = e.target.closest('[data-ob]');
      if (!b && item) return focus(item.dataset.ob);
      if (!b) return;
      if (b.dataset.oreply) { var ob = P.find(P.db.observations, b.dataset.oreply); var r = await U.formModal({ title: 'Responder observación n.º ' + ob.n, fields: [{ k: 'text', label: 'Respuesta', type: 'textarea', required: true, full: true }], ok: 'Responder' }); if (r) { ob.replies.push({ author: o.asClient ? 'Cliente' : P.currentUser().name, text: r.text, date: new Date().toISOString() }); P.save(); drawObs(); } }
      if (b.dataset.oedit) { var ob2 = P.find(P.db.observations, b.dataset.oedit); var r2 = await U.formModal({ title: 'Editar observación n.º ' + ob2.n, fields: [{ k: 'text', label: 'Observación', type: 'textarea', required: true, full: true }].concat(o.asClient ? [] : [{ k: 'assignee', label: 'Responsable', type: 'select', options: P.userOptions() }]), values: ob2 }); if (r2) { ob2.text = r2.text; if (r2.assignee) ob2.assignee = r2.assignee; P.save(); drawObs(); } }
      if (b.dataset.odel) { var ob3 = P.find(P.db.observations, b.dataset.odel); if (await U.confirm({ title: 'Eliminar observación', text: '¿Eliminar la observación n.º ' + ob3.n + '?', ok: 'Eliminar', danger: true })) { P.db.observations = P.db.observations.filter(function (x) { return x !== ob3; }); P.save(); drawObs(); } }
      if (b.dataset.oattach) { var ob4 = P.find(P.db.observations, b.dataset.oattach); var f = await U.pickFile('image/*'); if (!f) return; if (!/^image\//.test(f.type) || f.size > 8 * 1024 * 1024) return U.toast('Adjunte una imagen de hasta 8 MB.', 'warn'); var rid = U.uid('ref'); await MP.files.put(rid, f); ob4.ref = rid; P.save(); drawObs(); U.toast('Referencia adjunta.', 'ok'); }
      if (b.dataset.oref) { var url = await MP.files.url(P.find(P.db.observations, b.dataset.oref).ref); if (url) U.modal({ title: 'Referencia adjunta', size: 'wide', body: '<img src="' + url + '" alt="Imagen de referencia" style="margin:auto">' }); }
      if (b.dataset.aview) P.design.showAnnotation(b.dataset.aview);
    });
    drawObs();
    if (selObs) setTimeout(function () { focus(selObs); }, 400);
    v.locked = locked;
    return v;
  };
  P.design.showAnnotation = async function (id) {
    var a = P.find(P.db.annotations, id); if (!a) return;
    var url = await MP.files.url(id);
    U.modal({ title: 'Anotación gráfica', size: 'wide', body: (url ? '<img src="' + url + '" alt="Captura anotada" style="margin:auto">' : '<div class="empty">La imagen no está disponible en este navegador.</div>') + '<p style="margin-top:10px">' + esc(a.comment || 'Sin comentario') + '</p><p class="small muted">' + esc(a.author) + ' · ' + U.fmtDateTime(a.date) + '</p>', buttons: url ? [{ label: 'Descargar', icon: 'download', onClick: function () { MP.files.get(id).then(function (b) { U.download('anotacion.png', b); }); return false; } }, { label: 'Cerrar', cls: 'primary' }] : [{ label: 'Cerrar' }] });
  };

  // ── Visualizador (13) ──
  P.view('visor', { title: 'Visualizador 3D', icon: 'move-3d', module: 13, render: function (el, parts, q) {
    var pid = q.proyecto || 'p1';
    var proj = P.project(pid);
    var vs = proj ? versionsOf(pid) : [];
    var ver = q.version && q.version.indexOf('muestra-') !== 0 ? P.find(P.db.versions, q.version) : (vs.length ? (vs.filter(function (x) { return x.status === 'En revisión' || x.status === 'Aprobada'; }).pop() || vs[vs.length - 1]) : null);
    var sample = q.modelo || null;
    var body = P.page(el, { kicker: 'Módulo 13 · Diseño 3D', title: 'Visualizador interactivo 3D', sub: 'Modelos construidos con Three.js para la demostración. En la plataforma final se cargan los GLB/glTF exportados desde SketchUp.',
      actions: '<button class="btn" data-x="glb">' + ico('upload', 16) + 'Importar GLB/glTF</button><button class="btn" data-x="skp">' + ico('folder-open', 16) + 'Registrar SKP</button><button class="btn" data-x="export">' + ico('download', 16) + 'Descargar GLB de ejemplo</button>' });
    body.innerHTML = '<div class="row" style="margin-bottom:10px"><label class="field" style="min-width:240px"><span>Proyecto</span><select class="input" data-proj>' + P.db.projects.map(function (p) { return '<option value="' + p.id + '"' + (p.id === pid && !sample ? ' selected' : '') + '>' + esc(p.code + ' · ' + p.name) + '</option>'; }).join('') + '<option value="">— Modelos de muestra —</option></select></label>' +
      (vs.length && !sample ? '<label class="field"><span>Versión</span><select class="input" data-ver>' + vs.map(function (x) { return '<option value="' + x.id + '"' + (ver && x.id === ver.id ? ' selected' : '') + '>Versión ' + x.n + ' · ' + x.status + '</option>'; }).join('') + '</select></label>' : '') +
      '<label class="field"><span>Modelo de muestra</span><select class="input" data-model><option value="">—</option>' + ['oficina', 'escritorio', 'estanteria', 'archivador', 'recepcion', 'mesa', 'auxiliar', 'ropero', 'cocina', 'rack'].map(function (k) { return '<option value="' + k + '"' + (k === sample ? ' selected' : '') + '>' + k.charAt(0).toUpperCase() + k.slice(1) + '</option>'; }).join('') + '</select></label></div>' +
      '<div data-mount></div><p class="small muted" style="margin-top:10px">Los archivos SKP no se abren en el navegador: deben exportarse a GLB/glTF desde SketchUp (o convertirse con el módulo premium 35). La conversión automática no está implementada en este prototipo.</p>';
    $('[data-proj]', body).onchange = function () { P.go(this.value ? 'app/visor?proyecto=' + this.value : 'app/visor?modelo=oficina'); };
    var vsel = $('[data-ver]', body); if (vsel) vsel.onchange = function () { P.go('app/visor?proyecto=' + pid + '&version=' + this.value); };
    $('[data-model]', body).onchange = function () { if (this.value) P.go('app/visor?modelo=' + this.value); };
    var glbFile = q.archivo ? P.find(P.db.files, q.archivo) : null;
    var mountP = P.design.mount($('[data-mount]', body), sample ? { model: sample } : glbFile && !glbFile.builtin ? { projectId: glbFile.projectId, glbFileId: glbFile.id, glbName: glbFile.name, allowObs: false } : { projectId: pid, versionId: ver ? ver.id : null, model: glbFile && glbFile.builtin, focusObs: q.obs });
    mountP.then(function (v) { if (v && q.modo === 'obs') { var b = $('[data-obsmode]', body); if (b) b.click(); } });
    $('.pad', el).addEventListener('click', async function (e) {
      var b = e.target.closest('[data-x]'); if (!b) return;
      var v = P.design.current;
      if (b.dataset.x === 'glb') {
        var f = await U.pickFile('.glb,.gltf,model/gltf-binary,model/gltf+json'); if (!f) return;
        if (!/\.(glb|gltf)$/i.test(f.name)) return U.toast('Seleccione un archivo .glb o .gltf.', 'warn');
        if (f.size > 40 * 1024 * 1024) return U.toast('El archivo supera 40 MB: optimícelo antes de cargarlo.', 'warn');
        if (/\.gltf$/i.test(f.name)) U.toast('Los .gltf con archivos externos (.bin, texturas) no pueden cargarse sueltos; use .glb o glTF incrustado.', 'info');
        try {
          var buf = await f.arrayBuffer();
          var r = await v.loadGLB(buf, f.name);
          var id = U.uid('fl'); await MP.files.put(id, f);
          P.db.files.unshift({ id: id, projectId: pid || null, room: 'General', furniture: 'Importado', name: f.name, type: 'glb', size: f.size, version: 1, by: P.currentUser().id, date: U.today(), note: 'Importado en el visualizador (' + r.parts + ' componentes).', builtin: null });
          P.save(); U.toast('Modelo cargado: ' + r.parts + ' componentes identificables.', 'ok');
        } catch (err) { U.toast(err.message, 'bad'); }
      }
      if (b.dataset.x === 'skp') P.design.registerSKP(pid);
      if (b.dataset.x === 'export' && v) { try { var blob = await v.exportGLB(); U.download('modelo-demostracion.glb', blob); U.toast('GLB generado desde el modelo visible (' + Math.round(blob.size / 1024) + ' KB).', 'ok'); } catch (err) { U.toast('No se pudo exportar: ' + err.message, 'bad'); } }
    });
  } });

  P.design.registerSKP = async function (pid) {
    var f = await U.pickFile('.skp'); if (!f) return;
    if (!/\.skp$/i.test(f.name)) return U.toast('Seleccione un archivo .skp.', 'warn');
    P.db.files.unshift({ id: U.uid('fl'), projectId: pid || 'p1', room: 'General', furniture: 'Todos', name: f.name, type: 'skp', size: f.size, version: 1, by: P.currentUser().id, date: U.today(), note: 'Original de SketchUp registrado. Para verlo en 3D, exporte un GLB/glTF desde SketchUp; la conversión automática (módulo 35) no está incluida.', builtin: null });
    P.save();
    U.modal({ title: 'Archivo SKP registrado', body: '<p>Se registró <b>' + esc(f.name) + '</b> (' + (f.size / 1048576).toFixed(1) + ' MB) como archivo original del proyecto.</p><div class="notice warn">' + ico('info') + '<span>El navegador no puede interpretar archivos SKP. Para visualizarlo: en SketchUp, exporte el modelo a <b>GLB/glTF</b> (con una extensión compatible) e impórtelo en el visualizador. La conversión automática es el módulo premium 35 y requiere una prueba técnica.</span></div><p class="small muted">En la demostración solo se guarda el registro, no el archivo.</p>', buttons: [{ label: 'Entendido', cls: 'primary' }] });
  };

  // ── Archivos SketchUp (12) ──
  P.view('archivos', { title: 'Archivos SketchUp', icon: 'folder-open', module: 12, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 12 · Diseño 3D', title: 'Archivos de diseño', sub: 'Originales SKP, modelos exportados, renders y texturas por proyecto, ambiente y mueble.', actions: '<button class="btn" data-skp>' + ico('folder-open', 16) + 'Registrar SKP</button><button class="btn primary" data-up>' + ico('upload', 16) + 'Subir archivo</button>' });
    var size = function (b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB'; };
    var typeBadge = function (t) { return '<span class="badge ' + ({ skp: 'warn', glb: 'info', imagen: 'ok' }[t] || 'outline') + '">' + t.toUpperCase() + '</span>'; };
    var c = P.crud({ el: body, search: ['name', 'room', 'furniture', function (r) { return P.project(r.projectId) ? P.project(r.projectId).name : ''; }],
      filters: [{ k: 'projectId', label: 'Proyecto', options: P.projectOptions() }, { k: 'type', label: 'Tipo', options: ['skp', 'glb', 'imagen', 'csv', 'otro'] }],
      rows: function () { return P.db.files; },
      columns: [{ label: 'Archivo', html: function (r) { return typeBadge(r.type) + ' <b>' + esc(r.name) + '</b><div class="small muted">' + esc(r.note || '') + '</div>'; } }, { label: 'Proyecto', html: function (r) { var p = P.project(r.projectId); return p ? esc(p.code) : '—'; } }, { label: 'Ambiente / mueble', html: function (r) { return esc(r.room) + '<div class="small muted">' + esc(r.furniture) + '</div>'; } }, { label: 'Versión', html: function (r) { return 'v' + r.version; } }, { label: 'Tamaño', num: true, html: function (r) { return size(r.size); } }, { label: 'Subido', html: function (r) { return U.fmtDate(r.date) + '<div class="small muted">' + esc(P.userName(r.by)) + '</div>'; } }],
      rowActions: function (r) { return (r.type === 'glb' ? '<button class="btn sm" data-act="ver">' + ico('move-3d', 14) + 'Ver 3D</button> ' : '') + (r.type === 'imagen' ? '<button class="btn sm" data-act="img">Ver</button> ' : '') + '<button class="btn icon sm ghost" data-act="dl" aria-label="Descargar">' + ico('download', 15) + '</button><button class="btn icon sm ghost" data-act="hist" aria-label="Historial">' + ico('history', 15) + '</button>'; },
      onAction: async function (a, r) {
        if (a === 'ver') P.go('app/visor?proyecto=' + r.projectId + '&archivo=' + r.id);
        if (a === 'img') U.modal({ title: r.name, size: 'wide', body: '<img src="' + esc(r.url || '') + '" alt="">' });
        if (a === 'dl') { var b = await MP.files.get(r.id); if (b) U.download(r.name, b); else if (r.url) { var a2 = document.createElement('a'); a2.href = r.url; a2.download = r.name; a2.click(); } else U.toast(r.type === 'skp' ? 'En la demostración los SKP solo se registran; en la plataforma final se descargaría el original.' : 'Archivo de demostración sin contenido descargable; use «Descargar GLB de ejemplo» en el visualizador.', 'info'); }
        if (a === 'hist') { var base = r.name.replace(/-v\d+(?=\.)/, ''); var hist = P.db.files.filter(function (x) { return x.projectId === r.projectId && x.type === r.type && x.name.replace(/-v\d+(?=\.)/, '') === base; }); U.modal({ title: 'Historial · ' + r.name, body: '<ul class="timeline">' + hist.sort(function (a3, b3) { return b3.version - a3.version; }).map(function (x) { return '<li class="done"><b>v' + x.version + '</b> · ' + esc(x.name) + '<div class="small muted">' + U.fmtDate(x.date) + ' · ' + esc(P.userName(x.by)) + '</div></li>'; }).join('') + '</ul>' }); }
      },
      onDelete: function (r) { P.db.files = P.db.files.filter(function (x) { return x !== r; }); MP.files.del(r.id).catch(function () {}); },
      fields: [{ k: 'room', label: 'Ambiente', required: true }, { k: 'furniture', label: 'Mueble', required: true }, { k: 'version', label: 'Versión', type: 'number', min: 1 }, { k: 'note', label: 'Nota', full: true }],
      onUpdate: function (r, v) { Object.assign(r, v); }
    });
    el.querySelector('[data-skp]').onclick = function () { P.design.registerSKP('p1').then(c.draw); setTimeout(c.draw, 600); };
    el.querySelector('[data-up]').onclick = async function () {
      var f = await U.pickFile('.glb,.gltf,.skp,.png,.jpg,.jpeg,.webp,.csv,.pdf'); if (!f) return;
      if (f.size > 40 * 1024 * 1024) return U.toast('Máximo 40 MB en la demostración.', 'warn');
      var ext = (f.name.split('.').pop() || '').toLowerCase();
      var type = ext === 'skp' ? 'skp' : (ext === 'glb' || ext === 'gltf') ? 'glb' : /png|jpe?g|webp/.test(ext) ? 'imagen' : ext === 'csv' ? 'csv' : 'otro';
      var meta = await U.formModal({ title: 'Subir ' + f.name, fields: [{ k: 'projectId', label: 'Proyecto', type: 'select', options: P.projectOptions(), def: 'p1' }, { k: 'room', label: 'Ambiente', def: 'General', required: true }, { k: 'furniture', label: 'Mueble', def: 'Todos', required: true }, { k: 'version', label: 'Versión', type: 'number', min: 1, def: 1 }] });
      if (!meta) return;
      var id = U.uid('fl');
      if (type !== 'skp') { try { await MP.files.put(id, f); } catch (e) { return U.toast('No se pudo guardar en IndexedDB.', 'bad'); } }
      var rec = { id: id, projectId: meta.projectId, room: meta.room, furniture: meta.furniture, name: f.name, type: type, size: f.size, version: meta.version || 1, by: P.currentUser().id, date: U.today(), note: type === 'skp' ? 'Original SKP registrado (no visualizable en el navegador).' : 'Subido desde el prototipo.', builtin: null };
      if (type === 'imagen') rec.url = URL.createObjectURL(f);
      P.db.files.unshift(rec); P.save(); c.draw(); U.toast('Archivo registrado.', 'ok');
    };
  } });

  // ── Observaciones (14) ──
  P.view('observaciones', { title: 'Observaciones 3D', icon: 'message-square-dot', module: 14, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 14 · Diseño 3D', title: 'Historial de observaciones', sub: 'Observaciones ancladas al modelo y anotaciones gráficas de todos los proyectos.', actions: '<a class="btn primary" href="#/app/visor?modo=obs">' + ico('plus', 16) + 'Nueva observación en 3D</a>' });
    var rows = function () {
      return P.db.observations.map(function (o) { return Object.assign({ kind: 'Observación 3D' }, o); }).concat(P.db.annotations.map(function (a) { return { id: a.id, kind: 'Anotación gráfica', projectId: a.projectId, versionId: a.versionId, n: '—', text: a.comment || 'Captura anotada', furniture: '', component: '', author: a.author, status: '—', date: a.date, annotation: true }; }))
        .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    };
    P.crud({ el: body, rows: rows, search: ['text', 'author', 'furniture', 'component'],
      filters: [{ k: 'projectId', label: 'Proyecto', options: P.projectOptions() }, { k: 'status', label: 'Estado', options: OBS_STATES }, { k: 'kind', label: 'Tipo', options: ['Observación 3D', 'Anotación gráfica'] }],
      columns: [{ label: 'Tipo', html: function (r) { return r.annotation ? '<span class="badge info">' + ico('pen-tool', 12) + ' Anotación</span>' : '<span class="badge">' + ico('crosshair', 12) + ' n.º ' + r.n + '</span>'; } }, { label: 'Proyecto / versión', html: function (r) { var p = P.project(r.projectId), v = P.find(P.db.versions, r.versionId); return (p ? esc(p.code) : 'Muestra') + (v ? '<div class="small muted">Versión ' + v.n + '</div>' : ''); } }, { label: 'Detalle', html: function (r) { return (r.furniture ? '<b>' + esc(r.furniture) + '</b> › ' + esc(r.component) + '<br>' : '') + esc(r.text); } }, { label: 'Autor', html: function (r) { return esc(r.author) + '<div class="small muted">' + U.fmtDateTime(r.date) + '</div>'; } }, { label: 'Estado', html: function (r) { return r.annotation ? '—' : P.statusBadge(r.status); } }],
      rowActions: function (r) { return r.annotation ? '<button class="btn sm" data-act="ann">Ver</button>' : '<a class="btn sm" href="#/app/visor?proyecto=' + (r.projectId || '') + '&version=' + r.versionId + '&obs=' + r.id + '">' + ico('move-3d', 14) + 'Ver en 3D</a>'; },
      onAction: function (a, r) { if (a === 'ann') P.design.showAnnotation(r.id); },
      onDelete: function (r) { if (r.annotation) { P.db.annotations = P.db.annotations.filter(function (x) { return x.id !== r.id; }); MP.files.del(r.id).catch(function () {}); } else P.db.observations = P.db.observations.filter(function (x) { return x.id !== r.id; }); },
      label: function (r) { return r.text.slice(0, 40); }, empty: 'Aún no hay observaciones.' });
  } });

  // ── Anotaciones (15) ──
  P.view('anotaciones', { title: 'Anotaciones gráficas', icon: 'pen-tool', module: 15, render: function (el) {
    var body = P.page(el, { kicker: 'Módulo 15 · Diseño 3D', title: 'Anotaciones sobre capturas', sub: 'Desde el visualizador, el botón «Captura» abre el editor: lápiz, líneas, flechas, círculos, rectángulos, textos y resaltador.', actions: '<a class="btn primary" href="#/app/visor">' + ico('camera', 16) + 'Capturar desde el visualizador</a><button class="btn" data-img>' + ico('image', 16) + 'Anotar un render existente</button>' });
    async function draw() {
      var list = P.db.annotations;
      if (!list.length) { body.innerHTML = '<div class="empty">' + ico('pen-tool', 32) + 'Aún no hay anotaciones. Abra el visualizador, ubique la vista y presione «Captura».</div>'; return; }
      body.innerHTML = '<div class="annot-thumbs">' + list.map(function (a) { var p = P.project(a.projectId); return '<figure><img data-aimg="' + a.id + '" alt="Captura anotada"><figcaption><b>' + esc(a.comment || 'Sin comentario') + '</b><div class="muted">' + (p ? esc(p.code) + ' · ' : '') + esc(a.author) + ' · ' + U.fmtDateTime(a.date) + '</div><div class="row" style="margin-top:6px"><button class="btn sm" data-aview="' + a.id + '">Abrir</button><button class="btn icon sm ghost danger" data-adel="' + a.id + '" aria-label="Eliminar">' + ico('trash-2', 14) + '</button></div></figcaption></figure>'; }).join('') + '</div>';
      MP.paintIcons(body);
      for (var i = 0; i < list.length; i++) { var u = await MP.files.url(list[i].id).catch(function () { return null; }); var img = $('[data-aimg="' + list[i].id + '"]', body); if (img && u) img.src = u; }
    }
    $('.pad', el).addEventListener('click', async function (e) {
      if (e.target.closest('[data-aview]')) P.design.showAnnotation(e.target.closest('[data-aview]').dataset.aview);
      var d = e.target.closest('[data-adel]');
      if (d && await U.confirm({ title: 'Eliminar anotación', text: '¿Eliminar esta anotación?', ok: 'Eliminar', danger: true })) { P.db.annotations = P.db.annotations.filter(function (x) { return x.id !== d.dataset.adel; }); MP.files.del(d.dataset.adel).catch(function () {}); P.save(); draw(); }
      if (e.target.closest('[data-img]')) {
        var pick = await U.formModal({ title: 'Elegir imagen', fields: [{ k: 'url', label: 'Render', type: 'select', options: P.db.cms.media.map(function (m) { return [m.url, m.name]; }) }, { k: 'projectId', label: 'Proyecto', type: 'select', options: P.projectOptions(true), def: 'p1' }], ok: 'Abrir editor' });
        if (!pick) return;
        var res = await MP.annotate.open({ image: pick.url, title: 'Anotar render' }); if (!res) return;
        var id = U.uid('an'); await MP.files.put(id, res.blob);
        var lv = pick.projectId ? latestVersion(pick.projectId) : null;
        P.db.annotations.unshift({ id: id, projectId: pick.projectId || null, versionId: lv ? lv.id : null, comment: res.comment, author: P.currentUser().name, date: new Date().toISOString(), objects: res.objects });
        P.save(); draw(); U.toast('Anotación guardada.', 'ok');
      }
    });
    draw();
  } });

  // ── Versiones y aprobación (16) ──
  var PARAM_FIELDS = function () {
    var fin = Object.keys(MP.P.FINISH_NAMES).map(function (k) { return [k, MP.P.FINISH_NAMES[k]]; });
    return [{ k: 'deskWidth', label: 'Ancho del escritorio (mm)', type: 'number', min: 1200, max: 2400, step: 50 }, { k: 'main', label: 'Acabado principal', type: 'select', options: fin }, { k: 'accent', label: 'Acabado secundario', type: 'select', options: fin },
      { k: 'reception', label: 'Acabado del mostrador', type: 'select', options: fin }, { k: 'shelves', label: 'Repisas de la biblioteca', type: 'number', min: 2, max: 6 }, { k: 'tableWidth', label: 'Largo de la mesa de reuniones (mm)', type: 'number', min: 1600, max: 3200, step: 100 }, { k: 'sideboard', label: 'Incluir mueble auxiliar', type: 'checkbox' },
      { k: 'changes', label: 'Descripción de los cambios', type: 'textarea', required: true, full: true }];
  };
  MP.P.FINISH_NAMES = { nogal: 'Nogal', roble: 'Roble', cerezo: 'Cerezo', blanco: 'Blanco', grafito: 'Grafito', arena: 'Arena', azul: 'Azul petróleo' };
  function paramDiff(a, b) {
    var labels = { deskWidth: 'Escritorio', main: 'Acabado principal', accent: 'Acabado secundario', reception: 'Mostrador', shelves: 'Repisas', tableWidth: 'Mesa de reuniones', sideboard: 'Mueble auxiliar' };
    var fmt = function (k, v) { if (v === undefined) return k === 'reception' ? 'Blanco' : '—'; if (typeof v === 'boolean') return v ? 'Sí' : 'No'; if (MP.P.FINISH_NAMES[v]) return MP.P.FINISH_NAMES[v]; return /Width/.test(k) ? v + ' mm' : String(v); };
    return Object.keys(labels).map(function (k) { var x = fmt(k, a[k]), y = fmt(k, b[k]); return '<tr' + (x !== y ? ' style="background:var(--warn-bg)"' : '') + '><td>' + labels[k] + '</td><td>' + x + '</td><td>' + y + '</td></tr>'; }).join('');
  }
  P.design.approve = async function (ver, asClient) {
    if (ver.locked && ver.status === 'Aprobada') return false;
    var proj = P.project(ver.projectId);
    var m = await U.modal({ title: 'Aprobar versión ' + ver.n, body: '<p>Va a aprobar la <b>versión ' + ver.n + '</b> del diseño de <b>' + esc(proj.name) + '</b>.</p><ul class="small"><li>La versión quedará bloqueada para edición.</li><li>Las demás versiones pasarán a «Reemplazada».</li><li>El diseño quedará disponible para generar la orden de fabricación.</li></ul>' +
      (P.db.observations.some(function (o) { return o.versionId === ver.id && ['Pendiente', 'En revisión'].indexOf(o.status) >= 0; }) ? '<div class="notice warn">' + ico('triangle-alert') + '<span>Hay observaciones pendientes en esta versión.</span></div>' : '') +
      '<label class="check" style="margin-top:12px"><input type="checkbox" id="ap-ok"> Confirmo mi conformidad con el diseño, medidas y acabados de esta versión.</label>', buttons: [{ label: 'Cancelar', value: false }, { label: 'Aprobar diseño', cls: 'primary', icon: 'badge-check', onClick: function (mm) { if (!$('#ap-ok', mm.el).checked) { U.toast('Marque la casilla de conformidad.', 'warn'); return false; } return 'ok'; } }] }).result;
    if (m !== 'ok') return false;
    var who = asClient ? P.client(proj.clientId).contact + ' (cliente)' : P.currentUser().name;
    versionsOf(proj.id).forEach(function (x) { if (x !== ver && x.status !== 'Aprobada') { x.status = 'Reemplazada'; x.locked = true; } });
    ver.status = 'Aprobada'; ver.approvedBy = who; ver.approvedAt = new Date().toISOString(); ver.locked = true;
    if (proj.stage < 8) proj.stage = 8;
    P.sysMessage(proj.id, 'Diseño aprobado: versión ' + ver.n + ' por ' + who + '.');
    P.notify('Diseño aprobado: ' + proj.name + ' versión ' + ver.n + ' (' + who + '). Puede generarse la orden de fabricación.', 'app/versiones?proyecto=' + proj.id);
    P.log('Aprobación de la versión ' + ver.n + ' de ' + proj.code + ' por ' + who + '.');
    P.save(); U.toast('Diseño aprobado y bloqueado.', 'ok');
    return true;
  };
  P.design.requestChanges = async function (ver, asClient) {
    var r = await U.formModal({ title: 'Solicitar cambios · versión ' + ver.n, fields: [{ k: 'text', label: 'Cambios solicitados', type: 'textarea', required: true, full: true }], ok: 'Enviar solicitud' });
    if (!r) return false;
    var proj = P.project(ver.projectId);
    ver.status = 'Cambios solicitados';
    var n = P.db.observations.filter(function (o) { return o.versionId === ver.id; }).reduce(function (m, o) { return Math.max(m, o.n); }, 0) + 1;
    P.db.observations.push({ id: U.uid('o'), projectId: proj.id, versionId: ver.id, n: n, point: [0, 1.2, 0], component: 'General', furniture: 'Diseño completo', camera: { pos: [-3.6, 2.1, 5.6], target: [0.6, 0.9, -0.8] }, text: r.text, author: asClient ? P.client(proj.clientId).contact + ' (cliente)' : P.currentUser().name, role: asClient ? 'cliente' : P.role().id, status: 'Pendiente', assignee: proj.designer, date: new Date().toISOString(), replies: [] });
    if (proj.stage < 6) proj.stage = 6;
    P.sysMessage(proj.id, 'Se solicitaron cambios en la versión ' + ver.n + ': «' + r.text.slice(0, 80) + '»');
    P.notify('Cambios solicitados en ' + proj.name + ' (versión ' + ver.n + ').', 'app/versiones?proyecto=' + proj.id);
    P.save(); U.toast('Solicitud de cambios registrada.', 'ok');
    return true;
  };
  P.design.createOrder = function (proj) {
    var ap = versionsOf(proj.id).filter(function (v) { return v.status === 'Aprobada'; })[0];
    if (P.has(16) && versionsOf(proj.id).length && !ap) { U.toast('Primero debe aprobarse una versión del diseño.', 'warn'); return null; }
    var next = P.db.orders.reduce(function (m, o) { return Math.max(m, Number(o.code.replace(/\D/g, '')) || 0); }, 0) + 1;
    var furn = proj.rooms.reduce(function (a, r) { return a.concat(r.furniture.map(function (f) { return f.name; })); }, []);
    var o = { id: U.uid('of'), code: 'OF-' + String(next).padStart(4, '0'), projectId: proj.id, furniture: furn, stage: 'Pendiente', priority: 'Media', operators: [], start: U.today(), due: U.addDays(U.today(), 25), versionApproved: !!ap, versionId: ap ? ap.id : null, instructions: ap ? 'Fabricar según la versión ' + ap.n + ' aprobada el ' + U.fmtDate(ap.approvedAt) + '.' : 'Sin control de versiones contratado.', materials: [], incidents: [] };
    P.db.orders.push(o);
    if (proj.stage < 12) proj.stage = 12;
    proj.rooms.forEach(function (r) { r.furniture.forEach(function (f) { f.status = 'En fabricación'; }); });
    P.sysMessage(proj.id, 'Orden de fabricación ' + o.code + ' generada' + (ap ? ' desde la versión ' + ap.n + ' aprobada.' : '.'));
    P.notify('Nueva orden de fabricación ' + o.code + ' para ' + proj.name + '.', 'app/ordenes');
    P.log('Generó la orden ' + o.code + ' para ' + proj.code + '.');
    P.save(); U.toast('Orden ' + o.code + ' creada.', 'ok');
    return o;
  };

  P.view('versiones', { title: 'Versiones y aprobación', icon: 'git-compare-arrows', module: 16, render: function (el, parts, q) {
    var pid = q.proyecto || 'p1', proj = P.project(pid);
    var body = P.page(el, { kicker: 'Módulo 16 · Diseño 3D', title: 'Versiones del diseño', sub: 'Compare versiones, solicite cambios y apruebe digitalmente. La versión aprobada se bloquea y habilita la orden de fabricación.',
      actions: '<select class="input" style="width:auto" data-proj aria-label="Proyecto">' + P.db.projects.filter(function (p) { return versionsOf(p.id).length; }).map(function (p) { return '<option value="' + p.id + '"' + (p.id === pid ? ' selected' : '') + '>' + esc(p.code + ' · ' + p.name) + '</option>'; }).join('') + '</select>' });
    $('[data-proj]', el).onchange = function () { P.go('app/versiones?proyecto=' + this.value); };
    if (!proj) { body.innerHTML = '<div class="empty">Proyecto no encontrado.</div>'; return; }
    var cmp = (q.comparar || '').split(',').filter(Boolean);
    function draw() {
      var vs = versionsOf(pid), ap = vs.filter(function (v) { return v.status === 'Aprobada'; })[0];
      var hasOrder = P.db.orders.some(function (o) { return o.projectId === pid; });
      body.innerHTML = (ap ? '<div class="notice ok" style="margin-bottom:12px">' + ico('badge-check') + '<span>Versión ' + ap.n + ' aprobada por <b>' + esc(ap.approvedBy) + '</b> el ' + U.fmtDateTime(ap.approvedAt) + '. ' + (hasOrder ? 'Ya existe una orden de fabricación.' : '') + '</span>' + (!hasOrder && P.canSee('ordenes') ? '<button class="btn sm primary" data-order style="margin-left:auto">' + ico('clipboard-list', 14) + 'Generar orden de fabricación</button>' : '') + '</div>' : '') +
        '<div class="row" style="margin-bottom:12px"><button class="btn" data-newrev' + (ap ? ' disabled title="Hay una versión aprobada"' : '') + '>' + ico('plus', 16) + 'Nueva revisión</button><span class="small muted">Marque dos versiones para compararlas.</span><button class="btn" data-cmp>' + ico('columns-2', 16) + 'Comparar seleccionadas</button></div>' +
        '<div class="grid g3">' + vs.slice().reverse().map(function (v) {
          var obs = P.db.observations.filter(function (o) { return o.versionId === v.id; });
          var editable = !v.locked;
          return '<article class="card tight"><div class="row between"><label class="check"><input type="checkbox" data-pick="' + v.id + '"' + (cmp.indexOf(v.id) >= 0 ? ' checked' : '') + '> <b>Versión ' + v.n + '</b></label>' + P.statusBadge(v.status) + '</div>' +
            '<img src="assets/images/' + (v.n === 1 ? 'sala-reuniones' : v.n === 2 ? 'gerencia' : 'hero-oficina') + '.webp" alt="" style="margin:10px 0;border-radius:4px;aspect-ratio:16/9;object-fit:cover;width:100%">' +
            '<p class="small" style="margin:0 0 6px">' + esc(v.changes) + '</p><div class="small muted">' + U.fmtDate(v.date) + ' · ' + esc(P.userName(v.designer)) + ' · ' + obs.length + ' observación(es)</div>' +
            (v.status === 'Aprobada' ? '<div class="small" style="margin-top:4px">' + ico('lock', 12) + ' Aprobada por ' + esc(v.approvedBy) + '</div>' : '') +
            '<div class="row" style="margin-top:10px;gap:4px"><a class="btn sm" href="#/app/visor?proyecto=' + pid + '&version=' + v.id + '">' + ico('move-3d', 14) + 'Ver en 3D</a>' +
            (editable ? '<button class="btn sm" data-edit="' + v.id + '">' + ico('pencil', 14) + 'Editar</button>' : '') +
            (['En revisión', 'Borrador'].indexOf(v.status) >= 0 && v.status === 'Borrador' ? '<button class="btn sm" data-publish="' + v.id + '">Publicar para revisión</button>' : '') +
            (v.status === 'En revisión' ? '<button class="btn sm" data-changes="' + v.id + '">Solicitar cambios</button><button class="btn sm primary" data-approve="' + v.id + '">' + ico('badge-check', 14) + 'Aprobar</button>' : '') + '</div></article>';
        }).join('') + '</div><div data-compare style="margin-top:16px"></div>';
      MP.paintIcons(body);
      if (cmp.length === 2) compare(cmp);
    }
    async function compare(ids) {
      var a = P.find(P.db.versions, ids[0]), b = P.find(P.db.versions, ids[1]); if (!a || !b) return;
      if (a.n > b.n) { var t = a; a = b; b = t; }
      var box = $('[data-compare]', body);
      box.innerHTML = '<h3 style="margin-bottom:8px">Comparación: versión ' + a.n + ' frente a versión ' + b.n + ' <span class="small muted">(cámaras sincronizadas)</span></h3><div class="compare-3d"><div><b class="small">Versión ' + a.n + ' · ' + esc(a.status) + '</b><div data-va></div></div><div><b class="small">Versión ' + b.n + ' · ' + esc(b.status) + '</b><div data-vb></div></div></div><div class="table-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Parámetro</th><th>Versión ' + a.n + '</th><th>Versión ' + b.n + '</th></tr></thead><tbody>' + paramDiff(a.params, b.params) + '</tbody></table></div>';
      var mod = await P.viewer();
      var va = await mod.createViewer($('[data-va]', box), { model: 'oficina', params: a.params, compact: true, hint: false });
      var vb = await mod.createViewer($('[data-vb]', box), { model: 'oficina', params: b.params, compact: true, hint: false });
      va.syncWith(vb); vb.syncWith(va);
      P.onLeave(function () { va.dispose(); vb.dispose(); });
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    body.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var ver = function (k) { return P.find(P.db.versions, b.dataset[k]); };
      if (b.hasAttribute('data-cmp')) { var picks = $$('[data-pick]:checked', body).map(function (x) { return x.dataset.pick; }); if (picks.length !== 2) return U.toast('Marque exactamente dos versiones.', 'warn'); P.go('app/versiones?proyecto=' + pid + '&comparar=' + picks.join(',')); }
      if (b.dataset.approve) { if (await P.design.approve(ver('approve'))) draw(); }
      if (b.dataset.changes) { if (await P.design.requestChanges(ver('changes'))) draw(); }
      if (b.dataset.publish) { var v = ver('publish'); v.status = 'En revisión'; P.sysMessage(pid, 'Versión ' + v.n + ' publicada para revisión del cliente.'); P.notify('Nueva versión ' + v.n + ' de ' + proj.name + ' lista para revisión.', 'portal/disenos'); if (proj.stage < 5) proj.stage = 5; P.save(); draw(); U.toast('Versión publicada para revisión.', 'ok'); }
      if (b.dataset.edit) { var v2 = ver('edit'); if (v2.locked) return U.toast('Versión bloqueada.', 'warn'); var r = await U.formModal({ title: 'Editar versión ' + v2.n, fields: PARAM_FIELDS(), values: Object.assign({ changes: v2.changes, reception: 'blanco' }, v2.params), size: 'wide' }); if (r) { v2.changes = r.changes; delete r.changes; v2.params = r; P.save(); draw(); } }
      if (b.hasAttribute('data-newrev')) {
        var vs = versionsOf(pid), last = vs[vs.length - 1];
        var r2 = await U.formModal({ title: 'Nueva revisión (versión ' + (last.n + 1) + ')', intro: 'Parámetros del modelo paramétrico de demostración. En la plataforma real, la nueva versión se publica con el GLB exportado de SketchUp.', fields: PARAM_FIELDS(), values: Object.assign({ changes: '', reception: 'blanco' }, last.params), size: 'wide' });
        if (!r2) return;
        var ch = r2.changes; delete r2.changes;
        vs.forEach(function (x) { if (x.status === 'En revisión' || x.status === 'Cambios solicitados') { x.status = 'Reemplazada'; x.locked = true; } });
        P.db.versions.push({ id: U.uid('v'), projectId: pid, n: last.n + 1, date: U.today(), designer: P.currentUser().id || 'u5', changes: ch, params: r2, status: 'Borrador', approvedBy: null, approvedAt: null, locked: false });
        P.save(); draw(); U.toast('Revisión creada como borrador. Publíquela para que el cliente la revise.', 'ok');
      }
      if (b.hasAttribute('data-order')) { var o = P.design.createOrder(proj); if (o) P.go('app/ordenes'); }
    });
    draw();
  } });
})();
