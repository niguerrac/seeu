# Requerimientos de interfaz — Issue #1

Fuente: [Issue #1](https://github.com/niguerrac/seeu/issues/1) (y su comentario de cambio de alcance), `docs/arquitectura.md` §6, §7 y §9, y `docs/plan.md`.
**Congelamiento de código: 14:45.** Todo en `public/`, HTML/CSS/JS sin build, pensado primero para móvil.

> `docs/diseno-juego.md`, que cita el Issue, **no existe en el repo**. Las reglas de puntos y energía de abajo son supuestos tomados de `arquitectura.md` §6.2, hasta que el equipo lo suba.

---

## Reglas para todas las pantallas

- [ ] **«Necesito ayuda» siempre visible y por encima de todo** (z-index), también sobre los paneles nuevos. Solo el panel de ayuda puede quedar encima de él.
- [ ] **Solo datos ficticios.** Nada de nombres, cursos o teléfonos reales.
- [ ] **Nunca se muestra el contenido del chat** al adulto, ni siquiera un extracto. Ojo: las alertas del backend traen un campo `excerpt` que la pantalla del adulto debe ignorar.
- [ ] **Pedir ayuda nunca suma ni resta puntos.**
- [ ] Las caras `preocupada` y `cuido` de la mascota son **solo para seguridad**, nunca para «perdiste».
- [ ] Botones de al menos **44 px** de alto, para el dedo.
- [ ] Paleta: celeste `#8ED1F0`, blanco `#FFFFFF`, azul oscuro `#1F2A44`, rojo `#C0392B` y amarillo `#F5C542` (ayuda).
- [ ] **Estilo: decisión pendiente.** El Issue pide un diseño plano, sin sombras y con bordes gruesos. La interfaz actual de `main` usa burbujas sin borde con sombra suave, a pedido de Marco. Las pantallas nuevas siguen el estilo actual de `main` mientras el equipo no decida otra cosa.
- [ ] Respetar `prefers-reduced-motion`.

---

## Entorno del alumno (`public/index.html`, `style.css`, `app.js`)

La cuenta del alumno **solo ve la mascota**: no ve notas ni asistencia.

### A1. HUD sobre la mascota
- [ ] Muestra puntos, nivel y energía (5 pilas 🔋). Discreto: nada de rankings, rachas ni contadores llamativos.
- [ ] El estado vive en `localStorage` (sin backend).
- [ ] Supuesto de reglas, según `arquitectura.md` §6.2:
  - Jugar un minijuego: +5 puntos.
  - Cuidar (alimentar): +5 puntos.
  - Conversar: +10 puntos, como máximo una vez por sesión.
  - Cada 100 puntos sube un nivel.
- [ ] Energía: cada minijuego gasta 1 pila y alimentar recupera 1. Con 0 pilas, Seeu invita a alimentarlo, sin castigo.

### A2. Panel «Jugar»
- [ ] Un botón «Jugar» abre un panel con 3 tarjetas: **Alimentar**, **Seeu dice** y **Adivinanzas**.
- [ ] Un botón **Salir** siempre visible mientras se juega.
- [ ] **Seeu dice:** secuencia de acciones de la mascota (salta, nada, baila…) que el alumno repite.
- [ ] **Adivinanzas:** acertijos cortos con 3 opciones grandes. Si falla, recibe una respuesta amable y otra oportunidad, nunca la cara `preocupada`.

### A3. Bandeja de comida (Alimentar)
- [ ] Pez o alga que se **toca o se arrastra** hasta la boca de Seeu.
- [ ] Llama a `window.__tiburon.ejecutar('come')`, suma puntos y recupera energía.

### A4. Integración con lo que ya existe
- [ ] No romper el chat, el check-in, el consentimiento, las burbujas de acciones (🦈) ni el botón 🔊.
- [ ] Probar en 375 px de ancho y en escritorio.

---

## Entorno del adulto (archivos nuevos)

Los adultos usan una vista **sin mascota ni juego**. La destinataria del aviso es la **psicóloga del colegio**.

### B1. Pantalla de aviso — `public/adulto.html`
- [ ] Rótulo visible **«Simulación»**.
- [ ] Etiqueta de nivel 🟢 / 🟡 / 🔴.
- [ ] Nombre y curso **ficticios**, colegio, teléfono de contacto ficticio y la hora del aviso.
- [ ] Botones **Llamar** (`tel:` a un número ficticio) y **Confirmar recepción**. Al confirmar, el aviso cambia a estado «Recibido» con la hora.
- [ ] Texto visible: «No se comparte lo que hablamos».
- [ ] **Nunca muestra el chat.**
- [ ] Opcional: si se sirve desde el backend, escuchar `/ws/staff` y `PATCH /api/alerts/:id` (ver `backend/docs/API.md`), mostrando solo nivel y hora y nunca `excerpt`. Si no hay backend, usa datos ficticios fijos.

### B2. Vista de notas para padres y docentes — opcional, si da el tiempo
- [ ] Lista de asignaturas con nota y asistencia de un estudiante ficticio. Sin mascota.
- [ ] Puede ser una pestaña dentro de `adulto.html` o un archivo `public/notas.html`.

---

## Quitado del alcance
- ~~Panel «Avisar a mi adulto»~~. Ahora solo existe «Necesito ayuda», que dentro de su panel incluye «Avisar a la psicóloga de mi colegio» (simulado), el \*4141 y Fono Infancia. Ya está en `main` (`ef1cb28`).
