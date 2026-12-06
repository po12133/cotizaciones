/* Utilidades de interfaz compartidas: escape seguro, toasts, confirmaciones, modales, formularios,
   descargas, CSV y selector de empresa. Todo contenido introducido por usuarios pasa por esc(). */
(function (g) {
  'use strict';
  var MP = g.MP = g.MP || {};

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"'`]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c];
    });
  }
  var ico = function (n, s) { return MP.icon ? MP.icon(n, { size: s || 18 }) : ''; };
  function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function money(v) { return MP.engine ? MP.engine.money(v, MP.config && MP.config.get()) : String(v); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function addDays(iso, n) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  function fmtDate(iso, opts) {
    if (!iso) return '—';
    var d = new Date(String(iso).length <= 10 ? iso + 'T12:00:00' : iso);
    if (isNaN(d)) return esc(iso);
    return d.toLocaleDateString('es-BO', opts || { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function fmtDateTime(iso) {
    var d = new Date(iso); if (isNaN(d)) return '—';
    return d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short' }) + ' ' + d.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
  }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms || 200); }; }

  // ── Toasts ──
  function toast(msg, type) {
    var box = document.querySelector('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var t = document.createElement('div');
    t.className = 'toast ' + (type || 'ok');
    var icon = { ok: 'circle-check-big', warn: 'triangle-alert', bad: 'circle-x', info: 'info' }[type || 'ok'] || 'info';
    t.innerHTML = ico(icon) + '<div>' + esc(msg) + '</div>';
    box.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, 3600);
    setTimeout(function () { t.remove(); }, 4000);
  }

  // ── Modales ──
  var openModals = [];
  function modal(o) {
    var back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = '<div class="modal ' + (o.size || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '">' +
      '<header><h2>' + esc(o.title) + '</h2><button class="btn icon ghost" data-close aria-label="Cerrar">' + ico('x') + '</button></header>' +
      '<div class="body">' + (o.body || '') + '</div>' +
      (o.buttons ? '<footer>' + o.buttons.map(function (b, i) { return '<button class="btn ' + (b.cls || '') + '" data-btn="' + i + '">' + (b.icon ? ico(b.icon) : '') + esc(b.label) + '</button>'; }).join('') + '</footer>' : '') +
      '</div>';
    document.body.appendChild(back);
    var prevFocus = document.activeElement;
    var done;
    var result = new Promise(function (r) { done = r; });
    function close(v) {
      if (!back.isConnected) return;
      back.remove(); openModals.splice(openModals.indexOf(api), 1);
      document.removeEventListener('keydown', onKey);
      if (prevFocus && prevFocus.focus) prevFocus.focus();
      if (o.onClose) o.onClose(v);
      done(v);
    }
    function onKey(e) { if (e.key === 'Escape' && openModals[openModals.length - 1] === api) close(null); }
    document.addEventListener('keydown', onKey);
    back.addEventListener('mousedown', function (e) { if (e.target === back && !o.sticky) close(null); });
    back.querySelector('[data-close]').onclick = function () { close(null); };
    (o.buttons || []).forEach(function (b, i) {
      back.querySelector('[data-btn="' + i + '"]').onclick = function () {
        if (b.onClick) { var r = b.onClick(api); if (r === false) return; if (r !== undefined && r !== true) return close(r); }
        close(b.value !== undefined ? b.value : null);
      };
    });
    var api = { el: back.querySelector('.modal'), body: back.querySelector('.body'), close: close, result: result };
    openModals.push(api);
    if (MP.paintIcons) MP.paintIcons(back);
    setTimeout(function () { var f = back.querySelector('.body input, .body select, .body textarea, footer .btn.primary'); if (f) f.focus(); }, 30);
    if (o.onOpen) o.onOpen(api);
    return api;
  }

  function confirm(o) {
    if (typeof o === 'string') o = { text: o };
    return modal({
      title: o.title || 'Confirmar', size: '',
      body: '<p>' + esc(o.text) + '</p>' + (o.list && o.list.length ? '<ul>' + o.list.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + (o.note ? '<p class="muted small">' + esc(o.note) + '</p>' : ''),
      buttons: [{ label: o.cancel || 'Cancelar', value: false }, { label: o.ok || 'Confirmar', cls: o.danger ? 'primary danger-solid' : 'primary', value: true }]
    }).result.then(function (v) { return v === true; });
  }

  /* Formularios declarativos.
     field = { k, label, type: text|number|date|time|select|textarea|checkbox|color|email|tel, options: [[v, t]] | [v], required, min, max, step, full, hint } */
  function formHTML(fields, values) {
    values = values || {};
    return '<div class="form-grid">' + fields.map(function (f) {
      var v = values[f.k] !== undefined ? values[f.k] : (f.def !== undefined ? f.def : '');
      var id = 'f-' + f.k + '-' + Math.random().toString(36).slice(2, 6);
      var attrs = ' id="' + id + '" name="' + esc(f.k) + '"' + (f.required ? ' required' : '') + (f.min !== undefined ? ' min="' + f.min + '"' : '') + (f.max !== undefined ? ' max="' + f.max + '"' : '') + (f.step ? ' step="' + f.step + '"' : '') + (f.readonly ? ' readonly' : '') + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '');
      var input;
      if (f.type === 'select') {
        input = '<select' + attrs + '>' + (f.options || []).map(function (o) {
          var val = Array.isArray(o) ? o[0] : o, txt = Array.isArray(o) ? o[1] : o;
          return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(txt) + '</option>';
        }).join('') + '</select>';
      } else if (f.type === 'textarea') input = '<textarea' + attrs + '>' + esc(v) + '</textarea>';
      else if (f.type === 'checkbox') return '<label class="check ' + (f.full ? 'full' : '') + '"><input type="checkbox"' + attrs + (v ? ' checked' : '') + '> ' + esc(f.label) + '</label>';
      else input = '<input type="' + (f.type || 'text') + '"' + attrs + ' value="' + esc(v) + '">';
      return '<div class="field ' + (f.full ? 'full' : '') + '"><label for="' + id + '">' + esc(f.label) + (f.required ? ' *' : '') + '</label>' + input + (f.hint ? '<span class="hint">' + esc(f.hint) + '</span>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function readForm(root, fields) {
    var out = {}, ok = true;
    fields.forEach(function (f) {
      var el = root.querySelector('[name="' + f.k + '"]');
      if (!el) return;
      var wrap = el.closest('.field');
      if (wrap) wrap.classList.remove('invalid');
      var v = f.type === 'checkbox' ? el.checked : el.value.trim();
      if (f.type === 'number' && v !== '') {
        v = Number(v);
        if (!isFinite(v) || (f.min !== undefined && v < f.min) || (f.max !== undefined && v > f.max)) { ok = false; if (wrap) wrap.classList.add('invalid'); }
      }
      if (f.required && (v === '' || v === null)) { ok = false; if (wrap) wrap.classList.add('invalid'); }
      out[f.k] = v;
    });
    return ok ? out : null;
  }
  function formModal(o) {
    return modal({
      title: o.title, size: o.size || '', body: (o.intro ? '<p class="muted">' + esc(o.intro) + '</p>' : '') + formHTML(o.fields, o.values),
      buttons: [{ label: 'Cancelar', value: null }, { label: o.ok || 'Guardar', cls: 'primary', icon: 'save', onClick: function (m) {
        var v = readForm(m.body, o.fields);
        if (!v) { toast('Revisa los campos marcados.', 'warn'); return false; }
        if (o.validate) { var err = o.validate(v); if (err) { toast(err, 'warn'); return false; } }
        return { values: v };
      } }],
      onOpen: o.onOpen
    }).result.then(function (r) { return r && r.values ? r.values : null; });
  }

  // ── Archivos ──
  function download(name, data, type) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function readText(file, maxBytes) {
    return new Promise(function (res, rej) {
      if (!file) return rej(new Error('Sin archivo'));
      if (maxBytes && file.size > maxBytes) return rej(new Error('El archivo supera ' + Math.round(maxBytes / 1024) + ' KB'));
      var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = function () { rej(r.error); }; r.readAsText(file);
    });
  }
  function pickFile(accept) {
    return new Promise(function (res) {
      var i = document.createElement('input'); i.type = 'file'; i.accept = accept || '';
      i.onchange = function () { res(i.files[0] || null); }; i.click();
    });
  }
  function dataURLtoBlob(d) {
    var p = d.split(','), mime = p[0].match(/:(.*?);/)[1], b = atob(p[1]), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return new Blob([u], { type: mime });
  }

  // CSV simple con comillas; detecta separador ; o ,
  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    var first = text.split(/\r?\n/)[0] || '';
    var sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ''; }); });
  }
  function toCSV(rows) {
    return rows.map(function (r) { return r.map(function (c) { c = String(c === null || c === undefined ? '' : c); return /[;"\n,]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';'); }).join('\r\n');
  }

  // ── Selector de empresa (conserva la página y cambia ?empresa=) ──
  function companySwitch(el) {
    if (!el || !MP.config) return;
    if (MP.config.companies().length < 2) { el.innerHTML = ''; el.hidden = true; return; }
    var cur = MP.config.get().id;
    el.innerHTML = '<label class="company-switch">' + ico('building-2', 15) + '<span>Empresa</span><select aria-label="Empresa de la propuesta">' +
      MP.config.companies().map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === cur ? ' selected' : '') + '>' + esc(c.nombre) + '</option>'; }).join('') + '</select></label>';
    el.querySelector('select').onchange = function () {
      var u = new URL(location.href); u.searchParams.set('empresa', this.value); location.href = u.toString();
    };
  }

  MP.ui = { esc: esc, ico: ico, uid: uid, money: money, today: today, addDays: addDays, fmtDate: fmtDate, fmtDateTime: fmtDateTime, debounce: debounce, toast: toast, modal: modal, confirm: confirm, formHTML: formHTML, readForm: readForm, formModal: formModal, download: download, readText: readText, pickFile: pickFile, dataURLtoBlob: dataURLtoBlob, parseCSV: parseCSV, toCSV: toCSV, companySwitch: companySwitch };
})(window);
