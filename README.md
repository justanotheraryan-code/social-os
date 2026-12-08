# S(#)CIAL OS — Mainstream Guest App, Brand Website & Venue Operations Pitch

A complete, zero-lag full-stack product pitch for **SOCIAL (Impresario Entertainment & Hospitality)** grounded in an in-venue teardown of **Cyber Hub SOCIAL (Table T-24, Order `#1026-2114-6`)** and public guest reviews across major Indian outlets.

## What's Inside

1. **Consumer Brand Website & Live Waitlist Portal (`/`)**
   - Authentic S(#)CIAL anti-design palette (`#FF6900`, `#231F1F`, `#171717`, `#FFFFFF`), stencil wordmark, `cubic-bezier(.23,1,.32,1)` motion, and zero DotPe branding.
   - Live outlet crowd & wait-time telemetry across Cyber Hub, Hauz Khas, Church Street, Khar, and Indiranagar.
   - Zero-gate instant menu preview (no address wall) + interactive Entry Waitlist / Room & Zone selector synced live to `/ops`.

2. **Installable Guest Mobile App — PWA (`/app`) + Native React Native / Expo Codebase (`mobile/`)**
   - Offline-cached menu & assets via Service Worker (`public/sw.js`) — eliminates QR browser lag inside dense venues.
   - Orange bracket category tiles (`[FOOD]`, `[ALCOHOLIC BEVERAGES]`, `[NON-ALCOHOLIC]`, `DOPE COFFEE`, `SALTY LITTLE THINGS`) with Veg-Only toggle, distinct flavor badges on Grenade cans, and **live** "What's on others' plates" feed.
   - Live per-item order status (`Queued → Mixing at Bar / Cooking → Ready → Served`), ETA badges, 1-tap `REORDER` and `REPEAT ROUND`, plus `#paani` / Call Server / Quieter Table quick pings.
   - Reconciled E-Bill with transparent pre-discount Rate, 15% SOCIAL Club discount, 5% GST (Food) & 18.9% VAT (Alcohol), optional Service Charge toggle, and **3-mode Group Bill Split** (Equal / Food vs. Drinks / By Item).

3. **Staff Operations Command Center & Smart Bar KDS (`/ops`)**
   - **Smart Cocktail Batcher**: Automatically merges identical pours across tables (e.g., `7× Banarasi Patiala Vodka` across T-24, T-11, R-01) with calibrated pour specs and 1-tap batch bumping that updates every guest's phone via SSE.
   - **60s Express Lane**: Separates Grenade cans, coolers, and cold brews from shaken cocktails.
   - **Food-Drink Pacing Alerts**: Flags tables where food is ready while paired drinks are still queued.
   - **Door Entry Waitlist + Interactive Floor & Room Map**: Eliminates informal table/room allocation with zone filters (Main Floor, Bar High-Tops, Terrace, Private Rooms/Booths, SOCIAL Works) and acoustic tags.

4. **Executive Pitch Deck & Fleet ROI Simulator (`/pitch`)**
   - Field teardown of Table T-24 (`₹11,588` / 8 rounds), online review audit, DotPe vs. S(#)CIAL OS comparison matrix, interactive 50-outlet ROI calculator, and 90-day rollout plan.

## v2.1 — Brand Language & Platform Upgrade (Dec 2026)

**Brand language:** [`docs/BRAND-LANGUAGE.md`](docs/BRAND-LANGUAGE.md) covers how SOCIAL speaks, which languages and scripts it uses, the 5-rung **Register Ladder** (Street → Floor → Service → Money → Formal), the **understand vs respond** split ("fact in English, feeling in Hinglish"), the culture it's building, and the visual and asset system. It is rendered live at **`/brand`**.

| Area | What's new |
|---|---|
| **Shared voice** (`public/js/voice.js`) | One copy bank with fact/feel layers. `SocialVoice.say(moment, vars, surface)` picks the register per surface. Used by the site, app, ops and brand book. |
| **86 Board** (`/ops#eighty6`, `PATCH /api/menu/:id/availability`) | Staff mark dishes sold out. Guest app and Expo app grey them out with a ख़त्म stamp instantly, and the server refuses orders for them. |
| **Shift Report** (`/ops#shift`) | Settled revenue, open tabs, covers, on-time line %, ping response time, top sellers, 86 log. |
| **Happenings** (`GET /api/happenings`, `POST /api/happenings/:id/rsvp`) | Moment-marketing calendar (rituals, match nights, open mics, Satrangi Mela). Shown on the website per outlet, with RSVP in the app's Club tab; club-only events are gated by tier. |
| **Live Gate Pass tracker** (`GET /api/waitlist/:id`) | After joining from the website, guests see parties ahead and ETA, and the pass turns green over SSE when staff call them. It survives reloads. |
| **Hardening** | Guest-typed fields are sanitised server-side and escaped in ops. The client can't forge `priceDelta`. Qty is capped. Double-pay is blocked. Missing records return 404. The service worker no longer caches live `/api/*` reads. Persisted v1 `state.json` files migrate forward automatically. |
| **Design tokens** | Steel, pincode plate, stencil stamp, hashtag and `.is-86` are added to `tokens.css` and mirrored in `mobile/src/theme.ts`. Ops tabs use bracket labels instead of emoji. |

## Run Locally (Zero Dependencies Required)

```bash
npm start
# Open:
#   Brand Website : http://localhost:3000/
#   Guest App PWA : http://localhost:3000/app
#   Staff Ops KDS : http://localhost:3000/ops
#   Pitch Deck    : http://localhost:3000/pitch
#   Brand Book    : http://localhost:3000/brand
```

## Deploy to Cloud

- **Render / Railway / Fly.io / Cloud Run**: Uses the included `render.yaml` or `Dockerfile` (`node server/server.js`, listens on `process.env.PORT`).
- **Native iOS & Android (`mobile/`)**:
  ```bash
  cd mobile && npm install && npx expo start
  ```
  Set `EXPO_PUBLIC_API_URL` to your hosted backend URL.
