# BCN Live

**Demo en vivo: [bcnmap.vercel.app](https://bcnmap.vercel.app)**

Mapa en directo de Barcelona con un asistente de IA que planifica tus trayectos. Le escribes *"llévame al Camp Nou en transporte público"* o *"tengo que estar en el Park Güell en 20 minutos y odio el calor"*, lee los datos de la ciudad en tiempo real, compara a pie, Bicing, metro, bus y coche, y dibuja la ruta recomendada en el mapa.

![BCN Live: la IA recomienda el metro L5 para ir al Camp Nou y compara los cinco modos](docs/screenshots/route.jpg)

<table>
<tr>
<td width="62%"><img src="docs/screenshots/home.jpg" alt="Inicio: líneas de metro con su estado y próximas salidas en vivo"></td>
<td width="19%"><img src="docs/screenshots/mobile-home.jpg" alt="Móvil: inicio"></td>
<td width="19%"><img src="docs/screenshots/mobile-route.jpg" alt="Móvil: comparador de rutas"></td>
</tr>
</table>

## Qué hace

- **Chat con IA que actúa sobre el mapa.** Con cada pregunta recibe el contexto en vivo de la ciudad (Bicing, tiempo, calidad del aire, incidencias del metro, eventos) y responde con acciones: planificar un viaje, abrir un lugar, mostrar eventos o centrar el mapa.
- **Recomendación que respeta lo que pides.** "Transporte público", "en bus", "sin coche", "a pie", "tengo prisa" o "odio el calor" cambian el modo recomendado, en catalán, castellano o inglés.
- **Rutas multimodales:** a pie, Bicing (con estaciones con bicis y anclajes libres), metro (router propio con transbordos), bus (grafo de 2.674 paradas y 226 líneas) y coche, con instrucciones paso a paso.
- **Estado del metro en vivo:** cada línea con su color oficial y su estado; al tocarla se ven las incidencias.
- **Salidas cerca de ti:** próximos trenes de las dos estaciones más cercanas, actualizados cada 30 segundos.
- **Ubicación real** con permiso del navegador. Si estás fuera de Barcelona, las rutas salen del centro del mapa.
- **Casa y trabajo sin cuenta**, guardados en el navegador, con un botón *Llévame a casa*.
- **Compartir ruta** con un enlace (o el menú nativo en el móvil).
- **Tres idiomas** (abre en el del navegador), diseño nocturno accesible y PWA instalable.

## Tecnologías

| Área | Herramientas |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Framer Motion, MapLibre GL JS, deck.gl, Zustand, i18next |
| Backend | Laravel 11 (PHP 8.3+), Sanctum, Reverb (WebSockets), Scheduler |
| IA | Groq: `gpt-oss-120b` con respaldo automático a `gpt-oss-20b` si hay límite de uso |
| Rutas | Valhalla (propio en Docker o Stadia Maps en la demo), router de metro y de bus propios |
| Datos | PostgreSQL, Redis |
| Fuentes | TMB (metro y bus), Bicing, OpenWeather, AQICN, Open Data BCN, Foursquare, Wikipedia |

## Arquitectura

```
Frontend (React + MapLibre + deck.gl)
   │  REST (+ WebSockets en la versión completa)
Backend (Laravel)
   ├─ /api/v1/chat         contexto de la ciudad en vivo ─► Groq ─► acciones sobre el mapa
   ├─ /api/v1/route/plan   5 modos en paralelo ─► Valhalla + routers de metro y bus ─► puntuación
   └─ datos en vivo        TMB, Bicing, tiempo, aire, eventos (caché corta, se piden al momento)
```

## Dos formas de desplegarlo

| | Demo pública (la de arriba) | Versión completa |
|---|---|---|
| Dónde | Vercel: frontend estático + Laravel serverless (`vercel-php`) | Docker Compose en un servidor |
| Rutas | Valhalla alojado (Stadia Maps) | Valhalla propio |
| Cuentas, favoritos en la nube, histórico 24 h, avisos de trayecto, WebSockets | No (casa/trabajo se guardan en el navegador) | Sí |
| Coste | 0 € | Lo que cueste el servidor (gratis en Oracle Cloud Always Free, ver `deploy/`) |

## Puesta en marcha (versión completa)

Necesitas Docker y tus propias claves de las APIs.

```bash
git clone https://github.com/rogergongas8/BcnMap.git
cd BcnMap
cp .env.example .env   # claves de Groq, OpenWeather, AQICN y TMB
docker compose up --build
```

- Aplicación: http://localhost:5173
- API: http://localhost:8000

Despliegue en producción: `deploy/README.md` (servidor propio con HTTPS) y `deploy/vercel-env.sh` (demo en Vercel).

## Diseño

El sistema visual ("Ciutat de nit": noche sobria, un único acento ámbar y los colores oficiales del metro) está documentado en [DESIGN.md](DESIGN.md), y el contexto de producto en [PRODUCT.md](PRODUCT.md).

## Limitaciones conocidas

- La capa de tráfico está vacía en la demo: el portal de datos abiertos del Ayuntamiento bloquea las descargas desde servidores.
- La demo usa planes gratuitos (Groq, Stadia); con mucho uso simultáneo el chat puede tardar más.
