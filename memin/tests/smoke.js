// Prueba de humo: todas las interfaces en escritorio y móvil, sin errores de consola, sin desborde horizontal
// y sin enlaces internos rotos.  Uso: node --experimental-websocket tests/smoke.js
const fs = require('fs');
const path = require('path');
const { serve, launch, ROOT } = require('./lib-cdp.js');

const PORT = 5192, BASE = `http://localhost:${PORT}/`;
const PAGES = [
  'index.html', 'cotizacion/index.html',
  'prototipo/index.html', 'prototipo/menu.html', 'prototipo/producto.html?id=bt-maracuya', 'prototipo/producto.html?id=cb-amigos',
  'prototipo/carrito.html', 'prototipo/checkout.html', 'prototipo/promociones.html', 'prototipo/sucursales.html', 'prototipo/seguimiento.html',
  'prototipo/legal.html', 'prototipo/pedidos.html', 'prototipo/whatsapp.html', 'prototipo/correo.html', 'prototipo/adicionales.html',
  'prototipo/admin.html', 'prototipo/admin.html#/pedidos', 'prototipo/admin.html#/productos', 'prototipo/admin.html#/categorias',
  'prototipo/admin.html#/sucursales', 'prototipo/admin.html#/promociones', 'prototipo/admin.html#/clientes', 'prototipo/admin.html#/pagos',
  'prototipo/admin.html#/notificaciones', 'prototipo/admin.html#/reportes', 'prototipo/admin.html#/usuarios', 'prototipo/admin.html#/configuracion'
];

(async () => {
  const srv = await serve(PORT);
  const b = await launch({ port: 9392 });
  let fails = 0;
  const links = new Set();
  try {
    await b.goto(BASE + 'prototipo/index.html', 500);
    await b.eval('localStorage.clear(); true');
    for (const [label, w, h, mobile] of [['escritorio', 1366, 900, false], ['móvil', 390, 844, true]]) {
      await b.viewport(w, h, mobile);
      console.log(`Prueba de humo · ${label}`);
      for (const p of PAGES) {
        await b.goto(BASE + p, 700);
        if (p.includes('#')) { await b.eval('dispatchEvent(new HashChangeEvent("hashchange")); true'); }
        const ov = await b.eval('document.documentElement.scrollWidth - document.documentElement.clientWidth');
        const errs = b.errors.filter((e) => !/favicon/.test(e)); b.errors.length = 0;
        const hrefs = await b.eval("[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(h=>h && !/^(https?:|mailto:|tel:|#|javascript:)/.test(h)).map(h=>new URL(h, location.href).pathname)");
        hrefs.forEach((x) => links.add(x));
        const bad = errs.length || ov > 2;
        if (bad) fails++;
        console.log(`  ${bad ? 'FALLO' : 'ok   '} ${p}${ov > 2 ? '  desborde ' + ov + 'px' : ''}${errs.length ? '  errores: ' + errs.slice(0, 2).join(' | ') : ''}`);
      }
    }
    console.log('Enlaces internos');
    let broken = 0;
    for (const l of links) {
      const f = path.join(ROOT, decodeURIComponent(l).replace(/\/$/, '/index.html'));
      if (!fs.existsSync(f)) { broken++; console.log('  FALLO enlace roto: ' + l); }
    }
    console.log(`  ${links.size} enlaces revisados, ${broken} rotos`);
    fails += broken;
    if (links.has('/interno/analisis-interno.md')) { fails++; console.log('  FALLO el análisis interno está enlazado'); }
  } finally {
    await b.close(); srv.close();
  }
  console.log(fails ? `\n${fails} problemas.` : '\nSin errores, sin desbordes y sin enlaces rotos.');
  process.exitCode = fails ? 1 : 0;
})();
