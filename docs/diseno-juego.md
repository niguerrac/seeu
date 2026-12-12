# Diseño del juego (entorno del alumno)

Reglas tal como están implementadas en `public/juego.js`. Todo vive en el navegador (`localStorage` clave `seeu.juego`), sin datos personales.

## Navegación

Pestañas inferiores:
- **Escucha:** el chat con Seeu.
- **Hábitat:** cuidar a Seeu con la bandeja de comida.
- **Juegos:** menú de minijuegos.

El juego se abre en una caja flotante sobre las pestañas. «Necesito ayuda» queda siempre visible encima de la caja.

## Puntos, nivel y energía

| Acción | Puntos | Energía (🔋, máx. 5) |
|---|---|---|
| Jugar un minijuego (Seeu dice, Adivinanzas) | +5 al completarlo | −1 al empezar |
| Alimentar a Seeu | +5 (0 si la energía ya está llena) | +1 (si no está llena) |
| Conversar en el chat | +10, una vez por sesión del navegador | — |
| **Pedir ayuda** | **nunca suma ni resta** | — |

- Nivel = `floor(puntos / 100) + 1`.
- Con 0 de energía no se castiga: Seeu invita a darle de comer y luego se sigue jugando.
- Los comandos rápidos (salta, come…) no cuentan como conversar.

## Minijuegos

- **Alimentar:** arrastra o toca 🐟 🌿 🦐 🐠 hasta la boca de Seeu. También funciona con teclado. La bandeja se rellena sola.
- **Seeu dice:** Seeu hace una secuencia de movimientos y hay que repetirla.
- **Adivinanzas:** 10 acertijos cortos con opciones. Si fallas, la opción se descarta y vuelves a intentar.

## Reglas de cuidado

- Las caras `preocupada` y `cuido` de la mascota se reservan para seguridad. El juego no las usa.
- Respeta `prefers-reduced-motion`.
- Botones de al menos 44 px.
