# Architecture

## System overview

```
              ┌─────────────────────────┐        ┌──────────────────────────┐
              │  apps/web (React/Vite)  │        │ apps/mobile (Expo/RN)    │
              │  student portal +       │        │ student app              │
              │  /admin console         │        │                          │
              └────────────┬────────────┘        └────────────┬─────────────┘
                           │  HTTPS REST + Socket.IO           │
                           ▼                                   ▼
                   ┌───────────────────────────────────────────────┐
                   │               server (Express)                │
                   │  routes → middleware → controllers → services │
                   │  JWT auth · RBAC · Zod validation · uploads   │
                   └───────┬───────────────┬───────────────┬───────┘
                           │               │               │
                 ┌─────────▼──────┐ ┌──────▼──────┐ ┌──────▼──────────┐
                 │ MongoDB Atlas  │ │ Socket.IO   │ │ Cloudinary /    │
                 │ (Mongoose)     │ │ rooms       │ │ local uploads,  │
                 └────────────────┘ └─────────────┘ │ SMTP, Expo push │
                                                   └─────────────────┘
        shared/ (@campus/shared): domain types, Zod schemas, labels, status meta
```

All domain rules (validation, permissions, status transitions) live in `server/`. Clients only mirror them for UX.

## Server

**Layers**

- `routes/*` – URL → middleware chain (auth, role guard, Zod body/query validation).
- `controllers/*` – request handling, ownership checks, orchestration; returns the `{ success, message, data, meta }` envelope.
- `services/*` – reusable concerns:
  - `realtime.service` – `emitToUser`, `emitToStaff`, `emitToRole`, `emitToAll`.
  - `notification.service` – creates in-app notifications (and triggers push/email).
  - `push.service` – Expo Push API (disabled when no token/project).
  - `email.service` – SMTP when configured, console log otherwise (incl. password reset).
  - `audit.service` – records privileged actions.
  - `timerScheduler.service` – interval job that expires safety timers and alerts contacts/security.
  - `cloudinary.service` – optional cloud uploads with local disk fallback.
- `models/*` – Mongoose schemas: `User`, `EmergencyRequest`, `MedicalRequest`, `IncidentReport`, `LostFoundItem`, `Claim`, `SafetyAlert`, `CampusLocation`, `TrustedContact`, `SafetyTimer`, `Notification`, `AuditLog`.
- `sockets/index.ts` – authenticates the socket with the JWT, joins `user:<id>`, `role:<role>` and `staff` rooms.
- `seed/seedData.ts` – demo users, locations, alerts and requests used by the in-memory database.

**Middleware order** (per request): Helmet → CORS allow-list → JSON body parser → request logging → rate limiters (auth / creation routes) → `authenticate` → `authorize(roles)` → Zod `validateBody` / `validateQuery` → controller.

**Reference IDs** – every request/report/item gets a human reference like `EMS-48213` (`makeReference('EMS', 5)`), shown on the success screen and in all queues.

**Validation** – Zod schemas from `@campus/shared` are the single source of truth; the same schemas/types drive web and mobile forms.

**Database** – Mongoose with timestamps. Request documents store a `timeline` array of status events, an embedded `messages` thread, and `assignedTo`. Indexes exist on `referenceId`, status fields and reporter/student links. If `MONGODB_URI` is unset in development, `mongodb-memory-server` starts and seeds automatically.

## Access control

| Capability | Student | Security | Medical | Admin |
| --- | --- | --- | --- | --- |
| Create emergency / medical request | ✅ | – | – | – |
| Read own emergency / medical | ✅ | – | – | – |
| Dispatch queues (list, assign, status, messages) | – | ✅ | ✅ | ✅ |
| Read any request by ID | owner only | ✅ | ✅ | ✅ |
| Create incident report | ✅ | ✅ | ✅ | ✅ |
| Incident queue / updates | – | ✅ | ✅ | ✅ |
| Alerts (read) | ✅ | ✅ | ✅ | ✅ |
| Alerts CRUD | – | – | – | ✅ |
| Lost & found browse | ✅ | ✅ | ✅ | ✅ |
| Lost & found moderate | owner edit | – | – | ✅ |
| Claim review | – | – | – | ✅ |
| Locations manage | – | – | – | ✅ |
| Users & audit log | – | – | – | ✅ |
| Dashboards | student | staff | staff | staff |

Rules worth noting:

- Students must pass ownership checks on `GET /emergencies/:id`, `/medical/:id`, `/incidents/:id`; staff bypass.
- Self-protection in admin user updates: an admin cannot change their own role or `isActive`.
- Claim approval transitions the item to `returned` and rejects other pending claims.
- Assignment by staff moves the request to `assigned`, blocked once resolved/cancelled.

## Realtime and polling

Socket.IO is used for low-latency updates (new requests, status changes, alerts, notifications, locations). Every client screen that depends on live data also polls on a timer (e.g. request detail every 15 s), so a blocked websocket degrades gracefully instead of breaking the UI. The `RealtimeProvider` on web reconnects with the current JWT and triggers cache refreshes via browser events.

## Web app

- `BrowserRouter` → `AuthProvider` → `SettingsProvider` → `ToastProvider` → `RealtimeProvider` → `App`.
- Two guarded layouts: a student layout (tabs) and `/admin` console layout; role guards redirect unauthorised users.
- Axios instance attaches the JWT, normalises errors (`apiErrorMessage`) and clears the session on 401 (dispatching `csa:unauthorized`).
- React Hook Form + Zod resolvers for all forms; shared schemas mirror the API.
- Recharts for analytics, Leaflet/OpenStreetMap for maps (no API key), `lucide-react` icons.
- Vite production build splits vendor chunks (`react`, `charts`, `maps`, `realtime`).
- Settings (language, text scale, high contrast, reduced motion) persist in `localStorage`; Urdu switches `dir="rtl"` on the document. The shared dictionary has ~330 keys, but only the app shells (`AppShell`, `AdminShell`) consume it today, so page body copy remains English — a documented limitation.

## Mobile app

- expo-router file tree: `(auth)` for login/register, `(tabs)` for home / map / alerts / requests / profile, plus stacks for `emergency`, `medical`, `incidents`, `lost-found`, `timer`, `notifications` and `success`.
- `AuthContext` restores the session from Expo SecureStore, validates it with `/auth/me`, registers for push when a token is available, and exposes the language translator.
- Axios client mirrors the web: base URL from `EXPO_PUBLIC_API_URL` → app config `extra.apiUrl` → localhost fallback; 401 handler clears the session.
- `expo-location` with permission prompts and a campus fallback; location is attached only when the user submits with sharing enabled.
- `expo-notifications` sets a notification handler and an Android `safety` channel; device tokens are saved to `/users/me/push-token` when an EAS project ID exists.
- NativeWind v4 + Tailwind config implements the design system; `react-native-maps` renders campus points.
- Success screen is only shown after the API returns a created request — errors keep the user on the form with retry.

## Design system

Primary `#1F5FAE`, teal `#087F8C`, canvas `#F7F9FC`, surface `#FFFFFF`, ink `#17212B`, muted `#526170`, danger `#B42318`, success `#167A43`, warning `#8A5A00`, disabled `#667085`. Inter is used on web; native uses the platform sans-serif stack. Status colours come from `STATUS_META` in the shared package so badges are consistent across web, mobile and admin tables.

## Error handling

- Server: typed `ApiError` helpers (`badRequest`, `forbidden`, `notFound`, `conflict`) plus an error middleware that maps Zod and Mongo errors to the envelope; unexpected errors log and return a generic 500.
- Web/mobile: `apiErrorMessage` prefers validation details, then message, then timeout/offline/status fallbacks. Screens implement loading skeletons, empty states, error states with retry and offline banners.

## Testing

- `server/tests` (Vitest + Supertest + mongodb-memory-server): auth/authorization, emergency lifecycle and permissions, lost & found search/claims, safety timer. 18 tests.
- `apps/web/src/**/*.test.ts(x)` (Vitest + Testing Library + jsdom): formatters, i18n key parity, shared UI states/components. 33 tests.
- TypeScript strict mode across all workspaces; production builds run `tsc --noEmit` before bundling.
- Mobile: `tsc --noEmit` plus an Expo export (`expo export --platform android`) verifies the Metro/NativeWind pipeline; device-only features (maps, push) require a dev build.
