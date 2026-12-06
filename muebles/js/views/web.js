/* Página web pública (módulo 1) generada desde el administrador de contenido (módulo 2),
   con portafolio (3), formulario de cotización (4) y modelo 3D destacado (13). */
(function () {
  'use strict';
  var MP = window.MP, P = MP.P, U = MP.ui, esc = U.esc, ico = U.ico, $ = P.$, $$ = P.$$;
  var SEC_IDS = { hero: 'inicio', services: 'servicios', projects: 'proyectos', materials: 'materiales', contact: 'contacto', quote: 'cotizar', about: 'nosotros', categories: 'categorias', compare: 'antes-despues', model3d: 'modelo-3d', process: 'proceso', gallery: 'galeria', testimonials: 'testimonios', faq: 'preguntas' };
  var SERVICES = [['messages-square', 'Asesoramiento', 'Le ayudamos a definir el mueble, los materiales y el presupuesto.'], ['ruler', 'Medición en obra', 'Un técnico toma medidas exactas del ambiente.'], ['move-3d', 'Diseño 3D', 'Revise el diseño en 3D antes de fabricar y pida cambios.'], ['factory', 'Fabricación', 'Corte y canteado de precisión en melamina de calidad.'], ['truck', 'Transporte', 'Llevamos los muebles protegidos hasta su ambiente.'], ['hammer', 'Instalación', 'Instalamos, nivelamos y entregamos listo para usar.']];
  var PROCESS = ['Contacto y asesoría', 'Medición del ambiente', 'Diseño 3D y revisión', 'Aprobación y anticipo', 'Fabricación', 'Instalación y entrega'];
  var MATERIALS = [['nogal', 'Melamina nogal'], ['roble', 'Melamina roble'], ['cerezo', 'Melamina cerezo'], ['blanco', 'Melamina blanca'], ['grafito', 'Melamina grafito'], ['arena', 'Melamina arena'], ['azul', 'Melamina azul petróleo']];

  function cmsData() { return P.db.cms; }
  // Imágenes subidas desde el administrador de contenido: se guardan en IndexedDB con url «idb:<id>».
  P.mediaImg = function (url, alt, extra) {
    if (/^idb:/.test(url)) return '<img data-idb="' + esc(url.slice(4)) + '" alt="' + esc(alt || '') + '"' + (extra || '') + '>';
    return '<img src="' + esc(url) + '" alt="' + esc(alt || '') + '" loading="lazy"' + (extra || '') + '>';
  };
  P.resolveMedia = function (root) {
    $$('img[data-idb]', root).forEach(function (img) { MP.files.url(img.dataset.idb).then(function (u) { if (u) { img.src = u; P.onLeave(function () { URL.revokeObjectURL(u); }); } else img.alt = (img.alt || '') + ' (imagen no disponible en este navegador)'; }); });
  };
  function isFramed() { try { return window.self !== window.top; } catch (e) { return true; } }

  P.view('web', { title: 'Web pública', icon: 'globe', module: 1, render: function (el, parts, q) {
    var cfg = MP.config.get(), cms = cmsData(), emp = cfg.empresa;
    if (isFramed()) document.body.classList.add('framed');
    document.title = cms.seo.title;
    var md = document.querySelector('meta[name=description]'); if (!md) { md = document.createElement('meta'); md.name = 'description'; document.head.appendChild(md); } md.content = cms.seo.description;
    var page = parts[0] === 'p' ? cms.pages.filter(function (x) { return x.slug === parts[1] && x.published; })[0] : null;
    var proj = parts[0] === 'proyecto' ? P.find(P.db.portfolio, parts[1]) : null;
    var home = cms.pages.filter(function (x) { return x.slug === 'inicio'; })[0];
    var extraPages = cms.pages.filter(function (x) { return x.slug !== 'inicio' && x.published; });
    var menu = cms.header.menu.map(function (m) { return '<a href="#/web?ir=' + esc(m.target) + '" data-go="' + esc(m.target) + '">' + esc(m.label) + '</a>'; }).join('') + extraPages.map(function (x) { return '<a href="#/web/p/' + esc(x.slug) + '">' + esc(x.title) + '</a>'; }).join('') + (P.has(17) ? '<a href="#/portal">' + ico('user-round-check', 15) + ' Portal de clientes</a>' : '');
    var html = '<div class="web" style="--c-primary:' + esc(cms.colors.primario) + ';--c-accent:' + esc(cms.colors.acento) + '">' +
      '<header class="wb-head"><div class="wrap"><a href="#/web" aria-label="Inicio"><img src="' + esc(emp.logo) + '" alt="' + esc(emp.nombre) + '"></a><nav aria-label="Menú principal">' + menu + '</nav><a class="btn primary sm" href="#/web?ir=cotizar" data-go="cotizar">' + esc(cms.header.cta) + '</a></div></header>';
    if (proj) html += projectPage(proj);
    else if (page) html += '<section class="wb-sec"><div class="wrap prose"><h1>' + esc(page.title) + '</h1>' + page.sections.filter(function (s) { return s.published; }).map(function (s) { return '<h2>' + esc(s.title) + '</h2><p>' + esc(s.text) + '</p>'; }).join('') + '</div></section>';
    else html += home.sections.filter(function (s) { return s.published; }).map(function (s, i) { return section(s, i, cfg); }).join('');
    html += footer(cfg) + (emp.whatsapp ? '<a class="wa-float" href="' + esc(MP.config.waLink(emp.whatsapp)) + '?text=' + encodeURIComponent('Hola, quiero cotizar un mueble a medida.') + '" target="_blank" rel="noopener" aria-label="Escribir por WhatsApp">' + ico('message-circle', 26) + '</a>' : '') + '</div>';
    el.innerHTML = html;
    MP.paintIcons(el);
    P.resolveMedia(el);
    wire(el, cfg);
    if (q.ir) setTimeout(function () { scrollTo(el, q.ir); }, 60);
    else window.scrollTo(0, 0);
  } });

  function scrollTo(el, target) {
    var id = SEC_IDS[target] || target, t = document.getElementById(id);
    if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function section(s, i, cfg) {
    var cms = cmsData(), alt = i % 2 === 0 ? '' : ' alt', id = SEC_IDS[s.type] || s.id;
    var head = function (lead) { return '<h2>' + esc(s.title) + '</h2>' + (s.text || lead ? '<p class="lead muted">' + esc(s.text || lead) + '</p>' : ''); };
    switch (s.type) {
      case 'hero':
        var bs = cms.banners.filter(function (b) { return b.published; }); if (!bs.length) return '';
        return '<section class="wb-hero" id="inicio" data-hero><img src="' + esc(bs[0].image) + '" alt="" data-hero-img><span class="demo-tag">Render ilustrativo</span><div class="wrap"><h1 data-hero-t>' + esc(bs[0].title) + '</h1><p data-hero-s>' + esc(bs[0].subtitle) + '</p><div class="row"><a class="btn wood lg" href="#/web?ir=cotizar" data-go="cotizar" data-hero-c>' + esc(bs[0].cta) + '</a><a class="btn lg" href="#/web?ir=proyectos" data-go="proyectos" style="background:rgba(255,255,255,.12);color:#fff;border-color:rgba(255,255,255,.4)">Ver proyectos</a></div>' +
          (bs.length > 1 ? '<div class="wb-dots" role="group" aria-label="Banners">' + bs.map(function (b, k) { return '<button data-dot="' + k + '" aria-pressed="' + (k === 0) + '" aria-label="Banner ' + (k + 1) + '"></button>'; }).join('') + '</div>' : '') + '</div></section>';
      case 'about':
        return '<section class="wb-sec' + alt + '" id="' + id + '"><div class="wrap grid g2" style="align-items:center"><div><span class="kicker">' + esc(cfg.empresa.nombre) + '</span><h2>' + esc(s.title) + '</h2><p class="lead">' + esc(s.text) + '</p><div class="row">' + (cfg.empresa.segmentos || []).map(function (x) { return '<span class="badge outline">' + esc(x) + '</span>'; }).join('') + '</div></div><figure style="margin:0"><img src="assets/images/recepcion.webp" alt="Render ilustrativo de una recepción" loading="lazy" style="border-radius:var(--r-lg)"><figcaption class="illus-note">Render ilustrativo de la demostración.</figcaption></figure></div></section>';
      case 'services':
        return '<section class="wb-sec' + alt + '" id="' + id + '"><div class="wrap">' + head() + '<div class="grid g3">' + SERVICES.map(function (x) { return '<div class="card"><span style="color:var(--c-accent)">' + ico(x[0], 26) + '</span><h3 style="margin-top:8px">' + x[1] + '</h3><p class="muted small">' + x[2] + '</p></div>'; }).join('') + '</div></div></section>';
      case 'categories':
        var cats = ['Hogar', 'Oficinas', 'Negocios'], imgs = { Hogar: 'assets/images/cocina.webp', Oficinas: 'assets/images/gerencia.webp', Negocios: 'assets/images/tienda.webp' };
        return '<section class="wb-sec' + alt + '" id="' + id + '"><div class="wrap">' + head('Elija una categoría para ver los muebles que fabricamos.') + '<div class="wb-cats">' + cats.map(function (c) { return '<button class="wb-cat" data-cat="' + c + '"><img src="' + imgs[c] + '" alt="" loading="lazy"><div><h3>' + c + '</h3><span class="small">' + P.db.catalog.filter(function (x) { return x.category === c && x.published; }).length + ' tipos de mueble</span></div></button>'; }).join('') + '</div><div data-catalog style="margin-top:18px"></div></div></section>';
      case 'projects':
        var pf = P.db.portfolio.filter(function (x) { return x.published && x.authorized; }), cs = pf.map(function (x) { return x.category; }).filter(function (x, k, a) { return a.indexOf(x) === k; });
        return '<section class="wb-sec' + alt + '" id="' + id + '"><div class="wrap">' + head('Proyectos de la demostración con renders ilustrativos.') + '<div class="wb-filters" role="group" aria-label="Filtrar proyectos"><button data-pf="" aria-pressed="true">Todos</button>' + cs.map(function (c) { return '<button data-pf="' + esc(c) + '" aria-pressed="false">' + esc(c) + '</button>'; }).join('') + '</div><div class="wb-projects">' + pf.map(function (x) { return '<a class="wb-proj" href="#/web/proyecto/' + x.id + '" data-pfcat="' + esc(x.category) + '"><img src="' + esc(x.after) + '" alt="' + esc(x.title) + ' (render ilustrativo)" loading="lazy"><div><span class="badge outline">' + esc(x.category) + '</span>' + (x.featured ? ' <span class="badge">Destacado</span>' : '') + '<h3 style="margin-top:6px">' + esc(x.title) + '</h3><p class="small muted">' + esc(x.room) + '</p></div></a>'; }).join('') + '</div></div></section>';
      case 'compare':
        var pairs = P.db.portfolio.filter(function (x) { return x.before && x.after && x.published && x.authorized; });
        if (!pairs.length) return '';
        return '<section class="wb-sec' + alt + '" id="' + id + '"><div class="wrap">' + head() + '<div class="ba-tabs" role="group" aria-label="Ambiente">' + pairs.map(function (x, k) { return '<button class="btn sm' + (k === 0 ? ' on' : '') + '" data-ba="' + x.id + '">' + esc(x.title) + '</button>'; }).join('') + '</div>' + baHTML(pairs[0]) + '<p class="illus-note">Ambas imágenes son renders ilustrativos de la demostración, con la misma cámara.</p></div></section>';
      case 'model3d':
        return '<section class="wb-sec' + alt + '" id="' + id + '"><div class="wrap">' + head() + (P.has(13) ? '<div data-web3d style="min-height:420px"><div class="empty">' + ico('move-3d', 32) + '<button class="btn primary" data-load3d>Cargar modelo 3D</button><span class="small muted">Se carga al llegar a esta sección.</span></div></div>' : '<div class="ba"><img src="assets/images/gerencia.webp" alt="Render ilustrativo"></div><p class="illus-note">El visor 3D interactivo requiere el módulo 13.</p>') + '</div></section>';
      case 'materials':
        return '<section class="wb-sec' + alt + '" id="' + id + '"><div class="wrap">' + head() + '<div class="wb-materials">' + MATERIALS.map(function (m) { return '<figure><img src="assets/textures/' + m[0] + '.png" alt="Textura ' + esc(m[1]) + '" loading="lazy"><figcaption>' + esc(m[1]) + '</figcaption></figure>'; }).join('') + '</div><p class="illus-note">Texturas de referencia generadas para la demostración; el catálogo real de colores debe confirmarse.</p></div></section>';
      case 'process':
        return '<section class="wb-sec' + alt + '" id="' + id + '"><div class="wrap">' + head() + '<div class="wb-process">' + PROCESS.map(function (x) { return '<div>' + esc(x) + '</div>'; }).join('') + '</div></div></section>';
      case 'gallery':
        return '<section class="wb-sec' + alt + '" id="' + id + '"><div class="wrap">' + head() + '<div class="wb-gallery">' + cms.media.map(function (m) { return '<button data-zoom="' + esc(m.url) + '" aria-label="Ampliar ' + esc(m.name) + '">' + P.mediaImg(m.url, m.name) + '</button>'; }).join('') + '</div><p class="illus-note">Renders ilustrativos de la demostración.</p></div></section>';
      case 'testimonials':
        return '<section class="wb-sec' + alt + '" id="' + id + '"><div class="wrap">' + head() + '<div class="wb-testi">' + cms.testimonials.map(function (t) { return '<blockquote>' + ico('quote', 20) + '<p>' + esc(t.text) + '</p><footer class="small"><b>' + esc(t.name) + '</b> · ' + esc(t.role) + '</footer></blockquote>'; }).join('') + '</div><p class="illus-note">Testimonios de ejemplo para la demostración.</p></div></section>';
      case 'faq':
        return '<section class="wb-sec' + alt + '" id="' + id + '"><div class="wrap" style="max-width:820px">' + head() + '<div class="wb-faq">' + cms.faq.map(function (f) { return '<details><summary>' + esc(f.q) + '</summary><p class="muted">' + esc(f.a) + '</p></details>'; }).join('') + '</div></div></section>';
      case 'quote':
        return '<section class="wb-sec' + alt + '" id="cotizar"><div class="wrap wb-quote"><div>' + head() + '<ul class="small" style="padding-left:18px"><li>Respuesta de un asesor por WhatsApp o llamada.</li><li>Puede adjuntar fotos o medidas aproximadas.</li><li>La visita técnica se coordina después del primer contacto.</li></ul></div>' +
          '<form class="card" data-quote novalidate><div class="form-grid"><label class="field"><span>Nombre *</span><input name="name" required autocomplete="name"></label><label class="field"><span>Teléfono / WhatsApp *</span><input name="phone" required type="tel" autocomplete="tel" placeholder="+591 7…"></label><label class="field"><span>Correo</span><input name="email" type="email" autocomplete="email"></label><label class="field"><span>Mueble *</span><select name="type" required><option value="">Elegir…</option>' + ['Cocina', 'Ropero', 'Escritorio', 'Oficina completa', 'Mueble de TV', 'Exhibidor comercial', 'Otro'].map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></label>' +
          '<label class="field"><span>Medidas aproximadas</span><input name="dims" placeholder="Ej.: 3 × 2,4 m"></label><label class="field"><span>Presupuesto estimado</span><select name="budget"><option>Por definir</option><option>Hasta 5.000 Bs</option><option>5.000 – 10.000 Bs</option><option>10.000 – 20.000 Bs</option><option>Más de 20.000 Bs</option></select></label><label class="field full"><span>¿Qué necesita? *</span><textarea name="message" required></textarea></label>' +
          '<label class="field full"><span>Fotos de referencia (opcional, hasta 3)</span><input name="photos" type="file" accept="image/*" multiple></label><input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px"><label class="check full"><input type="checkbox" name="consent" required> Acepto ser contactado por ' + esc(cfg.empresa.nombre) + ' sobre esta solicitud.</label></div>' +
          '<button class="btn primary lg" style="margin-top:12px">' + ico('send', 18) + 'Enviar solicitud</button><p class="small muted" style="margin-top:8px">Demostración: la solicitud se guarda en este navegador y llega al panel interno; no se envía ningún correo real.</p></form></div></section>';
      case 'contact':
        var e = cfg.empresa, pend = function (v) { return !v || v.indexOf(MP.config.PENDIENTE) >= 0; };
        return '<section class="wb-sec' + alt + '" id="contacto"><div class="wrap">' + head() + '<div class="grid g3">' +
          '<div class="card">' + ico('store', 22) + '<h3>Oficina comercial</h3><p class="small">' + (pend(e.direccionOficina) ? '<span class="muted">Dirección por confirmar con la empresa.</span>' : esc(e.direccionOficina)) + '</p></div>' +
          '<div class="card">' + ico('factory', 22) + '<h3>Fábrica</h3><p class="small">' + (pend(e.direccionFabrica) ? '<span class="muted">Dirección por confirmar con la empresa.</span>' : esc(e.direccionFabrica)) + '</p></div>' +
          '<div class="card">' + ico('phone', 22) + '<h3>Contacto</h3><p class="small">' + (e.telefono ? '<a href="tel:' + esc(e.telefono.replace(/\s/g, '')) + '">' + esc(e.telefono) + '</a><br>' : '') + (e.correo ? '<a href="mailto:' + esc(e.correo) + '">' + esc(e.correo) + '</a><br>' : '') + esc(e.ciudad || '') + ', ' + esc(e.pais || '') + '</p></div></div>' +
          (/^https:\/\/www\.google\.com\/maps\/embed\?/.test(e.mapa || '')
            ? '<div class="wb-map"><iframe src="' + esc(e.mapa) + '" title="' + esc(e.mapaTitulo || 'Ubicación de ' + e.nombre) + '" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>' + (e.mapaTitulo ? '<p class="small muted" style="margin-top:6px">' + ico('map-pin', 14) + ' ' + esc(e.mapaTitulo) + '</p>' : '')
            : '<div class="notice" style="margin-top:14px">' + ico('map-pin') + '<span>Mapa de ubicaciones: se integrará con las direcciones confirmadas por la empresa.</span></div>') +
          '</div></section>';
      default:
        return '<section class="wb-sec' + alt + '" id="' + id + '"><div class="wrap prose"><h2>' + esc(s.title) + '</h2><p>' + esc(s.text) + '</p></div></section>';
    }
  }
  function baHTML(x) {
    return '<div class="ba" data-baview style="--pos:50%"><img src="' + esc(x.before) + '" alt="Antes: ' + esc(x.title) + '"><img class="after" src="' + esc(x.after) + '" alt="Después: ' + esc(x.title) + '"><span class="tag l">Antes</span><span class="tag r">Después</span><span class="handle"></span><input type="range" min="0" max="100" value="50" aria-label="Comparar antes y después"></div>';
  }
  function projectPage(x) {
    return '<section class="wb-sec"><div class="wrap"><a href="#/web?ir=proyectos" data-go="proyectos" class="small">' + ico('arrow-left', 14) + ' Proyectos</a><span class="kicker" style="display:block;margin-top:10px">' + esc(x.category) + ' · ' + esc(x.room) + '</span><h1>' + esc(x.title) + '</h1><p class="lead">' + esc(x.desc) + '</p>' +
      '<div class="grid g2" style="margin-top:18px">' + (x.before ? '<div>' + baHTML(x) + '</div>' : '<img src="' + esc(x.after) + '" alt="' + esc(x.title) + '" style="border-radius:var(--r-lg)">') + '<div class="card"><h3>Muebles</h3><ul>' + x.furniture.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul><h3>Materiales</h3><ul>' + x.materials.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul><a class="btn primary" href="#/web?ir=cotizar" data-go="cotizar">' + ico('send', 16) + 'Quiero algo similar</a></div></div>' +
      '<h3 style="margin-top:24px">Galería</h3><div class="wb-gallery">' + x.gallery.concat([x.design]).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).map(function (g) { return '<button data-zoom="' + esc(g) + '" aria-label="Ampliar imagen"><img src="' + esc(g) + '" alt="' + esc(x.title) + '" loading="lazy"></button>'; }).join('') + '</div>' +
      (x.model && P.has(13) ? '<h3 style="margin-top:24px">Diseño en 3D</h3><div data-web3d data-model="' + esc(x.model) + '" style="min-height:420px"><div class="empty"><button class="btn primary" data-load3d>' + ico('move-3d', 16) + 'Cargar modelo 3D</button></div></div>' : '') +
      '<p class="illus-note">Renders y modelos ilustrativos de la demostración.</p></div></section>';
  }
  function footer(cfg) {
    var e = cfg.empresa, cms = cmsData();
    var soc = [['facebook', e.facebook], ['instagram', e.instagram], ['tiktok', e.tiktok]].filter(function (s) { return s[1]; });
    return '<footer class="wb-foot"><div class="wrap"><div class="grid"><div><img src="' + esc(e.logoClaro || e.logo) + '" alt="' + esc(e.nombre) + '" style="height:38px"><p style="margin-top:10px">' + esc(cms.footer.text) + '</p><div class="wb-social">' + soc.map(function (s) { return '<a href="' + esc(s[1]) + '" target="_blank" rel="noopener" aria-label="' + s[0] + '">' + ico(s[0], 16) + '</a>'; }).join('') + '</div></div>' +
      '<div><b style="color:#fff">Navegación</b><ul style="list-style:none;padding:0">' + cms.header.menu.map(function (m) { return '<li><a href="#/web?ir=' + esc(m.target) + '" data-go="' + esc(m.target) + '">' + esc(m.label) + '</a></li>'; }).join('') + '</ul></div>' +
      '<div><b style="color:#fff">Clientes</b><ul style="list-style:none;padding:0">' + (P.has(17) ? '<li><a href="#/portal">Portal de clientes</a></li>' : '') + '<li><a href="#/web?ir=cotizar" data-go="cotizar">Solicitar cotización</a></li>' + (e.whatsapp ? '<li><a href="' + esc(MP.config.waLink(e.whatsapp)) + '" target="_blank" rel="noopener">WhatsApp</a></li>' : '') + '</ul></div></div>' +
      '<p class="small" style="margin-top:24px;opacity:.7">© ' + new Date().getFullYear() + ' ' + esc(e.nombre) + ' · ' + esc(cms.footer.legal) + '</p></div></footer>';
  }

  function wire(el, cfg) {
    var root = $('.web', el);
    // Carrusel del banner principal
    var bs = cmsData().banners.filter(function (b) { return b.published; }), cur = 0, timer = null;
    function showBanner(k) { cur = k; var b = bs[k], hero = $('[data-hero]', root); if (!hero) return; $('[data-hero-img]', hero).src = b.image; $('[data-hero-t]', hero).textContent = b.title; $('[data-hero-s]', hero).textContent = b.subtitle; $('[data-hero-c]', hero).textContent = b.cta; $$('[data-dot]', hero).forEach(function (d) { d.setAttribute('aria-pressed', String(Number(d.dataset.dot) === k)); }); }
    if (bs.length > 1 && $('[data-hero]', root)) { timer = setInterval(function () { showBanner((cur + 1) % bs.length); }, 7000); P.onLeave(function () { clearInterval(timer); }); }
    // Modelo 3D diferido
    var host3d = $('[data-web3d]', root), loaded = false;
    function load3d() {
      if (loaded || !host3d) return; loaded = true;
      host3d.innerHTML = '<div class="empty">Cargando modelo 3D…</div>';
      P.viewer().then(function (mod) { host3d.innerHTML = ''; return mod.createViewer(host3d, { model: host3d.dataset.model || 'oficina', toolbar: true, compact: true, hint: 'Arrastre para girar · rueda o pellizco para acercar' }); })
        .then(function (v) { P.onLeave(function () { v.dispose(); }); P.web3d = v; })
        .catch(function (e) { host3d.innerHTML = '<div class="notice bad">No se pudo cargar el visor 3D: ' + esc(e.message) + '</div>'; });
    }
    if (host3d && 'IntersectionObserver' in window) { var io = new IntersectionObserver(function (en) { if (en.some(function (x) { return x.isIntersecting; })) { io.disconnect(); load3d(); } }, { rootMargin: '200px' }); io.observe(host3d); P.onLeave(function () { io.disconnect(); }); }
    root.addEventListener('click', async function (e) {
      var go = e.target.closest('[data-go]');
      if (go && P.parse().parts.length === 0) { e.preventDefault(); scrollTo(el, go.dataset.go); return; }
      var d = e.target.closest('[data-dot]'); if (d) { clearInterval(timer); showBanner(Number(d.dataset.dot)); return; }
      if (e.target.closest('[data-load3d]')) { load3d(); return; }
      var pf = e.target.closest('[data-pf]');
      if (pf) { $$('[data-pf]', root).forEach(function (b) { b.setAttribute('aria-pressed', String(b === pf)); }); $$('[data-pfcat]', root).forEach(function (c) { c.hidden = !!pf.dataset.pf && c.dataset.pfcat !== pf.dataset.pf; }); return; }
      var cat = e.target.closest('[data-cat]');
      if (cat) { var items = P.db.catalog.filter(function (x) { return x.category === cat.dataset.cat && x.published; }); $('[data-catalog]', root).innerHTML = '<h3>' + esc(cat.dataset.cat) + '</h3><div class="wb-projects" style="margin-top:10px">' + items.map(function (x) { return '<div class="wb-proj"><img src="' + esc(x.image) + '" alt="' + esc(x.name) + '" loading="lazy"><div><span class="small muted">' + esc(x.sub) + '</span><h3>' + esc(x.name) + '</h3><p class="small muted">' + esc(x.desc) + '</p><a class="btn sm" href="#/web?ir=cotizar" data-go="cotizar">Cotizar</a></div></div>'; }).join('') + '</div>'; $('[data-catalog]', root).scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
      var ba = e.target.closest('[data-ba]');
      if (ba) { var x = P.find(P.db.portfolio, ba.dataset.ba); $$('[data-ba]', root).forEach(function (b) { b.classList.toggle('on', b === ba); }); var view = $('[data-baview]', root); view.outerHTML = baHTML(x); return; }
      var z = e.target.closest('[data-zoom]');
      if (z) { var zm = U.modal({ title: 'Imagen', size: 'wide', body: P.mediaImg(z.dataset.zoom, 'Imagen ampliada', ' style="width:100%;border-radius:8px"') + '<p class="illus-note">Render ilustrativo.</p>' }); P.resolveMedia(zm.body); }
    });
    root.addEventListener('input', function (e) { if (e.target.matches('.ba input[type=range]')) e.target.closest('.ba').style.setProperty('--pos', e.target.value + '%'); });
    var form = $('[data-quote]', root);
    if (form) form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (form.website.value) return; // trampa anti-spam
      var bad = ['name', 'phone', 'type', 'message'].filter(function (k) { return !form[k].value.trim(); });
      if (form.phone.value && !/^[+\d][\d\s-]{6,}$/.test(form.phone.value.trim())) bad.push('phone');
      if (form.email.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.value.trim())) bad.push('email');
      if (!form.consent.checked) bad.push('consent');
      $$('.field', form).forEach(function (f) { f.classList.remove('invalid'); });
      bad.forEach(function (k) { var f = form[k].closest('.field'); if (f) f.classList.add('invalid'); });
      if (bad.length) return U.toast(bad.indexOf('consent') >= 0 && bad.length === 1 ? 'Marque la autorización de contacto.' : 'Revise los campos marcados.', 'warn');
      var files = Array.prototype.slice.call(form.photos.files || [], 0, 3).filter(function (f) { return f.size <= 8e6 && /^image\//.test(f.type); });
      var ids = [];
      for (var i = 0; i < files.length; i++) { var fid = U.uid('ref'); await MP.files.put(fid, files[i]); ids.push(fid); }
      var r = { id: U.uid('sl'), date: new Date().toISOString(), name: form.name.value.trim(), phone: form.phone.value.trim(), email: form.email.value.trim(), type: form.type.value, dims: form.dims.value.trim() || 'Sin medidas', budget: form.budget.value, message: form.message.value.trim(), photos: ids.length, photoIds: ids, status: 'Nueva', leadId: null };
      P.db.requests.unshift(r);
      var lead = P.has(6) ? P.leadFromRequest(r) : null;
      P.notify('Nueva solicitud de cotización desde la web: ' + r.name + ' (' + r.type + ').', P.has(4) ? 'app/solicitudes' : (lead ? 'app/crm?id=' + lead.id : ''));
      P.log('Nueva solicitud web de ' + r.name + '.', null);
      P.save();
      form.outerHTML = '<div class="card" style="text-align:center">' + ico('circle-check-big', 40) + '<h3>¡Gracias, ' + esc(r.name.split(' ')[0]) + '!</h3><p>Recibimos su solicitud. Un asesor se comunicará con usted.</p><p class="small muted">Demostración: la solicitud ya aparece en ' + (P.has(4) ? '«Solicitudes web»' : '') + (lead ? ' y en el CRM como interesado' : '') + ' de la plataforma interna. No se envió ningún correo real.</p><a class="btn" href="#/app/' + (P.has(4) ? 'solicitudes' : 'crm') + '">' + ico('layout-dashboard', 16) + 'Verla en la plataforma</a></div>';
      MP.paintIcons(root);
      U.toast('Solicitud enviada.', 'ok');
    });
  }
})();
