# Requerimientos de interfaz — Issue #1

Fuente: [Issue #1](https://github.com/niguerrac/seeu/issues/1) (y su comentario de cambio de alcance), `docs/arquitectura.md` §6, §7 y §9, y `docs/plan.md`.
**Congelamiento de código: 14:45.** Todo en `public/`, HTML/CSS/JS sin build, pensado primero para móvil.

> Las reglas de puntos y energía quedaron documentadas en [`docs/diseno-juego.md`](diseno-juego.md), según lo implementado (antes eran supuestos de `arquitectura.md` §6.2).

## Estado de avance (actualizado 14:55) — **todo cerrado**

| Bloque | Estado | Commit |
|---|---|---|
| Reglas comunes | ✅ Cumplidas en lo construido | — |
| A1 HUD | ✅ Hecho | `e71d622` |
| A2 Panel «Jugar» (Alimentar, Seeu dice, Adivinanzas, Salir) | ✅ Hecho | `e71d622` |
| A3 Bandeja de comida | ✅ Hecho | `e71d622` |
| A4 Integración | ✅ Probado en 375 px y escritorio | `e71d622` |
| B1 Aviso del adulto (simulado) | ✅ Hecho | `cfc35b1`, `c102187` |
| B1 Conexión a alertas reales del backend | ✅ Probada de punta a punta (carga inicial, aviso en tiempo real por `/ws/staff`, «Confirmar recepción» → `PATCH` `acknowledged`, clave inválida rechazada, sin `excerpt`) | `cfc35b1` |
| B2 Notas para padres y docentes | ✅ Hecho (pestaña en `adulto.html#notas`) | `cfc35b1` |
| Rediseño «collage», alumno: tarjeta crema, Nunito, pestañas Escucha · Hábitat · Juegos, escena enmarcada con leyenda («Habitación de Michi») | ✅ Hecho | `0c3d077` |
| Rediseño «collage», adulto (formal y minimalista): fondo crema, chips, íconos Material, sin emojis, tabla de notas con marca «BAJO» | ✅ Hecho | (ver log) |
| Alumno minimalista: sin marco exterior, casi sin bordes, juego en caja flotante sobre las pestañas | ✅ Hecho | (ver log) |
| A5 Caja «Mis notas» del alumno (pestaña inferior, notas y asistencia ficticias, «Por reforzar» con texto) | ✅ Hecho | (ver log) |
| Adulto alineado al alumno: sin bordes, superficies tonales, pestaña activa terracota | ✅ Hecho | (ver log) |
| B3 Seguimiento del colegio (`colegio.html`): resumen (KPIs, ánimo semanal, uso diario, por curso) y estudiantes (filtro, búsqueda, historial 7 días, señales, marcar aviso atendido); ficticio o backend real | ✅ Hecho y probado con backend local | (ver log) |

---

## Reglas para todas las pantallas

- [x] **«Necesito ayuda» siempre visible y por encima de todo** (z-index), también sobre los paneles nuevos. Solo el panel de ayuda puede quedar encima de él.
- [x] **Solo datos ficticios.** Nada de nombres, cursos o teléfonos reales.
- [x] **Nunca se muestra el contenido del chat** al adulto, ni siquiera un extracto. Ojo: las alertas del backend traen un campo `excerpt` que la pantalla del adulto debe ignorar.
- [x] **Pedir ayuda nunca suma ni resta puntos.**
- [x] Las caras `preocupada` y `cuido` de la mascota son **solo para seguridad**, nunca para «perdiste».
- [x] Botones de al menos **44 px** de alto, para el dedo.
- [x] Paleta (de la primera versión de la mascota): `#8ED1F0`, blanco `#FFFFFF`, azul oscuro `#1F2A44`, rojo `#C0392B` y amarillo `#F5C542` (ayuda).
- [x] **Estilo: se adopta la propuesta «collage»** (`gato_collage_vistas_de_pesta_as.html`): terracota, crema, Nunito, bordes oscuros gruesos y pestañas abajo; el adulto en versión formal y minimalista. Antes: El Issue pide un diseño plano, sin sombras y con bordes gruesos. La interfaz actual de `main` usa burbujas sin borde con sombra suave, a pedido de Marco. Las pantallas nuevas siguen el estilo actual de `main` mientras el equipo no decida otra cosa.
- [x] Respetar `prefers-reduced-motion`.

---

## Entorno del alumno (`public/index.html`, `style.css`, `app.js`)

La cuenta del alumno **solo ve la mascota**: no ve notas ni asistencia.

### A1. HUD sobre la mascota
- [x] Muestra puntos, nivel y energía (5 pilas 🔋). Discreto: nada de rankings, rachas ni contadores llamativos.
- [x] El estado vive en `localStorage` (sin backend).
- [x] Supuesto de reglas, según `arquitectura.md` §6.2:
  - Jugar un minijuego: +5 puntos.
  - Cuidar (alimentar): +5 puntos.
  - Conversar: +10 puntos, como máximo una vez por sesión.
  - Cada 100 puntos sube un nivel.
- [x] Energía: cada minijuego gasta 1 pila y alimentar recupera 1. Con 0 pilas, Seeu invita a alimentarlo, sin castigo.

### A2. Panel «Jugar»
- [x] Un botón «Jugar» abre un panel con 3 tarjetas: **Alimentar**, **Seeu dice** y **Adivinanzas**.
- [x] Un botón **Salir** siempre visible mientras se juega.
- [x] **Seeu dice:** secuencia de acciones de la mascota (salta, nada, baila…) que el alumno repite.
- [x] **Adivinanzas:** acertijos cortos con 3 opciones grandes. Si falla, recibe una respuesta amable y otra oportunidad, nunca la cara `preocupada`.

### A3. Bandeja de comida (Alimentar)
- [x] Pez o alga que se **toca o se arrastra** hasta la boca de Seeu.
- [x] Llama a `window.__tiburon.ejecutar('come')`, suma puntos y recupera energía.

### A4. Integración con lo que ya existe
- [x] No romper el chat, el check-in, el consentimiento, las burbujas de acciones (🦈) ni el botón 🔊.
- [x] Probar en 375 px de ancho y en escritorio.

---

## Entorno del adulto (archivos nuevos)

Los adultos usan una vista **sin mascota ni juego**. La destinataria del aviso es la **psicóloga del colegio**.

### B1. Pantalla de aviso — `public/adulto.html`
- [x] Rótulo visible **«Simulación»**.
- [x] Etiqueta de nivel 🟢 / 🟡 / 🔴.
- [x] Nombre y curso **ficticios**, colegio, teléfono de contacto ficticio y la hora del aviso.
- [x] Botones **Llamar** (`tel:` a un número ficticio) y **Confirmar recepción**. Al confirmar, el aviso cambia a estado «Recibido» con la hora.
- [x] Texto visible: «No se comparte lo que hablamos».
- [x] **Nunca muestra el chat.**
- [x] (probado con backend local y clave de prueba) Opcional: si se sirve desde el backend, escuchar `/ws/staff` y `PATCH /api/alerts/:id` (ver `backend/docs/API.md`), mostrando solo nivel y hora y nunca `excerpt`. Si no hay backend, usa datos ficticios fijos.

### B2. Vista de notas para padres y docentes — opcional, si da el tiempo
- [x] Lista de asignaturas con nota y asistencia de un estudiante ficticio. Sin mascota.
- [x] Puede ser una pestaña dentro de `adulto.html` o un archivo `public/notas.html`.

---


### B3. Seguimiento del colegio (`public/colegio.html`)
- [x] Mismo diseño: crema, Nunito, superficies tonales sin bordes, terracota como acento (reutiliza `adulto.css`).
- [x] **Resumen:** estudiantes que usan Seeu, avisos sin atender, a acompañar, check-ins; ánimo de la semana (barra + número y % por categoría); uso diario 7 días; tabla por curso.
- [x] **Estudiantes:** filtros (Todos / A acompañar / Estables), búsqueda, nivel con chip, mini historial de 7 días (altura + color), señales en lenguaje simple, «Marcar aviso como atendido».
- [x] **Nunca muestra lo que escriben los estudiantes:** se descarta `excerpt`; solo niveles, check-ins, sesiones y códigos de señal traducidos.
- [x] Datos ficticios por defecto; con clave staff usa `/api/dashboard`, `/api/students/:id/risk`, `/api/alerts` y `PATCH /api/alerts/:id` (probado con backend local).

## Quitado del alcance
- ~~Panel «Avisar a mi adulto»~~. Ahora solo existe «Necesito ayuda», que dentro de su panel incluye «Avisar a la psicóloga de mi colegio» (simulado), el \*4141 y Fono Infancia. Ya está en `main` (`ef1cb28`).

### A5. Caja «Mis notas»
- [x] Botón «Mis notas» en las pestañas inferiores que abre una caja flotante.
- [x] Muestra promedio, asistencia y la lista de asignaturas (datos **ficticios**, mismos que ve el adulto: `public/notas-datos.js`).
- [x] Ramos bajo 4,0 o con asistencia bajo 85 % se marcan con color **y** el texto «Por reforzar», con un mensaje amable, sin castigo.
- [x] «Necesito ayuda» queda encima de la caja; Escape o «Salir» la cierran.

