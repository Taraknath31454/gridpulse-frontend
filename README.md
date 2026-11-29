# GridPulse frontend

Existing Next.js 16 / React / TypeScript application. All reachable screens use the existing API Gateway and real service responses. No production mock fallback or invented health endpoint is used.

## Local development

```cmd
git clone https://github.com/Taraknath31454/gridpulse-frontend.git
cd gridpulse-frontend
if not exist .env.local copy .env.example .env.local
npm ci
npm run dev
```

Open http://localhost:3000. Start the existing backend separately. Sign in with its configured ADMIN or USER account. No account password, database password or JWT signing key belongs in this frontend.

If `.env.local` already exists, preserve it. Set `NEXT_PUBLIC_API_BASE_URL=/` to use same-origin forwarding. `API_GATEWAY_URL` defaults to `http://localhost:8080` on the Next.js server.

## Production and later Docker Compose

```cmd
npm run lint
npm test
npm run build
set "API_GATEWAY_URL=http://localhost:8080"
npm start
```

Use Node.js 20.9 or newer, supported by this installed Next.js version. No external font download is required. Serve the deployed frontend over HTTPS.

The browser uses relative `/api/*` URLs by default. The Next.js route handler forwards only the five existing API prefixes to Gateway, preserves bearer headers/status codes and disables caching. It never connects to individual services or databases.

`API_GATEWAY_URL` is server-only and read at runtime. Docker Compose sets it to the Gateway service address without rebuilding browser assets.

`NEXT_PUBLIC_API_BASE_URL` is an optional browser override embedded **at build time**. Leave it `/` for deployment. A direct cross-origin Gateway URL requires the existing backend's CORS allowlist, currently limited to `http://localhost:3000`.

## Screens and exact APIs

| Screen | Existing Gateway APIs |
| --- | --- |
| Login | POST `/api/auth/login` |
| Dashboard | GET `/api/meters`, `/api/usage`, `/api/alerts` |
| Meters | GET/POST `/api/meters`; GET/PUT/DELETE `/api/meters/{id}` |
| Usage reports | GET `/api/usage`; GET `/api/usage/meter/{id}/report?from=...&to=...` |
| Alerts | GET `/api/alerts`; POST `/api/alerts/{id}/investigate`, `/acknowledge`, `/resolve` |
| Anomalies | GET `/api/anomalies`; POST `/api/anomalies/{id}/investigate`, `/resolve` |
| Settings | Local theme preference and current signed-in account; no invented settings API |

USER reads only. ADMIN also manages meters and uses the existing alert/anomaly transitions. Backend authorization remains authoritative. Meter forms validate required values, numeric ranges and IDs. Deletes require confirmation. Details use the real meter detail API.

JWTs stay in tab session storage. Logout, expiry and HTTP 401 return to login. HTTP 403 preserves the session and displays a permission error. Client claim checks support presentation; Gateway and services validate signatures. No refresh/revocation endpoint exists, so expiry requires another login.

## Data semantics

- Dashboard refreshes from the API every 30 seconds while visible. It does not simulate live readings.
- Dashboard power sums each meter's latest stored sample. Sample times may differ; this is not simultaneous live demand.
- Power lines show actual samples for one meter. Energy bars sum stored interval `energyKwh` by UTC day. Missing days are not filled with fake values.
- Report date filters cover inclusive UTC days, including PostgreSQL microsecond timestamps. Tables show local times; CSV retains original ISO timestamps and numeric values.
- Expected/observed anomaly values, difference and confidence come from Alert Service. No invented anomaly score is added.
- Missing data, empty results, service failures and validation errors have explicit states. No fake metrics appear while loading.
- `/energy-usage` shares the report screen. Older `/analytics`, `/grid-monitor` and `/system` URLs lead to the real reports, meters and settings screens.

The backend returns unpaginated collections. Report tables page locally at 25 rows; very large histories will need a separate backend pagination change.

Automated frontend tests cover bearer handling, claims/expiry, 401/403, stale responses, validation messages, contract paths, data calculations and runtime Gateway forwarding. Browser verification uses isolated copies of real Spring services with in-memory H2 for safe CRUD tests. PostgreSQL records are never test fixtures or mutation targets.

## Run with the backend

The complete Docker deployment needs both repositories in sibling folders. The backend Compose file builds this frontend from ../gridpulse-frontend.

~~~powershell
New-Item -ItemType Directory GridPulse-SOA
Set-Location GridPulse-SOA
git clone https://github.com/Taraknath31454/gridpulse-backend.git
git clone https://github.com/Taraknath31454/gridpulse-frontend.git
Set-Location gridpulse-backend
Copy-Item .env.docker.example .env
~~~

Set your local PostgreSQL passwords, ADMIN and USER account passwords, and JWT signing secret in gridpulse-backend/.env. Never commit that file. Start every service from the backend directory:

~~~powershell
docker compose up --build -d
~~~

Compose starts PostgreSQL 17, Eureka, Auth, Meter, Usage, Alert, Gateway, and this frontend. Open the site at http://localhost:3000; browser API calls pass through Next.js route handlers to Gateway at http://localhost:8080. Setup details, API routes, and test limits are documented in the backend repository README and TEST_REPORT.md.
