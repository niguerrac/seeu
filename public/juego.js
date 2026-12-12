// Entorno del alumno: HUD (puntos, nivel, energía), panel «Jugar» y bandeja de comida.
// Todo vive en localStorage. Pedir ayuda nunca suma ni resta puntos (no se toca aquí).
// Las caras 'preocupada' y 'cuido' son solo para seguridad: este archivo no las usa.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const T = () => window.__tiburon || { ejecutar() {}, comandoLocal() { return null; } };
  const RM = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const escena = $('escena'), svg = $('tiburon');
  if (!escena || !svg) return;

  // ======================= Estado =======================
  const LS = 'seeu.juego', MAX_PILAS = 5;
  let estado = { pts: 0, pilas: MAX_PILAS };
  try { Object.assign(estado, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (_) {}
  estado.pts = Math.max(0, Number(estado.pts) || 0);
  estado.pilas = Math.min(MAX_PILAS, Math.max(0, Number.isFinite(+estado.pilas) ? +estado.pilas : MAX_PILAS));
  const guardar = () => { try { localStorage.setItem(LS, JSON.stringify(estado)); } catch (_) {} };
  const nivel = (p) => Math.floor(p / 100) + 1;

  function sumar(n) {
    const antes = nivel(estado.pts);
    estado.pts += n; guardar(); pintar();
    if (nivel(estado.pts) > antes) setTimeout(() => aviso(msj.textContent + ' ¡Seeu subió a nivel ' + nivel(estado.pts) + '! 🎉'), 30);
  }
  function cambiarPilas(d) { estado.pilas = Math.min(MAX_PILAS, Math.max(0, estado.pilas + d)); guardar(); pintar(); }

  // ======================= HUD =======================
  const hud = document.createElement('div');
  hud.className = 'hud';
  hud.setAttribute('role', 'status');
  hud.innerHTML = '<span class="hud-nivel"></span><span class="hud-pts"></span><span class="hud-pilas" aria-hidden="true"></span>';
  const btnJugar = document.createElement('button');
  btnJugar.type = 'button'; btnJugar.className = 'btn-jugar'; btnJugar.id = 'btn-jugar';
  btnJugar.innerHTML = '🎮 <span>Jugar</span>';
  btnJugar.setAttribute('aria-haspopup', 'dialog');
  escena.append(hud, btnJugar);

  function pintar() {
    hud.querySelector('.hud-nivel').textContent = 'Nivel ' + nivel(estado.pts);
    hud.querySelector('.hud-pts').textContent = '⭐ ' + estado.pts;
    hud.querySelector('.hud-pilas').innerHTML = Array.from({ length: MAX_PILAS }, (_, i) =>
      '<i class="' + (i < estado.pilas ? 'llena' : 'vacia') + '">🔋</i>').join('');
    hud.setAttribute('aria-label', 'Nivel ' + nivel(estado.pts) + ', ' + estado.pts + ' puntos, energía ' + estado.pilas + ' de ' + MAX_PILAS);
  }
  pintar();

  // Conversar: +10 una vez por sesión. Se escucha el envío sin tocar app.js
  // (captura en document, antes de que app.js limpie el campo).
  document.addEventListener('submit', (e) => {
    if (!e.target || e.target.id !== 'form') return;
    const t = (($('texto') || {}).value || '').trim();
    if (t.length < 2 || T().comandoLocal(t)) return; // los comandos (salta, come…) no son conversar
    try { if (sessionStorage.getItem('seeu.juego.charla')) return; sessionStorage.setItem('seeu.juego.charla', '1'); } catch (_) { return; }
    sumar(10);
  }, true);

  // ======================= Panel «Jugar» =======================
  const panel = document.createElement('section');
  panel.id = 'panel-juego'; panel.className = 'juego'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 't-juego');
  panel.innerHTML =
    '<header class="juego-cab"><h2 id="t-juego">Jugar con Seeu</h2>' +
    '<button type="button" class="juego-salir" id="btn-salir-juego">Salir ✕</button></header>' +
    '<p class="juego-msj" id="juego-msj" aria-live="polite"></p>' +
    '<div class="juego-cuerpo" id="juego-cuerpo"></div>';
  document.body.appendChild(panel);
  const cuerpo = $('juego-cuerpo'), msj = $('juego-msj'), titulo = $('t-juego');

  let turno = 0;                         // invalida timers al cambiar de pantalla o salir
  const timers = new Set();
  const espera = (ms) => new Promise((r) => { const t = setTimeout(() => { timers.delete(t); r(); }, ms); timers.add(t); });
  function limpiar() { turno++; timers.forEach(clearTimeout); timers.clear(); cuerpo.innerHTML = ''; msj.textContent = ''; }
  function aviso(t) { msj.textContent = t; }

  function abrirJuego() {
    panel.hidden = false; document.body.classList.add('jugando');
    btnJugar.setAttribute('aria-expanded', 'true');
    menu();
    $('btn-salir-juego').focus({ preventScroll: true });
  }
  function salirJuego() {
    limpiar(); panel.hidden = true; document.body.classList.remove('jugando');
    btnJugar.setAttribute('aria-expanded', 'false');
  }
  btnJugar.addEventListener('click', () => (panel.hidden ? abrirJuego() : salirJuego()));
  $('btn-salir-juego').addEventListener('click', salirJuego);
  document.addEventListener('keydown', (e) => {
    // Escape cierra el juego solo si no hay otro panel (p. ej. ayuda) abierto encima
    if (e.key === 'Escape' && !panel.hidden && !document.querySelector('.panel:not([hidden])')) salirJuego();
  });

  function menu() {
    limpiar(); titulo.textContent = 'Jugar con Seeu';
    aviso(estado.pilas > 0 ? '¿A qué jugamos?' : 'Seeu está sin energía 🔋. ¿Le das algo de comer? Después seguimos jugando.');
    const tarjetas = [
      ['🐟', 'Alimentar', 'Dale comida a Seeu', bandeja, false],
      ['🐱', 'Seeu dice', 'Repite lo que hace Seeu', seeuDice, true],
      ['❓', 'Adivinanzas', 'Acertijos cortitos', adivinanzas, true],
    ];
    const grid = document.createElement('div'); grid.className = 'juego-tarjetas';
    for (const [ico, nom, desc, fn, gasta] of tarjetas) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'juego-tarjeta';
      b.innerHTML = '<span class="ico">' + ico + '</span><b>' + nom + '</b><small>' + desc + (gasta ? ' · usa 1 🔋' : '') + '</small>';
      if (gasta && estado.pilas <= 0) b.classList.add('sin-pila');
      b.addEventListener('click', () => (gasta && estado.pilas <= 0 ? sinEnergia() : fn()));
      grid.appendChild(b);
    }
    cuerpo.appendChild(grid);
  }

  function boton(texto, clase, fn) {
    const b = document.createElement('button'); b.type = 'button'; b.className = clase; b.innerHTML = texto;
    b.addEventListener('click', fn); return b;
  }
  const volver = () => boton('← Otros juegos', 'juego-sec', menu);

  // Con 0 pilas: invitación amable a alimentar, sin castigo
  function sinEnergia() {
    limpiar(); titulo.textContent = 'Seeu tiene sueñito';
    aviso('Seeu se quedó sin energía 🔋. ¡No pasa nada! Si le das de comer, recupera pilas y seguimos jugando.');
    T().ejecutar('burbujas');
    const fila = document.createElement('div'); fila.className = 'juego-fila';
    fila.append(boton('🐟 Darle comida', 'juego-pri', bandeja), volver());
    cuerpo.appendChild(fila);
  }
  // Un minijuego gasta 1 pila al empezar; devuelve false si no hay
  function gastarPila() { if (estado.pilas <= 0) { sinEnergia(); return false; } cambiarPilas(-1); return true; }

  // ======================= Alimentar (bandeja) =======================
  const COMIDA = [['🐟', 'pez'], ['🌿', 'alga'], ['🦐', 'camarón'], ['🐠', 'pececito']];
  function bandeja() {
    limpiar(); titulo.textContent = 'Alimentar';
    aviso(estado.pilas >= MAX_PILAS ? 'Seeu tiene la energía llena, pero igual le gusta picotear. Arrastra o toca la comida.' : 'Arrastra la comida hasta la boca de Seeu, o tócala.');
    const bandejaEl = document.createElement('div'); bandejaEl.className = 'bandeja';
    COMIDA.forEach(([ico, nom]) => {
      const c = document.createElement('button'); c.type = 'button'; c.className = 'comida'; c.textContent = ico;
      c.setAttribute('aria-label', 'Dar ' + nom + ' a Seeu'); c.dataset.nom = nom;
      arrastrable(c, () => alimentar(c));
      bandejaEl.appendChild(c);
    });
    cuerpo.append(bandejaEl, volver());
  }
  let comiendo = false;
  function alimentar(c) {
    if (comiendo) return;
    comiendo = true; setTimeout(() => { comiendo = false; }, 1200);
    T().ejecutar('come');
    c.classList.add('comida-usada'); c.disabled = true;
    setTimeout(() => { c.classList.remove('comida-usada'); c.disabled = false; }, 2600); // la bandeja se rellena
    if (estado.pilas < MAX_PILAS) {
      cambiarPilas(+1); sumar(5);
      aviso(estado.pilas >= MAX_PILAS ? '¡Ñam! Seeu tiene la energía llena 🔋 (+5 ⭐)' : '¡Ñam ñam! +1 🔋 y +5 ⭐');
    } else {
      aviso('¡Ñam! Seeu está llenito. Ya puedes jugar a otra cosa 💙');
    }
  }

  // Toque o arrastre con pointer events (dedo y mouse)
  function arrastrable(el, alSoltarEnBoca) {
    let x0 = 0, y0 = 0, fant = null, movido = false, id = null;
    el.addEventListener('pointerdown', (e) => {
      if (el.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; movido = false;
      try { el.setPointerCapture(id); } catch (_) {}
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!movido && Math.hypot(dx, dy) < 8) return;
      if (!movido) {
        movido = true;
        fant = el.cloneNode(true); fant.className = 'comida comida-fantasma'; fant.removeAttribute('id');
        document.body.appendChild(fant); el.classList.add('comida-tomada');
      }
      fant.style.left = e.clientX + 'px'; fant.style.top = e.clientY + 'px';
      svg.classList.toggle('boca-cerca', sobreSeeu(e.clientX, e.clientY));
    });
    const fin = (e, cancelado) => {
      if (e.pointerId !== id) return;
      id = null; svg.classList.remove('boca-cerca'); el.classList.remove('comida-tomada');
      if (fant) { fant.remove(); fant = null; }
      if (cancelado) return;
      if (!movido || sobreSeeu(e.clientX, e.clientY)) alSoltarEnBoca();
      else aviso('Suéltala más cerca de la boca de Seeu 🐱');
    };
    el.addEventListener('pointerup', (e) => fin(e, false));
    el.addEventListener('pointercancel', (e) => fin(e, true));
    // teclado: Enter/Espacio generan click sin pointerdown
    el.addEventListener('click', (e) => { if (e.detail === 0) alSoltarEnBoca(); });
  }
  // ¿El punto está cerca de la boca? (boca en 200,232 del viewBox 400×400; se acepta un radio generoso)
  function sobreSeeu(x, y) {
    const r = svg.getBoundingClientRect();
    const s = Math.min(r.width, r.height), ox = r.left + (r.width - s) / 2, oy = r.top + (r.height - s) / 2;
    const bx = ox + s * 0.5, by = oy + s * 0.58;
    return Math.hypot(x - bx, y - by) < Math.max(60, s * 0.33);
  }

  // ======================= Seeu dice =======================
  const MOVS = { salta: ['⬆️', 'Salta', 1500], gira: ['🔄', 'Gira', 1700], saluda: ['👋', 'Saluda', 1800], burbujas: ['🫧', 'Burbujas', 1800], baila: ['🎶', 'Baila', 3600] };
  let largo = 2;
  async function seeuDice() {
    if (!gastarPila()) return;
    limpiar(); titulo.textContent = 'Seeu dice';
    const mio = turno;
    const claves = Object.keys(MOVS);
    const sec = [];
    while (sec.length < largo) { const k = claves[Math.floor(Math.random() * claves.length)]; if (k !== sec[sec.length - 1]) sec.push(k); }

    const pista = document.createElement('p'); pista.className = 'juego-pista';
    const grid = document.createElement('div'); grid.className = 'juego-movs';
    const botones = claves.map((k) => {
      const b = boton('<span>' + MOVS[k][0] + '</span><small>' + MOVS[k][1] + '</small>', 'juego-mov', () => elegir(k));
      b.disabled = true; grid.appendChild(b); return b;
    });
    cuerpo.append(pista, grid, volver());

    let pos = 0;
    async function mostrar() {
      botones.forEach((b) => { b.disabled = true; });
      aviso('Mira bien a Seeu… (' + sec.length + ' movimientos)');
      await espera(700); if (mio !== turno) return;
      for (let i = 0; i < sec.length; i++) {
        pista.textContent = (i + 1) + '. Seeu dice: ¡' + MOVS[sec[i]][1].toLowerCase() + '! ' + MOVS[sec[i]][0];
        T().ejecutar(sec[i]);
        await espera(MOVS[sec[i]][2]); if (mio !== turno) return;
      }
      pista.textContent = '';
      pos = 0; aviso('¡Tu turno! Repite los movimientos en el mismo orden.');
      botones.forEach((b) => { b.disabled = false; });
    }
    async function elegir(k) {
      if (mio !== turno) return;
      T().ejecutar(k);
      if (k === sec[pos]) {
        pos++;
        pista.textContent = '✔'.repeat(pos) + ' ' + pos + ' de ' + sec.length;
        if (pos < sec.length) return;
        botones.forEach((b) => { b.disabled = true; });
        sumar(5); largo = Math.min(5, largo + 1);
        aviso('¡Lo lograste! +5 ⭐');
        await espera(1200); if (mio !== turno) return;
        T().ejecutar('feliz');
        const fila = document.createElement('div'); fila.className = 'juego-fila';
        fila.append(boton('Otra ronda (usa 1 🔋)', 'juego-pri', seeuDice));
        cuerpo.insertBefore(fila, grid);
      } else {
        // fallo: amable, sin cara triste, y se vuelve a mostrar la secuencia
        botones.forEach((b) => { b.disabled = true; });
        aviso('¡Uy, casi! Mira otra vez, tú puedes 💙');
        pista.textContent = '';
        await espera(1600); if (mio !== turno) return;
        mostrar();
      }
    }
    mostrar();
  }

  // ======================= Adivinanzas =======================
  const ADIVINANZAS = [
    ['Tengo agujas pero no sé coser. ¿Qué soy?', 'El reloj', ['El cactus', 'La aguja']],
    ['Blanca por dentro, verde por fuera. Si quieres que te lo diga, espera.', 'La pera', ['La palta', 'El limón']],
    ['Vuela sin alas y llora sin ojos. ¿Qué es?', 'La nube', ['El avión', 'El pájaro']],
    ['Mientras más le sacas, más grande se hace. ¿Qué es?', 'Un hoyo', ['Un globo', 'Una torta']],
    ['Tiene hojas y no es árbol, tiene lomo y no es caballo.', 'El libro', ['La lechuga', 'La silla']],
    ['Tengo bigotes, ronroneo y a veces uso sombrero. ¿Quién soy?', 'Un gato', ['Un loro', 'Un caballo']],
    ['Sale de noche, se esconde de día y brilla en el cielo.', 'La luna', ['El sol', 'La ampolleta']],
    ['Tiene dientes y no muerde, peina tu pelo cada mañana.', 'El peine', ['El perro', 'La escoba']],
    ['Si me nombras, desaparezco. ¿Qué soy?', 'El silencio', ['El viento', 'La sombra']],
    ['Soy redondo y amarillo, de día te doy luz y calor.', 'El sol', ['La pelota', 'El queso']],
  ];
  let ultimaAdiv = -1;
  function adivinanzas() {
    if (!gastarPila()) return;
    limpiar(); titulo.textContent = 'Adivinanzas';
    const mio = turno;
    let i; do { i = Math.floor(Math.random() * ADIVINANZAS.length); } while (i === ultimaAdiv && ADIVINANZAS.length > 1);
    ultimaAdiv = i;
    const [preg, ok, malas] = ADIVINANZAS[i];
    const ops = [ok, ...malas].sort(() => Math.random() - 0.5);
    aviso('Elige una respuesta.');
    const p = document.createElement('p'); p.className = 'juego-pregunta'; p.textContent = preg;
    const lista = document.createElement('div'); lista.className = 'juego-opciones';
    ops.forEach((o) => {
      const b = boton(o, 'juego-opcion', async () => {
        if (mio !== turno) return;
        if (o === ok) {
          lista.querySelectorAll('button').forEach((x) => { x.disabled = true; });
          b.classList.add('correcta'); sumar(5);
          aviso('¡Bien! Era «' + ok + '». +5 ⭐');
          T().ejecutar('feliz');
          await espera(600); if (mio !== turno) return;
          lista.after(boton('Otra adivinanza (usa 1 🔋)', 'juego-pri', adivinanzas));
        } else {
          b.disabled = true; b.classList.add('descartada');
          aviso('¡Buen intento! No era esa. Prueba con otra 💙');
        }
      });
      lista.appendChild(b);
    });
    cuerpo.append(p, lista, volver());
  }

  // ======================= Pestañas inferiores (Escucha · Hábitat · Juegos) =======================
  // Escucha = chat; Hábitat = cuidar a Seeu (bandeja de comida); Juegos = menú de minijuegos.
  const tabs = document.querySelectorAll('.pestanas [data-tab]');
  const cabTitulo = $('cab-titulo');
  const NOMBRES = { escucha: 'Escucha', habitat: 'Hábitat', juegos: 'Juegos', notas: 'Mis notas' };
  let tabActual = 'escucha';
  function marcarTab(t) {
    tabActual = t;
    tabs.forEach((b) => { if (b.dataset.tab === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (cabTitulo) cabTitulo.textContent = 'Seeu · ' + NOMBRES[t];
  }
  tabs.forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.tab;
    if (t === 'notas') return; // lo maneja notas.js
    if (t === 'escucha') { if (!panel.hidden) salirJuego(); marcarTab('escucha'); const i = $('texto'); if (i) i.focus({ preventScroll: true }); return; }
    if (panel.hidden) abrirJuego();
    if (t === 'habitat') bandeja(); else menu();
    marcarTab(t);
  }));
  // «Necesito ayuda» flota justo encima de la caja del juego, según su alto real
  if ('ResizeObserver' in window) new ResizeObserver(() => {
    document.documentElement.style.setProperty('--alto-caja', panel.offsetHeight + 'px');
  }).observe(panel);
  window.__pestanas = { marcar: marcarTab, salirJuego: () => { if (!panel.hidden) salirJuego(); } };
  // si el juego se cierra por otra vía (Salir, Escape), vuelve a Escucha
  new MutationObserver(() => { if (panel.hidden && (tabActual === 'habitat' || tabActual === 'juegos')) marcarTab('escucha'); })
    .observe(panel, { attributes: true, attributeFilter: ['hidden'] });
})();
