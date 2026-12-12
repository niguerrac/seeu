# SEE U (me importas)

**Documento de arquitectura y funcionamiento**
Versión 0.1 · Diciembre 2026 · Documento de trabajo

---

## 1. Qué es SEE U

SEE U es una aplicación escolar para estudiantes de **5.º básico a 4.º medio**. Convierte la consulta de notas, asistencia y anotaciones en una experiencia de juego con una **mascota interactiva que conversa con el estudiante**. Desde esa misma experiencia, el estudiante puede **pedir apoyo a una persona** de su colegio o de su familia.

### 1.1 Problema que resuelve

Hoy un estudiante recibe una nota baja en su app de notas y la experiencia termina ahí: no sabe qué hacer después ni a quién acudir. Al mismo tiempo, muchos estudiantes ya buscan consejo en la IA: según el Policy Brief N.º 40 de la Facultad de Educación UDD (sept. 2026), con datos del Cuestionario SIMCE 2025 de II medio, el **64,1 %** usó IA alguna vez para contar problemas personales y pedir consejos, y el **19,0 %** lo hace todos o casi todos los días.

### 1.2 Principios de diseño

1. **La mascota conversa y escucha antes de aconsejar.** Reconoce la emoción, pregunta cómo se siente el estudiante y lo deja expresarse.
2. **Siempre hay una salida hacia una persona.** El botón «Necesito ayuda» está visible en todas las pantallas.
3. **La IA nunca sabe quién es el estudiante.** Solo trabaja con datos anónimos.
4. **Nadie lee las conversaciones.** Ni docentes, ni apoderados, ni administradores, ni el equipo de SEE U.
5. **Las conversaciones se borran.** Solo queda registro de los avisos urgentes.
6. **La app alerta, pero no diagnostica.** La evaluación de una situación de riesgo siempre la hace una persona, según el protocolo del colegio.

---

## 2. Usuarios y perfiles

Cada usuario entra con su propio perfil y ve solo lo que le corresponde.

| Usuario | Qué ve y hace | Qué **no** puede ver |
|---|---|---|
| **Estudiante** (5.º básico a 4.º medio) | Sus notas, asistencia y anotaciones. Mascota, juego, puntos y chat. Botón «Necesito ayuda». | Datos de otros estudiantes. |
| **Docente** (incluye psicólogo y equipo de convivencia) | Registra notas y anotaciones de sus cursos. Recibe avisos si está registrado como contacto de apoyo. | Conversaciones con la mascota. |
| **Apoderado** | Notas, asistencia y anotaciones de su pupilo. Recibe avisos si es contacto registrado. | Conversaciones con la mascota. |
| **Administrador** (colegio) | Gestiona cuentas, permisos, cursos y contactos de apoyo. Configura el protocolo de avisos. | Conversaciones con la mascota y avisos de estudiantes que no le corresponden. |

> Solo los estudiantes juegan. Los adultos usan una vista sin mascota ni juego.

---

## 3. Arquitectura general: cuatro piezas en dos zonas

```
 ┌──────────────── ZONA CON DATOS PERSONALES ────────────────┐   ║   ┌────────── ZONA SIN DATOS PERSONALES ──────────┐
 │                                                            │   ║   │                                                │
 │  ┌──────────────────┐        ┌──────────────────────────┐  │   ║   │  ┌──────────────┐       ┌──────────────────┐  │
 │  │ 1. BASE DE NOTAS │◄──────►│ 2. PROGRAMA / APP / JUEGO │◄─┼───╫───┼─►│   3. IA      │◄─────►│ 4. BASE DE       │  │
 │  │ e información de │ directo│  Estudiante · Docente ·   │  │ texto  │  │ (lenguaje    │       │    RESPALDO      │  │
 │  │ estudiantes      │        │  Apoderado · Admin        │  │ anónimo│  │  natural)    │       │ (anónima)        │  │
 │  └──────────────────┘        └──────────────────────────┘  │   ║   │  └──────────────┘       └──────────────────┘  │
 │                                                            │   ║   │                                                │
 └────────────────────────────────────────────────────────────┘   ║   └────────────────────────────────────────────────┘
                                                                MURO: la IA nunca cruza a la zona con datos personales
```

### 3.1 Pieza 1 · Base de datos de notas e información de estudiantes

- **Qué contiene:** nombres, RUT, curso, notas exactas, asistencia, anotaciones, direcciones, contactos de apoderados y contactos de apoyo.
- **De dónde salen los datos:** el colegio sigue registrando en **su sistema actual**. SEE U los consulta mediante una integración (en la demo, esta integración es **simulada** con datos ficticios).
- **Con qué se conecta:** **solo con el Programa** (pieza 2). Nunca con la IA ni con la base de respaldo.
- **Seguridad:** cifrado en reposo y en tránsito, acceso por roles, registro de accesos.

### 3.2 Pieza 2 · Arquitectura del programa / aplicación / juego

Es el centro del sistema. Tiene estos módulos:

| Módulo | Función |
|---|---|
| **Autenticación y perfiles** | Inicio de sesión y permisos por rol (estudiante, docente, apoderado, administrador). |
| **Vista académica** | Muestra notas, asistencia y anotaciones a cada usuario según su rol, leyendo la base de notas. |
| **Mascota y juego** | Cuidado de la mascota, accesorios, minijuegos y sistema de puntos. |
| **Chat** | Interfaz de conversación con la mascota. Envía a la IA solo texto anónimo. |
| **Anonimizador** | Quita nombre, RUT, curso, dirección y cualquier dato identificable del mensaje antes de enviarlo a la IA. Reemplaza la identidad por un **código anónimo**. |
| **Motor de avisos** | Recibe la clasificación de nivel de alerta de la IA y, si es necesario, identifica al estudiante (con la base de notas) y avisa al contacto registrado. Maneja el respaldo si nadie confirma. |
| **Bóveda de avisos** | Guarda cifrado el registro de los avisos urgentes. No guarda conversaciones. |
| **Botón «Necesito ayuda»** | Siempre visible. Abre el flujo de ayuda sin pasar por la IA. |

> **Regla clave:** el único componente que puede unir un código anónimo con la identidad real del estudiante es el **Programa**, y solo lo hace para enviar un aviso a un adulto.

### 3.3 Pieza 3 · IA a utilizar

- **Tipo:** modelo de lenguaje natural (proveedor **por definir**).
- **Función:**
  1. Entender lo que el estudiante escribe en lenguaje natural.
  2. Dar voz a la mascota: responder con empatía, preguntar cómo se siente y sugerir un paso concreto.
  3. Clasificar cada mensaje en un **nivel de alerta** (verde, amarillo o rojo).
- **Qué conoce:** solo el texto del mensaje (ya anonimizado), el código anónimo y la información de la base de respaldo.
- **Qué nunca conoce:** nombre, RUT, dirección, curso, colegio, nota exacta, contactos.
- **Requisitos al proveedor:**
  - No usar las conversaciones para entrenar modelos.
  - No retener los mensajes después de responder (retención cero o la mínima que permita el proveedor).
  - Comportamiento seguro ante temas de autolesión y suicidio: no dar métodos, contener y derivar.

### 3.4 Pieza 4 · Base de respaldo (anónima)

- **Para qué existe:** darle a la IA el contexto mínimo para conversar ("le fue mal en Matemática") **sin exponer datos sensibles**.
- **Qué contiene:**

| Campo | Ejemplo | Comentario |
|---|---|---|
| Código anónimo | `E-7F3A` | No se puede revertir sin el Programa. |
| Asignatura | Matemática | |
| Resultado por tramo | Le fue mal | Nunca la nota exacta. |
| Estado de la mascota | Energía 70 %, accesorio: lentes | Para que la mascota "recuerde" el juego. |
| Puntos y nivel | Nivel 4 · 120 pts | |

- **Qué no contiene:** nombre, RUT, curso, colegio, dirección, nota exacta, contactos, conversaciones.
- **Tramos propuestos** (a acordar con el colegio):

| Nota | Tramo que ve la IA |
|---|---|
| 6,0 a 7,0 | Bien |
| 4,0 a 5,9 | Más o menos |
| 1,0 a 3,9 | Mal |

- **Cómo se alimenta:** el Programa genera y actualiza la base de respaldo a partir de la base de notas, aplicando la anonimización y los tramos. El proceso es de un solo sentido: de la zona con datos personales a la zona anónima, nunca al revés.

### 3.5 Ejemplo: el mismo estudiante en las dos bases

| Campo | Base de notas | Base de respaldo |
|---|---|---|
| Identificador | Tomás Pérez · RUT 12.345.678-9 | `E-7F3A` |
| Dirección | Los Aromos 123 | — |
| Curso | 8.º B | — |
| Matemática | 3,8 | Le fue mal |

*(Datos ficticios.)*

---

## 4. Cómo viaja un mensaje

```
Estudiante escribe ─► Programa quita la identidad ─► IA consulta la base de respaldo
        ▲                                                     │
        │                                                     ▼
 La mascota responde ◄──────── IA responde en lenguaje natural + nivel de alerta
                                                              │
                                              ¿Nivel rojo? ──► El Programa (no la IA)
                                                               identifica al estudiante
                                                               y avisa al adulto
```

1. **El estudiante escribe**, por ejemplo: «Me fue pésimo en mate».
2. **El Programa anonimiza** el mensaje y lo envía a la IA solo con el código anónimo.
3. **La IA consulta la base de respaldo:** «Matemática: le fue mal».
4. **La IA responde** en lenguaje natural y devuelve un **nivel de alerta**.
5. **La mascota muestra la respuesta** al estudiante.
6. **Si el nivel es rojo**, el Motor de avisos del Programa identifica al estudiante en la base de notas y avisa al contacto registrado.
7. **Al terminar la conversación, se borra.**

---

## 5. La mascota

### 5.1 Personalidad y estados

La mascota es un personaje original (hoy, un gato pixel art; el diseño puede cambiar) con estos estados:

| Estado | Cuándo aparece |
|---|---|
| 1 · Feliz | Saludo, juego, buenas noticias. |
| 2 · Contenta | Logros, puntos, nivel nuevo. |
| 3 · Hablando | Mientras conversa con el estudiante. |
| 4 · Preocupada | Nivel de alerta **amarillo**. |
| 5 · Te cuido | Cuando ofrece ayuda o **deriva** a una persona (nivel rojo). |
| 6 · A dormir | Inactividad, fin del día. |

En la app se mueve: tiene animaciones de reposo, saludo y sentado, cambia de pose según lo que hace y mueve la boca al hablar.

### 5.2 Cómo responde ante una nota baja (ejemplo: 3,8)

1. **Muestra la nota.**
2. **Reconoce la frustración:** «Esta prueba fue difícil. Es normal sentir frustración».
3. **Pregunta cómo se siente:** «¿Cómo te sientes con esta nota? Cuéntame».
4. **Deja que el estudiante se exprese y lo escucha:** «Gracias por contarme. Tiene sentido sentirse así».
5. **Sugiere un paso concreto:** «¿Repasamos un ejercicio juntos?».

La mascota no juzga ni salta directo al consejo.

---

## 6. Juego y gamificación

### 6.1 Actividades

- **Cuidar:** alimentar a la mascota y mantener su energía.
- **Personalizar:** cambiar accesorios (lentes, bufanda, etc.).
- **Conversar:** contarle a la mascota cómo estuvo el día.
- **Minijuegos:** por ejemplo, memoria.

### 6.2 Puntos

| Acción | Puntos |
|---|---|
| Conversar con la mascota | +10 |
| Repasar un ejercicio | +15 |
| Jugar un minijuego | +5 |
| Cuidar a la mascota | +5 |
| Racha de 3 días | +20 |

- Los puntos suben de **nivel** y se **canjean por accesorios**.
- **Pedir ayuda nunca suma ni resta puntos**, para que nadie lo use como juego ni lo evite.

---

## 7. Pedir ayuda y niveles de alerta

### 7.1 Dos entradas, un mismo flujo

- **Entrada A:** el estudiante toca «Necesito ayuda».
- **Entrada B:** la mascota ofrece apoyo cuando el estudiante expresa una preocupación en el chat.

En ambos casos, el estudiante **elige con quién quiere hablar** (psicólogo del colegio o apoderado).

### 7.2 Tres niveles de alerta

| Nivel | Señal | Qué hace SEE U |
|---|---|---|
| 🟢 **Verde** | Conversación habitual. | La mascota acompaña. Nadie lo lee y se borra. |
| 🟡 **Amarillo** | El estudiante dice que se siente mal. | La mascota (estado *preocupada*) pregunta, escucha y ofrece hablar con una persona. Si el estudiante acepta, se deriva. |
| 🔴 **Rojo** | El estudiante dice que quiere morir o hacerse daño, o comunica peligro inmediato. | Aviso inmediato a una persona y muestra la línea **\*4141**. |

> La detección es una **alerta, no un diagnóstico**. Nadie lee el chat: una persona recibe el aviso y contacta al estudiante según el protocolo del colegio.

### 7.3 Cuando la app contacta a una persona (nivel rojo)

**Regla propuesta, sujeta al protocolo del colegio:**

1. **Lee una señal de riesgo** en el chat.
2. **La mascota responde con calma** (estado *te cuido*), le dice al estudiante que avisará a un adulto y le muestra la Línea de Prevención del Suicidio **\*4141** (MINSAL, gratuita, 24 horas) y el SAMU **131** para emergencias.
3. **Avisa al contacto registrado** (por defecto, el psicólogo del colegio) **sin pedir confirmación al estudiante en ese momento**, por app, SMS y llamada.
4. **Si nadie confirma la recepción**, avisa al **contacto de respaldo** (por ejemplo, el apoderado).
5. **Una persona confirma y contacta** al estudiante, y sigue el protocolo del colegio.

Referencia: MINSAL (2019), *Recomendaciones para la prevención de la conducta suicida en establecimientos educacionales*.

### 7.4 Qué recibe el adulto

Un aviso breve, con solo lo indispensable para contactar al estudiante:

- Nombre y curso del estudiante.
- Colegio.
- Teléfono de contacto.
- Hora en que pidió apoyo o se generó la alerta.
- Botones **Llamar** y **Confirmar recepción**.

**El aviso nunca incluye el contenido de la conversación.**

Los contactos los registran el **colegio y los apoderados**. El administrador configura el orden de contactos y el tiempo de espera antes de pasar al respaldo.

---

## 8. Privacidad y retención de datos

| Dato | Dónde vive | Quién puede verlo | Cuánto dura |
|---|---|---|---|
| Notas, asistencia, anotaciones | Base de notas (sistema del colegio) | Estudiante, su apoderado, docentes de sus cursos, administrador | Según la política del colegio |
| Conversaciones con la mascota | Solo en memoria durante la sesión | **Nadie** | Se borran al terminar |
| Datos anónimos para la IA | Base de respaldo | Solo la IA, vía el Programa | Mientras el estudiante use la app |
| Avisos urgentes | Bóveda de avisos (cifrada) | Contacto que recibe el aviso | Por definir |

**Reglas:**

- **Nadie puede leer las conversaciones:** ni docentes, ni apoderados, ni administradores, ni el equipo de SEE U.
- **Solo queda el aviso urgente,** cifrado, como respaldo de que el aviso se envió.
- La IA **nunca** recibe datos identificables.
- Se debe cumplir la normativa chilena de protección de datos personales y de derechos de niños, niñas y adolescentes, y contar con el consentimiento de los apoderados.

---

## 9. Pantallas principales

### 9.1 Estudiante · Inicio

- Mascota con saludo («¡Hola, Tomás!»).
- Notificación de nota nueva.
- Invitación a conversar («¿Cómo estuvo tu día? Cuéntame»).
- Accesos grandes: **Notas · Asistencia · Anotaciones · Mi mascota**.
- Botón **«Necesito ayuda»** siempre visible.

### 9.2 Estudiante · Chat

- Burbujas de la mascota y del estudiante.
- Sugerencias con botones grandes («Sí, vamos» / «Más tarde»).
- Botón «Necesito ayuda» siempre visible.

### 9.3 Adulto · Aviso

- Etiqueta de nivel.
- Datos mínimos de contacto.
- Botones **Llamar** y **Confirmar recepción**.

### 9.4 Administrador

- Gestión de cuentas y permisos.
- Registro de contactos de apoyo y de respaldo.
- Configuración del protocolo (orden de contactos y tiempos de espera).

---

## 10. Dónde puede fallar y qué respaldo hay

| Falla | Respaldo |
|---|---|
| **Mensaje ambiguo** | Como nadie lee el chat, la mascota vuelve a preguntar y ofrece hablar con alguien. |
| **Contacto no disponible** | Se avisa al contacto de respaldo. |
| **Conexión caída** | La app reintenta el envío y muestra en pantalla a quién acudir en el colegio y la línea \*4141. |
| **La IA no responde** | El botón «Necesito ayuda» funciona sin la IA. |
| **Falso positivo de nivel rojo** | La persona que recibe el aviso contacta al estudiante y evalúa. Es preferible avisar de más que de menos. |

---

## 11. Alcance de la demo

La demo muestra este recorrido con **datos y contactos ficticios**:

1. El estudiante recibe una nota.
2. Conversa con la mascota.
3. Juega y gana puntos.
4. Decide pedir ayuda.
5. El adulto recibe el **aviso simulado** (rotulado «Simulación») y lo confirma.

La integración con el sistema del colegio es **simulada**.

### 11.1 Qué queremos demostrar

- **Estudiante:** sabe qué hacer tras recibir una nota y encuentra cómo pedir ayuda.
- **Adulto:** recibe el aviso y puede confirmar la solicitud.

---

## 12. Decisiones pendientes

- [ ] **Proveedor de IA** y sus condiciones de retención y entrenamiento.
- [ ] **Tramos de notas** definitivos (bien / más o menos / mal).
- [ ] **Tiempo de espera** antes de avisar al contacto de respaldo.
- [ ] **Tiempo de retención** de los avisos urgentes en la bóveda, y si se borran tras la confirmación.
- [ ] **Protocolo del colegio** para cada nivel de alerta.
- [ ] Mecanismo de **integración** con los sistemas de notas que usan los colegios.
- [ ] Revisión legal de **protección de datos** y **consentimiento** de apoderados.
- [ ] Validación del lenguaje de la mascota con profesionales de salud mental.

---

## Fuentes

- Facultad de Educación UDD, *Policy Brief N.º 40: Uso de inteligencia artificial generativa en estudiantes de II medio* (septiembre 2026). https://educacion.udd.cl/files/2026/09/policy_brief_40.pdf
- MINSAL (2019), *Recomendaciones para la prevención de la conducta suicida en establecimientos educacionales*. https://www.minsal.cl/guia-de-recomendaciones-para-la-prevencion-de-la-conducta-suicida-en-establecimientos-educacionales/
- MINSAL, *Línea de atención \*4141 no estás solo, no estás sola*. https://www.minsal.cl/linea-de-atencion-4141-no-estas-solo-no-estas-sola/
