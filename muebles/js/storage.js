/* Persistencia local separada por empresa.
   - localStorage para datos estructurados: mp:<empresa>:<clave>
   - IndexedDB para archivos grandes (capturas, imágenes anotadas, modelos GLB): base "mp-archivos", almacén "blobs".
   No se guardan credenciales ni datos sensibles reales. */
(function (g) {
  'use strict';
  function company() { return (g.MP && g.MP.config && g.MP.config.get() && g.MP.config.get().id) || 'demo'; }
  function key(k) { return 'mp:' + company() + ':' + k; }

  var store = {
    get: function (k, def) {
      try { var v = localStorage.getItem(key(k)); return v === null ? def : JSON.parse(v); }
      catch (e) { console.warn('Dato local dañado en ' + k + '; se usa el valor por defecto.'); return def; }
    },
    set: function (k, v) {
      try { localStorage.setItem(key(k), JSON.stringify(v)); return true; }
      catch (e) { if (g.MP.ui) g.MP.ui.toast('No se pudo guardar: el almacenamiento local está lleno.', 'bad'); return false; }
    },
    remove: function (k) { localStorage.removeItem(key(k)); },
    keys: function () {
      var p = 'mp:' + company() + ':', out = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(p) === 0) out.push(k.slice(p.length)); }
      return out;
    },
    clearCompany: function (keep) {
      store.keys().forEach(function (k) { if (!keep || keep.indexOf(k) < 0) store.remove(k); });
    }
  };

  // IndexedDB mínima con promesas.
  var dbp = null;
  function idb() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (!g.indexedDB) return rej(new Error('IndexedDB no disponible'));
      var r = indexedDB.open('mp-archivos', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('blobs'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction('blobs', mode), os = t.objectStore('blobs'), out = fn(os);
        t.oncomplete = function () { res(out && out.result !== undefined ? out.result : undefined); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  var files = {
    put: function (id, blob) { return tx('readwrite', function (os) { return os.put(blob, company() + ':' + id); }); },
    get: function (id) { return tx('readonly', function (os) { return os.get(company() + ':' + id); }); },
    del: function (id) { return tx('readwrite', function (os) { return os.delete(company() + ':' + id); }); },
    clearCompany: function () {
      var p = company() + ':';
      return idb().then(function (db) {
        return new Promise(function (res) {
          var t = db.transaction('blobs', 'readwrite'), os = t.objectStore('blobs');
          var req = os.openCursor();
          req.onsuccess = function () { var c = req.result; if (!c) return; if (String(c.key).indexOf(p) === 0) c.delete(); c.continue(); };
          t.oncomplete = function () { res(); };
        });
      }).catch(function () { /* sin IndexedDB */ });
    },
    url: function (id) { return files.get(id).then(function (b) { return b ? URL.createObjectURL(b) : null; }); }
  };

  g.MP = g.MP || {};
  g.MP.store = store;
  g.MP.files = files;
})(window);
