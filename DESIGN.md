# Design: BCN Live, "Ciutat de nit"

Pinned by the user (2026-11-27): dark, restrained and premium, one accent colour, official metro colours as the only vivid notes. "Apple Maps at night", not neon. Surface mode: Operate (a working map product); the world lends type, palette, density and one signature move, never the layout or controls.

## Scene
Someone opens a link at their desk or on the phone and gets the city at night: dark streets, the lit grid of the Eixample, and the transit network glowing in its own colours. Dark is chosen for the scene (a live city map where data must pop), not for the category.

## Palette (tokens as CSS variables in `frontend/src/styles/index.css`, `:root`)
| Token | Value | Use |
|---|---|---|
| `--night-0` | `#07090C` | page and map letterbox |
| `--night-1` | `#0E1116` | panels |
| `--night-2` | `#151920` | raised rows, inputs |
| `--night-3` | `#1E232C` | hover, pressed |
| `--line` | `#262C36` | 1 px dividers and panel edges |
| `--ink-1` | `#EDEFF2` | primary text |
| `--ink-2` | `#A3ABB6` | secondary text (cool-tinted, 7.9:1 on night-1) |
| `--ink-3` | `#8A939F` | tertiary, captions (6.2:1 on night-1) |
| `--sodium` | `#F3B95F` | the one accent: primary actions, selection, focus, the AI |
| `--sodium-ink` | `#1A1204` | text on sodium |
| `--ok` | `#4CC38A` | service normal |
| `--warn` | `#FF9F43` | delays, degraded |
| `--bad` | `#FF5D63` | interruption, errors |
| `--me` | `#4C9BFF` | the visitor's position only (platform convention) |

Transit colours are factual and never restyled: L1 `#E2001A`, L2 `#9B2C91`, L3 `#00A13A`, L4 `#FFC200`, L5 `#0066B3`, L9/L10 `#F28E00`/`#00A6D6`, L11 `#89B94C`, FM `#004F2D`, Bicing `#E0001B`, walking uses `--ink-2`.

## Type
- UI and display: **Schibsted Grotesk** (400/500/600/700), sturdy and editorial, readable at 12–14 px. `font-variant-numeric: tabular-nums` for every time, distance and count.
- No monospace for decoration. Monospace is not used.
- Scale (px): 11 caption · 12 meta · 13 body-s · 14 body · 16 title · 20 heading · 28 display. Tracking 0 at body, -0.01em from 16 up, -0.02em at 28.

## Shape, depth, motion
- Radii: 10 panels, 8 rows and inputs, 999 pills and line roundels.
- Panels: `--night-1` at 92% opacity with a 12 px backdrop blur only where they float over the map (the blur is functional: map stays legible underneath). 1 px `--line` edge, shadow `0 12px 32px rgba(0,0,0,.45)`.
- Motion: ease-out `cubic-bezier(.22,1,.36,1)`, 180–260 ms for panels, map flights 900–1400 ms. No bounce. `prefers-reduced-motion`: panels fade only, map jumps instead of flying.
- Focus: 2 px `--sodium` ring with 2 px offset on every interactive element.

## Signature move: the line strip
A row of metro line roundels (official colours) along the top edge on desktop and in the bottom sheet's header on mobile. Each roundel shows live service state: plain when normal, a `--warn` ring and small mark when delayed, `--bad` when interrupted. Tapping it opens that line's incidents and highlights the line on the map. It is the alerts feature and the brand at once; nothing else in the UI uses saturated colour except routes on the map.

## Layout
- Desktop: map full-bleed; top-left search (route planner) panel; top-right compact controls; right side panel for the assistant (400 px); left drawer for places, nearby departures and saved places.
- Mobile (< 768 px): map full-bleed; search pill at top; one bottom sheet hosting assistant, route results and drawer views, with snap points (peek 120 px, half, full). Controls stack at the right edge above the sheet, 44 px targets.

## Copy voice
Short, local and concrete. Name stops and lines the way TMB signs them ("Catalunya", "L3"). Errors say what failed and what to do. Catalan, Spanish and English parity.
