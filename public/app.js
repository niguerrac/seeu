'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const svg = $('tiburon'), ojos = $('ojos'), boca = $('boca');
  // ---- Sprites del michi (public/mascota/*.png) según cara, acción y vista ----
  const SPRITES = ['feliz','contenta','hablando','preocupada','cuido','dormida','perfil','camina','salta','come','saluda','bostezo'];
  SPRITES.forEach((n) => { const im = new Image(); im.src = 'mascota/' + n + '.png'; });
  let accionSprite = '', bocaAbierta = false;
  function elegirSprite() {
    const cl = svg.classList, f = (x) => cl.contains(x);
    if (f('f-dormida') || f('f-sueno')) return 'dormida';
    if (f('come') || f('mastica')) return 'come';
    if (f('vista-p')) return f('nada') ? 'camina' : 'perfil';
    if (accionSprite) return accionSprite;
    if (f('f-bostezo')) return 'bostezo';
    if (f('f-preocupada')) return 'preocupada';
    if (f('f-cuido')) return 'cuido';
    if (f('salta')) return 'salta';
    if (f('habla') || f('f-hablando')) return bocaAbierta ? 'hablando' : 'feliz';
    if (f('f-contenta')) return 'contenta';
    return 'feliz';
  }
  // Animación con movimiento propio (WebP animado): solo el reposo de pie.
  const ANIMADOS = { feliz: 'anim-reposo.webp' };
  ['anim-reposo.webp'].forEach((n) => { const im = new Image(); im.src = 'mascota/' + n; });
  function pintarSprite() {
    const el = document.getElementById('sprite'); if (!el) return;
    const nombre = elegirSprite();
    const hablandoAhora = svg.classList.contains('habla') || svg.classList.contains('f-hablando');
    // mientras habla se alternan los PNG fijos (boca abierta/cerrada); en quieto se usa la animación
    const archivo = (!hablandoAhora && ANIMADOS[nombre]) || (nombre + '.png');
    const src = 'mascota/' + archivo;
    if (el.getAttribute('href') !== src) el.setAttribute('href', src);
  }
  new MutationObserver(pintarSprite).observe(svg, { attributes: true, attributeFilter: ['class'] });
  setInterval(() => { if (svg.classList.contains('habla')) { bocaAbierta = !bocaAbierta; pintarSprite(); } else if (bocaAbierta) { bocaAbierta = false; pintarSprite(); } }, 190);
  const SPRITE_ACCION = { saluda: 'saluda', baila: 'salta', feliz: 'salta', gira: 'contenta', burbujas: 'hablando' };
  const nado = $('nado'), giro = $('giro'), salto = $('salto'), cola = $('cola'), aletaD = $('aleta-d'), burbujasG = $('burbujas');
  const NS = 'http://www.w3.org/2000/svg';
  const mqRM = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => mqRM.matches;
  const historialEl = $('historial'), form = $('form'), input = $('texto');
  const btnMic = $('btn-mic'), btnVoz = $('btn-voz'), estadoEl = $('estado');
  const LS_KEY = 'tiburon.historial.v1';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ======================= AVATAR =======================
  let cara = 'feliz';          // feliz | contenta | preocupada | cuido | dormida
  let dormida = false;
  let hablando = 0;            // contador de "razones para hablar" (tipeo, voz)
  let masticando = false;
  let timerCara = null;

  function setCara(c) {
    cara = c;
    svg.classList.remove('f-feliz', 'f-contenta', 'f-hablando', 'f-preocupada', 'f-cuido', 'f-dormida', 'f-bostezo', 'f-sueno');
    svg.classList.add('f-' + c);
  }
  function actualizarBoca() {
    svg.classList.toggle('habla', hablando > 0 && !masticando && !dormida);
    svg.classList.toggle('mastica', masticando);
  }
  function hablar(on) { hablando = Math.max(0, hablando + (on ? 1 : -1)); actualizarBoca(); }

  // Cara temporal que vuelve a "feliz" (salvo dormida)
  function caraTemporal(c, ms) {
    if (dormida) despertar(true);
    clearTimeout(timerCara);
    setCara(c);
    timerCara = setTimeout(() => { if (!dormida) setCara('feliz'); }, ms);
  }

  async function animar(clase, ms) {
    svg.classList.remove(clase); void svg.getBoundingClientRect();
    svg.classList.add(clase);
    await sleep(ms);
    svg.classList.remove(clase);
  }

  // ---- Motor de animación: tokens de acción + Web Animations (livianas, cancelables) ----
  let gen = 0;                  // cada acción nueva invalida a la anterior
  let animando = false;         // hay una animación larga en curso (el reposo no interrumpe)
  let escala = 1;               // escala X actual del grupo #giro (1 frente, ±1 perfil)
  let nadoX = 0, dirN = 1;      // posición y dirección al nadar
  const activas = new Set();
  const vivo = (g) => g === gen;
  const esp = async (ms, g) => { await sleep(ms); return vivo(g); };
  function anim(el, kf, opt) {
    const a = el.animate(kf, Object.assign({ fill: 'none' }, opt));
    activas.add(a);
    return a.finished.catch(() => {}).then(() => { activas.delete(a); });
  }
  function resetPose() {
    nado.style.transform = ''; giro.style.transform = ''; nadoX = 0; escala = 1; dirN = 1;
    svg.classList.remove('vista-p', 'nada', 'salta', 'come');
    ojos.style.transform = ''; boca.style.transform = '';
  }
  function nuevaAccion() {
    gen++; animando = false;
    activas.forEach((a) => { try { a.cancel(); } catch (_) {} });
    activas.clear(); clearTimeout(timerCara);
    resetPose();
    return gen;
  }
  const fin = (g) => { if (vivo(g)) animando = false; };

  // Giro de frente <-> perfil con escala X rápida (anticipación + squash + rebote al abrir)
  async function voltear(perfil, dir, g) {
    const dest = perfil ? dir : 1, sgn = Math.sign(dest);
    dirN = perfil ? dir : 1;
    if (RM()) { svg.classList.toggle('vista-p', perfil); giro.style.transform = `scale(${dest},1)`; escala = dest; return; }
    giro.style.transform = `scale(${.04 * Math.sign(escala || 1)},1.06)`;
    await anim(giro, [{ transform: `scale(${escala},1)` }, { transform: `scale(${.04 * Math.sign(escala || 1)},1.06)` }], { duration: 110, easing: 'ease-in' });
    if (!vivo(g)) return;
    giro.style.transform = `scale(${.04 * sgn},1.06)`;
    svg.classList.toggle('vista-p', perfil);
    await anim(giro, [{ transform: `scale(${.04 * sgn},1.06)` }, { transform: `scale(${dest * 1.07},.95)`, offset: .65 }, { transform: `scale(${dest},1)` }], { duration: 200, easing: 'cubic-bezier(.3,.7,.4,1)' });
    if (!vivo(g)) return;
    giro.style.transform = `scale(${dest},1)`; escala = dest;
  }

  // Burbujitas con contorno (círculos blancos), suben con vaivén y "pop" final
  function globito(x, y, r, dx, delay) {
    if (burbujasG.childElementCount > 18) return;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', r);
    c.setAttribute('fill', '#FFFFFF'); c.setAttribute('stroke', '#1F2A44'); c.setAttribute('stroke-width', '5');
    burbujasG.appendChild(c);
    const subida = 90 + Math.random() * 70;
    const kf = RM()
      ? [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .7 }, { opacity: 0 }]
      : [{ transform: 'translate(0px,0px) scale(.2)', opacity: 0 },
         { transform: `translate(${dx * .3}px,${-subida * .25}px) scale(1)`, opacity: 1, offset: .15 },
         { transform: `translate(${-dx * .4}px,${-subida * .6}px) scale(1)`, opacity: 1, offset: .5 },
         { transform: `translate(${dx}px,${-subida}px) scale(1)`, opacity: 1, offset: .85 },
         { transform: `translate(${dx * 1.1}px,${-subida * 1.08}px) scale(1.3)`, opacity: 0 }];
    const a = c.animate(kf, { duration: 1800 + Math.random() * 700, delay: delay || 0, easing: 'ease-out', fill: 'both' });
    a.onfinish = a.oncancel = () => c.remove();
  }
  const bocaXY = () => (svg.classList.contains('vista-p') ? [200 + dirN * 118 + nadoX, 254] : [200 + nadoX, 228]);
  function soltarBurbujas(n, espacio) {
    const [x, y] = bocaXY();
    for (let i = 0; i < n; i++) globito(x + (Math.random() * 14 - 7), y, 7 + Math.random() * 8, (Math.random() * 2 - 1) * 34, i * (espacio || 160));
  }

  // Nado: tween con rAF (suave, y así las burbujas salen de donde está)
  function nadarA(x1, ms, g, conBurbujas) {
    return new Promise((res) => {
      const x0 = nadoX, t0 = performance.now(); let ult = t0;
      (function paso(t) {
        if (!vivo(g)) return res();
        const k = Math.min(1, (t - t0) / ms), e = .5 - .5 * Math.cos(Math.PI * k);
        nadoX = x0 + (x1 - x0) * e;
        const y = Math.sin((t - t0) / 240) * 3;
        nado.style.transform = `translate(${nadoX.toFixed(1)}px,${y.toFixed(1)}px)`;
        if (conBurbujas && t - ult > 600) { ult = t; const [bx, by] = bocaXY(); globito(bx - dirN * 12, by, 6 + Math.random() * 6, (Math.random() * 2 - 1) * 20, 0); }
        if (k < 1) requestAnimationFrame(paso); else res();
      })(t0);
    });
  }
  async function nadar(g, corto) {
    animando = true;
    if (RM()) { // versión mínima: de perfil un ratito, sin recorrer la escena
      await voltear(true, 1, g); if (!vivo(g)) return;
      soltarBurbujas(2, 300);
      if (!await esp(2200, g)) return;
      await voltear(false, 1, g); fin(g); return;
    }
    await voltear(true, 1, g); if (!vivo(g)) return;
    svg.classList.add('nada');
    const pasos = corto
      ? [() => nadarA(110, 1700, g, true), () => voltear(true, -1, g), () => nadarA(0, 1700, g, true)]
      : [() => nadarA(135, 1800, g, true), () => voltear(true, -1, g), () => nadarA(-135, 3200, g, true), () => voltear(true, 1, g), () => nadarA(0, 1700, g, true)];
    for (const p of pasos) { await p(); if (!vivo(g)) return; }
    svg.classList.remove('nada');
    await voltear(false, 1, g); if (!vivo(g)) return;
    nado.style.transform = ''; nadoX = 0; fin(g);
  }

  const acciones = {
    async salta() { if (dormida) despertar(true); setCara('contenta'); await animar('salta', 900); setTimeout(() => { if (!dormida && cara === 'contenta') setCara('feliz'); }, 600); },
    async come() {
      if (dormida) despertar(true);
      setCara('feliz');
      svg.classList.remove('come'); void svg.getBoundingClientRect(); svg.classList.add('come');
      await sleep(800);
      masticando = true; actualizarBoca();
      await sleep(1500);
      masticando = false; actualizarBoca();
      svg.classList.remove('come');
      setCara('contenta'); setTimeout(() => { if (!dormida) setCara('feliz'); }, 1500);
    },
    duerme() { clearTimeout(timerCara); dormida = true; setCara('dormida'); actualizarBoca(); estadoEl.textContent = 'zzz… (toca a Seeu para despertarlo)'; },
    despierta() { despertar(); },
    preocupada() { caraTemporal('preocupada', 9000); },
    cuido() { caraTemporal('cuido', 12000); },

    // --- nuevas ---
    nada(g) { if (dormida) despertar(true); return nadar(g, false); },
    async gira(g) {
      if (dormida) despertar(true); animando = true; setCara('contenta');
      if (RM()) { await esp(700, g); } else {
        anim(salto, [{ transform: 'translateY(0px)' }, { transform: 'translateY(4px)', offset: .14 }, { transform: 'translateY(-38px)', offset: .5 }, { transform: 'translateY(0px)', offset: .85 }, { transform: 'translateY(0px)' }], { duration: 1000, easing: 'ease-in-out' });
        await anim(giro, [
          { transform: 'scale(1,1)' },
          { transform: 'scale(1.1,.88)', offset: .14 },          // anticipación
          { transform: 'scale(.05,1.12)', offset: .34 },
          { transform: 'scale(-1,1)', offset: .52 },
          { transform: 'scale(-.05,1.12)', offset: .7 },
          { transform: 'scale(1.08,.93)', offset: .9 },           // aterriza (follow-through)
          { transform: 'scale(1,1)' }], { duration: 1000, easing: 'ease-in-out' });
      }
      if (!vivo(g)) return;
      setTimeout(() => { if (!dormida && cara === 'contenta') setCara('feliz'); }, 600); fin(g);
    },
    async baila(g) {
      if (dormida) despertar(true); animando = true; setCara('contenta');
      if (RM()) { await esp(2500, g); } else {
        anim(cola, [{ transform: 'rotate(-14deg)' }, { transform: 'rotate(14deg)' }], { duration: 250, iterations: 12, direction: 'alternate', easing: 'ease-in-out' });
        await anim(salto, [
          { transform: 'translate(0px,0px) rotate(0deg) scale(1,1)' },
          { transform: 'translate(0px,0px) rotate(1deg) scale(1.06,.93)', offset: .07 },          // anticipación
          { transform: 'translate(-14px,-6px) rotate(-9deg) scale(.97,1.04)', offset: .3 },
          { transform: 'translate(0px,0px) rotate(0deg) scale(1.05,.95)', offset: .5 },
          { transform: 'translate(14px,-6px) rotate(9deg) scale(.97,1.04)', offset: .75 },
          { transform: 'translate(0px,0px) rotate(0deg) scale(1,1)' }], { duration: 1000, iterations: 3, easing: 'ease-in-out' });
        if (!vivo(g)) return;
        await anim(salto, [{ transform: 'rotate(3deg)' }, { transform: 'rotate(-1.5deg)', offset: .5 }, { transform: 'rotate(0deg)' }], { duration: 350, easing: 'ease-out' });
      }
      if (!vivo(g)) return;
      setCara('feliz'); fin(g);
    },
    async saluda(g) {
      if (dormida) despertar(true); animando = true; setCara('contenta');
      if (RM()) {
        await anim(aletaD, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-40deg)', offset: .2 }, { transform: 'rotate(-40deg)', offset: .8 }, { transform: 'rotate(0deg)' }], { duration: 1200 });
      } else {
        anim(salto, [{ transform: 'translateY(0px) scale(1,1)' }, { transform: 'translateY(0px) scale(1.1,.88)', offset: .22 }, { transform: 'translateY(-26px) scale(.94,1.08)', offset: .5 }, { transform: 'translateY(0px) scale(1.06,.94)', offset: .78 }, { transform: 'translateY(0px) scale(1,1)' }], { duration: 750, easing: 'ease-in-out' });
        await anim(aletaD, [
          { transform: 'rotate(0deg)' }, { transform: 'rotate(10deg)', offset: .1 },    // anticipación
          { transform: 'rotate(-72deg)', offset: .3 }, { transform: 'rotate(-40deg)', offset: .45 },
          { transform: 'rotate(-74deg)', offset: .6 }, { transform: 'rotate(-40deg)', offset: .75 },
          { transform: 'rotate(-70deg)', offset: .88 }, { transform: 'rotate(0deg)' }], { duration: 1600, easing: 'ease-in-out' });
      }
      if (!vivo(g)) return;
      setCara('feliz'); fin(g);
    },
    async feliz(g) {
      if (dormida) despertar(true); animando = true; setCara('contenta');
      if (!RM()) {
        await anim(salto, [
          { transform: 'translateY(0px) scale(1,1)' },
          { transform: 'translateY(0px) scale(1.1,.88)', offset: .18 },
          { transform: 'translateY(-34px) scale(.93,1.1)', offset: .5, easing: 'ease-in' },
          { transform: 'translateY(0px) scale(1.08,.9)', offset: .85 },
          { transform: 'translateY(0px) scale(1,1)' }], { duration: 520, iterations: 3, easing: 'ease-out' });
      } else { await esp(1500, g); }
      if (!vivo(g)) return;
      await sleep(500); if (!vivo(g)) return;
      setCara('feliz'); fin(g);
    },
    async burbujas(g) {
      if (dormida) despertar(true); animando = true; setCara('hablando');   // boquita en "o"
      if (!RM()) anim(salto, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.06,.95)', offset: .3 }, { transform: 'scale(.98,1.03)', offset: .6 }, { transform: 'scale(1,1)' }], { duration: 700, easing: 'ease-out' });
      soltarBurbujas(6, 190);
      if (!await esp(1500, g)) return;
      setCara('feliz'); fin(g);
    },
  };
  function despertar(silencioso) {
    if (!dormida) return;
    dormida = false; estadoEl.textContent = '';
    setCara('feliz'); actualizarBoca();
    if (!silencioso) caraTemporal('contenta', 1500);
  }
  function ejecutar(nombre) {
    const f = acciones[nombre];
    if (!f) return;
    accionSprite = SPRITE_ACCION[nombre] || ''; pintarSprite();
    if (accionSprite) setTimeout(() => { accionSprite = ''; pintarSprite(); }, nombre === 'baila' ? 3200 : 1700);
    tocar();
    const g = nuevaAccion();
    Promise.resolve(f(g)).catch(() => {});
  }

  // ---- Reposo (idle): cada 12-20 s sin interacción hace algo suave al azar ----
  let sigIdle = 0, ultimoIdle = '';
  const tocar = () => { sigIdle = Date.now() + 12000 + Math.random() * 8000; };
  const esDeNoche = () => { const h = new Date().getHours(); return h >= 23 || h < 6; };
  const reposo = {
    async mirar(g) {
      animando = true;
      for (const [x, y] of [[-9, 1], [9, 0], [0, -2]]) {
        ojos.style.transform = `translate(${x}px,${y}px)`; boca.style.transform = `translate(${x / 3}px,0px)`;
        if (!await esp(750, g)) return;
      }
      ojos.style.transform = ''; boca.style.transform = ''; fin(g);
    },
    async bostezar(g) {
      animando = true; setCara('bostezo');
      if (!RM()) anim(salto, [{ transform: 'scale(1,1)' }, { transform: 'scale(.97,1.05)', offset: .3 }, { transform: 'scale(.97,1.05)', offset: .7 }, { transform: 'scale(1.02,.98)', offset: .88 }, { transform: 'scale(1,1)' }], { duration: 2200, easing: 'ease-in-out' });
      if (!await esp(2300, g)) return;
      setCara('feliz'); fin(g);
    },
    async burbuja(g) {
      animando = true; setCara('hablando'); soltarBurbujas(RM() ? 1 : 1 + (Math.random() < .4 ? 1 : 0), 350);
      if (!await esp(700, g)) return;
      setCara('feliz'); await sleep(1200); fin(g);
    },
    nadar(g) { return nadar(g, true); },
    async adormilarse(g) {
      animando = true; setCara('sueno');
      if (!RM()) await anim(salto, [{ transform: 'rotate(0deg) translateY(0px)' }, { transform: 'rotate(4deg) translateY(10px)', offset: .55, easing: 'ease-in' }, { transform: 'rotate(-1deg) translateY(0px)', offset: .68 }, { transform: 'rotate(5deg) translateY(12px)', offset: .9 }, { transform: 'rotate(0deg) translateY(0px)' }], { duration: 3400, easing: 'ease-in-out' });
      else await sleep(2500);
      if (!vivo(g)) return;
      setCara('feliz'); fin(g);
    },
  };
  function elegirReposo() {
    const noche = esDeNoche();
    const pesos = noche ? { bostezar: 4, adormilarse: 4, burbuja: 1, mirar: 1 } : { mirar: 3, bostezar: 1.5, burbuja: 2, nadar: 1.5 };
    const op = Object.keys(pesos).filter((k) => k !== ultimoIdle);
    let r = Math.random() * op.reduce((a, k) => a + pesos[k], 0);
    for (const k of op) { r -= pesos[k]; if (r <= 0) return k; }
    return op[0];
  }
  function tickReposo() {
    if (Date.now() < sigIdle) return;
    const panelAbierto = !!document.querySelector('.panel:not([hidden]), .juego:not([hidden])');
    if (document.hidden || dormida || hablando > 0 || masticando || animando || ocupado || panelAbierto || ultimaPulsacion()) { sigIdle = Date.now() + 3000; return; }
    const k = elegirReposo(); ultimoIdle = k;
    sigIdle = Date.now() + 12000 + Math.random() * 8000;
    const g = nuevaAccion();
    Promise.resolve(reposo[k](g)).catch(() => {});
  }
  const ultimaPulsacion = () => document.activeElement === input && input.value.length > 0;
  setInterval(tickReposo, 1000);
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, tocar, { passive: true }));
  tocar();

  // Parpadeo periódico
  (function parpadeo() {
    setTimeout(async () => {
      if (!dormida) { svg.classList.add('parpadea'); await sleep(130); svg.classList.remove('parpadea'); if (Math.random() < .2) { await sleep(180); svg.classList.add('parpadea'); await sleep(110); svg.classList.remove('parpadea'); } }
      parpadeo();
    }, 2200 + Math.random() * 3200);
  })();

  // Ojos siguen el puntero / toque (movimiento suave por transición CSS)
  function mirar(cx, cy) {
    const r = svg.getBoundingClientRect();
    const dx = (cx - (r.left + r.width / 2)) / (window.innerWidth / 2);
    const dy = (cy - (r.top + r.height * .5)) / (window.innerHeight / 2);
    const x = Math.max(-1, Math.min(1, dx)), y = Math.max(-1, Math.min(1, dy));
    ojos.style.transform = `translate(${(x * 9).toFixed(1)}px,${(y * 6).toFixed(1)}px)`;
    boca.style.transform = `translate(${(x * 3).toFixed(1)}px,${(y * 2).toFixed(1)}px)`;
  }
  window.addEventListener('pointermove', (e) => mirar(e.clientX, e.clientY), { passive: true });
  window.addEventListener('pointerdown', (e) => mirar(e.clientX, e.clientY), { passive: true });
  svg.addEventListener('click', () => { if (dormida) despertar(); else ejecutar('feliz'); });

  // ======================= COMANDOS LOCALES =======================
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const COMANDOS = [
    { accion: 'despierta', re: /\b(despierta|despiertate|despertar|arriba|levantate)\b/, resp: '¡Buenas! Ya desperté 🌊' },
    { accion: 'duerme', re: /\b(duerme|duermete|dormir|a dormir|descansa|a la cama)\b/, resp: 'Zzz… me voy a dormir un ratito 💤' },
    { accion: 'salta', re: /\b(salta|saltar|salto|brinca|brincar|salta de nuevo)\b/, resp: '¡Hop! 🐱' },
    { accion: 'come', re: /\b(come|comer|comida|alimenta|alimentar|dame de comer|a comer)\b|dale de comer/, resp: '¡Ñam ñam! 🐟' },
    { accion: 'nada', re: /^(?!.*\b(no|ni|casi|sin|siento|hago|pasa)\b).*\b(nada|nadar|nadando|camina|caminar|pasea|pasear|anda)\b/, resp: '¡A pasear! 🐾' },
    { accion: 'baila', re: /\b(baila|bailar|bailalo|baile)\b/, resp: '¡Mira cómo me muevo! 🎶' },
    { accion: 'saluda', re: /\b(saluda|saludar|saludalo)\b/, resp: '¡Holaaa! 👋' },
    { accion: 'gira', re: /^(gira|girar|giro|da una vuelta|dar una vuelta|date una vuelta|date vuelta)$/, resp: '¡Wiii! 🌀' },
    { accion: 'feliz', re: /^(feliz|se feliz|ponte feliz|alegrate|muestrame que estas feliz)$/, resp: '¡Qué lindo momento! 😊' },
    { accion: 'burbujas', re: /\b(burbuja|burbujas|burbujitas|sopla burbujas)\b/, resp: '¡Blub blub! 🫧' },
  ];
  function comandoLocal(texto) {
    const t = norm(texto);
    if (!t || t.split(' ').length > 5) return null;
    const limpio = t.replace(/\b(por favor|porfa|ya|ahora|tiburon|tibu|gatita|gatito|michi|puedes|podrias|quiero que|que)\b/g, '').replace(/\s+/g, ' ').trim();
    if (limpio.split(' ').length > 3) return null;
    return COMANDOS.find((c) => c.re.test(limpio)) || null;
  }

  // ======================= VOZ (salida) =======================
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let silenciado = localStorage.getItem('tiburon.silencio') === '1';
  let vozEs = null;
  function elegirVoz() {
    if (!synth) return;
    const v = synth.getVoices();
    vozEs = v.find((x) => /paola/i.test(x.name)) || v.find((x) => /^es[-_]VE/i.test(x.lang)) || v.find((x) => /^es[-_]CL/i.test(x.lang)) || v.find((x) => /^es/i.test(x.lang)) || null;
  }
  if (synth) { elegirVoz(); synth.addEventListener && synth.addEventListener('voiceschanged', elegirVoz); }
  function pintarVoz() { btnVoz.textContent = silenciado ? '🔇' : '🔊'; btnVoz.setAttribute('aria-pressed', String(silenciado)); btnVoz.title = silenciado ? 'Activar voz' : 'Silenciar voz'; }
  pintarVoz();

  // Voz: si el server tiene Edge TTS (/api/tts, voz Paola) la usa; si no (p. ej. GitHub Pages), cae a la voz del navegador.
  let ttsServer = false;
  let audioActual = null;
  const ttsListo = fetch('api/tts', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null)).then((j) => { ttsServer = !!(j && j.ok); }).catch(() => { ttsServer = false; })
    .then(() => { if (!synth && !ttsServer) btnVoz.hidden = true; });
  function callar() {
    if (synth) synth.cancel();
    if (audioActual) { try { audioActual.pause(); } catch (_) {} audioActual = null; }
  }
  btnVoz.addEventListener('click', () => { silenciado = !silenciado; localStorage.setItem('tiburon.silencio', silenciado ? '1' : '0'); if (silenciado) callar(); pintarVoz(); });

  function decirNavegador(limpio, resolve) {
    if (!synth) return resolve();
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(limpio);
      u.lang = (vozEs && vozEs.lang) || 'es-CL'; if (vozEs) u.voice = vozEs;
      u.rate = 1.06; u.pitch = 1.65; // voz más infantil
      let fin = false; const listo = () => { if (!fin) { fin = true; resolve(); } };
      u.onend = listo; u.onerror = listo;
      setTimeout(listo, 30000);
      synth.speak(u);
    } catch (_) { resolve(); }
  }

  // Devuelve una promesa que resuelve al terminar de hablar (o enseguida si no hay voz)
  function decir(texto) {
    return new Promise(async (resolve) => {
      if (silenciado || !texto) return resolve();
      const limpio = texto.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}️]/gu, '').replace(/\*4141/g, 'asterisco 4 1 4 1').trim();
      if (!limpio) return resolve();
      callar();
      await ttsListo;
      if (!ttsServer) return decirNavegador(limpio, resolve);
      try {
        const r = await fetch('api/tts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: limpio }) });
        if (!r.ok) throw new Error('tts ' + r.status);
        const url = URL.createObjectURL(await r.blob());
        const au = new Audio(url); audioActual = au;
        let fin = false;
        const listo = () => { if (!fin) { fin = true; URL.revokeObjectURL(url); if (audioActual === au) audioActual = null; resolve(); } };
        au.onended = listo; au.onerror = listo; au.onpause = listo;
        setTimeout(listo, 30000);
        await au.play().catch(listo);
      } catch (_) { decirNavegador(limpio, resolve); }
    });
  }

  // ======================= CHAT =======================
  // historial: [{role:'user'|'assistant', content, local?:true}]
  let historial = [];
  const MODO_LIMPIO = new URLSearchParams(location.search).has('limpio'); // demo en vivo: sin textos precargados
  if (MODO_LIMPIO) { try { localStorage.removeItem(LS_KEY); } catch (_) {} }
  try { historial = JSON.parse(localStorage.getItem(LS_KEY) || '[]').filter((m) => m && typeof m.content === 'string'); } catch (_) { historial = []; }
  const guardar = () => { try { localStorage.setItem(LS_KEY, JSON.stringify(historial.slice(-40))); } catch (_) {} };

  function burbuja(rol, texto) {
    const d = document.createElement('div');
    d.className = 'burbuja ' + rol; d.textContent = texto;
    historialEl.appendChild(d); historialEl.scrollTop = historialEl.scrollHeight;
    return d;
  }
  function pintarHistorial() {
    historialEl.textContent = '';
    if (!historial.length && !MODO_LIMPIO) burbuja('bot', '¡Hola! Soy Seeu 🐱 Puedes contarme cómo estás o pedirme que salte, coma, camine, baile o duerma.');
    for (const m of historial) burbuja(m.role === 'user' ? 'yo' : 'bot', m.content);
  }

  // Extrae etiquetas [accion:xxx] y devuelve {acciones, texto}
  function extraerAcciones(raw) {
    const acc = []; 
    const texto = raw.replace(/\[\s*accion\s*:\s*([a-zñ]+)\s*\]/gi, (_, a) => { acc.push(a.toLowerCase()); return ''; }).replace(/^\s+/, '');
    return { acc, texto };
  }
  const ALIAS = { saltar: 'salta', comer: 'come', dormir: 'duerme', preocupado: 'preocupada', cuidar: 'cuido', nadar: 'nada', bailar: 'baila', saludar: 'saluda', girar: 'gira', burbuja: 'burbujas', alegre: 'feliz' };

  async function escribir(el, texto) {
    hablar(true);
    try {
      for (let i = 1; i <= texto.length; i++) {
        el.textContent = texto.slice(0, i);
        historialEl.scrollTop = historialEl.scrollHeight;
        await sleep(18);
      }
    } finally { hablar(false); }
  }

  async function responderLocal(cmd, textoUsuario) {
    historial.push({ role: 'user', content: textoUsuario, local: true });
    historial.push({ role: 'assistant', content: cmd.resp, local: true });
    guardar();
    burbuja('yo', textoUsuario);
    const b = burbuja('bot', '');
    ejecutar(cmd.accion);
    const voz = decir(cmd.resp);
    hablar(true); await escribir(b, cmd.resp); hablar(false); hablar(true); await voz; hablar(false);
  }

  // ======================= API: key en el navegador o server =======================
  const KEY_LS = 'seeu.apikey';
  // Keys de Anthropic (sk-ant-...) van directo; las keys temporales de la hackathon (sk-...) van por el proxy de la organización.
  const PROXY_HACKATHON = 'https://panel-production-0ee4.up.railway.app';
  const esKeyAnthropic = (k) => /^sk-ant-/.test(k);
  const destinoAPI = (k) => (esKeyAnthropic(k) ? 'https://api.anthropic.com' : PROXY_HACKATHON) + '/v1/messages';
  const modeloPara = (k) => (esKeyAnthropic(k) ? 'claude-haiku-5-5' : 'claude-sonnet-5-5'); // el proxy no tiene Haiku 5.5
  let systemPrompt = '';
  // Fuente única del prompt: public/system.md (el server también lo lee de ahí). Ruta relativa para Pages.
  const systemListo = fetch('system.md').then((r) => (r.ok ? r.text() : '')).then((t) => { systemPrompt = t; }).catch(() => {});
  // TEMPORAL (solo para la presentación del 12/12): key de la hackathon por defecto, vence el 13/12 23:59.
  // Quitar después de la demo. Si hay una key en ⚙️, se usa esa.
  const KEY_DEMO = atob('c2steWRHY1MxRVROZVpDVjVBOXJLdU9jUQ==');
  const getKey = () => { try { return (localStorage.getItem(KEY_LS) || '').trim() || KEY_DEMO; } catch (_) { return KEY_DEMO; } };

  // ======================= ALERTAS AL COLEGIO (demo) =======================
  // Se publica SOLO {tipo, categoria, nivel, origen, at}. Nunca el texto del chat.
  const HERRAMIENTA_ALERTA = {
    name: 'reportar_alerta',
    description: 'Avisa al equipo del colegio según las reglas de "Alertas al colegio". No incluyas lo que escribió el estudiante.',
    input_schema: {
      type: 'object',
      properties: {
        categoria: { type: 'string', enum: ['academico', 'psicologico', 'emocional', 'social'] },
        nivel: { type: 'string', enum: ['amarillo', 'rojo'] },
        motivo_breve: { type: 'string', description: 'Máximo 8 palabras, genérico, sin citar al estudiante.' },
      },
      required: ['categoria', 'nivel', 'motivo_breve'],
    },
  };
  const TEXTO_CONTENCION = 'Gracias por contármelo. Estoy aquí. Si quieres hablar con una persona, toca «Necesito ayuda».';
  const CATS_OK = ['academico', 'psicologico', 'emocional', 'social'];
  let canalAlertas = null;
  try { canalAlertas = new BroadcastChannel('seeu-alertas'); } catch (_) { /* sin soporte */ }
  // Una alerta por categoría y sesión: solo se vuelve a avisar si sube de amarillo a rojo (o si la pide el botón).
  const enviadasSesion = {};
  function publicarAlerta(categoria, nivel, origen) {
    if (!CATS_OK.includes(categoria)) return;
    const nv = nivel === 'rojo' ? 2 : 1;
    if (origen !== 'boton' && (enviadasSesion[categoria] || 0) >= nv) return;
    enviadasSesion[categoria] = Math.max(enviadasSesion[categoria] || 0, nv);
    const msg = { tipo: 'alerta', categoria, nivel: nivel === 'rojo' ? 'rojo' : 'amarillo', origen: origen === 'boton' ? 'boton' : 'seeu', at: Date.now() };
    try { if (canalAlertas) canalAlertas.postMessage(msg); } catch (_) {}
    try { if (window.parent && window.parent !== window) window.parent.postMessage(msg, '*'); } catch (_) {}
  }
  function procesarAlertas(lista) {
    (lista || []).forEach((a) => { if (a && a.categoria) publicarAlerta(a.categoria, a.nivel, 'seeu'); });
  }
  // Respaldo (solo memoria de la sesión): 3.ª mención de una categoría -> alerta amarilla.
  const mencionesSesion = { academico: 0, emocional: 0, social: 0 };
  const PALABRAS_CAT = {
    academico: /\b(prueba|examen|nota|notas|estudi\w*|tarea|tareas|reprob\w*|rojo en)\b/i,
    emocional: /\b(triste|tristeza|rabia|ansios\w*|ansiedad|angustia|llor\w*|agobiad\w*)\b/i,
    social: /\b(solo|sola|nadie|molest\w*|bullying|burl\w*|pelea\w*|peleé|excluy\w*)\b/i,
  };
  function respaldoAlertas(texto) {
    Object.keys(PALABRAS_CAT).forEach((c) => {
      if (!PALABRAS_CAT[c].test(texto || '')) return;
      mencionesSesion[c]++;
      if (mencionesSesion[c] === 3) publicarAlerta(c, 'amarillo', 'seeu');
    });
  }
  window.__alertas = { publicarAlerta, respaldoAlertas }; // útil para depurar en consola

  async function pedirRespuesta(mensajes, hora) {
    const key = getKey();
    if (key) {
      // MODO DEMO: llamada directa desde el navegador con la key del usuario (solo en su localStorage).
      await systemListo;
      const system = (systemPrompt || 'Eres Seeu, una mascota virtual con forma de gato, sin género (habla de ti en lenguaje neutro), cariñosa. Responde en 1-3 frases.') + `\n\n(Hora local de la persona: ${hora}.)`;
      const r = await fetch(destinoAPI(key), {
        method: 'POST',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: modeloPara(key), max_tokens: 1024, output_config: { effort: 'low' }, system, messages: mensajes, tools: [HERRAMIENTA_ALERTA], tool_choice: { type: 'auto' } }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((d.error && d.error.message) || 'error ' + r.status);
      const bloques = d.content || [];
      procesarAlertas(bloques.filter((b) => b.type === 'tool_use' && b.name === 'reportar_alerta').map((b) => b.input || {}));
      let txt = bloques.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
      const usos = bloques.filter((b) => b.type === 'tool_use');
      if (!txt && usos.length) {
        // Segunda vuelta: confirmamos la herramienta para que responda con texto a la persona.
        try {
          const r2 = await fetch(destinoAPI(key), {
            method: 'POST',
            headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' },
            body: JSON.stringify({ model: modeloPara(key), max_tokens: 1024, output_config: { effort: 'low' }, system, tools: [HERRAMIENTA_ALERTA],
              messages: mensajes.concat([{ role: 'assistant', content: bloques }, { role: 'user', content: usos.map((u) => ({ type: 'tool_result', tool_use_id: u.id, content: 'Aviso registrado. Ahora responde a la persona con calidez.' })) }]) }),
          });
          const d2 = await r2.json().catch(() => ({}));
          if (r2.ok) txt = (d2.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
        } catch (_) { /* cae al texto de contención */ }
      }
      return txt || (usos.length ? TEXTO_CONTENCION : '');
    }
    // MODO SERVER: ruta relativa (funciona bajo /HackaConce/). En Pages no existe -> 404.
    let r;
    try { r = await fetch('api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: mensajes, hora }) }); }
    catch (_) { throw new Error('SIN_KEY'); }
    if (r.status === 404 || r.status === 405 || r.status === 501) throw new Error('SIN_KEY');
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      if (r.status === 503) throw new Error('SIN_KEY');
      throw new Error(d.error || 'error ' + r.status);
    }
    procesarAlertas(d.alertas);
    return d.text || (d.alertas && d.alertas.length ? TEXTO_CONTENCION : '');
  }

  // ======================= MODO SEEU (backend de monitoreo) =======================
  // Si el front se sirve desde backend/ (mismo origen), el chat pasa por el backend:
  // análisis de riesgo en tiempo real, check-in, recursos y alertas al colegio.
  // En GitHub Pages no hay backend y se mantienen los modos demo/server de arriba.
  const ST_LS = 'seeu.student';
  const seeu = { activo: false, token: '', sesion: '', ws: null, abierto: null, burbujaBot: null, crudo: '', acciones: new Set(), fin: null };
  const backendListo = fetch('health').then((r) => (r.ok ? r.json() : null)).then((d) => !!(d && d.service === 'seeu')).catch(() => false);
  // Content-Type solo cuando hay cuerpo: Fastify rechaza JSON vacío.
  const authH = (json = true) => (json ? { Authorization: 'Bearer ' + seeu.token, 'Content-Type': 'application/json' } : { Authorization: 'Bearer ' + seeu.token });

  // Telemetría de escritura: tiempo componiendo y caracteres borrados (nunca el texto borrado).
  const comp = { inicio: 0, teclas: 0, borrados: 0 };
  input.addEventListener('beforeinput', (e) => {
    if (!comp.inicio) comp.inicio = Date.now();
    comp.teclas++;
    if (e.inputType && e.inputType.startsWith('delete')) comp.borrados += Math.max(1, (input.selectionEnd - input.selectionStart) || 1);
  });
  const tomarComposicion = () => {
    const c = comp.inicio ? { durationMs: Date.now() - comp.inicio, deletions: comp.borrados, keystrokes: comp.teclas } : undefined;
    comp.inicio = 0; comp.teclas = 0; comp.borrados = 0;
    return c;
  };

  async function asegurarEstudiante() {
    seeu.token = localStorage.getItem(ST_LS) || '';
    if (seeu.token) {
      const r = await fetch('api/students/me', { headers: authH(false) });
      if (r.ok) return (await r.json()).consent;
      seeu.token = '';
    }
    const r = await fetch('api/demo/student', { method: 'POST' });
    if (!r.ok) throw new Error('No hay cuenta de estudiante');
    seeu.token = (await r.json()).token;
    localStorage.setItem(ST_LS, seeu.token);
    return false;
  }

  function pedirConsentimiento() {
    return new Promise((resolve) => {
      abrir('panel-consentimiento');
      $('btn-aceptar-consent').onclick = async () => {
        await fetch('api/students/me/consent', { method: 'POST', headers: authH(), body: JSON.stringify({ accepted: true }) });
        $('panel-consentimiento').hidden = true; resolve(true);
      };
      $('btn-rechazar-consent').onclick = () => { $('panel-consentimiento').hidden = true; resolve(false); };
    });
  }

  function conectar() {
    if (seeu.ws && seeu.ws.readyState <= 1) return seeu.abierto;
    seeu.abierto = (async () => {
      const r = await fetch('api/sessions', { method: 'POST', headers: authH(false) });
      if (!r.ok) throw new Error('No pude abrir la sesión');
      seeu.sesion = (await r.json()).sessionId;
      const url = new URL('ws/chat', location.href);
      url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
      url.search = new URLSearchParams({ sessionId: seeu.sesion, token: seeu.token });
      const ws = new WebSocket(url);
      seeu.ws = ws;
      ws.onmessage = (ev) => { try { alRecibir(JSON.parse(ev.data)); } catch (_) {} };
      ws.onclose = () => { if (seeu.fin) seeu.fin(new Error('se cortó la conexión')); seeu.ws = null; };
      await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = () => mal(new Error('sin conexión')); });
    })();
    return seeu.abierto;
  }

  function alRecibir(m) {
    switch (m.type) {
      case 'checkin_prompt': return mostrarCheckin(m);
      case 'resources': caraTemporal('cuido', 12000); return abrir('panel-ayuda');
      case 'assistant_start':
        seeu.crudo = ''; seeu.acciones = new Set();
        estadoEl.textContent = '';
        if (!seeu.burbujaBot) seeu.burbujaBot = burbuja('bot', ''); // el bot inicia (tras un check-in de malestar)
        hablar(true);
        return;
      case 'delta': {
        seeu.crudo += m.text;
        const { acc, texto } = extraerAcciones(seeu.crudo);
        for (const a of acc) if (!seeu.acciones.has(a)) { seeu.acciones.add(a); ejecutar(ALIAS[a] || a); }
        // Oculta una etiqueta [accion:...] a medio llegar
        seeu.burbujaBot.textContent = texto.replace(/\[[^\]]*$/, '');
        historialEl.scrollTop = historialEl.scrollHeight;
        return;
      }
      case 'assistant_end': {
        hablar(false);
        const final = extraerAcciones(seeu.crudo).texto.trim() || '…';
        if (seeu.burbujaBot) seeu.burbujaBot.textContent = final;
        historial.push({ role: 'assistant', content: final }); guardar();
        seeu.burbujaBot = null;
        const voz = decir(final);
        hablar(true); voz.then(() => hablar(false));
        if (seeu.fin) seeu.fin(null);
        return;
      }
      case 'error': if (seeu.fin) seeu.fin(new Error(m.code)); return;
    }
  }

  function mostrarCheckin(m) {
    const caja = document.createElement('div');
    caja.className = 'burbuja bot checkin';
    const p = document.createElement('p'); p.textContent = m.question; caja.appendChild(p);
    const fila = document.createElement('div'); fila.className = 'checkin-opciones';
    const cerrar = () => caja.remove();
    for (const o of m.options) {
      const b = document.createElement('button');
      b.type = 'button'; b.title = o.label; b.setAttribute('aria-label', o.label);
      b.innerHTML = `<span>${o.icon}</span><small></small>`; b.querySelector('small').textContent = o.label;
      b.onclick = () => {
        cerrar();
        burbuja('yo', `${o.icon} ${o.label}`);
        if (o.mood === 'mal' || o.mood === 'crisis') caraTemporal('preocupada', 6000); else acciones.feliz();
        seeu.ws && seeu.ws.send(JSON.stringify({ type: 'checkin', mood: o.mood }));
      };
      fila.appendChild(b);
    }
    const no = document.createElement('button');
    no.type = 'button'; no.className = 'checkin-no'; no.textContent = 'Ahora no';
    no.onclick = () => { cerrar(); seeu.ws && seeu.ws.send(JSON.stringify({ type: 'checkin_dismiss' })); };
    caja.appendChild(fila); caja.appendChild(no);
    historialEl.appendChild(caja); historialEl.scrollTop = historialEl.scrollHeight;
  }

  async function enviarSeeu(texto) {
    const compose = tomarComposicion();
    await conectar();
    historial.push({ role: 'user', content: texto }); guardar();
    burbuja('yo', texto);
    seeu.burbujaBot = burbuja('bot', '…');
    estadoEl.textContent = 'pensando…';
    const listo = new Promise((ok, mal) => { seeu.fin = (e) => { seeu.fin = null; e ? mal(e) : ok(); }; });
    seeu.ws.send(JSON.stringify({ type: 'message', text: texto, compose }));
    try { await listo; }
    catch (e) {
      hablar(false); estadoEl.textContent = '';
      if (seeu.burbujaBot) { seeu.burbujaBot.className = 'burbuja sistema'; seeu.burbujaBot.textContent = 'No pude responder ahora (' + e.message + '). Si necesitas ayuda ya, usa el botón rojo.'; }
      seeu.burbujaBot = null;
    }
  }

  async function iniciarSeeu() {
    if (!(await backendListo)) return;
    try {
      let consentido = await asegurarEstudiante();
      if (!consentido) consentido = await pedirConsentimiento();
      if (!consentido) { $('aviso').textContent = 'Sin tu permiso, Seeu no puede conversar desde aquí.'; return; }
      seeu.activo = true;
      $('btn-ajustes').hidden = true; // la key vive en el servidor
      $('aviso').textContent = 'Soy una IA, no una persona. Tus mensajes se borran del servidor a las 48 h. Si estás en riesgo, el equipo de apoyo de tu colegio recibe un aviso.';
      await conectar();
    } catch (e) {
      burbuja('sistema', 'No pude conectarme con Seeu (' + e.message + ').');
    }
  }

  let ocupado = false;
  async function enviar(texto) {
    texto = texto.trim();
    if (!texto || ocupado) return;
    tocar();
    callar();
    const cmd = comandoLocal(texto);
    if (cmd) { await responderLocal(cmd, texto); return; }

    if (seeu.activo) {
      ocupado = true; $('btn-enviar').disabled = true;
      if (dormida) despertar(true);
      try { await enviarSeeu(texto); } finally { ocupado = false; $('btn-enviar').disabled = false; }
      return;
    }

    ocupado = true; $('btn-enviar').disabled = true;
    if (dormida) despertar(true);
    respaldoAlertas(texto);
    historial.push({ role: 'user', content: texto });
    guardar(); burbuja('yo', texto);
    const espera = burbuja('bot', '…');
    estadoEl.textContent = 'pensando…';
    try {
      // Solo se envía lo que la IA necesita: se omiten los intercambios locales (comandos)
      const mensajes = historial.filter((m) => !m.local).map(({ role, content }) => ({ role, content })).slice(-20);
      const d = new Date();
      const hora = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
      const texto_ia = await pedirRespuesta(mensajes, hora);
      const { acc, texto: limpio } = extraerAcciones(texto_ia || '');
      const final = limpio || '…';
      for (const a of acc) ejecutar(ALIAS[a] || a);
      historial.push({ role: 'assistant', content: final }); guardar();
      estadoEl.textContent = '';
      const voz = decir(final);
      await escribir(espera, final);
      hablar(true); await voz; hablar(false);
    } catch (e) {
      historial.pop(); guardar(); // no dejar un mensaje sin respuesta en el historial
      espera.className = 'burbuja sistema';
      espera.textContent = e.message === 'SIN_KEY'
        ? 'Para conversar, pon tu key en ⚙️'
        : 'No pude responder ahora (' + e.message + '). Si necesitas ayuda ya, usa el botón rojo.';
      estadoEl.textContent = '';
      if (e.message !== 'SIN_KEY') caraTemporal('preocupada', 4000);
    } finally { ocupado = false; $('btn-enviar').disabled = false; }
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); const t = input.value; input.value = ''; enviar(t); });
  document.querySelectorAll('[data-cmd]').forEach((b) => b.addEventListener('click', () => enviar(b.dataset.cmd)));

  // Burbujas desplegables de acciones (recuerda si quedaron abiertas)
  const DOCK_LS = 'seeu.dock';
  const zona = $('zona'), dockToggle = $('dock-toggle'), dockLista = $('dock-lista');
  const setDock = (abierto) => {
    zona.classList.toggle('abierto', abierto);
    dockLista.hidden = !abierto;
    dockToggle.setAttribute('aria-expanded', String(abierto));
    try { localStorage.setItem(DOCK_LS, abierto ? '1' : '0'); } catch (_) {}
  };
  dockToggle.addEventListener('click', () => {
    // si el chat estaba al final, que siga al final aunque las burbujas le quiten alto
    const alFinal = historialEl.scrollHeight - historialEl.scrollTop - historialEl.clientHeight < 40;
    setDock(dockLista.hidden);
    if (alFinal) historialEl.scrollTop = historialEl.scrollHeight;
  });
  setDock((() => { try { return localStorage.getItem(DOCK_LS) === '1'; } catch (_) { return false; } })());

  // ======================= VOZ (entrada) =======================
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    btnMic.hidden = false;
    let rec = null, activo = false;
    btnMic.addEventListener('click', () => {
      if (activo && rec) { rec.stop(); return; }
      try {
        callar();
        rec = new SR(); rec.lang = 'es-CL'; rec.interimResults = false; rec.maxAlternatives = 1; rec.continuous = false;
        rec.onstart = () => { activo = true; btnMic.classList.add('escuchando'); estadoEl.textContent = 'te escucho…'; };
        rec.onend = () => { activo = false; btnMic.classList.remove('escuchando'); if (estadoEl.textContent === 'te escucho…') estadoEl.textContent = ''; };
        rec.onerror = () => { activo = false; btnMic.classList.remove('escuchando'); estadoEl.textContent = ''; };
        rec.onresult = (ev) => { const t = ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript; if (t) enviar(t); };
        rec.start();
      } catch (_) { btnMic.hidden = true; }
    });
  }

  // ======================= AYUDA / ADULTO =======================
  const abrir = (id) => { $(id).hidden = false; };
  const cerrarTodo = () => { document.querySelectorAll('.panel').forEach((p) => { p.hidden = true; }); };
  $('btn-ayuda').addEventListener('click', () => { $('adulto-resultado').hidden = true; $('btn-enviar-adulto').hidden = false; abrir('panel-ayuda'); caraTemporal('cuido', 8000); });
  document.querySelectorAll('[data-cerrar]').forEach((b) => b.addEventListener('click', cerrarTodo));
  document.querySelectorAll('.panel').forEach((p) => p.addEventListener('click', (e) => { if (e.target === p) cerrarTodo(); }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarTodo(); });
  // SIMULADO: no se envía nada a ningún adulto ni al servidor. Aquí iría la integración real
  // (SMS/WhatsApp/correo) enviando SOLO el aviso, nunca el contenido del chat.
  $('btn-enviar-adulto').addEventListener('click', async () => {
    const r = $('adulto-resultado');
    if (seeu.activo) {
      const resp = await fetch('api/students/me/help-request', { method: 'POST', headers: authH(), body: JSON.stringify({ sessionId: seeu.sesion || undefined }) }).catch(() => null);
      r.textContent = resp && resp.ok ? 'Listo. Avisamos a la psicóloga de tu colegio para que te contacte. Mientras tanto, el *4141 está disponible.' : 'No pude enviar el aviso. Prueba de nuevo o usa el botón rojo.';
      if (resp && resp.ok) publicarAlerta('psicologico', 'rojo', 'boton');
      r.hidden = false; $('btn-enviar-adulto').hidden = !(resp && resp.ok);
      return;
    }
    publicarAlerta('psicologico', 'rojo', 'boton');
    r.textContent = 'Simulación: avisamos a la psicóloga de tu colegio para que te contacte. Mientras tanto, el *4141 está disponible.';
    r.hidden = false; $('btn-enviar-adulto').hidden = true;
  });

  // ======================= AJUSTES (key en el navegador) =======================
  const inKey = $('input-key'), estadoKey = $('estado-key');
  const pintarKey = () => { estadoKey.textContent = getKey() ? 'Hay una key guardada en este navegador.' : 'No hay key guardada.'; inKey.value = ''; };
  $('btn-ajustes').addEventListener('click', () => { pintarKey(); abrir('panel-ajustes'); });
  // Prueba la key con una llamada mínima antes de guardarla y dice si fue aceptada o rechazada.
  async function probarKey(k) {
    if (!/^sk-[A-Za-z0-9_-]{10,}$/.test(k)) return { ok: false, msg: 'Eso no parece una key: debe empezar con «sk-» (no pegues la URL de la guía).' };
    try {
      const r = await fetch(destinoAPI(k), {
        method: 'POST',
        headers: { 'x-api-key': k, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: modeloPara(k), max_tokens: 5, messages: [{ role: 'user', content: 'hola' }] }),
      });
      if (r.ok) return { ok: true, msg: '✅ Key aceptada (' + modeloPara(k) + (esKeyAnthropic(k) ? ', Anthropic directo' : ', proxy de la hackathon') + '). Ya puedes conversar.' };
      const d = await r.json().catch(() => ({}));
      const m = (d.error && (d.error.message || d.error)) || ('error ' + r.status);
      return { ok: false, msg: '❌ Key rechazada: ' + String(m).slice(0, 160) };
    } catch (e) { return { ok: false, msg: '❌ No pude probar la key (¿sin conexión?): ' + e.message }; }
  }
  $('btn-guardar-key').addEventListener('click', async () => {
    const k = inKey.value.trim();
    if (!k) return;
    const btn = $('btn-guardar-key'); btn.disabled = true; estadoKey.textContent = 'Probando la key…';
    const res = await probarKey(k);
    btn.disabled = false;
    if (res.ok) { try { localStorage.setItem(KEY_LS, k); } catch (_) {} inKey.value = ''; }
    estadoKey.textContent = res.msg;
  });
  $('btn-borrar-key').addEventListener('click', () => { try { localStorage.removeItem(KEY_LS); } catch (_) {} pintarKey(); });

  // ======================= INICIO =======================
  pintarHistorial();
  iniciarSeeu();
  // Parámetros de prueba: ?pose=perfil | ?pose=nada | ?demo=<accion>
  (() => {
    const q = new URLSearchParams(location.search), pose = q.get('pose'), demo = q.get('demo');
    if (pose === 'perfil' || pose === 'nada') { svg.classList.add('vista-p'); if (pose === 'nada') { svg.classList.add('nada'); nado.style.transform = 'translate(-30px,0px)'; nadoX = -30; soltarBurbujas(4, 0); } }
    if (demo && (acciones[demo] || reposo[demo])) setTimeout(() => { if (acciones[demo]) ejecutar(demo); else { const g = nuevaAccion(); reposo[demo](g); } }, 200);
  })();
  window.__tiburon = { ejecutar, comandoLocal, extraerAcciones }; // útil para depurar en consola
})();
