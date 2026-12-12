/* Seeu · Entorno del adulto (psicóloga del colegio). Simulación con datos ficticios.
 * Regla: NUNCA mostrar contenido del chat. Las alertas del backend traen `excerpt`:
 * se ignora siempre (no se lee, no se guarda, no se pinta). */
(function () {
  "use strict";

  var TEL_FICTICIO = "+56 9 0000 0000";
  var TEL_HREF = "tel:+56900000000";
  var CLAVE_RECIBIDO = "seeu.adulto.recibido.";
  var CLAVE_DEMO_HORA = "seeu.adulto.demoHora";
  var CLAVE_TOKEN = "seeu.adulto.staffToken"; // sessionStorage: se borra al cerrar la pestaña

  var NIVELES = {
    verde: { texto: "Nivel bajo" },
    amarillo: { texto: "Nivel medio" },
    rojo: { texto: "Nivel alto" }
  };
  // Niveles del backend (bajo | moderado | alto | critico) → semáforo
  function colorDeNivel(level) {
    if (level === "alto" || level === "critico") return "rojo";
    if (level === "moderado") return "amarillo";
    return "verde";
  }

  function hhmm(ms) {
    return new Date(ms).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", hour12: false });
  }
  function leer(store, k) { try { return store.getItem(k); } catch (e) { return null; } }
  function guardar(store, k, v) { try { store.setItem(k, v); } catch (e) { /* modo privado */ } }
  function borrar(store, k) { try { store.removeItem(k); } catch (e) { /* nada */ } }

  /* ---------- Pestañas ---------- */
  var tabs = [document.getElementById("tab-avisos"), document.getElementById("tab-notas")];
  function activar(tab) {
    tabs.forEach(function (t) {
      var sel = t === tab;
      t.setAttribute("aria-selected", String(sel));
      t.tabIndex = sel ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !sel;
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { activar(t); });
    t.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var otro = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      activar(otro); otro.focus();
    });
  });
  if (location.hash === "#notas") activar(tabs[1]);

  /* ---------- Avisos ---------- */
  var lista = document.getElementById("lista-avisos");
  var tpl = document.getElementById("tpl-aviso");
  var pintados = {};

  /**
   * a = { clave, color, titulo, curso?, colegio?, horaMs, apiId? }
   * Solo se aceptan estos campos: nunca texto del chat.
   */
  function pintarAviso(a, alInicio) {
    if (pintados[a.clave]) return;
    var nodo = tpl.content.firstElementChild.cloneNode(true);
    var n = NIVELES[a.color];
    nodo.classList.add("n-" + a.color);
    nodo.querySelector(".nivel-txt").textContent = n.texto;
    nodo.querySelector(".hora").textContent = "Aviso a las " + hhmm(a.horaMs);
    nodo.querySelector(".nombre").textContent = a.titulo;
    var curso = nodo.querySelector(".curso"), colegio = nodo.querySelector(".colegio");
    if (a.curso) curso.textContent = a.curso; else curso.parentNode.remove();
    if (a.colegio) colegio.textContent = a.colegio; else colegio.parentNode.remove();
    nodo.querySelector(".telefono").textContent = TEL_FICTICIO + " (ficticio)";

    var llamar = nodo.querySelector(".llamar");
    llamar.href = TEL_HREF;
    llamar.setAttribute("aria-label", "Llamar al " + TEL_FICTICIO + " (número ficticio)");

    var btn = nodo.querySelector(".confirmar");
    var estado = nodo.querySelector(".estado-aviso");
    var previo = leer(localStorage, CLAVE_RECIBIDO + a.clave);
    if (previo) marcarRecibido(btn, previo);

    btn.addEventListener("click", function () {
      if (btn.classList.contains("recibido")) return;
      var hora = hhmm(Date.now());
      if (a.apiId == null) {
        guardar(localStorage, CLAVE_RECIBIDO + a.clave, hora);
        marcarRecibido(btn, hora);
        return;
      }
      btn.disabled = true;
      estado.className = "estado-aviso";
      estado.textContent = "Enviando confirmación…";
      api("PATCH", "api/alerts/" + encodeURIComponent(a.apiId), { status: "acknowledged" })
        .then(function () {
          guardar(localStorage, CLAVE_RECIBIDO + a.clave, hora);
          estado.textContent = "";
          marcarRecibido(btn, hora);
        })
        .catch(function () {
          btn.disabled = false;
          estado.className = "estado-aviso error";
          estado.textContent = "No se pudo confirmar. Intenta de nuevo.";
        });
    });

    pintados[a.clave] = true;
    if (alInicio) lista.insertBefore(nodo, lista.firstChild); else lista.appendChild(nodo);
  }

  function marcarRecibido(btn, hora) {
    btn.classList.add("recibido");
    btn.disabled = true;
    btn.querySelector(".ms").textContent = "check_circle";
    btn.querySelector(".confirmar-txt").textContent = "Recibido a las " + hora;
  }

  // Aviso ficticio fijo (siempre presente; su hora se guarda para que no cambie al recargar)
  var demoHora = Number(leer(localStorage, CLAVE_DEMO_HORA));
  if (!demoHora) { demoHora = Date.now() - 3 * 60000; guardar(localStorage, CLAVE_DEMO_HORA, String(demoHora)); }
  pintarAviso({
    clave: "demo-1",
    color: "rojo",
    titulo: "Tomás Pérez Soto (ficticio)",
    curso: "1° Medio A",
    colegio: "Liceo Bahía Azul (ficticio), Concepción",
    horaMs: demoHora
  });

  document.getElementById("reiniciar").addEventListener("click", function () {
    Object.keys(localStorage).forEach(function (k) {
      if (k.indexOf(CLAVE_RECIBIDO) === 0 || k === CLAVE_DEMO_HORA) borrar(localStorage, k);
    });
    location.reload();
  });

  /* ---------- Backend opcional ---------- */
  var token = leer(sessionStorage, CLAVE_TOKEN);
  var conexion = document.getElementById("conexion");
  var estadoCx = document.getElementById("estado-conexion");
  var ws = null, reintento = null;

  function api(metodo, ruta, cuerpo) {
    return fetch(ruta, {
      method: metodo,
      headers: Object.assign({ Authorization: "Bearer " + token }, cuerpo ? { "Content-Type": "application/json" } : {}),
      body: cuerpo ? JSON.stringify(cuerpo) : undefined
    }).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
  }

  // Convierte una alerta del backend en aviso. Solo se usan id, level y createdAt.
  // `excerpt`, `reasons`, `score` y `tutors` se descartan a propósito.
  function avisoDesdeAlerta(al) {
    if (!al || al.id == null) return null;
    return {
      clave: "api-" + al.id,
      apiId: al.id,
      color: colorDeNivel(al.level),
      titulo: "Estudiante del aviso N° " + al.id,
      colegio: "Liceo Bahía Azul (ficticio), Concepción",
      horaMs: Number(al.createdAt != null ? al.createdAt : al.created_at) || Date.now()
    };
  }

  function conectar() {
    if (!token) return;
    clearTimeout(reintento);
    estadoCx.textContent = "Conectando…";
    api("GET", "api/alerts?status=open")
      .then(function (r) {
        var arr = Array.isArray(r) ? r : (r && (r.alerts || r.items)) || [];
        arr.slice().sort(function (x, y) { return (x.createdAt || x.created_at) - (y.createdAt || y.created_at); })
          .forEach(function (al) { var a = avisoDesdeAlerta(al); if (a) pintarAviso(a, true); });
      })
      .catch(function (e) {
        if (e.message === "401" || e.message === "403") {
          borrar(sessionStorage, CLAVE_TOKEN); token = null;
          estadoCx.textContent = "La clave no es válida.";
          throw e;
        }
      })
      .then(abrirWs, function () {});
  }

  function abrirWs() {
    if (!token) return;
    if (ws) { ws.onclose = null; ws.close(); }
    var u = new URL("ws/staff", location.href);
    u.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    u.searchParams.set("token", token);
    ws = new WebSocket(u.href);
    ws.onopen = function () { estadoCx.textContent = "Escuchando avisos en tiempo real."; conexion.open = false; };
    ws.onmessage = function (ev) {
      var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m && m.type === "alert") { var a = avisoDesdeAlerta(m.alert); if (a) pintarAviso(a, true); }
    };
    ws.onclose = function () {
      ws = null;
      if (!token) return;
      estadoCx.textContent = "Conexión perdida. Reintentando…";
      reintento = setTimeout(abrirWs, 4000);
    };
  }

  document.getElementById("form-token").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = document.getElementById("token").value.trim();
    if (!v) return;
    token = v;
    guardar(sessionStorage, CLAVE_TOKEN, v);
    document.getElementById("token").value = "";
    conectar();
  });

  // ¿Nos sirve el backend de Seeu? (en GitHub Pages esto falla y queda solo la simulación)
  fetch("health", { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j || j.service !== "seeu") return;
      conexion.hidden = false;
      if (token) conectar();
    })
    .catch(function () { /* sin backend: datos ficticios fijos */ });

  /* ---------- Notas (estudiante ficticia) ---------- */
  var NOTAS = [
    ["Lenguaje y Literatura", 5.8, 94],
    ["Matemática", 4.6, 91],
    ["Inglés", 6.2, 96],
    ["Historia, Geografía y Cs. Sociales", 5.4, 93],
    ["Biología", 3.8, 82],
    ["Química", 4.9, 88],
    ["Física", 5.1, 90],
    ["Educación Física y Salud", 6.7, 98],
    ["Artes Visuales", 6.4, 95]
  ];
  function nota(n) { return n.toLocaleString("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  // Bajo el mínimo: color + texto «bajo» (no solo color)
  function celda(txt, bajo) {
    var td = document.createElement("td");
    td.textContent = txt;
    if (bajo) {
      td.className = "bajo";
      var m = document.createElement("span");
      m.className = "marca-bajo";
      m.textContent = "bajo";
      td.prepend(m);
    }
    return td;
  }
  var cuerpo = document.getElementById("cuerpo-notas");
  var sumaN = 0, sumaA = 0;
  NOTAS.forEach(function (f) {
    sumaN += f[1]; sumaA += f[2];
    var tr = document.createElement("tr");
    var td1 = document.createElement("td"); td1.textContent = f[0];
    var td2 = celda(nota(f[1]), f[1] < 4);
    var td3 = celda(f[2] + " %", f[2] < 85);
    tr.append(td1, td2, td3);
    cuerpo.appendChild(tr);
  });
  document.getElementById("promedio").textContent = nota(Math.round((sumaN / NOTAS.length) * 10) / 10);
  document.getElementById("asistencia").textContent = Math.round(sumaA / NOTAS.length) + " %";
})();
