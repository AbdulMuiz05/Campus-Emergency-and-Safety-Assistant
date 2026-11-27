# Campus Emergency & Safety Assistant

A full-stack campus safety platform: a student web app, a staff/admin dispatch console, a native mobile app and one shared API. Every screen is backed by real endpoints, real database models and role-based permissions — there are no mock screens or dead buttons.

| Workspace | Stack | Purpose |
| --- | --- | --- |
| `server` | Node 20+, Express 4, Mongoose 8, Socket.IO, JWT, Zod, Vitest | REST API, database, realtime events, scheduled safety timers |
| `shared` | TypeScript + Zod | Domain types, validation schemas, labels, status metadata shared by all clients |
| `apps/web` | React 18, Vite 6, Tailwind 3, React Router 6, Axios, Recharts, Leaflet | Student portal **and** staff/admin console |
| `apps/mobile` | Expo SDK 58, React Native 0.88, expo-router, NativeWind, react-native-maps | Native student app (Android / iOS) |

## What is implemented

**Students (web + mobile)**

- Register, sign in with persistence, logout, forgot/reset password, change password, edit profile.
- **Emergency SOS** with type, description and device location → backend-confirmed “Request Sent” screen with reference ID and live status. Cancel before assignment, chat with responders, live status timeline.
- **Medical help** (SOS / ambulance / assistance) with the same request lifecycle.
- **Incident reports** with category, location, description and photo; in-app updates from staff.
- **Lost & found**: browse, search and filter, report lost/found items, photo upload, submit a claim with verification answer.
- **Safety alerts** feed with detail view, unread state and mark-as-read.
- **Campus map** (Leaflet on web, react-native-maps on mobile) with security offices, medical points, safe zones, exits and directions links.
- **Safety timer** (“walk with me”) with check-in, extend and automatic alert to trusted contacts on expiry.
- **Trusted contacts** management (web).
- **Notifications** centre with deep links into the related request.
- **Accessibility & settings** (web): English/Urdu language, text scaling, high contrast, reduced motion, keyboard navigation, ARIA labels, RTL layout.

**Staff & admins (web console at `/admin`)**

- Dispatch overview with live counters, charts, recent queues.
- Emergency and medical dispatch queues with filters, search, pagination, assignment and status transitions.
- Incident triage and update thread.
- Lost & found moderation and claim approval/rejection.
- Alert publishing and editing; campus location CRUD.
- User administration (create staff, edit, (de)activate, soft/hard delete) and audit log with search/filter.
- Every privileged action is authorised on the server and written to the audit log.

**Platform**

- JWT auth with bcrypt hashing, role-based access control (`student`, `security`, `medical`, `admin`), rate limiting, Helmet, CORS allow-list, Zod validation on every write.
- Socket.IO realtime updates with automatic polling fallback on clients.
- Expo push registration + email hooks (both optional; dev fallbacks log to console).
- In-memory MongoDB with auto-seed when `MONGODB_URI` is empty (zero-setup demos); MongoDB Atlas for real deployments.

## Repository layout

```
.
├─ server/               API (src/routes, controllers, models, services, sockets, seed)
│  └─ tests/             Vitest + Supertest integration tests
├─ shared/               @campus/shared – types, schemas, labels
├─ apps/
│  ├─ web/               React web app (student routes + /admin console)
│  └─ mobile/            Expo app (app/ = expo-router routes)
├─ docs/                 API, architecture and deployment guides
└─ .env.example          All environment variables in one place
```

## Quick start

Requirements: Node 20+, npm 10+. No database required for local dev.

```bash
npm install
cp .env.example server/.env        # optional in development
npm run dev                        # API :4000 + web :5173
```

- Web: http://localhost:5173
- API health: http://localhost:4000/api/health

Without `MONGODB_URI`, the API starts an in-memory MongoDB and seeds demo data on every boot. To use a real database, set `MONGODB_URI` and run `npm run seed`.

### Mobile app

```bash
cd apps/mobile
cp .env.example .env               # EXPO_PUBLIC_API_URL=http://<LAN-IP>:4000/api
npx expo start
```

Use your machine's LAN IP (not `localhost`) for a physical device; `10.0.2.2` for the Android emulator. Push notifications and Google Maps need an EAS project/API key — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Student | student@campus.edu | Student@123 |
| Security staff | security@campus.edu | Security@123 |
| Medical staff | medical@campus.edu | Medical@123 |
| Admin | admin@campus.edu | Admin@123 |

Demo credentials exist only in seed data and must be removed/changed for real deployments.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | API + web concurrently |
| `npm run dev:server` / `dev:web` / `dev:mobile` | Run one app |
| `npm run typecheck` | Typecheck shared, server, web (mobile: `npm run typecheck -w apps/mobile`) |
| `npm test` | Server integration tests (18) + web unit/component tests (33) |
| `npm run build` | Build server (tsup) and web (Vite) |
| `npm run seed` | Seed a configured MongoDB |

## Security model

- All secrets come from environment variables; nothing sensitive is committed. See [.env.example](.env.example).
- Permissions are enforced in the API (middleware + ownership checks), not by hiding buttons.
- Emergency, medical and incident records are only readable by their owner, assigned staff and admins; list endpoints are staff-only.
- Request coordinates are visible only to the owner and authorised responders/admins; safety-timer location sharing is opt-in per timer, and privacy defaults live on the user profile.
- Uploads require an authenticated request; files are type/size validated and stored under unguessable names (`timestamp-uuid.ext`). Stored URLs are unlisted but not user-private — treat photos as campus-internal media.
- Rate limiting on auth and request-creation endpoints; Helmet security headers; audit log for privileged actions.

## Documentation

- [docs/API.md](docs/API.md) — endpoints, roles, envelopes, pagination, socket events
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — modules, data model, RBAC matrix, realtime, i18n
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — environment variables, Atlas, hosting, EAS, checklists

## Known limitations

- **Urdu i18n is partial on web**: the navigation and app chrome are translated and the document switches to RTL, but most page body copy remains English. The mobile app translates its core screens (auth, home, tabs, SOS/medical flows) via the same dictionary.
- **Mobile**: incident photo upload and trusted-contact CRUD are web-only for now; push notifications require an EAS project ID and a dev/production build (not Expo Go); Google Maps on Android requires `GOOGLE_MAPS_API_KEY`.
- **Realtime**: Socket.IO is primary, but every screen also polls, so updates still arrive if websockets are blocked.
- **Dependency hygiene**: the npm workspace hosts React 18 (web) and React 19 (mobile). `expo-doctor` reports duplicate *nested* copies under `node_modules/nativewind`; Metro resolves a single React 19 runtime (verified in the production bundle source map), and web keeps its own React 18. A clean EAS build is unaffected, but collapsing the repo onto one React major would remove the warning.
- Image uploads use local disk unless Cloudinary credentials are provided — mount a persistent volume or use Cloudinary in production.
