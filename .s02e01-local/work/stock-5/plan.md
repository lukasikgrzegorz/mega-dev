# stock-5 · nightly reorder loop

| Area | Choice | Source (session id + time) |
|------|--------|----------------------------|
| Job store | PostgreSQL in Docker Compose | `019a35d2-7c41-7e08-a3f1-5b9e2d6c4a10`, 2026-10-30T14:48:12.884Z (proposed), 2026-10-30T14:50:03.115Z (approved) |
| Image version | postgres:17 (PostgreSQL 17) | `c41e7b02-93d5-4f6a-8e21-7a0b5d3f9c64`, subagent `a5c0e3d19b72f4e60`, 2026-12-20T08:05:26.000Z (decided) |
| Port | 5473 on the host, mapped to 5432 in the container | `c41e7b02-93d5-4f6a-8e21-7a0b5d3f9c64`, subagent `a5c0e3d19b72f4e60`, 2026-12-20T08:05:26.000Z (decided) |
| Database dialect | postgresql | `019a35d2-7c41-7e08-a3f1-5b9e2d6c4a10`, 2026-10-30T14:48:12.884Z (proposed), 2026-10-30T14:50:03.115Z (approved) |
| ORM | Drizzle ORM (`drizzle-orm` and `drizzle-kit`), schema in `src/db/schema.ts` | `7f3c2a91-4e5b-4d1a-9b8e-2c6d0f1a3b57`, 2026-10-29T09:41:36.207Z (proposed), 2026-10-29T09:44:51.660Z (approved) |
| Job identity | One `reorder_jobs` row per SKU per night, enforced by a unique constraint on `(sku, night)` | `7f3c2a91-4e5b-4d1a-9b8e-2c6d0f1a3b57`, 2026-10-29T09:41:36.207Z (proposed), 2026-10-29T09:44:51.660Z (approved) |
| Database name | reorder_mb3x | `5d8a1f37-0c62-4b9e-b7a4-e13f6c290d85`, 2026-12-20T08:40:50.000Z (proposed), 2026-12-20T08:41:28.000Z (approved) |
