// Servidor local del proyecto MEMIN ONLINE.  Uso: node tests/serve.js [puerto]   (por defecto 5180)
// No sirve las carpetas internas (interno/, tests/, herramientas/).
const { serve } = require('./lib-cdp.js');
const port = Number(process.argv[2]) || 5180;
serve(port).then(() => {
  console.log(`MEMIN ONLINE en http://localhost:${port}/`);
  console.log(`  Presentación  http://localhost:${port}/index.html`);
  console.log(`  Cotización    http://localhost:${port}/cotizacion/index.html`);
  console.log(`  Tienda        http://localhost:${port}/prototipo/index.html`);
  console.log(`  Admin         http://localhost:${port}/prototipo/admin.html`);
  console.log('Ctrl+C para detener.');
});
