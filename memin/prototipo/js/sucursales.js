/* MEMIN ONLINE — sucursales: estado, horarios, modalidades y selección. */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui;
  ui.storeShell('sucursales.html');
  function render() {
    ui.$('#branches').innerHTML = S.db.branches.filter(function (b) { return b.active; }).map(function (b) { return M.shop.branchCard(b, { hours: true }); }).join('');
    M.paintIcons();
  }
  render();
  S.onChange(function (m) { if (m.type === 'db' || m.reason === 'prefs') render(); });
})();
