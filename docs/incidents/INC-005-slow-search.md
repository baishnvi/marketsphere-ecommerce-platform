# INC-005 — Slow product search

## Symptom
Catalog search p95 > 2s on large catalog.

## Root cause
Full table scan with `ILIKE` on every request; no pagination/index.

## Fix
Add indexes on `title`, `status`, `categoryId`; paginate (limit/offset); optional Redis cache for hot queries; move to full-text search if needed.

## Verification
EXPLAIN shows index scan; load test confirms improvement.

## Prevention
Query budget + DB index review in PR template.