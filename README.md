# ShipLog

Shipment exception alerts for cross-border e-commerce sellers.

## Tech stack

- Next.js 16.2.10 + React 19 + TypeScript strict
- Tailwind CSS v4
- Prisma 7.8.0 + PostgreSQL
- Vitest + @testing-library/react
- WeCom webhook + SMTP email fallback

## Getting started (local)

1. Copy `.env.example` to `.env` and fill in the secrets.
2. Start PostgreSQL:
   ```bash
   docker compose up -d postgres
   ```
3. Run migrations (including Phase 2 and Phase 3) and seed the founder seller:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```

   For local development with a running Postgres, you can also use:
   ```bash
   npx prisma migrate dev
   npm run db:seed
   ```
4. Install dependencies and run the dev server and scheduler:
   ```bash
   npm install
   npm run dev          # web app on :3000
   npm run worker:start # scheduler in another terminal
   ```

Open [http://localhost:3000](http://localhost:3000) and sign in with `FOUNDER_USERNAME` / `FOUNDER_PASSWORD`.

## Available scripts

- `npm run dev` — dev server
- `npm run build` — production build
- `npm start` — production server
- `npm run lint` — ESLint
- `npm test` — Vitest in watch mode
- `npx vitest run` — run tests once
- `npm run db:generate` — regenerate Prisma client
- `npm run db:migrate` — run Prisma migrations
- `npm run db:seed` — seed the founder seller
- `npm run db:studio` — open Prisma Studio
- `npm run worker:sync` — run one sync pass manually
- `npm run worker:start` — start the scheduled worker

## Deployment

### Docker Compose (recommended for self-hosting)

```bash
docker compose up --build -d
```

This starts the Next.js app, PostgreSQL, and the scheduled worker. Update `.env` values in `docker-compose.yml` before deploying.

### Managed Postgres (Railway, Supabase, Neon, etc.)

1. Set `DATABASE_URL` to your managed Postgres connection string.
2. Run migrations and seed:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
3. Build and start the web app:
   ```bash
   npm run build
   npm start
   ```
4. Start the scheduler in a separate process or use your platform's cron:
   ```bash
   npm run worker:start
   ```

### Scheduler configuration

| Variable | Purpose | Default |
|----------|---------|---------|
| `CRON_SCHEDULE` | Cron expression for automatic sync | `*/15 * * * *` |
| `SYNC_STALE_AFTER_MINUTES` | Only sync shipments stale by this many minutes | `30` |
| `SYNC_LIMIT` | Max shipments per sync run | `100` |
| `SYNC_STUCK_THRESHOLD_DAYS` | Days without update before stuck alert | `7` |
| `SYNC_STALE_THRESHOLD_MINUTES` | Minutes before dashboard shows sync as stale | `60` |

### Required secrets

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `FOUNDER_USERNAME` | Admin login username |
| `FOUNDER_PASSWORD` | Admin login password |
| `SESSION_SECRET` | `iron-session` signing key (32+ chars) |
| `TRACKING_AGGREGATOR_API_KEY` | 17track/AfterShip API key |
| `WECOM_WEBHOOK_URL` | WeCom group bot webhook |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` | Email fallback |
| `FROM_EMAIL` / `OPERATOR_EMAIL` | Alert sender and fallback recipient |
| `CRON_SCHEDULE` | Cron expression for automatic sync |
| `SYNC_STALE_AFTER_MINUTES` | Only sync shipments stale by this many minutes |
| `SYNC_LIMIT` | Max shipments per sync run |
| `SYNC_STUCK_THRESHOLD_DAYS` | Days without update before stuck alert |
| `SYNC_STALE_THRESHOLD_MINUTES` | Minutes before dashboard shows sync as stale |

## Phase 3 roadmap

1. **Automated worker scheduling** — `node-cron` scheduler, Docker Compose worker service, sync health UI, run counts, manual "Run now" button.

## Phase 2 roadmap

1. **Multi-seller support** — seller CRUD, per-seller CSV upload, per-seller alert channels, seller-scoped deduplication.

## Phase 1 roadmap

1. **Week 1** — Project scaffold, schema design, CSV parser, admin upload UI.
2. **Week 2** — Postgres provisioning, Prisma client, founder-only auth, CSV persistence.
3. **Week 3** — Carrier adapter, tracking aggregator integration, worker scheduler.
4. **Week 4** — WeCom + email + screenshot alerts.
5. **Week 5** — Admin dashboard, integration tests, Docker deployment.

## Production notes

- Rotate `FOUNDER_PASSWORD` and `SESSION_SECRET` monthly.
- Run `npm run worker:start` for scheduled syncs, or `npm run worker:sync` for one-off runs.
- Keep `LOG_LEVEL=info` unless debugging; logs are structured JSON.
- Back up your Postgres database regularly.
