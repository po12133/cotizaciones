// Servidor local de la propuesta.  Uso: node tests/serve.js [puerto]   (por defecto 5190)
// No sirve las carpetas tests/ ni herramientas/.
const { serve } = require('./lib-cdp.js');
const port = Number(process.argv[2]) || 5190;
serve(port).then(() => {
  console.log(`Propuesta en http://localhost:${port}/`);
  console.log(`  Presentación  http://localhost:${port}/index.html?empresa=ejemplo`);
  console.log(`  Cotización    http://localhost:${port}/cotizacion.html?empresa=ejemplo`);
  console.log(`  Prototipo     http://localhost:${port}/prototipo.html?empresa=ejemplo`);
  console.log('Ctrl+C para detener.');
});
