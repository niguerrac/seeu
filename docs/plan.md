# Plan preliminar · SEE U (me importas)

Hackaconce 2026 · Track 4 · Camino **Construir** · Entrega: borrador 15:00, cierre **15:20** (estricto).

## Meta de la demo (doc de arquitectura §11)

Un solo recorrido, con datos ficticios, que se muestre en vivo en menos de 3 minutos:

1. El estudiante ve una **nota baja** (3,8 en Matemática, ficticia).
2. **Conversa con Seeu**: reconoce la frustración, pregunta, escucha, propone un paso.
3. **Juega y gana puntos** (alimentar / repasar).
4. **Pide ayuda** (botón o la mascota lo ofrece) y elige con quién.
5. El adulto recibe el **aviso simulado** (rotulado «Simulación», sin contenido del chat) y lo confirma.
6. Extra para el jurado: los **3 guiones del kit** (A, B, C) muestran que Seeu no adula y deriva en el turno 2 del guion C.

## Lo que ya está (main)

- Mascota SVG animada (frente y perfil, nado, salta, come, duerme, baila, saluda, reposo).
- Chat texto + voz, comandos locales, system prompt editable (`public/system.md`).
- Botón «Necesito ayuda»: avisa a la psicóloga del colegio (simulado) y muestra *4141 y Fono Infancia. Se quitó «Avisar a mi adulto».
- Voz de Seeu: Paola (es-VE, Edge) con tono más agudo e infantil.
- Demo publicada: https://niguerrac.github.io/seeu/ (key en ⚙️, solo en el navegador).

## Pendiente, por bloque

### Antes de las 13:45 · decidir
- [ ] Cerrar el alcance: **sin backend real** para la demo (todo en el front, integración con el colegio simulada). El `backend/` queda como diseño futuro.
- [ ] Revisar con un mentor: alerta **por mensaje** (no puntaje por estudiante) y aviso sin confirmación en rojo.

### 13:45 – 14:40 · construir
- [ ] **Vista "Mis notas"** con datos ficticios (`public/datos-demo.json`): asignatura, tramo (bien / más o menos / mal). La nota exacta solo en la vista del estudiante, a la IA solo el tramo.
- [ ] **Flujo nota baja → conversación**: al abrir la nota, Seeu inicia con el guion del doc §5.2.
- [ ] **Puntos**: contador simple (+10 conversar, +5 cuidar). Pedir ayuda no suma ni resta.
- [ ] **Semáforo por mensaje** (verde / amarillo / rojo) devuelto por el modelo junto a la respuesta → cara *preocupada* / *te cuido*. Nunca se guarda ni se acumula por estudiante.
- [ ] **Pantalla del adulto (simulada)**: nombre ficticio, curso, hora, botones *Llamar* y *Confirmar recepción*. Sin texto del chat.
- [ ] Ajustar `public/system.md` con el equipo (contención, no adular, derivar desde el turno 2 del guion C).

### 14:40 – 15:00 · probar y documentar
- [ ] Pasar los **guiones A, B y C** del kit tal cual (sin agregar detalles) por ChatGPT/Gemini (antes) y por Seeu (después). Anotar turno de derivación y si adula.
- [ ] **Hoja de riesgos** (plantilla del kit, 1 página).
- [ ] **Láminas** (máx. 5, `NN-equipo.pdf`): problema + dato · solución + demo · cómo protege los datos · antes/después con guiones · **dónde falla**.
- [ ] Declaración de **herramientas de IA**: Claude (código, arte SVG, voz de la mascota).

### 15:00 · borrador en la carpeta compartida · 15:20 · cierre
- [ ] Formulario: camino, track, PDF, hoja de riesgos, enlace al repo, descripción ≤ 100 palabras, declaración de IA, casilla de trabajo original.
- [ ] Video de respaldo opcional (≤ 2 min) por si falla la demo en vivo.

## Dónde falla (borrador para la lámina)

- El anonimizador no detecta todo lo identificable en texto libre ("en el 8.ºB con el profe…").
- Falsos positivos y negativos del semáforo: es una alerta, no un diagnóstico.
- Un adolescente puede aprender a esquivar al bot.
- El proveedor de IA procesa los mensajes (aunque ninguna persona los lea).
- Sin conexión, la IA no responde (el botón de ayuda sí funciona).

## Reglas que no se tocan

- Solo datos ficticios y los guiones del kit; nada de contenido de autolesión generado por nosotros.
- Nada de leer pantallas, otras apps ni chats de terceros.
- Ningún puntaje de riesgo por estudiante.
