# API Reference

Base URL: `http://localhost:4000/api` (override with `VITE_API_URL` / `EXPO_PUBLIC_API_URL`).

## Conventions

**Response envelope**

```json
{ "success": true, "message": "OK", "data": { }, "meta": { "page": 1, "limit": 20, "total": 4, "totalPages": 1 } }
```

- Single resources return an object in `data`; list endpoints return an array in `data` plus `meta`.
- Errors return a non-2xx status with:

```json
{ "success": false, "message": "Validation failed", "details": [{ "path": "description", "message": "Required" }] }
```

**Authentication** — send `Authorization: Bearer <jwt>` on every protected route.

**Roles** — `student`, `security`, `medical`, `admin`. “Staff” means security, medical or admin.

**Pagination & search** (all list endpoints)

| Param | Default | Notes |
| --- | --- | --- |
| `page` | 1 | |
| `limit` | 20 | max 100 |
| `search` | – | case-insensitive text search |
| `sort` | `createdAt` | allow-list per resource |
| `order` | `desc` | `asc` / `desc` |

Resource-specific filters are listed per endpoint. Most accept `status=all` or comma-separated values (`status=submitted,assigned`).

**Rate limits** — auth endpoints and request creation are rate limited per IP; exceeding returns `429`.

**Statuses**

- Emergency / medical: `submitted → received → assigned → en_route → arrived → resolved` (or `cancelled`).
- Incidents: `submitted → under_review → assigned → investigating → resolved → closed`.

## Auth

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | public | Create a student account. Body: `name, email, password, studentId?, department?, phone?` |
| POST | `/auth/login` | public | Body: `email, password, remember?`. Returns `{ user, token }` |
| GET | `/auth/me` | auth | Current user profile |
| POST | `/auth/logout` | auth | Acknowledges logout (tokens are stateless; client discards) |
| POST | `/auth/forgot-password` | public | Body: `email`. In development the reset token is returned as `devResetToken` instead of being emailed |
| POST | `/auth/reset-password` | public | Body: `token, password` |
| POST | `/auth/change-password` | auth | Body: `currentPassword, newPassword` |

## Users & contacts

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| PATCH | `/users/me` | auth | Update own `name, phone, studentId, department, avatarUrl, language, privacy` |
| POST | `/users/me/push-token` | auth | Save/clear Expo push token (`{ token: string \| null }`) |
| GET | `/users/staff` | staff | Staff directory for assignment pickers |
| GET | `/contacts` | auth | Own trusted contacts |
| POST | `/contacts` | auth | Body: `name, relation, phone, email?, priority?, notifyOnSOS?, notifyOnTimer?` |
| PATCH | `/contacts/:id` | owner | Update a contact |
| DELETE | `/contacts/:id` | owner | Delete a contact |

## Emergencies

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| POST | `/emergencies` | student | Body: `type, severity?, description?, location: { lat, lng, label? }` → creates reference ID, notifies staff |
| GET | `/emergencies/mine` | student | Own requests (latest 50) |
| GET | `/emergencies` | staff | Dispatch queue. Filters: `status, type, assignedToMe, search` |
| GET | `/emergencies/:id` | owner / staff | Detail with timeline and messages |
| POST | `/emergencies/:id/cancel` | owner / staff | Students may cancel only before assignment |
| PATCH | `/emergencies/:id/status` | staff | Body: `status, note?` |
| POST | `/emergencies/:id/assign` | staff | Body: `staffId?` (omit to self-assign); moves status to `assigned` |
| POST | `/emergencies/:id/messages` | owner / staff | Body: `message` |

`type` values: `fire, medical, security, harassment, accident, hazard, other`. `severity`: `low, medium, high, critical`.

## Medical requests

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| POST | `/medical` | student | Body: `kind (sos\|ambulance\|assistance), description?, notes?, destination?, location` |
| GET | `/medical/mine` | student | Own requests |
| GET | `/medical` | staff | Queue. Filters: `status, kind, assignedToMe, search` |
| GET | `/medical/:id` | owner / staff | Detail |
| POST | `/medical/:id/cancel` | owner / staff | Same rules as emergencies |
| PATCH | `/medical/:id/status` | staff | `status, note?` |
| POST | `/medical/:id/assign` | staff | `staffId?` |
| POST | `/medical/:id/messages` | owner / staff | `message` |

## Incidents

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| POST | `/incidents` | auth | Body: `category, description (≥10 chars), happenedAt, location, anonymous?, imageUrls?` |
| GET | `/incidents/mine` | auth | Own reports |
| GET | `/incidents` | staff | Queue. Filters: `status, category, search` |
| GET | `/incidents/:id` | owner / staff | Detail + updates |
| POST | `/incidents/:id/updates` | staff | Body: `status?, message`; optionally advances status |

`category`: `harassment, theft, suspicious_activity, unsafe_area, violence, accident, other`.

## Safety alerts

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| GET | `/alerts` | auth | Published alerts. Filters: `active, category, search` |
| GET | `/alerts/:id` | auth | Detail |
| POST | `/alerts/:id/read` | auth | Mark as read for the current user |
| POST | `/alerts` | admin | Body: `title, description, category, severity (info\|warning\|critical), location?, active?` |
| PATCH | `/alerts/:id` | admin | Partial update |
| DELETE | `/alerts/:id` | admin | Remove alert |

## Lost & found

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| GET | `/lost-found` | auth | Browse. Filters: `type (lost\|found), category, status, location, from, to, reporter, search` |
| GET | `/lost-found/mine` | auth | Own reports |
| GET | `/lost-found/:id` | auth | Item detail incl. claim state |
| POST | `/lost-found` | auth | Body: `type, name, category, description, color?, brand?, location, currentLocation?, occurredAt, contactPreference?, imageUrls?` |
| PATCH | `/lost-found/:id` | owner / admin | Update item |
| DELETE | `/lost-found/:id` | owner / admin | Delete item |
| POST | `/lost-found/:id/claims` | auth (not owner) | Body: `message (≥10 chars), answer?` |

## Claims

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| GET | `/claims/mine` | auth | Claims the user submitted |
| GET | `/claims` | staff | Claims queue for review |
| PATCH | `/claims/:id/review` | admin | Body: `status (approved\|rejected), note?`; approval marks the item returned |

## Locations

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| GET | `/locations` | auth (students see active only) | Filters: `category`; admins may pass `includeInactive=1` |
| POST | `/locations` | admin | Create campus location |
| PATCH | `/locations/:id` | admin | Update |
| DELETE | `/locations/:id` | admin | Delete |

Categories: `security_office, medical, safe_zone, emergency_exit, building, emergency_point`.

## Safety timer (“walk with me”)

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| GET | `/safety-timer/active` | auth | Current running timer or `null` |
| GET | `/safety-timer/mine` | auth | History |
| POST | `/safety-timer` | auth | Body: `durationMinutes (1–1440), trustedContactId?, shareLocation?, destination?` |
| POST | `/safety-timer/:id/check-in` | owner | Body: `status (completed\|cancelled)` |
| POST | `/safety-timer/:id/extend` | owner | Body: `minutes` |

If a timer expires without check-in, the scheduler notifies trusted contacts and campus security and emits `safety-timer:expired`.

## Notifications

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| GET | `/notifications` | auth | `{ items, unread }` |
| POST | `/notifications/:id/read` | auth | Mark one read |
| POST | `/notifications/read-all` | auth | Marks all read, returns `{ updated }` |

## Dashboards

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| GET | `/dashboard/student` | student | Unread alerts/notifications, active request, recent activity |
| GET | `/dashboard/staff` | staff | Counters, trends, recent queues, per-category breakdowns |

## Admin

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| GET | `/admin/users` | admin | Filters: `role, status, search` |
| POST | `/admin/staff` | admin | Body: `name, email, password, role (security\|medical\|admin), phone?, department?` |
| PATCH | `/admin/users/:id` | admin | `name?, role?, isActive?, department?, phone?` (cannot change own role/active state) |
| DELETE | `/admin/users/:id` | admin | Soft delete by default; `?hard=true` permanently deletes |
| GET | `/admin/audit-logs` | admin | Filters: `action, entity, search` |

## Uploads

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| POST | `/uploads` | auth | `multipart/form-data` with `file`. Returns `{ url }`. Images only, max `MAX_UPLOAD_MB`. Stored on disk or Cloudinary |

## Health

| Method | Path | Role | Description |
| --- | --- | --- | --- |
| GET | `/health` | public | `{ status, database, environment, uptime }` |

## Realtime (Socket.IO)

Connect to `http://localhost:4000` with `auth: { token }`. The server joins the socket to `user:<id>`, `role:<role>` and (for staff) the `staff` room, then emits `connected`.

Events emitted by the server:

| Event | Payload |
| --- | --- |
| `emergency:new` / `emergency:update` | public emergency payload |
| `medical:new` / `medical:update` | public medical payload |
| `incident:new` / `incident:update` | incident payload |
| `alert:new` / `alert:update` / `alert:removed` | alert payload / `{ id }` |
| `lostfound:new` / `lostfound:update` / `lostfound:removed` | item payload / `{ id }` |
| `claim:new` / `claim:update` | claim payload |
| `locations:update` | `{ changed: true }` |
| `safety-timer:expired` | timer + contacts notified |
| `notification:new` | notification payload |

Clients also poll key screens, so realtime is an optimisation rather than a hard dependency.
