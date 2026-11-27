# Product
<!-- impeccable:product-schema 1 -->

## Platform
web

## Users
Primary: recruiters and hiring engineers who arrive from Roger Gonzalbo's GitHub profile or LinkedIn to judge what he can build. They give it seconds, often on a laptop, sometimes on a phone, usually without sharing their location and without knowing Barcelona.

Secondary: people who move around Barcelona (locals and visitors) and want to know how to get somewhere right now. The product must stay honest and useful for them, because that is what makes the demo credible.

## Product Purpose
BCN Live is a live map of Barcelona with an AI assistant that plans trips using the city's real-time data. A visitor types or says where they want to go and under what conditions ("Camp Nou, I'm in a hurry", "by public transport", "I hate the heat"), and the app compares walking, Bicing, metro, bus and car with live data and draws the recommended route.

Success: within about ten seconds a first-time visitor sees that the map is alive and that the AI does real work, and can trigger a route without reading instructions.

## Positioning
Not another map: the AI is the orchestrator. It reads live city context (Bicing availability, weather, air quality, metro incidents, bus and metro arrivals, events) on every question and turns a sentence into a multimodal plan with a recommendation it can explain. Built end to end by one developer (React + MapLibre + deck.gl front, Laravel back, Groq LLM, Valhalla routing).

## Operating Context
- Public demo at https://bcnmap.vercel.app, linked from the author's GitHub profile; backend at https://bcnmap-api.vercel.app (Laravel on Vercel, serverless, no database).
- Full version with accounts, history, WebSockets and saved commutes runs with Docker (see `docker-compose.yml`, `deploy/`).
- Languages: Catalan, Spanish and English. The app opens in the visitor's browser language, with a selector to change it.

## Capabilities and Constraints
- Live data: Bicing, metro (stations, lines, arrivals, incidents), bus (stops, arrivals), weather and forecast, air quality, events, beaches, nearby places (Foursquare/Wikipedia). City traffic data is currently unavailable on the public demo (the open-data portal blocks server requests).
- AI chat (Groq, `gpt-oss-120b` with `gpt-oss-20b` fallback) emits map actions: plan_trip, calculate_route, open_place, show_pois, show_events, fly_to.
- Routing: walking, bike, car via a hosted Valhalla API (Stadia Maps, free tier); Bicing, metro and bus combine Valhalla legs with internal routers.
- Public demo has no accounts: login, cloud favourites, 24 h history and commute alerts are off. Anything that must persist on the demo lives in the visitor's browser.
- Free-tier limits apply (Groq tokens per minute, Stadia credits): the UI must handle slow or failed answers gracefully.

## Brand Commitments
- Name: BCN Live.
- Official TMB metro line colours (L1 red, L2 purple, L3 green, L4 yellow, L5 blue…) are factual identifiers and must stay recognisable.
- Map data attributions (OpenStreetMap, CARTO, MapLibre) must remain visible.

## Evidence on Hand
- Real, live data from the sources above; no fabricated places, events or reviews (the AI prompt forbids inventing places).
- LinkedIn post describing the project (live data injected into the prompt, smart commutes).
- No user testimonials, usage numbers or press exist; do not invent them.

## Product Principles
1. Show it alive in seconds: live data and the AI must be visible without setup or reading.
2. The AI does work, not chat: every answer should move the map or produce a route.
3. Honest data: say when something is unavailable instead of faking it.
4. Works without permission: no location, no account, still a complete experience.
5. Barcelona first: local names, official transit colours, three languages.

## Accessibility & Inclusion
WCAG 2.2 AA as the target: keyboard access to search, chat and route panels, visible focus, 24 px minimum touch targets (44 px for primary mobile controls), reduced-motion alternatives for map flights and panel animations.
