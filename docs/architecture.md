# Architecture

## Services
- **web** (Next.js 15, App Router, TS, Tailwind) — storefront, seller console, admin.
- **api** (Express, TS, Prisma) — commerce system of record, auth, RBAC, orders, inventory, payments, returns, settlements.
- **pricing** (FastAPI) — pricing/fee engine, catalog normalization, recommendations.
- **postgres** — system of record.
- **redis** — cache, rate-limit, job queue.
- **worker** — reservation expiry, outbox processing.

## Data flow
```mermaid
flowchart LR
  B[Browser] --> W[Next.js web]
  W -->|REST + JWT| A[Express API]
  A --> P[(PostgreSQL)]
  A --> R[(Redis)]
  A -->|HTTP| F[FastAPI pricing/recs]
  A --> Q[Worker: expiry/outbox]
  Q --> P
  Q --> R
```

## Service boundaries
- Express owns all transactional commerce state and authorization.
- FastAPI is stateless: pricing rules, commission math, catalog normalization, recommendations.
- All money in integer paise; no floats.

## Concurrency & correctness
- Inventory reservation uses `SELECT ... FOR UPDATE` and conditional `onHand - reserved >= qty`.
- Idempotency keys on orders and provider event ids on payments.
- Order/payment/return state machines enforce allowed transitions.