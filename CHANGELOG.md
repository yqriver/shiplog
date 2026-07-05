# Changelog

## v0.3.0.0 — 2026-07-05

### Added

- Automated worker scheduler using `node-cron` (`npm run worker:start`).
- `Dockerfile.worker` and `worker` service in `docker-compose.yml`.
- Sync run overlap guard via existing `SyncRun` table.
- Persisted `processedCount` and `failedCount` on `SyncRun`.
- `GET /api/sync/runs` endpoint for sync run history.
- Sync health indicator on dashboard (healthy / stale / failing / unknown).
- "Run now" button on `/sync-runs` for manual sync.
- Source badge distinguishing `cron` vs `manual` sync runs.

### Changed

- `runSync` accepts `triggeredBy` and returns `{ processed, failed }`.
- `POST /api/sync` records `"manual"` and returns counts.
- `src/app/sync-runs/page.tsx` converted to server component with client "Run now" button.

### Tests

- Added `src/worker/scheduler.test.ts`.
- Added `src/lib/sync-status.test.ts`.
- Added `src/app/api/sync/runs/route.test.ts`.
- Updated `src/app/api/sync/route.test.ts`.

## v0.2.0.0 — 2026-07-05

### Added

- Multi-seller support: founder admin can create and list sellers at `/sellers`.
- Per-seller CSV upload via `?sellerId=` query parameter on `/api/import-csv`.
- Seller selector filter on dashboard, shipments, and alerts pages (`?sellerId=`).
- Per-seller WeCom webhook and alert email fallback with global env var fallback.
- Seller-scoped alert deduplication (`@@unique([sellerId, dedupeKey])`).
- New Prisma migration `20260705000001_add_seller_alert_email`.

### Changed

- `src/lib/seller.ts` expanded with `listSellers`, `getSellerById`, and `createSeller`.
- `src/lib/alerts/dispatch.ts` now loads seller config and routes alerts per seller.
- `src/lib/alerts/wecom.ts` accepts an optional webhook URL override.
- Dashboard, shipments, and alerts pages support seller filtering.
- Navigation includes a Sellers link.

### Tests

- Added `src/lib/seller.test.ts`.
- Added `src/app/api/sellers/route.test.ts`.
- Added `src/lib/alerts/dispatch.test.ts` for per-seller routing.
- Updated `src/app/api/import-csv/route.test.ts` for seller-scoped uploads.

## v0.1.0.0 — 2026-07-05

### Added

- Initial ShipLog release: CSV upload, shipment persistence, carrier sync, WeCom + email alerts, admin dashboard, Docker deployment.
