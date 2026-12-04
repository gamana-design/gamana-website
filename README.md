# GAMANA Website

Next.js 15 App Router project written in TypeScript and styled with Tailwind CSS.

## Project layout

- `src/app/` — pages and HTTP routes.
- `src/app/api/` — server endpoints grouped by feature.
- `src/components/` — reusable page and interface components.
- `src/lib/` — validation, data access, payment, fulfilment, and session logic.
- `src/data/` — local catalogue and editorial content.
- `tests/` — automated behavior and safety checks.
- `docs/api-security.md` — API boundaries and credential-handling rules.
- `docs/razorpay-checkout.md` — developer reference for payment setup.

## Local checks

Install the locked dependencies, then run:

```text
npm test
npm run typecheck
npm run build
npm audit
```

## Environment settings

`.env.example` lists setting names without values. Put local values in `.env.local`;
never commit credentials or passwords. Keep private settings out of any variable
whose name starts with `NEXT_PUBLIC_`. The local Qikink example uses sandbox.

## API boundaries

Storefront endpoints return public fields only. Admin endpoints check a signed
session. Payment requests check signatures. The Qikink test-order action is
sandbox-only. See `docs/api-security.md` before changing an endpoint or secret.
