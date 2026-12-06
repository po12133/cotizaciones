/* Arranque del prototipo: configuración de empresa → datos locales → armazón → vista actual. */
(async function () {
  'use strict';
  var MP = window.MP;
  try {
    await MP.config.load();
    MP.P.load();
    var q = new URLSearchParams(location.search);
    if (q.get('modo') === 'contratado') {
      if (MP.P.contracted().length) { MP.store.set('proto-mode', 'contracted'); MP.ui.toast('Mostrando solo los módulos seleccionados en la cotización.', 'info'); }
      else MP.ui.toast('No hay módulos seleccionados en la cotización; se muestra la demostración completa.', 'warn');
      q.delete('modo'); history.replaceState(null, '', location.pathname + '?' + q.toString() + location.hash);
    }
    MP.P.initShell();
    MP.paintIcons();
    MP.P.render();
  } catch (e) {
    console.error(e);
    document.getElementById('view').innerHTML = '<div class="pad"><div class="notice bad">No se pudo iniciar el prototipo: ' + MP.ui.esc(e.message) + '. Ábralo desde un servidor HTTP (ver README).</div></div>';
  }
  document.body.classList.remove('booting');
})();
