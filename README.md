# PITCH PALS

**Find Your Game. Find Your People.**  
*The game is better together. No more empty teams. No more missed games.*

Pitch Pals is a full-stack, squad-first sports discovery and team-building platform built for a final-year entrepreneurship presentation by **Team DEXSLAYERS** (`@pitch_palss`).

> **Prototype Notice:** All player profiles, venues, bookings, wallet balances, and metrics are seeded demo data running locally with zero external API keys.

---

## Quick Start (One Command, Zero API Keys)

```bash
npm install && npm run seed && npm run dev
```

*(On Windows PowerShell 5.1, run sequentially with `;` instead of `&&` or run `npm install`, `npm run seed`, `npm run dev`.)*

- **Web App (Vite):** http://localhost:5173
- **API & Socket.IO Server:** http://localhost:4000
- **Run Auth & Route Protection Tests:** `npm test`

---

## Demo Credentials

All seeded demo accounts use the password **`Demo@1234`** (and have 1-click shortcut buttons on `/login`):

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Demo Player 1** | Aarav Mehta (IIT Delhi) | `aarav@demo.pitchpals.app` | `Demo@1234` |
| **Demo Player 2** | Rohan Sharma (IIT Delhi) | `rohan@demo.pitchpals.app` | `Demo@1234` |
| **Venue Partner** | Vikram Malhotra (Green Field Turf & Turf Arena) | `owner@demo.pitchpals.app` | `Demo@1234` |

---

## Architecture

```
pitch-pals/
├── .env.example                 # PORT, JWT_SECRET, DEMO_CITY, DATABASE_URL, CLIENT_URL
├── apps/
│   ├── api/                     # Express + TypeScript + Prisma (SQLite) + Socket.IO
│   │   ├── prisma/schema.prisma # 18-model relational schema
│   │   └── src/
│   │       ├── config/city.ts   # Configurable city centre & 10 neighbourhoods (delhi-ncr | bengaluru | mumbai)
│   │       ├── lib/geo.ts       # Haversine distance, ~500m privacy fuzzing, match %, reliability formula
│   │       ├── middleware/      # JWT httpOnly cookie auth + role guards (PLAYER | VENUE_OWNER)
│   │       ├── routes/          # auth, public, games, players, venues, squads, chat, wallet, ladder, venuePortal, live
│   │       ├── socket.ts        # Live chat rooms, presence, typing indicators, notifications, demo auto-replies
│   │       ├── seed.ts          # Deterministic seed: 40 players, 12 venues, 30 games, squads, chats, reviews
│   │       └── tests/           # Vitest + Supertest auth & RBAC suite
│   └── web/                     # React 18 + TypeScript + Vite + Tailwind + Leaflet + Recharts
│       └── src/
│           ├── components/      # Layouts, PitchMap (OpenStreetMap), SportArt SVGs, Progress/Reliability Rings
│           ├── context/         # AuthContext (session + Socket.IO), ThemeContext (Dark/Light toggle)
│           └── pages/           # Public (/ , /pitch, /metrics), Auth, Player App (/app/*), Venue Portal (/venue/*)
```

### Configuring Demo City
Edit `DEMO_CITY` in `.env` (`delhi-ncr`, `bengaluru`, or `mumbai`) or adjust coordinates in `apps/api/src/config/city.ts`, then re-run `npm run seed`.

---

## Feature Tour

1. **Public Showcase (`/`, `/pitch`, `/metrics`)**: Live game ticker, 5-step explainer, 5 platform differentiators, comparison table, judges pitch summary (TAM/SAM/SOM estimates, business model, 3-year roadmap, Team DEXSLAYERS), and Recharts demo telemetry.
2. **Auth & Onboarding (`/register`, `/login`, `/onboarding`, `/forgot-password`)**: Bcrypt hashing, httpOnly JWT cookies, role-based routing, 4-step player wizard (sports, skill/positions, geolocation + radius, availability), and 3-step venue partner wizard.
3. **Squad-First Games (`/app/games`, `/app/games/new`, `/app/games/:id`)**: Split list + OpenStreetMap view, auto-fill player suggestions on publish, animated roster slots, countdown deadline, **Open → Filling → Squad Full → Venue Confirmed** auto-booking, demo **Simulate Missed Deadline → Auto-Refund**, `.ics` calendar export, and post-game teammate ratings updating Reliability Scores & badges.
4. **Nearby Discovery (`/app/players`, `/app/venues`, `/app/live`)**: Haversine distance calculations, ~500m fuzzed player privacy pins, radius circle, end-to-end turf slot booking with split pay & QR confirmation pass.
5. **Real-Time Socket.IO Chat (`/app/chat`)**: Game group chats, squad chats, and 1:1 DMs with live typing indicators, read receipts, shareable Game & Venue cards, multi-tab real-time messaging, plus smart 1–3s demo teammate auto-replies when chatting solo.
6. **Squad Builder, Campus Ladder & Wallet (`/app/squads`, `/app/ladder`, `/app/wallet`)**: Custom SVG crests, smart "Fill my squad" matching reasons, college leaderboard, escrow holds ledger, and Pitch Pals Pro upgrade at ₹49/month.
7. **Venue Partner Portal (`/venue`)**: Occupancy %, gross revenue & 12% commission tracking, empty-slot alerts with Featured Boost & 20% off-peak toggles, weekly slot calendar, and Recharts analytics.

---

## 2-Minute Demo Script (For Presentation)

1. **0:00 – 0:25 | Landing & Pitch Context (`/`)**: Highlight the live game ticker and the "Tonight: you want badminton" story. Jump to `/pitch` and click **Start Demo Tour**.
2. **0:25 – 0:50 | Player Dashboard & Hosting (`/app` → `/app/games/new`)**: Click **Try as demo player** (`Aarav Mehta`). Show his confirmed Turf Arena 5v5 game, 95% Reliability Ring, and pending squad invite. Create a quick game and showcase the **Auto-Fill Squad Suggestions**.
3. **0:50 – 1:25 | Squad Fill, Auto-Refund & Ratings (`/app/games/:id`)**: Open an open game, demonstrate **Simulate Missed Deadline** (auto-cancel + wallet refund) or **Mark as Played** → submit teammate ratings and watch the reliability score update.
4. **1:25 – 1:45 | Live Map & Real-Time Chat (`/app/live`, `/app/chat`)**: Toggle Games/Venues/Players on the OpenStreetMap radar. Open Chat and ask `"Which turf?"` to watch the live typing indicator and instant teammate reply.
5. **1:45 – 2:00 | Venue Partner Portal (`/venue`)**: Sign in via **Try as demo venue owner** to show empty-slot boosts, 12% commission ledger, and peak-hours analytics.
