/* Motor de dependencias técnicas entre módulos (obligatorias, recursivas y sin ciclos).
   Las dependencias se leen de MP.catalog (modules.js); aquí solo está la lógica. */
(function (g) {
  'use strict';
  var catalog = g.MP && g.MP.catalog ? g.MP.catalog : (typeof require === 'function' ? require('./modules.js') : null);

  function depsOf(id) { var m = catalog.byId(id); return m ? m.deps.slice() : []; }

  // Detecta dependencias desconocidas y ciclos. Devuelve una lista de errores (vacía si todo está bien).
  function validate() {
    var errors = [];
    var state = {}; // 0 = sin visitar, 1 = en la pila, 2 = terminado
    function visit(id, path) {
      if (state[id] === 2) return;
      if (state[id] === 1) { errors.push('Dependencia circular: ' + path.concat(id).join(' → ')); return; }
      state[id] = 1;
      depsOf(id).forEach(function (d) {
        if (!catalog.byId(d)) errors.push('El módulo ' + id + ' depende del módulo inexistente ' + d);
        else visit(d, path.concat(id));
      });
      state[id] = 2;
    }
    catalog.all.forEach(function (m) { visit(m.id, []); });
    return errors;
  }

  // Todas las dependencias (recursivas) de un módulo, sin incluirlo. Orden: primero las más básicas.
  function closure(id) {
    var out = [], seen = {};
    (function walk(x, depth) {
      if (depth > 50) throw new Error('Profundidad de dependencias excesiva (¿ciclo?)');
      depsOf(x).forEach(function (d) {
        walk(d, depth + 1);
        if (!seen[d]) { seen[d] = true; out.push(d); }
      });
    })(id, 0);
    return out;
  }

  // Módulos seleccionados que dependen (directa o indirectamente) de "id".
  function dependents(id, selected) {
    id = Number(id);
    return selected.filter(function (s) { return s !== id && closure(s).indexOf(id) >= 0; });
  }

  // Cadena que explica por qué "dep" es necesaria para "id": [id, ..., dep].
  function chain(id, dep) {
    var found = null;
    (function walk(x, path) {
      if (found) return;
      if (x === dep) { found = path; return; }
      depsOf(x).forEach(function (d) { walk(d, path.concat(d)); });
    })(id, [id]);
    return found || [id, dep];
  }

  function sortIds(a) { return a.slice().sort(function (x, y) { return x - y; }); }

  // Agrega un módulo con sus dependencias. No duplica módulos ya seleccionados.
  function add(selected, id) {
    id = Number(id);
    var set = sortIds(selected.map(Number));
    var added = [];
    closure(id).concat([id]).forEach(function (x) {
      if (set.indexOf(x) < 0) { set.push(x); if (x !== id) added.push(x); }
    });
    return {
      selected: sortIds(set),
      added: added,
      reasons: added.map(function (d) { return { id: d, path: chain(id, d) }; })
    };
  }

  // Quita un módulo y todos los que dependen de él. La interfaz debe confirmar si "affected" no está vacío.
  function remove(selected, id) {
    id = Number(id);
    var affected = dependents(id, selected);
    var gone = [id].concat(affected);
    return { selected: selected.filter(function (s) { return gone.indexOf(Number(s)) < 0; }).map(Number), affected: affected };
  }

  // Completa una selección cualquiera (por ejemplo, importada) con sus dependencias faltantes.
  function normalize(selected) {
    var set = [];
    selected.map(Number).filter(function (x) { return catalog.byId(x); }).forEach(function (id) {
      closure(id).concat([id]).forEach(function (x) { if (set.indexOf(x) < 0) set.push(x); });
    });
    return sortIds(set);
  }

  function missing(selected) {
    var out = [];
    selected.forEach(function (id) { closure(id).forEach(function (d) { if (selected.indexOf(d) < 0 && out.indexOf(d) < 0) out.push(d); }); });
    return sortIds(out);
  }

  // Integraciones opcionales activas para una selección.
  function activeIntegrations(selected) {
    return catalog.integrations.filter(function (it) { return it.when.every(function (w) { return selected.indexOf(w) >= 0; }); });
  }

  var api = { validate: validate, closure: closure, dependents: dependents, chain: chain, add: add, remove: remove, normalize: normalize, missing: missing, activeIntegrations: activeIntegrations };
  g.MP = g.MP || {};
  g.MP.deps = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
