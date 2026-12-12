// Caja flotante «Mis notas»: el alumno ve sus notas y asistencia (datos FICTICIOS de notas-datos.js).
// Se abre con la pestaña inferior «Mis notas». No suma puntos ni se comparte con nadie.
(() => {
  'use strict';
  const D = window.SEEU_NOTAS;
  const tab = document.querySelector('.pestanas [data-tab="notas"]');
  if (!D || !tab) return;
  const P = () => window.__pestanas || { marcar() {}, salirJuego() {} };
  const fmt = (n) => n.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const filas = D.asignaturas;
  const prom = Math.round((filas.reduce((a, f) => a + f[1], 0) / filas.length) * 10) / 10;
  const asis = Math.round(filas.reduce((a, f) => a + f[2], 0) / filas.length);
  const reforzar = filas.filter((f) => f[1] < D.notaMinima || f[2] < D.asistenciaMinima).length;

  const caja = document.createElement('section');
  caja.id = 'panel-notas'; caja.className = 'juego notas-caja'; caja.hidden = true;
  caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-labelledby', 't-notas');
  caja.innerHTML =
    '<header class="juego-cab"><h2 id="t-notas">Mis notas</h2>' +
    '<button type="button" class="juego-salir" id="btn-salir-notas">Salir ✕</button></header>' +
    '<div class="juego-cuerpo">' +
      '<div class="notas-resumen">' +
        '<div><small>Promedio</small><b>' + fmt(prom) + '</b></div>' +
        '<div><small>Asistencia</small><b>' + asis + ' %</b></div>' +
      '</div>' +
      (reforzar
        ? '<p class="notas-animo">Tienes ' + reforzar + (reforzar === 1 ? ' ramo' : ' ramos') + ' por reforzar. No pasa nada: si quieres, cuéntale a Seeu cómo te sientes con eso.</p>'
        : '<p class="notas-animo">¡Vas muy bien! Sigue así.</p>') +
      '<ul class="notas-lista" aria-label="Notas por asignatura">' +
        filas.map(([nom, n, a]) => {
          const bajaN = n < D.notaMinima, bajaA = a < D.asistenciaMinima;
          return '<li' + (bajaN || bajaA ? ' class="reforzar"' : '') + '>' +
            '<span class="nl-nom">' + nom + '</span>' +
            '<span class="nl-nota' + (bajaN ? ' baja' : '') + '">' + fmt(n) + '</span>' +
            '<span class="nl-asis' + (bajaA ? ' baja' : '') + '">' + a + ' %</span>' +
            (bajaN || bajaA ? '<span class="nl-tag">Por reforzar</span>' : '') +
          '</li>';
        }).join('') +
      '</ul>' +
      '<p class="notas-pie">Datos de ejemplo (ficticios) · ' + D.curso + '</p>' +
    '</div>';
  document.body.appendChild(caja);

  const altoCaja = () => document.documentElement.style.setProperty('--alto-caja', caja.offsetHeight + 'px');
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (!caja.hidden) altoCaja(); }).observe(caja);

  function abrir() {
    P().salirJuego();
    caja.hidden = false; document.body.classList.add('viendo-notas');
    tab.setAttribute('aria-expanded', 'true');
    P().marcar('notas'); altoCaja();
    document.getElementById('btn-salir-notas').focus({ preventScroll: true });
  }
  function cerrar(volverAEscucha) {
    if (caja.hidden) return;
    caja.hidden = true; document.body.classList.remove('viendo-notas');
    tab.setAttribute('aria-expanded', 'false');
    if (volverAEscucha) P().marcar('escucha');
  }

  tab.addEventListener('click', () => (caja.hidden ? abrir() : cerrar(true)));
  document.getElementById('btn-salir-notas').addEventListener('click', () => cerrar(true));
  // otra pestaña cierra la caja (la pestaña nueva se marca sola)
  document.querySelectorAll('.pestanas [data-tab]:not([data-tab="notas"])')
    .forEach((b) => b.addEventListener('click', () => cerrar(false), true));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !caja.hidden && !document.querySelector('.panel:not([hidden])')) cerrar(true);
  });
})();
