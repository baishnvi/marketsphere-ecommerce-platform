# INC-006 — Failed shipping callback

## Symptom
Shipment status stuck in CREATED; order not delivered.

## Root cause
Shipping provider callback endpoint not registered / signature mismatch.

## Fix
Register `/payments/webhook` and `/shipments` callback; verify provider signature; retry with backoff; manual reconcile endpoint for support.

## Verification
Send signed callback → shipment/order status updates.

## Prevention
Health check on callback URL; alert on stuck shipments > 24h.