# INC-002 — Duplicate payment webhook creating duplicate order

## Symptom
Provider retries webhook; order marked paid twice / duplicate refund.

## Root cause
Webhook handler not idempotent; no unique constraint on provider event id.

## Fix
`PaymentEvent.providerEventId` unique; handler returns early if already processed; raw-body signature verification.

## Verification
Replay same webhook payload → second request returns `{ deduplicated: true }`, no state change.

## Prevention
Unique index + idempotent handler + signature check.