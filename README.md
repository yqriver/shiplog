# ShipLog

Shipment exception alerts for cross-border e-commerce sellers.

## Tech stack

- Next.js 16.2.10 + React 19 + TypeScript strict
- Tailwind CSS v4
- Prisma 7.8.0 + PostgreSQL
- Vitest + @testing-library/react

## Getting started

1. Copy `.env.example` to `.env` and fill in the secrets.
2. Start PostgreSQL and run the initial migration:
   ```bash
   npx prisma migrate dev --name init
   ```
3. Install dependencies and run the dev server:
   ```bash
   npm install
   npm run dev
   ```

## Available scripts

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm test` — Vitest in watch mode
- `npx vitest run` — run tests once

## Phase 1 roadmap

1. **Week 1** — Project scaffold, schema design, CSV parser, admin upload UI.
2. **Week 2** — Postgres provisioning, Prisma client, founder-only auth, CSV persistence.
3. **Week 3** — Carrier adapter, tracking aggregator integration, worker scheduler.
4. **Week 4** — WeCom + email + screenshot alerts.
5. **Week 5** — Admin hardening, tests, deployment.
