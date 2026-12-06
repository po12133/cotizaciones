/* Configuración centralizada por empresa.
   - Valores base (proveedor Amicornios Soft, moneda, condiciones) en DEFAULTS.
   - Cada empresa cliente vive en empresas/<id>.json y sobrescribe lo que necesite.
   - El tipo de cambio referencial (1 USD = X Bs) se cambia en "moneda"."tipoCambio" del JSON de la empresa.
   Empresa activa: ?empresa=<id> → última usada → "predeterminada" de empresas/index.json. */
(function (g) {
  'use strict';
  var PENDIENTE = '[Por completar]';

  var DEFAULTS = {
    id: 'demo',
    empresa: {
      nombre: 'Empresa cliente', razonSocial: PENDIENTE, ciudad: 'Ciudad', pais: 'Bolivia',
      direccionOficina: PENDIENTE, direccionFabrica: PENDIENTE, telefono: PENDIENTE, whatsapp: '', correo: PENDIENTE,
      facebook: '', instagram: '', tiktok: '', sitio: '', representante: PENDIENTE, cargoRepresentante: 'Gerencia',
      logo: 'assets/logos/demo.svg', logoClaro: '', descripcion: '', fuenteDescripcion: '', segmentos: ['Hogar', 'Oficinas', 'Negocios']
    },
    plataforma: { nombre: 'Studio', lema: 'Del primer contacto a la garantía, en una sola plataforma.' },
    colores: { primario: '#1F3A5F', primarioOscuro: '#14263F', madera: '#8B5A2B', nogal: '#5C3A21', beige: '#EFE6D8', crema: '#FAF7F2', grafito: '#2B2B2B', acento: '#C08A4A' },
    proveedor: {
      nombre: 'Amicornios Soft', responsable: 'Carlos Vargas', sitio: 'https://soft.amicornios.com', sitioTexto: 'soft.amicornios.com',
      correo: 'vargascarlos12123@gmail.com', telefono: '+591 71450557', ciudad: 'Bolivia', logo: 'assets/logos/amicornios-soft.svg'
    },
    moneda: { codigo: 'BOB', simbolo: 'Bs', nombre: 'Bolivianos', tipoCambio: 12 },
    cotizacion: { numero: 'COT-XXX-001', fechaEmision: '2026-12-06', vigenciaDias: 30, version: '1.0' },
    precios: {},
    descuentoCompleto: 4500,
    descuentoMaximoPct: 15,
    descuentosAutorizados: [
      { id: 'lanzamiento', name: 'Descuento de lanzamiento', pct: 5 },
      { id: 'contado', name: 'Pago al contado del 100 %', pct: 3 }
    ],
    hosting: {},
    formasPago: null,
    cronograma: null,
    etapas: null,
    garantiaMeses: 3,
    condiciones: [
      'Los precios corresponden al alcance definido de cada módulo.',
      'Nuevas funcionalidades se cotizarán por separado.',
      'Las integraciones con SketchUp requieren archivos reales de prueba.',
      'La conversión automática de SKP no está incluida en el visualizador básico.',
      'La extracción automática de componentes depende de cómo estén construidos los modelos.',
      'La optimización industrial avanzada requiere evaluación.',
      'La integración CNC requiere revisión de maquinaria.',
      'La plataforma no incluye licencias de SketchUp.',
      'Los servicios externos tienen costos independientes.',
      'El almacenamiento tendrá límites definidos según el plan de hosting.',
      'Las aplicaciones móviles nativas se cotizan por separado.',
      'El desarrollo incluye pruebas, puesta en producción y capacitación básica según el alcance contratado.',
      'Los plazos comienzan una vez recibido el anticipo y la información necesaria.',
      'La propiedad intelectual, licencias de uso, código fuente y derechos sobre componentes reutilizables se definirán en el contrato definitivo.',
      'La cotización tiene la vigencia indicada en la portada; vencida, los precios pueden actualizarse.'
    ]
  };

  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function merge(a, b) {
    var out = {};
    Object.keys(a || {}).forEach(function (k) { out[k] = a[k]; });
    Object.keys(b || {}).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      out[k] = isObj(out[k]) && isObj(b[k]) ? merge(out[k], b[k]) : b[k];
    });
    return out;
  }
  function getPath(o, p) { return p.split('.').reduce(function (x, k) { return x == null ? x : x[k]; }, o); }
  function validId(id) { return typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,40}$/.test(id); }

  // Copia de empresas/ejemplo.json: se usa si el archivo no se puede leer (p. ej. al abrir con file://).
  // tests/engine.test.js comprueba que coincida con el JSON.
  var EMBEDDED = { ejemplo: {"empresa":{"nombre":"Muebles Ejemplo","razonSocial":"Muebles Ejemplo S.R.L. (dato de ejemplo)","ciudad":"Cochabamba","pais":"Bolivia","direccionOficina":"Plaza Principal 14 de Septiembre (dirección de ejemplo)","direccionFabrica":"Parque Industrial, manzana 4 (dirección de ejemplo)","mapa":"https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2692.234157685484!2d-66.15743516311538!3d-17.3928666552395!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x93e373f71d56cae7%3A0x1044c8613655e441!2sPlaza%20Principal%2014%20de%20Septiembre!5e0!3m2!1ses-419!2sbo!4v1796599414032!5m2!1ses-419!2sbo","mapaTitulo":"Plaza Principal 14 de Septiembre (ubicación de ejemplo)","telefono":"+591 70000000","whatsapp":"+591 70000000","correo":"contacto@ejemplo.bo","facebook":"","instagram":"","tiktok":"","sitio":"","representante":"Nombre del representante","cargoRepresentante":"Gerencia general","logo":"assets/logos/ejemplo.svg","logoClaro":"assets/logos/ejemplo-claro.svg","descripcion":"Empresa que diseña, fabrica e instala muebles de melamina a medida para hogares, oficinas y negocios, con taller propio y atención por WhatsApp y redes sociales.","fuenteDescripcion":"Datos de ejemplo; se reemplazan con los de cada empresa.","segmentos":["Hogar","Oficinas","Negocios"],"categoria":"Fabricación de muebles a medida","cobertura":"Ciudad principal y envíos al interior del país"},"plataforma":{"nombre":"Muebles Studio","lema":"Del primer contacto a la garantía, en una sola plataforma."},"colores":{"primario":"#2F4E74","primarioOscuro":"#1E3550","madera":"#8B5A2B","nogal":"#5C3A21","beige":"#EFE6D8","crema":"#FAF7F2","grafito":"#2E2826","acento":"#B9824A"},"moneda":{"codigo":"BOB","simbolo":"Bs","nombre":"Bolivianos","tipoCambio":12},"cotizacion":{"numero":"COT-MUE-001","fechaEmision":"2026-12-06","vigenciaDias":30,"version":"1.0"},"precios":{},"descuentoCompleto":4500,"perfil":{"fuente":"Perfil de ejemplo de una empresa de muebles a medida.","pilares":["Diseño personalizado","Fabricación propia","Instalación incluida"],"lineas":["Cocinas y reposteros","Roperos y vestidores","Escritorios y estaciones de trabajo","Recepciones y mostradores","Muebles de TV y centros de entretenimiento","Bibliotecas, estanterías y repisas","Exhibidores para negocios"]}} };

  var state = { cfg: null, base: null, companies: [] };

  function ls(k, v) {
    try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }
    catch (e) { return null; }
  }

  function applyTheme(cfg) {
    var c = cfg.colores || {}, r = document.documentElement.style;
    var map = { primario: '--c-primary', primarioOscuro: '--c-primary-dark', madera: '--c-wood', nogal: '--c-walnut', beige: '--c-beige', crema: '--c-cream', grafito: '--c-graphite', acento: '--c-accent' };
    Object.keys(map).forEach(function (k) { if (c[k]) r.setProperty(map[k], c[k]); });
  }

  // Rellena elementos con data-cfg="empresa.nombre" (texto) y data-cfg-href / data-cfg-src.
  function paint(root) {
    var cfg = state.cfg; if (!cfg) return;
    (root || document).querySelectorAll('[data-cfg]').forEach(function (el) { var v = getPath(cfg, el.dataset.cfg); if (v !== undefined && v !== null) el.textContent = v; });
    (root || document).querySelectorAll('[data-cfg-src]').forEach(function (el) { var v = getPath(cfg, el.dataset.cfgSrc); if (v) el.setAttribute('src', v); });
    (root || document).querySelectorAll('[data-cfg-href]').forEach(function (el) {
      var v = getPath(cfg, el.dataset.cfgHref);
      if (v) el.setAttribute('href', el.dataset.cfgHref.indexOf('whatsapp') >= 0 ? waLink(v) : (el.dataset.cfgHref.indexOf('correo') >= 0 ? 'mailto:' + v : v));
      else el.hidden = true;
    });
    // Enlaces internos conservan la empresa seleccionada.
    (root || document).querySelectorAll('a[data-keep]').forEach(function (a) { a.setAttribute('href', link(a.getAttribute('data-keep'))); });
  }
  function waLink(n) { return 'https://wa.me/' + String(n).replace(/\D/g, ''); }

  function link(href) {
    var id = state.cfg ? state.cfg.id : null;
    if (!id) return href;
    var hash = '', i = href.indexOf('#');
    if (i >= 0) { hash = href.slice(i); href = href.slice(0, i); }
    return href + (href.indexOf('?') >= 0 ? '&' : '?') + 'empresa=' + encodeURIComponent(id) + hash;
  }

  async function fetchJSON(url) {
    // Con file:// el navegador bloquea fetch: se usan directamente los datos incluidos (EMBEDDED).
    if (typeof location !== 'undefined' && location.protocol === 'file:') throw new Error('Página abierta como archivo local (file://)');
    var r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error('No se pudo cargar ' + url + ' (' + r.status + ')');
    return r.json();
  }

  async function load() {
    var q = new URLSearchParams(location.search).get('empresa');
    var index;
    try { index = await fetchJSON('empresas/index.json'); }
    catch (e) { index = { predeterminada: 'ejemplo', empresas: [{ id: 'ejemplo', nombre: 'Muebles Ejemplo' }] }; }
    state.companies = index.empresas || [];
    var known = function (id) { return state.companies.some(function (c) { return c.id === id; }); };
    var id = validId(q) && known(q) ? q : (validId(ls('mp:empresa')) && known(ls('mp:empresa')) ? ls('mp:empresa') : index.predeterminada);
    var data = {};
    try { data = await fetchJSON('empresas/' + id + '.json'); }
    catch (e) { if (!EMBEDDED[id]) id = 'ejemplo'; data = EMBEDDED[id]; console.warn(e.message + ' — se usan los datos incluidos de ' + id + '.'); }
    ls('mp:empresa', id);
    state.base = merge(DEFAULTS, data); state.base.id = id;
    state.cfg = state.base;
    state.cfg.id = id;
    applyTheme(state.cfg);
    if (document.title.indexOf('{') >= 0) document.title = document.title.replace('{empresa}', state.cfg.empresa.nombre).replace('{plataforma}', state.cfg.plataforma.nombre);
    paint();
    return state.cfg;
  }

  function validUntil(cfg) {
    var d = new Date((cfg.cotizacion.fechaEmision || '2026-12-06') + 'T12:00:00');
    d.setDate(d.getDate() + Number(cfg.cotizacion.vigenciaDias || 30));
    return d;
  }
  function fmtDate(d) {
    if (typeof d === 'string') d = new Date(d.length <= 10 ? d + 'T12:00:00' : d);
    return d.toLocaleDateString('es-BO', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  g.MP = g.MP || {};
  g.MP.config = {
    DEFAULTS: DEFAULTS, EMBEDDED: EMBEDDED, PENDIENTE: PENDIENTE, load: load, paint: paint, link: link, waLink: waLink, merge: merge, getPath: getPath, validId: validId,
    get: function () { return state.cfg; }, base: function () { return state.base; }, companies: function () { return state.companies; },
    validUntil: validUntil, fmtDate: fmtDate
  };
})(typeof window !== 'undefined' ? window : globalThis);
