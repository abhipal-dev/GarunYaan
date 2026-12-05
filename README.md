# GarunYaan

Mobile-first vehicle and fleet tracking platform using a smartphone GPS beacon, Fastify + WebSocket telemetry backend, and Next.js live map dashboard.

## Structure

- `shared/` — Shared TypeScript types for telemetry and vehicle state
- `backend/` — Fastify API, Zod validation, batch GPS ingestion, and WebSocket hub
- `web/` — Next.js live map and fleet view (`MapLibre GL`)
- `mobile/` — React Native tracker services, duty UI, and Android foreground location service
- `infra/` — Docker Compose and PostgreSQL (`TimescaleDB` + `PostGIS`) schema

## Local Development

Install dependencies in `backend/` and `web/`, then run from the repo root:

```bash
npm run dev:backend
npm run dev:web
npm run simulate
```

- Web map: `http://localhost:3000`
- Backend health: `http://localhost:4000/v1/health`

## Database Setup (Optional / Production)

Start TimescaleDB + PostGIS and Redis when Docker is available:

```bash
docker compose -f infra/docker-compose.yml up -d
```
