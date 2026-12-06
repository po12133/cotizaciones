/* Módulos premium (33–41): demostraciones honestas. Solo el configurador (37) y la comparación de
   algoritmos (39) funcionan de verdad; el resto muestra el flujo previsto, sin integraciones reales. */
(function () {
  'use strict';
  var MP = window.MP, P = MP.P, U = MP.ui, esc = U.esc, ico = U.ico, $ = P.$, $$ = P.$$;
  var money = function (v) { return U.money(v); };

  P.view('premium', { title: 'Premium', icon: 'sparkles', module: null, render: function (el, parts) {
    var id = Number(parts[0]) || 37, m = MP.catalog.byId(id);
    if (!m || MP.catalog.PREMIUM_IDS.indexOf(id) < 0) { el.innerHTML = '<div class="pad"><div class="empty">Módulo premium no encontrado.</div></div>'; return; }
    if (!P.has(id)) { el.innerHTML = '<div class="pad"><div class="empty locked">' + ico('lock', 36) + '<h3>Módulo ' + id + ' · ' + esc(m.name) + ' no contratado</h3><p>' + esc(m.short) + '</p><div class="row" style="justify-content:center"><a class="btn primary" href="' + MP.config.link('cotizacion.html#premium') + '">' + ico('plus', 16) + 'Ver en la cotización</a><button class="btn" data-setmode="full">' + ico('eye', 16) + 'Ver demostración completa</button></div></div></div>'; MP.paintIcons(el); return; }
    var body = P.page(el, { kicker: 'Módulo premium ' + id + (m.evaluation ? ' · requiere evaluación previa' : ''), title: m.name, sub: esc(m.short) + ' · <b>' + (m.price ? money(MP.engine.price(MP.config.get(), id)) : 'Precio por evaluar') + '</b>' });
    var real = id === 37 || id === 39;
    body.innerHTML = '<div class="notice ' + (real ? 'ok' : 'warn') + '" style="margin-bottom:14px">' + ico(real ? 'circle-check-big' : 'info') + '<span>' + (real ? 'Demostración funcional con datos de ejemplo.' : '<b>Demostración conceptual:</b> muestra el flujo previsto; no hay integración real en el prototipo.') + ' ' + esc(m.note || '') + '</span></div><div data-demo></div>';
    (DEMOS[id] || function () {})($('[data-demo]', body), m);
    MP.paintIcons(el);
  } });

  function steps(list) { return '<ol class="timeline">' + list.map(function (s, i) { return '<li class="' + (i === 0 ? 'cur' : '') + '"><b>' + esc(s[0]) + '</b><div class="small muted">' + esc(s[1]) + '</div></li>'; }).join('') + '</ol>'; }

  var DEMOS = {
    33: function (b) {
      var tpl = [['diseno_listo', 'Diseño listo para revisar', 'Hola {{1}}, la versión {{2}} del diseño de su proyecto «{{3}}» está lista. Revísela aquí: {{4}}'], ['recordatorio_visita', 'Recordatorio de visita', 'Hola {{1}}, le recordamos la visita técnica el {{2}} a las {{3}}.'], ['estado_fabricacion', 'Avance de fabricación', 'Su proyecto «{{1}}» avanzó a la etapa {{2}} ({{3}} %).'], ['pago_pendiente', 'Recordatorio de pago', 'Hola {{1}}, le recordamos el pago «{{2}}» por {{3}} con vencimiento el {{4}}.']];
      var p = P.project('p1'), c = P.client(p.clientId), v = P.latestVersion(p.id);
      var fill = function (t) { return t.replace('{{1}}', (c.contact || '').split(' ').slice(-2).join(' ')).replace('{{2}}', v ? String(v.n) : '1').replace('{{3}}', p.name).replace('{{4}}', '[enlace al portal]'); };
      b.innerHTML = '<div class="grid g2"><div class="card"><h3>Plantillas (simuladas)</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>Plantilla</th><th>Estado en Meta</th><th></th></tr></thead><tbody>' + tpl.map(function (t, i) { return '<tr><td><b>' + esc(t[1]) + '</b><div class="small muted"><code>' + t[0] + '</code></div></td><td>' + (i < 3 ? '<span class="badge ok">Aprobada (simulado)</span>' : '<span class="badge warn">En revisión (simulado)</span>') + '</td><td><button class="btn sm" data-tpl="' + i + '">Vista previa</button></td></tr>'; }).join('') + '</tbody></table></div><p class="small muted">En producción se usa WhatsApp Business Platform con plantillas aprobadas por Meta. El costo de los mensajes lo factura Meta o el proveedor aparte.</p></div>' +
        '<div class="card"><h3>Vista previa del mensaje</h3><div data-phone style="max-width:340px;margin:10px auto;background:#E5DDD5;border-radius:18px;padding:16px;min-height:240px"></div><p class="small muted" style="text-align:center">No se envía ningún mensaje real.</p></div></div>';
      function show(i) { $('[data-phone]', b).innerHTML = '<div style="background:#fff;border-radius:8px;padding:10px 12px;font-size:.9rem;box-shadow:0 1px 1px rgba(0,0,0,.1)"><b>' + esc(MP.config.get().empresa.nombre) + '</b><p style="margin:6px 0">' + esc(fill(tpl[i][2])) + '</p><span class="small muted">' + new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }) + '</span></div>'; }
      b.onclick = function (e) { var x = e.target.closest('[data-tpl]'); if (x) show(Number(x.dataset.tpl)); };
      show(0);
    },
    34: function (b) {
      b.innerHTML = '<div class="grid g2"><div class="card"><h3>Panel de la extensión (maqueta)</h3><div style="border:1px solid var(--line);border-radius:8px;padding:12px;background:#F7F7F7;font-size:.86rem"><b>' + esc(MP.config.get().plataforma.nombre) + ' · Publicar modelo</b><div class="form-grid" style="margin-top:8px"><label class="field"><span>Proyecto</span><select data-p>' + P.projectOptions().map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('') + '</select></label><label class="field"><span>Notas de la versión</span><input data-n value="Ajuste de medidas del escritorio"></label><label class="check full"><input type="checkbox" checked disabled> Incluir componentes y metadatos (nombre, material, medidas)</label></div><button class="btn primary sm" data-pub style="margin-top:8px">' + ico('upload', 14) + 'Publicar (simulado)</button></div></div>' +
        '<div class="card"><h3>Flujo previsto</h3>' + steps([['El diseñador trabaja en SketchUp', 'Usa componentes con nombres y materiales.'], ['Publica desde la extensión', 'Se exporta el modelo y sus metadatos.'], ['La plataforma crea una versión', 'Queda en revisión para el cliente.'], ['El cliente revisa en 3D', 'Observaciones vinculadas a componentes.']]) + '</div></div>';
      $('[data-pub]', b).onclick = function () { var pid = $('[data-p]', b).value; P.db.files.unshift({ id: U.uid('fl'), projectId: pid, room: 'General', furniture: 'Todos', name: 'publicado-desde-sketchup.skp', type: 'skp', size: 15000000, version: (P.latestVersion(pid) || { n: 0 }).n + 1, by: P.currentUser().id || 'u5', date: U.today(), note: 'Registro simulado de publicación desde la extensión (módulo 34): ' + $('[data-n]', b).value, builtin: null }); P.save(); U.toast('Publicación simulada registrada en Archivos del proyecto.', 'ok'); };
    },
    35: function (b) {
      b.innerHTML = '<div class="grid g2"><div class="card"><h3>Cola de conversión (simulada)</h3><div data-q></div><button class="btn" data-add style="margin-top:8px">' + ico('plus', 15) + 'Simular archivo SKP en cola</button></div><div class="card"><h3>Flujo previsto</h3>' + steps([['Subida del archivo SKP', 'Desde la plataforma o la extensión.'], ['Conversión en servidor', 'Con herramientas compatibles y licenciadas.'], ['Optimización a GLB', 'Reducción de polígonos y texturas.'], ['Publicación en el visor', 'Versión lista para revisión.']]) + '<p class="small muted">Requiere prueba técnica con archivos reales: la compatibilidad depende de la versión de SketchUp y de las licencias de conversión.</p></div></div>';
      var queue = [];
      function draw() { $('[data-q]', b).innerHTML = queue.length ? '<ul class="feed">' + queue.map(function (x) { return '<li><span class="avatar">' + ico(x.st === 'Lista' ? 'check' : 'refresh-cw', 13) + '</span><div><b>' + esc(x.name) + '</b><div class="progress" style="margin:4px 0"><i style="width:' + x.pct + '%"></i></div><span class="small muted">' + x.st + '</span></div></li>'; }).join('') + '</ul>' : '<p class="small muted">Sin archivos en cola.</p>'; MP.paintIcons(b); }
      var timer = setInterval(function () { var ch = false; queue.forEach(function (x) { if (x.pct < 100) { x.pct = Math.min(100, x.pct + 20); x.st = x.pct < 40 ? 'Analizando' : x.pct < 100 ? 'Convirtiendo a GLB' : 'Lista (simulado)'; ch = true; } }); if (ch) draw(); }, 700);
      P.onLeave(function () { clearInterval(timer); });
      $('[data-add]', b).onclick = function () { queue.push({ name: 'modelo-' + (queue.length + 1) + '.skp', pct: 0, st: 'En cola' }); draw(); };
      draw();
    },
    36: function (b) {
      var url = location.href;
      b.innerHTML = '<div class="grid g2"><div class="card"><h3>Compatibilidad de este dispositivo</h3><p data-xr class="small">Comprobando…</p><p class="small muted">La realidad aumentada en la web depende del soporte de cada dispositivo (WebXR en Android con ARCore; Quick Look en iOS con archivos USDZ).</p></div><div class="card" style="text-align:center"><h3>Abrir en el celular</h3><div style="width:180px;margin:10px auto" data-qr></div><p class="small muted">Escanee para abrir esta demostración en su celular.</p></div></div>' +
        '<div class="card" style="margin-top:14px"><h3>Flujo previsto</h3>' + steps([['El cliente abre el diseño en su celular', 'Desde el portal o un enlace.'], ['Toca «Ver en mi ambiente»', 'La cámara detecta el piso.'], ['Coloca el mueble a escala real', 'Puede moverlo y rotarlo.']]) + '</div>';
      try { $('[data-qr]', b).innerHTML = P.qrSVG(url); } catch (e) { $('[data-qr]', b).textContent = 'QR no disponible.'; }
      var out = $('[data-xr]', b);
      if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-ar').then(function (ok) { out.innerHTML = ok ? ico('circle-check-big', 15) + ' Este navegador admite WebXR en modo realidad aumentada.' : ico('info', 15) + ' Este navegador no admite realidad aumentada inmersiva (normal en computadoras de escritorio).'; MP.paintIcons(out); }).catch(function () { out.textContent = 'No se pudo comprobar WebXR.'; });
      else out.innerHTML = ico('info', 15) + ' Este navegador no expone WebXR.';
      MP.paintIcons(b);
    },
    37: function (b) {
      var T = { estanteria: { name: 'Estantería / biblioteca', p: { width: 1200, height: 2000, shelves: 4, finish: 'nogal', accent: 'blanco' }, rate: 1450 }, ropero: { name: 'Ropero', p: { width: 2400, height: 2400, doors: 4, finish: 'blanco', front: 'roble' }, rate: 1650 } };
      var key = 'estanteria', st = JSON.parse(JSON.stringify(T[key].p)), viewer = null;
      var FIN = ['nogal', 'roble', 'cerezo', 'blanco', 'grafito', 'arena', 'azul'];
      b.innerHTML = '<div class="viewer-layout"><div><div data-v3d></div></div><aside class="card stack" data-form></aside></div>';
      function price() { var area = st.width * st.height / 1e6, extra = key === 'estanteria' ? st.shelves * 120 : st.doors * 260; return Math.round((area * T[key].rate + extra) / 50) * 50; }
      function form() {
        var f = $('[data-form]', b), sel = function (k, label) { return '<label class="field"><span>' + label + '</span><select data-k="' + k + '">' + FIN.map(function (x) { return '<option value="' + x + '"' + (st[k] === x ? ' selected' : '') + '>' + esc((P.FINISH_NAMES || {})[x] || x) + '</option>'; }).join('') + '</select></label>'; };
        var rng = function (k, label, min, max, step, unit) { return '<label class="field"><span>' + label + ': <b data-val="' + k + '">' + st[k] + (unit || '') + '</b></span><input type="range" data-k="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + st[k] + '"></label>'; };
        f.innerHTML = '<label class="field"><span>Plantilla paramétrica</span><select data-tpl>' + Object.keys(T).map(function (k) { return '<option value="' + k + '"' + (k === key ? ' selected' : '') + '>' + T[k].name + '</option>'; }).join('') + '</select></label>' +
          rng('width', 'Ancho', key === 'ropero' ? 1200 : 600, key === 'ropero' ? 3600 : 2400, 50, ' mm') + rng('height', 'Alto', 1200, 2600, 50, ' mm') +
          (key === 'estanteria' ? rng('shelves', 'Repisas por lado', 1, 7, 1) + sel('finish', 'Acabado') + sel('accent', 'Fondo y zócalo') : rng('doors', 'Puertas', 2, 6, 1) + sel('finish', 'Cuerpo') + sel('front', 'Frentes')) +
          '<div class="kpi"><span>Precio referencial (demostración)</span><b data-price>' + money(price()) + '</b><small>Fórmula de ejemplo; la empresa define sus tarifas.</small></div><button class="btn primary" data-req style="white-space:normal;text-align:left">' + ico('send', 16) + 'Solicitar cotización con esta configuración</button>';
      }
      var apply = U.debounce(function () { if (viewer) viewer.setModel(key, Object.assign({}, st)); }, 120);
      b.addEventListener('input', function (e) { var i = e.target.closest('[data-k]'); if (!i) return; st[i.dataset.k] = i.type === 'range' ? Number(i.value) : i.value; var v = $('[data-val="' + i.dataset.k + '"]', b); if (v) v.textContent = st[i.dataset.k] + (/width|height/.test(i.dataset.k) ? ' mm' : ''); $('[data-price]', b).textContent = money(price()); apply(); });
      b.addEventListener('change', function (e) { if (e.target.matches('[data-tpl]')) { key = e.target.value; st = JSON.parse(JSON.stringify(T[key].p)); form(); apply(); } });
      b.addEventListener('click', function (e) {
        if (!e.target.closest('[data-req]')) return;
        var desc = T[key].name + ' ' + st.width + ' × ' + st.height + ' mm, ' + (key === 'estanteria' ? st.shelves + ' repisas por lado, ' + st.finish + '/' + st.accent : st.doors + ' puertas, ' + st.finish + '/' + st.front);
        P.db.requests.unshift({ id: U.uid('sl'), date: new Date().toISOString(), name: 'Visitante del configurador (demo)', phone: '+591 70000099', email: '', type: T[key].name, dims: st.width + ' × ' + st.height + ' mm', budget: money(price()) + ' (referencial)', message: 'Configuración: ' + desc + '.', photos: 0, status: 'Nueva', leadId: null });
        P.notify('Nueva solicitud desde el configurador 3D: ' + desc + '.', 'app/solicitudes'); P.save(); U.toast('Solicitud creada en «Solicitudes web» con la configuración.', 'ok');
      });
      form();
      P.viewer().then(function (mod) { return mod.createViewer($('[data-v3d]', b), { model: key, params: st, toolbar: true, panel: null }); }).then(function (v) { viewer = v; P.onLeave(function () { v.dispose(); }); P.configurator = { viewer: v, state: st }; }).catch(function (e) { $('[data-v3d]', b).innerHTML = '<div class="notice bad">' + esc(e.message) + '</div>'; });
    },
    38: function (b) {
      b.innerHTML = '<div class="grid g2"><div class="card"><h3>Solicitud de referencia visual</h3><div class="form-grid"><label class="field full"><span>Foto del ambiente</span><input type="file" accept="image/*" data-photo></label><label class="field full"><span>Descripción</span><textarea data-desc>Cocina en L con muebles altos en blanco y frentes de madera clara.</textarea></label></div><button class="btn primary" data-gen style="margin-top:10px">' + ico('sparkles', 16) + 'Generar referencia (simulado)</button></div>' +
        '<div class="card"><h3>Resultado</h3><div data-out><p class="small muted">Aquí aparecería la referencia visual preliminar.</p></div></div></div>' +
        '<div class="card" style="margin-top:14px"><h3>Alcance</h3><ul class="small"><li>Genera referencias visuales preliminares para conversar con el cliente.</li><li>No sustituye el diseño técnico en SketchUp ni las medidas reales.</li><li>El prototipo no conecta con ningún servicio externo.</li></ul></div>';
      $('[data-gen]', b).onclick = function () { var d = $('[data-desc]', b).value.trim(); if (!d) return U.toast('Escriba una descripción.', 'warn'); $('[data-out]', b).innerHTML = '<figure style="margin:0"><img src="assets/images/cocina.webp" alt="Imagen de ejemplo" style="width:100%;border-radius:8px"><figcaption class="illus-note">Ejemplo estático de la demostración (render ilustrativo existente). En el prototipo no se genera ninguna imagen; la descripción recibida fue: «' + esc(d.slice(0, 140)) + '».</figcaption></figure>'; };
    },
    39: function (b) {
      var pid = 'p1', mat = 'm1';
      var pcs = P.db.pieces.filter(function (x) { return x.projectId === pid && x.materialId === mat; });
      var m = P.material(mat);
      var run = function (algo) { return MP.cutting.optimize({ sheet: { L: m.L, W: m.W }, kerf: 4, margin: 10, algorithm: algo, pieces: pcs.map(function (x) { return { id: x.code, name: x.name, L: x.L, W: x.W, qty: x.qty, grain: x.grain, rotate: x.rotate }; }) }); };
      var a = run('maxrects'), g = run('guillotina');
      var row = function (lbl, r) { return '<tr><td><b>' + lbl + '</b></td><td class="num">' + r.stats.sheets + '</td><td class="num">' + (r.stats.utilization * 100).toFixed(1) + ' %</td><td class="num">' + (r.stats.offcutArea / 1e6).toFixed(2) + ' m²</td><td class="num">' + (r.stats.waste * 100).toFixed(1) + ' %</td><td class="num">' + MP.cutting.validate(r).length + '</td></tr>'; };
      b.innerHTML = '<div class="card"><h3>Comparación de algoritmos · ' + esc(P.project(pid).name) + ' · ' + esc(m.name) + '</h3><div class="table-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>Algoritmo</th><th class="num">Láminas</th><th class="num">Aprovechamiento</th><th class="num">Retazos útiles</th><th class="num">Desperdicio</th><th class="num">Errores</th></tr></thead><tbody>' + row('MaxRects (corte libre)', a) + row('Guillotina (seccionadora)', g) + '</tbody></table></div><p class="small muted">Cálculo real con el motor del módulo 22 sobre ' + pcs.reduce(function (s, x) { return s + x.qty; }, 0) + ' piezas.</p></div>' +
        '<div class="card" style="margin-top:14px"><h3>Lo que agrega el módulo avanzado</h3><ul class="small"><li>Optimización multi-material y multi-proyecto en una misma tanda de corte.</li><li>Uso automático de retazos del inventario antes de abrir láminas nuevas.</li><li>Restricciones de fabricación: veta por pieza, orden de corte, sentido de canteado y piezas prioritarias.</li><li>Búsqueda con varias estrategias y comparación automática.</li></ul><p class="small muted">Sujeto a validación técnica con despieces reales.</p><a class="btn" href="#/app/cortes?proyecto=' + pid + '&auto=1">' + ico('layout-grid', 16) + 'Abrir el planificador</a></div>';
    },
    40: function (b) {
      var src = MP.config.link('prototipo.html') + '#/portal';
      b.innerHTML = '<div class="grid g2" style="align-items:start"><div class="card"><h3>Alcance a definir</h3><p class="small">Las aplicaciones nativas se definen en una evaluación posterior. Mientras tanto, toda la plataforma es adaptable a celulares y puede instalarse como acceso directo.</p>' + steps([['Evaluación de funciones', 'Notificaciones push, cámara, trabajo sin conexión.'], ['Diseño de pantallas', 'Portal del cliente y app de fábrica/instalación.'], ['Publicación', 'Google Play y App Store (cuentas de desarrollador a cargo de la empresa).']]) + '</div>' +
        '<div style="text-align:center"><div style="display:inline-block;border:10px solid #1d1d1f;border-radius:34px;overflow:hidden;width:360px;max-width:100%;height:680px;background:#fff"><iframe title="Vista del portal en un celular" src="' + esc(src) + '" style="width:100%;height:100%;border:0"></iframe></div><p class="small muted">Portal del cliente en formato celular (versión web).</p></div></div>';
    },
    41: function (b) {
      b.innerHTML = '<div class="grid g2"><div class="card"><h3>Evaluación necesaria</h3><ul class="small"><li>Marca y modelo de la maquinaria (seccionadora, CNC de perforado o router).</li><li>Formatos aceptados (por ejemplo DXF, CSV, XML propietario).</li><li>Protocolos de envío (USB, red, software del fabricante).</li><li>Documentación técnica y licencias.</li></ul><p class="small muted">Precio por evaluar.</p></div>' +
        '<div class="card"><h3>Ejemplo de exportación</h3><p class="small">Exporta la lista de cortes del plan del proyecto de demostración en un CSV genérico (ilustrativo, no es un formato de máquina).</p><button class="btn" data-exp>' + ico('download', 16) + 'Descargar CSV de ejemplo</button></div></div>';
      $('[data-exp]', b).onclick = function () {
        var m = P.material('m1'), pcs = P.db.pieces.filter(function (x) { return x.projectId === 'p1' && x.materialId === 'm1'; });
        var r = MP.cutting.optimize({ sheet: { L: m.L, W: m.W }, kerf: 4, margin: 10, algorithm: 'guillotina', pieces: pcs.map(function (x) { return { id: x.code, name: x.name, L: x.L, W: x.W, qty: x.qty, grain: x.grain, rotate: x.rotate }; }) });
        var rows = [['lamina', 'codigo', 'pieza', 'x_mm', 'y_mm', 'largo_mm', 'ancho_mm', 'rotada']];
        r.sheets.forEach(function (s) { s.placements.forEach(function (p) { rows.push([s.index, p.id, p.name, p.x, p.y, p.w, p.h, p.rotated ? 'si' : 'no']); }); });
        U.download('cortes-ejemplo-cnc.csv', '﻿' + U.toCSV(rows), 'text/csv');
      };
    }
  };
})();
