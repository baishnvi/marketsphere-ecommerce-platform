# INC-003 — Stale stock after abandoned cart

## Symptom
Reserved stock never released; available count drifts down.

## Root cause
Abandoned cart reservations had no expiry.

## Fix
Reservation `expiresAt = now + 15m`; worker releases expired reservations every minute and writes stock ledger entry.

## Verification
Create reservation, wait past expiry (or set short TTL in test), run worker → reserved decremented.

## Prevention
Expiry job + monitoring on reserved/onHand ratio.