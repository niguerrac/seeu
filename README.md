# Seeu — me importas (Hackaconce, Track 4)

**▶ Demo en vivo (las dos apps lado a lado): https://niguerrac.github.io/seeu/vivo.html**

- App del estudiante sola: https://niguerrac.github.io/seeu/
- Demo para capturas (con marcos de teléfono): https://niguerrac.github.io/seeu/demo.html
- Video promocional: [assets/video/seeu_promo.mp4](assets/video/seeu_promo.mp4)

  

https://github.com/user-attachments/assets/570f2cb3-3e5c-46b7-abd8-9c3b97122afc



En la demo de hoy el chat ya trae una key temporal de la hackathon; si pegas otra en ⚙️, se usa esa.

Seeu es un chatbot web con una mascota virtual que acompaña a adolescentes. Es cariñosa y juguetona, **no adula** (valida la emoción, no la decisión dañina), es honesta en que es una IA y, ante señales de riesgo, **deriva a ayuda humana** (*4141 del Minsal, Fono Infancia 800 200 818 y a un adulto de confianza).

Incluye avatar SVG animado (parpadeo, mirada que sigue el puntero, respiración, habla, salta, come, duerme, preocupada, te cuido), chat por texto y por voz (Web Speech API), botón fijo «Necesito ayuda ahora», que avisa a la psicóloga del colegio (simulado) y muestra el *4141.

## Cómo correr

Requiere Node 18 o superior. Sin `npm install`.

```bash
cp .env.example .env      # luego edita .env y pon tu ANTHROPIC_API_KEY
node server.js
# abrir http://localhost:3000
```

Variables opcionales: `MODEL` (por defecto `claude-haiku-5-5`) y `PORT`.
La clave solo vive en el servidor; nunca llega al navegador. El historial del chat queda solo en el navegador (localStorage) y el servidor no registra el contenido de los mensajes.
El prompt de la mascota está en `public/system.md`: se puede editar sin tocar código (reiniciar el server para aplicar).

## Demo en GitHub Pages

Se publica desde la rama `gh-pages`, que lleva la carpeta `public/` de `main`.
URL: **https://niguerrac.github.io/seeu/** · repo: https://github.com/niguerrac/seeu

Pages es solo estático (no hay `/api/chat`), así que el chat funciona en **modo demo con la key en el navegador**:

1. Abre la demo y toca el botón ⚙️ (arriba a la derecha).
2. Pega tu API key de Anthropic y pulsa «Guardar key». Se guarda **solo en el localStorage de ese navegador**, nunca en el repo; «Borrar key» la elimina.
3. ⚠️ No la uses en equipos compartidos. Sin key, el pet y los comandos locales funcionan igual; el chat responde «Para conversar, pon tu key en ⚙️».

Con `node server.js` y sin key en ⚙️, el chat usa el server (`/api/chat`) como antes.

## Comandos de voz / texto (locales, sin gastar API)

Órdenes cortas que la mascota ejecuta al instante:

- **salta** (también «brinca», «salta de nuevo»)
- **come** (también «dame de comer», «alimenta»)
- **duerme** (también «a dormir», «descansa»)
- **despierta** (también «arriba»)

Además el modelo puede disparar animaciones con etiquetas al inicio de su respuesta (`[accion:salta]`, `[accion:come]`, `[accion:duerme]`, `[accion:preocupada]`, `[accion:cuido]`, `[accion:feliz]`); el front las oculta y ejecuta la animación. Si el navegador no soporta voz, el micrófono se oculta.

## Pendiente / simulado

- «Necesito ayuda» → «Avisar a la psicóloga de mi colegio» **solo simula** el envío (no se comparte el contenido del chat).
- Sin cuentas ni base de datos.

## Herramientas de IA usadas

Herramientas de IA usadas: Claude (Anthropic) para generar código y arte SVG

## Backend de monitoreo (`backend/`)

Servicio aparte (Node 22 + TypeScript + Fastify + WebSocket + SQLite) con puntaje de riesgo en tiempo real, triggers por palabra clave, señales conductuales, check-in opt-in, alertas al establecimiento y retención de texto de 48 h. Sirve este mismo front: con `cd backend && npm run dev`, el chat pasa por el monitoreo (consentimiento, check-in, alertas reales y "Avisar a mi adulto" real). Usa el mismo `public/system.md`. Ver [backend/README.md](backend/README.md) y el contrato para el front en [backend/docs/API.md](backend/docs/API.md).
