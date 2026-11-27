# INC-001 — Overselling on concurrent checkout

## Symptom
Two customers bought the last unit; both orders confirmed.

## Root cause
Non-atomic stock check: read `onHand` then update without locking; race window.

## Fix
Use `SELECT ... FROM Inventory WHERE variantId=$1 AND onHand-reserved >= $2 FOR UPDATE` inside a transaction; decrement reserved atomically; reservation expiry releases abandoned stock.

## Verification
`tests/checkout.test.ts` — two concurrent checkouts for 1 unit: one 201, one 409.

## Prevention
DB-level row lock + conditional update; concurrency test in CI.