// Seeu · Seguimiento del colegio. Panel para el equipo de convivencia/orientación.
// Por defecto usa datos FICTICIOS. Con la clave staff y el backend, usa /api/dashboard,
// /api/students/:id/risk y /api/alerts. Nunca muestra lo que escriben los estudiantes:
// se descartan `excerpt` y cualquier texto; solo niveles, check-ins, sesiones y señales.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var CLAVE_TOKEN = "seeu.adulto.staffToken"; // la misma que usa adulto.html (sessionStorage)
  var DIA = 86400000;

  var NIVEL = {
    bajo:     { txt: "Estable",  cls: "n-verde",    peso: 0 },
    moderado: { txt: "Atención", cls: "n-amarillo", peso: 1 },
    alto:     { txt: "Alto",     cls: "n-rojo",     peso: 2 },
    critico:  { txt: "Crítico",  cls: "n-rojo",     peso: 3 }
  };
  var ANIMO = [
    ["bien", "Bien", "a-bien"], ["regular", "Más o menos", "a-regular"],
    ["mal", "Mal", "a-mal"], ["crisis", "Muy mal", "a-crisis"]
  ];
  // Señales en lenguaje simple (códigos de `reasons` del backend)
  var SENAL = {
    student_request: "Pidió ayuda desde la app",
    keyword_trigger: "Usó palabras de alerta",
    night_session: "Conversa de madrugada",
    message_burst: "Muchos mensajes seguidos",
    long_session: "Sesiones muy largas",
    retry_after_short_reply: "Insiste tras respuestas cortas",
    long_compose: "Tarda mucho en escribir",
    heavy_deletion: "Borra mucho antes de enviar",
    length_spike: "Mensajes más largos de lo usual",
    frequent_opens: "Abre la app muchas veces al día"
  };
  function senal(r) {
    if (SENAL[r]) return SENAL[r];
    if (r.indexOf("checkin:") === 0) return "Check-in: " + (r.split(":")[1] === "crisis" ? "muy mal" : r.split(":")[1]);
    if (r.indexOf("text:") === 0) return "Tema sensible en la conversación";
    return null;
  }
  function hace(ms) {
    var m = Math.round((Date.now() - ms) / 60000);
    if (m < 60) return "hace " + Math.max(1, m) + " min";
    var h = Math.round(m / 60);
    if (h < 24) return "hace " + h + " h";
    var d = Math.round(h / 24);
    return d === 1 ? "ayer" : "hace " + d + " días";
  }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function ms(nombre) { var s = el("span", "ms", nombre); s.setAttribute("aria-hidden", "true"); return s; }

  /* ---------------- Pestañas (mismo patrón que adulto.js) ---------------- */
  var tabs = [$("tab-alertas"), $("tab-resumen"), $("tab-estudiantes")];
  function activar(t) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1;
      $(x.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { activar(t); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        var n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        activar(n); n.focus(); e.preventDefault();
      }
    });
  });
  if (location.hash === "#estudiantes") activar(tabs[1]);

  /* ---------------- Datos ficticios ---------------- */
  var ahora = Date.now();
  function dias(niveles) { return niveles.map(function (n, i) { return { level: n, at: ahora - (6 - i) * DIA }; }); }
  function ficticios() {
    // [alias, curso, historial 7 días, check-ins, sesiones, señales, alertas abiertas, última actividad (h)]
    var B = "bajo", M = "moderado", A = "alto", C = "critico";
    var base = [
      ["Tomás P.", "1° Medio A", [M, M, A, A, A, C, A], ["mal", "mal", "crisis"], 9, ["student_request", "night_session", "checkin:crisis"], 1, 1],
      ["Valentina R.", "2° Medio B", [B, M, M, A, M, A, A], ["regular", "mal"], 6, ["heavy_deletion", "long_compose"], 1, 3],
      ["Benjamín S.", "1° Medio A", [B, B, M, M, M, M, M], ["regular", "regular"], 4, ["frequent_opens"], 0, 5],
      ["Isidora M.", "8° Básico", [B, B, B, M, M, B, M], ["regular", "bien"], 3, ["long_session"], 0, 26],
      ["Martina R.", "2° Medio B", [B, B, B, B, M, B, B], ["bien", "regular", "bien"], 5, [], 0, 2],
      ["Agustín F.", "8° Básico", [B, B, B, B, B, B, B], ["bien", "bien"], 2, [], 0, 30],
      ["Florencia V.", "1° Medio A", [B, B, B, B, B, B, B], ["bien"], 2, [], 0, 50],
      ["Joaquín L.", "2° Medio B", [B, B, B, B, B, B, B], ["bien", "bien", "regular"], 4, [], 0, 8],
      ["Antonia C.", "8° Básico", [B, M, B, B, B, B, B], ["regular", "bien"], 3, [], 0, 20],
      ["Lucas H.", "1° Medio A", [B, B, B, B, B, B, B], ["bien"], 1, [], 0, 72],
      ["Emilia G.", "2° Medio B", [B, B, B, B, B, B, B], ["bien", "bien"], 3, [], 0, 12],
      ["Maximiliano T.", "8° Básico", [B, B, B, B, B, B, B], [], 1, [], 0, 96]
    ];
    var asistencia = { "8° Básico": 93, "1° Medio A": 88, "2° Medio B": 91 };
    // Demo en vivo (?vivo=1): pocos estudiantes, todos estables y sin alertas; las alertas llegan desde el chat.
    if (new URLSearchParams(location.search).has("vivo")) {
      base = base.slice(0, 5).map(function (f) {
        return [f[0], f[1], [B, B, B, B, B, B, B], f[3].map(function () { return "bien"; }), f[4], [], 0, f[7]];
      });
    }
    var estudiantes = base.map(function (f, i) {
      var hist = dias(f[2]);
      return {
        id: "f" + i, alias: f[0], curso: f[1], level: f[2][6], openAlerts: f[6],
        updatedAt: ahora - f[7] * 3600000, history: hist,
        checkins: f[3].map(function (m, j) { return { mood: m, at: ahora - (f[3].length - j) * 1.7 * DIA }; }),
        sessions: f[4], reasons: f[5]
      };
    });
    // uso diario (estudiantes distintos que abrieron Seeu)
    var uso = [5, 7, 6, 8, 9, 4, 7];
    return { estudiantes: estudiantes, uso: uso, asistencia: asistencia };
  }

  var datos = ficticios();
  var real = false;

  /* ---------------- Resumen ---------------- */
  function acompanar(s) { return (NIVEL[s.level] || NIVEL.bajo).peso >= 2 || s.openAlerts > 0; }
  function kpi(icono, valor, etiqueta, destacar) {
    var d = el("div", "kpi" + (destacar ? " kpi-alerta" : ""));
    d.append(ms(icono), el("b", null, valor), el("small", null, etiqueta));
    return d;
  }
  function pintarResumen() {
    var E = datos.estudiantes;
    var abiertas = E.reduce(function (a, s) { return a + (s.openAlerts || 0); }, 0);
    var aComp = E.filter(acompanar).length;
    var checks = [];
    E.forEach(function (s) { checks = checks.concat(s.checkins || []); });
    var semana = checks.filter(function (c) { return c.at >= ahora - 7 * DIA; });

    var k = $("kpis"); k.textContent = "";
    k.append(
      kpi("groups", String(E.length), "Estudiantes usan Seeu"),
      kpi("notifications_active", String(abiertas), abiertas === 1 ? "Aviso sin atender" : "Avisos sin atender", abiertas > 0),
      kpi("favorite", String(aComp), "A acompañar"),
      kpi("mood", String(semana.length), "Check-ins esta semana")
    );

    // ánimo: barra apilada + leyenda con número y porcentaje (no solo color)
    var tot = semana.length || 1, barra = $("animo-barra"), ley = $("animo-leyenda");
    barra.textContent = ""; ley.textContent = "";
    var desc = [];
    ANIMO.forEach(function (a) {
      var n = semana.filter(function (c) { return c.mood === a[0]; }).length;
      var pct = Math.round((n / tot) * 100);
      if (n) { var seg = el("span", a[2]); seg.style.flexGrow = n; barra.appendChild(seg); }
      var li = el("li"); li.append(el("i", a[2]), el("span", null, a[1]), el("b", null, n + " · " + pct + " %"));
      ley.appendChild(li); desc.push(a[1] + " " + n);
    });
    barra.setAttribute("aria-label", "Ánimo de la semana: " + desc.join(", "));
    $("total-checkins").textContent = semana.length + " check-ins";

    // uso por día: barras con número visible
    var cont = $("dias"); cont.textContent = "";
    var max = Math.max.apply(null, datos.uso.concat([1]));
    var nombres = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
    datos.uso.forEach(function (n, i) {
      var d = new Date(ahora - (6 - i) * DIA);
      var col = el("div", "dia" + (i === 6 ? " hoy" : ""));
      var barraD = el("span", "dia-barra"); barraD.style.height = Math.max(6, (n / max) * 100) + "%";
      col.append(el("b", null, String(n)), el("span", "dia-pista"), el("small", null, i === 6 ? "hoy" : nombres[d.getDay()]));
      col.querySelector(".dia-pista").appendChild(barraD);
      cont.appendChild(col);
    });
    cont.setAttribute("aria-label", "Estudiantes que usaron Seeu cada día: " + datos.uso.join(", "));

    // por curso
    var cuerpo = $("cuerpo-cursos"); cuerpo.textContent = "";
    var cursos = {};
    E.forEach(function (s) { var c = s.curso || "Sin curso"; (cursos[c] = cursos[c] || []).push(s); });
    Object.keys(cursos).sort().forEach(function (c) {
      var tr = el("tr");
      var nA = cursos[c].filter(acompanar).length;
      var td = el("td", "num" + (nA ? " bajo" : ""), String(nA));
      var asis = datos.asistencia && datos.asistencia[c];
      tr.append(el("td", null, c), el("td", "num", String(cursos[c].length)), td,
        el("td", "num", asis ? asis + " %" : "—"));
      cuerpo.appendChild(tr);
    });
  }

  /* ---------------- Estudiantes ---------------- */
  var filtro = "todos";
  document.querySelectorAll(".filtro").forEach(function (b) {
    b.addEventListener("click", function () {
      filtro = b.dataset.nivel;
      document.querySelectorAll(".filtro").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      pintarLista();
    });
  });
  $("buscar").addEventListener("input", pintarLista);

  function puntos(hist) {
    var d = el("div", "puntos");
    d.setAttribute("role", "img");
    var etiquetas = [];
    (hist || []).slice(-7).forEach(function (h) {
      var n = NIVEL[h.level] || NIVEL.bajo;
      var p = el("i", n.cls + " p" + n.peso); p.title = n.txt; d.appendChild(p); etiquetas.push(n.txt);
    });
    d.setAttribute("aria-label", "Últimos días: " + (etiquetas.join(", ") || "sin datos"));
    return d;
  }

  function detalle(s, cont) {
    cont.textContent = "";
    var g = el("div", "det-grid");
    var moods = (s.checkins || []).map(function (c) {
      var a = ANIMO.filter(function (x) { return x[0] === c.mood; })[0];
      return a ? a[1] : c.mood;
    });
    var bloque = function (t, v) { var b = el("div", "det"); b.append(el("small", null, t), el("b", null, v)); return b; };
    g.append(
      bloque("Sesiones (7 días)", String(s.sessions != null ? s.sessions : "—")),
      bloque("Último check-in", moods.length ? moods[moods.length - 1] : "Sin check-in"),
      bloque("Última actividad", s.updatedAt ? hace(s.updatedAt) : "—")
    );
    cont.appendChild(g);

    var sen = (s.reasons || []).map(senal).filter(Boolean);
    var h = el("p", "det-tit", "Señales observadas"); cont.appendChild(h);
    if (sen.length) {
      var ul = el("ul", "senales");
      sen.forEach(function (t) { ul.appendChild(el("li", null, t)); });
      cont.appendChild(ul);
    } else cont.appendChild(el("p", "det-nada", "Sin señales de riesgo esta semana."));

    var acc = el("div", "acciones");
    if (s.openAlerts > 0) {
      var btn = el("button", "btn llamar"); btn.type = "button";
      btn.append(ms("task_alt"), el("span", null, "Marcar aviso como atendido"));
      btn.addEventListener("click", function () {
        btn.disabled = true;
        atender(s).then(function () {
          s.openAlerts = 0; pintarResumen(); pintarLista(s.id);
        }, function () { btn.disabled = false; btn.lastChild.textContent = "No se pudo. Reintentar"; });
      });
      acc.appendChild(btn);
    }
    var nota = el("p", "det-priv"); nota.append(ms("lock"), el("span", null, "No se muestra el contenido de las conversaciones."));
    cont.append(acc, nota);
  }

  function pintarLista(abrirId) {
    var q = ($("buscar").value || "").trim().toLowerCase();
    var lista = $("lista-estudiantes"); lista.textContent = "";
    var E = datos.estudiantes.slice().sort(function (a, b) {
      return (b.openAlerts - a.openAlerts) || ((NIVEL[b.level] || NIVEL.bajo).peso - (NIVEL[a.level] || NIVEL.bajo).peso) || (b.updatedAt - a.updatedAt);
    }).filter(function (s) {
      if (filtro === "acompañar" && !acompanar(s)) return false;
      if (filtro === "estables" && acompanar(s)) return false;
      return !q || (s.alias + " " + (s.curso || "")).toLowerCase().indexOf(q) >= 0;
    });
    $("vacio").hidden = E.length > 0;
    E.forEach(function (s) {
      var n = NIVEL[s.level] || NIVEL.bajo;
      var li = el("li", "est " + n.cls);
      var cab = el("button", "est-cab"); cab.type = "button"; cab.setAttribute("aria-expanded", "false");
      var id = "det-" + s.id; cab.setAttribute("aria-controls", id);
      var nom = el("span", "est-nom"); nom.append(el("b", null, s.alias), el("small", null, (s.curso || "Sin curso") + (s.updatedAt ? " · " + hace(s.updatedAt) : "")));
      var chip = el("span", "nivel"); chip.append(el("span", "punto"), el("span", null, n.txt));
      var der = el("span", "est-der");
      if (s.openAlerts > 0) { var av = el("span", "aviso-chip"); av.append(ms("notifications_active"), el("span", null, s.openAlerts === 1 ? "Aviso" : s.openAlerts + " avisos")); der.appendChild(av); }
      der.append(chip, ms("expand_more"));
      cab.append(nom, puntos(s.history), der);
      var det = el("div", "est-det"); det.id = id; det.hidden = true;
      cab.addEventListener("click", function () {
        var abrir = det.hidden;
        det.hidden = !abrir; cab.setAttribute("aria-expanded", abrir);
        if (abrir) cargarDetalle(s).then(function () { detalle(s, det); });
      });
      li.append(cab, det);
      lista.appendChild(li);
      if (abrirId === s.id) cab.click();
    });
  }

  /* ---------------- Backend opcional ---------------- */
  var token = null;
  try { token = sessionStorage.getItem(CLAVE_TOKEN); } catch (e) { /* modo privado */ }
  function api(metodo, ruta, cuerpo) {
    return fetch(ruta, {
      method: metodo,
      headers: Object.assign({ Authorization: "Bearer " + token }, cuerpo ? { "Content-Type": "application/json" } : {}),
      body: cuerpo ? JSON.stringify(cuerpo) : undefined
    }).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
  }
  function cargarDetalle(s) {
    if (!real || s.cargado) return Promise.resolve();
    return Promise.all([
      api("GET", "api/students/" + encodeURIComponent(s.id) + "/risk?days=7"),
      api("GET", "api/alerts?status=open")
    ]).then(function (r) {
      s.history = (r[0].history || []).map(function (h) { return { level: h.level, at: h.at }; });
      s.checkins = (r[0].checkins || []).map(function (c) { return { mood: c.mood, at: c.at }; });
      s.sessions = (r[0].sessions || []).length;
      var rs = [];
      r[1].filter(function (a) { return a.student_id === s.id; }).forEach(function (a) { rs = rs.concat(a.reasons || []); });
      s.reasons = rs.filter(function (x, i) { return rs.indexOf(x) === i; }); // sin excerpt: solo códigos
      s.cargado = true;
    }).catch(function () { /* deja lo que haya */ });
  }
  function atender(s) {
    if (!real) return Promise.resolve();
    return api("GET", "api/alerts?status=open").then(function (arr) {
      return Promise.all(arr.filter(function (a) { return a.student_id === s.id; })
        .map(function (a) { return api("PATCH", "api/alerts/" + a.id, { status: "acknowledged", handledBy: "Equipo de convivencia" }); }));
    });
  }
  function cargarReal() {
    var est = $("estado-conexion");
    est.textContent = "Cargando…";
    return api("GET", "api/dashboard").then(function (rows) {
      real = true;
      datos = {
        estudiantes: rows.map(function (r) {
          return { id: r.id, alias: r.alias, curso: null, level: r.level || "bajo", openAlerts: r.openAlerts || 0,
                   updatedAt: r.updatedAt || null, history: r.level ? [{ level: r.level, at: r.updatedAt }] : [], checkins: [], sessions: null, reasons: [] };
        }),
        uso: [0, 0, 0, 0, 0, 0, 0], asistencia: null
      };
      // check-ins y uso diario reales (pocos estudiantes en la demo)
      return Promise.all(datos.estudiantes.slice(0, 40).map(function (s) { return cargarDetalle(s); }));
    }).then(function () {
      var uso = [0, 0, 0, 0, 0, 0, 0];
      datos.estudiantes.forEach(function (s) {
        (s.history || []).concat(s.checkins || []).forEach(function (x) {
          var i = 6 - Math.floor((ahora - x.at) / DIA); if (i >= 0 && i < 7) uso[i]++;
        });
      });
      datos.uso = uso;
      document.querySelectorAll(".rotulo-sim").forEach(function (r) { r.lastChild.textContent = "Datos reales"; });
      $("sub-colegio").textContent = "Equipo de convivencia";
      $("nota-datos").lastChild.textContent = "Datos del backend del colegio. Se muestran solo niveles, check-ins y avisos.";
      est.textContent = "Mostrando " + datos.estudiantes.length + " estudiantes del backend.";
      $("conexion").open = false;
      pintarResumen(); pintarLista();
    }).catch(function (e) {
      if (String(e.message) === "401" || String(e.message) === "403") {
        try { sessionStorage.removeItem(CLAVE_TOKEN); } catch (x) { /* nada */ }
        token = null; est.textContent = "La clave no es válida.";
      } else est.textContent = "No se pudo cargar el seguimiento.";
    });
  }
  $("form-token").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = $("token").value.trim(); if (!v) return;
    token = v; $("token").value = "";
    try { sessionStorage.setItem(CLAVE_TOKEN, v); } catch (x) { /* nada */ }
    cargarReal();
  });
  fetch("health").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || j.service !== "seeu") return;
    $("conexion").hidden = false;
    if (token) cargarReal();
  }).catch(function () { /* sin backend: datos ficticios */ });

  pintarResumen();
  pintarLista();
})();
