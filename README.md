# BCN Live

Mapa 3D interactivo de Barcelona en tiempo real con un asistente de IA que te propone la mejor ruta según el tráfico, el clima, el Bicing y el estado del metro.

> Si escribes "quiero ir al Parc Güell en 20 minutos, tengo prisa pero odio el calor", la IA compara los modos de transporte y te muestra el mejor en el mapa.

## Qué hace

- **Mapa 3D** de la ciudad con capas de datos en vivo: tráfico, estaciones de Bicing, calidad del aire, metro, bus, playas y lugares de interés.
- **Rutas multimodales** a pie, en Bicing, en metro y en coche, con instrucciones paso a paso en español.
- **Chat con IA** que entiende el contexto de la ciudad y genera la ruta.
- **Datos en tiempo real** por WebSockets, actualizados cada 2 minutos.
- **Histórico**: slider para ver cómo evolucionaba la ciudad en las últimas 24 horas.
- **Cuentas de usuario** y **PWA** instalable.

## Tecnologías

| Área | Herramientas |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Framer Motion, MapLibre GL JS, deck.gl, Zustand |
| Backend | Laravel 11 (PHP 8.3), Laravel Sanctum, Laravel Reverb (WebSockets) |
| Datos | PostgreSQL 16, Redis |
| IA y rutas | Groq API, Valhalla (routing), router de metro propio |
| Infraestructura | Docker y Docker Compose |
| Datos externos | Open Data BCN, Bicing, OpenWeather, AQICN, TMB |

## Arquitectura

```
Frontend (React + MapLibre + deck.gl)
   │  REST + WebSockets
Backend (Laravel + Reverb)
   ├─ Scheduler (cada 2 min) ─► APIs externas ─► PostgreSQL (histórico) + Redis (caché)
   ├─ /api/v1/route  ─► Valhalla + router de metro
   └─ /api/v1/chat   ─► contexto de la ciudad ─► Groq
```

## Puesta en marcha

Necesitas Docker y Docker Compose, y tus propias claves de las APIs externas.

```bash
git clone https://github.com/rogergongas8/BcnMap.git
cd BcnMap

cp .env.example .env   # y rellena tus claves de Groq, OpenWeather, AQICN y TMB

docker compose up --build
```

- Aplicación: http://localhost:5173
- API: http://localhost:8000

## Estado

Proyecto personal en desarrollo.
