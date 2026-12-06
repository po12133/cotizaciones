/* Editor de anotaciones gráficas sobre capturas del modelo 3D (Fabric.js, carga diferida).
   MP.annotate.open({ image: dataURL, title, comment }) → Promise<{ blob, dataURL, comment } | null> */
(function () {
  'use strict';
  var MP = window.MP, U = MP.ui, esc = U.esc, ico = U.ico;

  var TOOLS = [
    ['select', 'mouse-pointer-2', 'Selección'], ['pencil', 'pencil-line', 'Lápiz'], ['line', 'slash', 'Línea'], ['arrow', 'arrow-up-right', 'Flecha'],
    ['circle', 'circle', 'Círculo'], ['rect', 'square', 'Rectángulo'], ['text', 'type', 'Texto'], ['highlight', 'highlighter', 'Resaltador']
  ];

  async function open(o) {
    await MP.P.loadScript('assets/vendor/fabric.min.js');
    var fabric = window.fabric;
    return new Promise(function (resolve) {
      var result = null;
      var m = U.modal({
        title: o.title || 'Anotar captura', size: 'full', sticky: true,
        body: '<div class="annot-bar"><label class="small">Color <input type="color" id="an-color" value="#D62828" style="width:40px;height:30px;padding:0;border:0;vertical-align:middle"></label>' +
          '<label class="small">Grosor <input type="range" id="an-width" min="1" max="24" value="4" style="vertical-align:middle"></label>' +
          '<span class="spacer"></span><button class="btn sm" data-a="undo" aria-label="Deshacer">' + ico('undo-2', 15) + '</button><button class="btn sm" data-a="redo" aria-label="Rehacer">' + ico('redo-2', 15) + '</button>' +
          '<button class="btn sm" data-a="delete" aria-label="Borrar elemento seleccionado">' + ico('eraser', 15) + 'Borrar</button>' +
          '<button class="btn sm" data-a="zoomout" aria-label="Alejar">' + ico('zoom-out', 15) + '</button><span class="small" id="an-zoom">100 %</span><button class="btn sm" data-a="zoomin" aria-label="Acercar">' + ico('zoom-in', 15) + '</button>' +
          '<button class="btn sm" data-a="download">' + ico('download', 15) + 'Descargar</button></div>' +
          '<div class="annot"><div class="annot-tools" role="toolbar" aria-label="Herramientas de dibujo">' + TOOLS.map(function (t, i) { return '<button class="btn' + (i === 1 ? ' on' : '') + '" data-tool="' + t[0] + '" title="' + t[2] + '" aria-label="' + t[2] + '">' + ico(t[1], 18) + '</button>'; }).join('') + '</div>' +
          '<div class="annot-stage"><canvas id="an-canvas"></canvas></div></div>' +
          '<label class="field" style="margin-top:10px"><span>Comentario vinculado a la anotación</span><textarea id="an-comment" placeholder="Describa el cambio solicitado…">' + esc(o.comment || '') + '</textarea></label>',
        buttons: [{ label: 'Cancelar', value: null }, { label: 'Guardar anotación', cls: 'primary', icon: 'save', onClick: function () { save(); return false; } }],
        onClose: function () { if (canvas) canvas.dispose(); resolve(result); }
      });
      var root = m.el, canvas, tool = 'pencil', hist = [], hi = -1, lock = false, zoom = 1, baseW, baseH;
      var color = function () { return root.querySelector('#an-color').value; };
      var width = function () { return Number(root.querySelector('#an-width').value); };

      fabric.Image.fromURL(o.image, function (img) {
        var maxW = Math.min(1200, (root.querySelector('.annot-stage').clientWidth || 900) - 10);
        var scale = Math.min(1, maxW / img.width);
        baseW = Math.round(img.width * scale); baseH = Math.round(img.height * scale);
        canvas = new fabric.Canvas(root.querySelector('#an-canvas'), { width: baseW, height: baseH, selection: true, preserveObjectStacking: true });
        img.set({ scaleX: scale, scaleY: scale, selectable: false, evented: false });
        canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas));
        canvas.on('object:added', snap); canvas.on('object:modified', snap); canvas.on('object:removed', snap);
        setTool('pencil'); snap();
        wireDrawing();
      }, { crossOrigin: 'anonymous' });

      function snap() { if (lock || !canvas) return; hist = hist.slice(0, hi + 1); hist.push(JSON.stringify(canvas.toJSON())); hi = hist.length - 1; }
      function restore(i) { lock = true; canvas.loadFromJSON(hist[i], function () { canvas.renderAll(); lock = false; }); hi = i; }
      function setTool(t) {
        tool = t;
        root.querySelectorAll('[data-tool]').forEach(function (b) { b.classList.toggle('on', b.dataset.tool === t); });
        canvas.isDrawingMode = t === 'pencil' || t === 'highlight';
        if (canvas.isDrawingMode) {
          canvas.freeDrawingBrush = new fabric.PencilBrush(canvas);
          canvas.freeDrawingBrush.color = t === 'highlight' ? hexA(color(), 0.35) : color();
          canvas.freeDrawingBrush.width = t === 'highlight' ? Math.max(14, width() * 4) : width();
        }
        canvas.selection = t === 'select';
        canvas.forEachObject(function (ob) { ob.selectable = t === 'select'; });
        canvas.defaultCursor = t === 'select' ? 'default' : 'crosshair';
      }
      function hexA(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
      function wireDrawing() {
        var start = null, shape = null;
        canvas.on('mouse:down', function (e) {
          if (canvas.isDrawingMode || tool === 'select') return;
          var p = canvas.getPointer(e.e); start = p; lock = true;
          var c = color(), w = width();
          if (tool === 'line' || tool === 'arrow') shape = new fabric.Line([p.x, p.y, p.x, p.y], { stroke: c, strokeWidth: w, selectable: false });
          else if (tool === 'rect') shape = new fabric.Rect({ left: p.x, top: p.y, width: 1, height: 1, fill: 'transparent', stroke: c, strokeWidth: w, selectable: false });
          else if (tool === 'circle') shape = new fabric.Ellipse({ left: p.x, top: p.y, rx: 1, ry: 1, fill: 'transparent', stroke: c, strokeWidth: w, selectable: false });
          else if (tool === 'text') { lock = false; var tx = new fabric.IText('Texto', { left: p.x, top: p.y, fill: c, fontSize: 14 + w * 3, fontFamily: 'Inter, Arial, sans-serif', fontWeight: '600' }); canvas.add(tx); canvas.setActiveObject(tx); tx.enterEditing(); tx.selectAll(); start = null; return; }
          if (shape) canvas.add(shape);
        });
        canvas.on('mouse:move', function (e) {
          if (!start || !shape) return;
          var p = canvas.getPointer(e.e);
          if (shape.type === 'line') shape.set({ x2: p.x, y2: p.y });
          else if (shape.type === 'rect') shape.set({ left: Math.min(p.x, start.x), top: Math.min(p.y, start.y), width: Math.abs(p.x - start.x), height: Math.abs(p.y - start.y) });
          else shape.set({ left: Math.min(p.x, start.x), top: Math.min(p.y, start.y), rx: Math.abs(p.x - start.x) / 2, ry: Math.abs(p.y - start.y) / 2 });
          canvas.renderAll();
        });
        canvas.on('mouse:up', function () {
          if (!start || !shape) { start = null; return; }
          if (tool === 'arrow') {
            var x1 = shape.x1, y1 = shape.y1, x2 = shape.x2, y2 = shape.y2, ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
            canvas.remove(shape);
            var head = new fabric.Triangle({ left: x2, top: y2, originX: 'center', originY: 'center', width: 10 + width() * 3, height: 10 + width() * 3, fill: color(), angle: ang + 90 });
            var line = new fabric.Line([x1, y1, x2, y2], { stroke: color(), strokeWidth: width() });
            shape = new fabric.Group([line, head], { selectable: false });
            lock = false; canvas.add(shape);
          } else { lock = false; shape.setCoords(); snap(); }
          start = null; shape = null;
        });
      }
      function setZoom(z) {
        zoom = Math.max(0.5, Math.min(3, z));
        canvas.setZoom(zoom); canvas.setDimensions({ width: baseW * zoom, height: baseH * zoom });
        root.querySelector('#an-zoom').textContent = Math.round(zoom * 100) + ' %';
      }
      function exportURL() { var z = zoom; setZoom(1); canvas.discardActiveObject(); canvas.renderAll(); var url = canvas.toDataURL({ format: 'png' }); setZoom(z); return url; }
      function save() {
        if (!canvas) return;
        var url = exportURL();
        result = { dataURL: url, blob: U.dataURLtoBlob(url), comment: root.querySelector('#an-comment').value.trim(), objects: canvas.getObjects().length };
        m.close(result);
      }
      root.addEventListener('click', function (e) {
        var t = e.target.closest('[data-tool]'); if (t && canvas) setTool(t.dataset.tool);
        var a = e.target.closest('[data-a]'); if (!a || !canvas) return;
        if (a.dataset.a === 'undo' && hi > 0) restore(hi - 1);
        if (a.dataset.a === 'redo' && hi < hist.length - 1) restore(hi + 1);
        if (a.dataset.a === 'delete') { var act = canvas.getActiveObjects(); if (!act.length) U.toast('Elija la herramienta Selección y marque el elemento a borrar.', 'info'); act.forEach(function (ob) { canvas.remove(ob); }); canvas.discardActiveObject(); canvas.renderAll(); }
        if (a.dataset.a === 'zoomin') setZoom(zoom + 0.25);
        if (a.dataset.a === 'zoomout') setZoom(zoom - 0.25);
        if (a.dataset.a === 'download') U.download('anotacion-' + U.today() + '.png', U.dataURLtoBlob(exportURL()));
      });
      root.querySelector('#an-color').addEventListener('input', function () { if (canvas) { setTool(tool); var act = canvas.getActiveObject(); if (act) { act.set(act.type === 'i-text' ? { fill: color() } : { stroke: color() }); canvas.renderAll(); snap(); } } });
      root.querySelector('#an-width').addEventListener('input', function () { if (canvas) setTool(tool); });
      root.addEventListener('keydown', function (e) { if ((e.key === 'Delete' || e.key === 'Backspace') && canvas && canvas.getActiveObject() && !(canvas.getActiveObject().isEditing)) { canvas.getActiveObjects().forEach(function (ob) { canvas.remove(ob); }); canvas.discardActiveObject(); } });
      MP.annotate._current = { canvas: function () { return canvas; }, setTool: setTool, save: save, hist: function () { return { n: hist.length, i: hi }; }, undo: function () { if (hi > 0) restore(hi - 1); }, redo: function () { if (hi < hist.length - 1) restore(hi + 1); } };
    });
  }
  MP.annotate = { open: open };
})();
