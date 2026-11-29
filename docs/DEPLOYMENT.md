# Deployment

Three deployables share one API: the server, the web app and the Expo mobile app. Copy the relevant `.env.example`, fill values from your secret manager, and never commit real credentials.

## 1. Environment variables

### Server (`server/.env`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | prod | `production` in hosted environments |
| `PORT` | – | Default `4000` |
| `MONGODB_URI` | prod | MongoDB Atlas connection string (`mongodb+srv://…`) |
| `JWT_SECRET` | prod | ≥48 random bytes; generate with `crypto.randomBytes(48).toString('hex')` |
| `JWT_EXPIRES_IN` / `JWT_REMEMBER_EXPIRES_IN` | – | Token lifetimes (`1d` / `7d`) |
| `CLIENT_URL` / `ADMIN_URL` | prod | Comma-separated CORS origins (e.g. `https://safety.example.edu`) |
| `API_URL` | prod | Public API origin used to build absolute upload URLs |
| `ALLOWED_EMAIL_DOMAINS` | – | Restrict logins, e.g. `campus.edu,example.edu` |
| `UPLOAD_DIR` / `MAX_UPLOAD_MB` | – | Local upload storage and size cap |
| `CLOUDINARY_*` | – | If set, uploads go to Cloudinary instead of disk |
| `SMTP_*` / `EMAIL_FROM` | – | Real email (password resets). Without it, emails log to console |
| `EXPO_ACCESS_TOKEN` | – | Expo push access token for higher push reliability |
| `MAP_TILE_URL` | – | Optional raster tile override |

### Web (`apps/web/.env`, build time)

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | API base incl. `/api`, e.g. `https://api.example.edu/api` |
| `VITE_SOCKET_URL` | API origin for Socket.IO, e.g. `https://api.example.edu` |
| `VITE_MAP_TILE_URL` | Optional tile URL (defaults to OpenStreetMap) |
| `VITE_CAMPUS_LAT` / `VITE_CAMPUS_LNG` | Default map centre |

### Mobile (`apps/mobile/.env`)

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | API base reachable from the device (use LAN IP in dev, public HTTPS in builds) |
| `GOOGLE_MAPS_API_KEY` | Injected into `app.config.ts` for Android Maps |
| `EAS_PROJECT_ID` | Enables Expo push tokens; set by `eas init` |

`EXPO_PUBLIC_*` values are embedded in the JS bundle — never put secrets there.

## 2. Database — MongoDB Atlas

1. Create a cluster and a database user with read/write on the app database.
2. Network access: allow your API host's egress IPs (or `0.0.0.0/0` only if unavoidable).
3. Copy the SRV connection string into `MONGODB_URI` (append `/campus-safety`).
4. Seed reference data once from a trusted machine: `npm run seed` (set `MONGODB_URI` first).
5. Remove or rotate demo accounts before opening the system to real users.

## 3. API server

Build and run:

```bash
npm install
npm run build -w server        # tsup → server/dist
NODE_ENV=production node server/dist/index.js
```

Host requirements: Node 20+, a persistent disk for `UPLOAD_DIR` (or Cloudinary), health check on `GET /api/health`.

Typical hosts: Render/Railway/Fly.io (build `npm ci && npm run build`, start `npm run start -w server`), or any VM/container. Ensure:

- TLS terminates in front of the API; Socket.IO works through the proxy (websocket upgrade enabled).
- `CLIENT_URL`/`ADMIN_URL` match the deployed web origins exactly.
- `API_URL` is the public HTTPS origin so uploaded image URLs resolve.
- Scale with more than one instance only after moving uploads to Cloudinary and sticky sessions for Socket.IO (or a Socket.IO Redis adapter).

### Vercel (serverless)

The API can run as a single Vercel Function. `server/src/index.ts` default-exports the Express app — that is the handler Vercel's Express integration invokes. When `VERCEL` is present in the environment, the persistent path (`http.createServer`, Socket.IO, the `setInterval` scheduler, `server.listen`) is skipped; locally it runs unchanged.

Project settings: Framework preset **Express**, Root Directory **server**, default Build Command (`npm run build` → tsup). No `vercel.json` is required.

Vercel does not run the tsup bundle directly: the Express preset selects a source entry (`src/app.ts`) and transpiles its imports file-by-file. Since the package is ESM, extensionless imports such as `./config/env` are left unchanged and fail at runtime with `ERR_MODULE_NOT_FOUND`. `server/app.js` is therefore the Vercel entrypoint — Vercel prefers a root `app.*` that references `express`, and that file re-exports the compiled, self-contained bundle from `dist/index.js` (which also inlines `@campus/shared`). Keep the default build command so `dist/` exists before the function is packaged, and keep the direct `express` import in `app.js` — it is what makes Vercel select it.

Environment: all server variables from section 1, plus:

- `API_URL=https://<project>.vercel.app`
- `CLIENT_URL` / `ADMIN_URL` = the deployed web origins (exact, comma-separated), otherwise browser CORS requests are rejected.
- Atlas network access must allow Vercel's egress (or `0.0.0.0/0` if unavoidable).

Serverless behavior:

- **Database:** connected lazily on the first invocation and reused across warm invocations. If Atlas is unreachable, API routes return `503` instead of crashing; `GET /api/health` still answers.
- **Socket.IO:** unavailable (a function cannot hold a persistent HTTP server). Production builds of the web client make one connection attempt, then disable reconnection and hide the "reconnecting" banner; pages keep refreshing over REST. The header does not show a live/polling status indicator. Local development keeps websocket reconnection (`src/lib/socket.ts`).
- **Safety timer:** background intervals do not run. Expired timers are swept opportunistically (at most once per minute) on incoming API requests, so expiry may lag until the next request. Use a long-running host or a scheduled ping if minute-accurate expiry is required.
- **Uploads:** `/tmp` is ephemeral and Vercel does not serve `express.static`, so disk uploads return a clear `503`. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` to enable image uploads.
- **Cold starts:** the first request after idle may be slower while the function boots and connects to MongoDB.

## 4. Web app

Static build:

```bash
cd apps/web
VITE_API_URL=https://api.example.edu/api \
VITE_SOCKET_URL=https://api.example.edu \
npm run build        # → apps/web/dist
```

Deploy `dist/` to Vercel, Netlify, Cloudflare Pages or any static host. SPA rewrites are required so deep links load the app entry:

- **Vercel:** `apps/web/vercel.json` is checked in — it rewrites every path except `/api/*` to `/index.html`. Vercel serves existing static files (JS/CSS) before applying rewrites.
- **Netlify:** add `/*  /index.html  200` to `_redirects` or `netlify.toml`.

Set the same variables in the host's build settings (they are baked in at build time). Serve over HTTPS; camera/geolocation APIs require a secure context.

## 5. Mobile app (EAS)

```bash
cd apps/mobile
npm i -g eas-cli
eas login
eas init                 # writes EAS_PROJECT_ID
eas build:configure
```

- Set `EXPO_PUBLIC_API_URL` to the public HTTPS API for preview/production profiles.
- Add `GOOGLE_MAPS_API_KEY` as an EAS secret/environment variable (Android background map tiles).
- Build: `eas build --platform android` / `--platform ios`; submit with `eas submit`.
- Push: `EAS_PROJECT_ID` must be present at build time; without it the app still works but skips push registration.
- OTA updates: `eas update` once build channels are configured.

Expo Go can run the JS for quick demos, but `react-native-maps`, push and native location permissions should be validated in a development build (`npx expo run:android` or an EAS dev client).

## 6. Post-deploy checklist

- [ ] `JWT_SECRET` is strong and unique per environment.
- [ ] Demo users removed/rotated; admin account created with a real password.
- [ ] `ALLOWED_EMAIL_DOMAINS` set to the university domain.
- [ ] CORS origins restricted to the deployed web domains.
- [ ] HTTPS everywhere; HSTS at the proxy.
- [ ] Upload storage persistent or Cloudinary configured; MIME/size limits confirmed.
- [ ] Email and Expo push credentials configured and tested.
- [ ] Database backups/snapshots enabled in Atlas.
- [ ] Audit log reviewed after smoke-testing critical flows (SOS → dispatch → resolve, claim approval, user deactivation).
- [ ] Rate limits and health checks monitored.

## 7. Smoke test after deploy

1. `GET /api/health` returns `database: connected`.
2. Sign in as student, send an SOS with location, confirm the success screen shows a reference ID and the request appears in the admin queue.
3. As staff, assign yourself and advance the status to resolved; verify the student sees status changes live (or after polling).
4. Report a lost item, claim it from another account, approve it as admin.
5. Open the mobile build, log in, trigger a request, confirm push/inbox notifications.
