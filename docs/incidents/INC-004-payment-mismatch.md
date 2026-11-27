# INC-004 — Payment/order amount mismatch

## Symptom
Captured amount differs from order total.

## Root cause
Client-supplied amount trusted instead of server-computed total.

## Fix
Payment amount always derived from `order.totalPaise` on the server; provider amount compared before capture.

## Verification
Attempt capture with tampered amount → server uses order total.

## Prevention
Never trust client money; audit log on capture.