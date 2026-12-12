// Seeu · Alertas para el equipo del colegio (psicóloga, orientación, profesor jefe).
// SIMULACIÓN con datos ficticios. Cada alerta trae SOLO la categoría (académico,
// psicológico, emocional, social), quién, curso, hora y origen. Nunca el contenido
// de la conversación ni un puntaje de la persona.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var CAT = {
    academico:   { txt: "Académico",   ico: "school" },
    psicologico: { txt: "Psicológico", ico: "psychology" },
    emocional:   { txt: "Emocional",   ico: "favorite" },
    social:      { txt: "Social",      ico: "diversity_3" }
  };
  var ORIGEN = { boton: "Pidió ayuda desde la app", seeu: "Aviso de Seeu en la conversación" };
  var ahora = Date.now(), MIN = 60000;
  var VIVO = new URLSearchParams(location.search).has('vivo'); // demo en vivo: parte sin alertas
  var alertas = [
    { id: 1, quien: "Tomás P.", curso: "1° Medio A", cat: "psicologico", urgente: true, origen: "boton", hace: 4, tel: "+56900000001" },
    { id: 2, quien: "Valentina R.", curso: "2° Medio B", cat: "emocional", urgente: false, origen: "seeu", hace: 38, tel: "+56900000002" },
    { id: 3, quien: "Benjamín S.", curso: "1° Medio A", cat: "academico", urgente: false, origen: "seeu", hace: 95, tel: "+56900000003" },
    { id: 4, quien: "Isidora M.", curso: "8° Básico", cat: "social", urgente: false, origen: "seeu", hace: 180, tel: "+56900000004" }
  ];
  if (VIVO) alertas = [];
  var filtro = "todas";
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function ms(n) { var s = el("span", "ms", n); s.setAttribute("aria-hidden", "true"); return s; }
  function hace(min) { return min < 1 ? "hace instantes" : min < 60 ? "hace " + min + " min" : "hace " + Math.round(min / 60) + " h"; }
  function fechaHora(ts) {
    var d = new Date(ts);
    return d.toLocaleDateString("es-CL", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }) + " · " +
      d.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", hour12: false }) + " h";
  }
  function minutosDesde(ts) { return Math.max(0, Math.round((Date.now() - ts) / 60000)); }
  var nuevaId = null;
  function pintarFiltros() {
    var cont = $("filtros-alerta"); if (!cont) return; cont.textContent = "";
    [["todas", "Todas"]].concat(Object.keys(CAT).map(function (k) { return [k, CAT[k].txt]; })).forEach(function (f) {
      var b = el("button", "filtro", f[1]); b.type = "button"; b.setAttribute("aria-pressed", String(filtro === f[0]));
      b.addEventListener("click", function () { filtro = f[0]; pintarFiltros(); pintar(); });
      cont.appendChild(b);
    });
  }
  function pintar() {
    var ul = $("lista-alertas"); if (!ul) return; ul.textContent = "";
    if (!alertas.length) { var vacia = document.createElement("li"); vacia.className = "alerta-vacia"; vacia.textContent = "Sin alertas por ahora."; ul.appendChild(vacia); }
    var pend = alertas.filter(function (a) { return !a.ok; }).length;
    var badge = $("badge-alertas"); if (badge) badge.textContent = pend ? String(pend) : "";
    alertas.filter(function (a) { return filtro === "todas" || a.cat === filtro; }).forEach(function (a) {
      var li = el("li", "alerta" + (a.ok ? " confirmada" : "") + (a.id === nuevaId ? " nueva" : ""));
      var cab = el("div", "alerta-cab");
      var chip = el("span", "cat cat-" + a.cat); chip.appendChild(ms(CAT[a.cat].ico)); chip.appendChild(document.createTextNode(" " + CAT[a.cat].txt));
      cab.appendChild(chip);
      if (a.urgente) cab.appendChild(el("span", "urg", "● Prioritaria"));
      if (a.nivel) cab.appendChild(el("span", "nivel nivel-" + a.nivel, a.nivel === "rojo" ? "Rojo" : "Amarillo"));
      cab.appendChild(el("b", null, a.quien + " · " + a.curso));
      li.appendChild(cab);
      var ts = a.at || (ahora - a.hace * MIN);
      var cuando = el("small", "alerta-fecha"); cuando.appendChild(ms("schedule")); cuando.appendChild(document.createTextNode(" " + fechaHora(ts) + " (" + hace(minutosDesde(ts)) + ")"));
      li.appendChild(cuando);
      li.appendChild(el("small", null, ORIGEN[a.origen] + (a.ok ? " · Recepción confirmada" + (a.okAt ? " a las " + new Date(a.okAt).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", hour12: false }) : "") : "")));
      var acc = el("div", "alerta-acc");
      var tel = el("a", "llamar"); tel.href = "tel:" + a.tel; tel.appendChild(ms("call")); tel.appendChild(document.createTextNode("Llamar"));
      var conf = el("button", "confirmar"); conf.type = "button"; conf.appendChild(ms(a.ok ? "task_alt" : "done")); conf.appendChild(document.createTextNode(a.ok ? "Confirmada" : "Confirmar recepción"));
      conf.disabled = !!a.ok;
      conf.addEventListener("click", function () { a.ok = true; a.okAt = Date.now(); pintar(); });
      acc.appendChild(tel); acc.appendChild(conf); li.appendChild(acc);
      ul.appendChild(li);
    });
  }
  var seq = 100;
  var vistas = {};
  function recibir(m) {
    if (!m || m.tipo !== "alerta" || !CAT[m.categoria]) return;
    var clave = m.categoria + "|" + m.nivel + "|" + m.origen + "|" + m.at; // llega por BroadcastChannel y por postMessage: se cuenta una vez
    if (vistas[clave]) return; vistas[clave] = true;
    var rojo = m.nivel === "rojo";
    seq++;
    alertas.unshift({ id: seq, quien: "Estudiante demo", curso: "1° Medio A", cat: m.categoria, urgente: rojo, nivel: rojo ? "rojo" : "amarillo", origen: m.origen === "boton" ? "boton" : "seeu", hace: 0, at: m.at || Date.now(), tel: "+56900000000" });
    nuevaId = seq; filtro = "todas"; pintarFiltros(); pintar();
    setTimeout(function () { nuevaId = null; var n = document.querySelector(".alerta.nueva"); if (n) n.classList.remove("nueva"); }, 4000);
  }
  try { var bc = new BroadcastChannel("seeu-alertas"); bc.onmessage = function (e) { recibir(e.data); }; } catch (_) {}
  window.addEventListener("message", function (e) { recibir(e.data); });
  pintarFiltros(); pintar();
  setInterval(function () { if (alertas.length) pintar(); }, 30000);
})();
