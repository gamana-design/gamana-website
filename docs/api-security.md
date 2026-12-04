# API and key safety

The website has a few internet-facing routes because the shop needs to show
products, accept checkout requests, and receive payment-provider notifications.
The route names and source code are visible in GitHub; private key values must
not be.

## Where code belongs

- `src/app/api/` contains the website's HTTP routes.
- `src/lib/` contains database, payment, fulfilment, validation, and session code.
- Keep provider secrets in server-side modules. Keep a `server-only` guard on
  files that read private credentials.

## Routes that must be public

These routes support normal customer actions. They return public shop content,
accept form entries, look up an order using its random order number, or validate
signed payment requests. They must not return provider secrets, customer
addresses, supplier costs, or supplier SKU values.

- `/api/products` returns the cleaned storefront catalogue only. It does not
  call Qikink.
- `/api/homepage` and `/api/site-settings` return public page content.
- `/api/contact` and `/api/subscribe` accept customer form entries.
- `/api/orders/track` returns limited delivery and payment status for a random
  order number; it does not return customer address or email. It queries Qikink
  only after finding the matching order in Supabase.
- `/api/admin/login`, `/api/order-access`, and `/api/orders/track` use bounded,
  per-IP in-memory throttles. These are best-effort per server instance; a
  distributed edge/WAF limit is still needed for enforcement across serverless
  instances.
- `/api/order-access`, `/api/orders`, `/api/payments/verify`, and
  `/api/payments/webhook` are reachable by the browser or Razorpay, but check a
  password session or a payment signature before continuing.

## Admin and private routes

- `/api/admin/*` requires a valid signed admin session. The browser cookie is
  HttpOnly, and protected responses are not cached.
- `/api/status` is for signed-in admins only. It reports a simple connection
  state and does not return database or provider error details.
- The Qikink admin test-order action is allowed only when `QIKINK_ENV` is set
  exactly to `sandbox`; it refuses to send a test order to the live service.
- Product data sent to shoppers is projected through `toStorefrontProduct`.
  It omits supplier costs and supplier SKU values.

## Private settings

- Use Vercel's private environment settings for service keys, passwords, and
  webhook secrets. Do not put their values in GitHub, source files, or screenshots.
- `SUPABASE_SERVICE_ROLE_KEY`, Razorpay secrets, Qikink credentials, admin
  passwords, and session secrets must never use a `NEXT_PUBLIC_` name.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are designed
  to be visible in a browser. The anon key is not the service-role key; database
  row-level security must continue to block anonymous access to private tables.
- `.env.example` contains blank settings for reference. `.gitignore` blocks
  environment-specific `.env` files from being added to Git.
- Local Qikink settings default to sandbox. Set live mode only in the private
  Production environment when real fulfilment is deliberately intended.
- Keep dependencies patched. The PostCSS override in `package.json` prevents
  Next.js from installing an older vulnerable copy; check `npm audit` after
  dependency updates.

This separation does not hide the website's required public routes. It keeps
private credentials and admin data on the server and checks sensitive actions
before they run.
