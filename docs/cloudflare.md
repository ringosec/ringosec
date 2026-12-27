# Cloudflare free services

Each service is bound only once it has a first consumer. `npm run check:cloudflare` exercises the bound ones locally.

| Service | Status | Job |
|---|---|---|
| Static assets | live | The Next.js export in `out/` |
| Cron Trigger | bound | Every 15 minutes, `probe()` in worker.mjs checks site, entitlement and checkout |
| D1 `ringosec` | bound | `components` and `incidents` for `/api/status` (migrations/) |
| KV `ringosec-entitlement-cache` | bound | Entitlement answers for 5 minutes |
| Turnstile | off | The Worker checks it on Checkout, feedback, support and survey. No page renders the widget yet |
| Web Analytics | dashboard toggle | Cookieless page views, beside PostHog |

Do not set `TURNSTILE_SECRET` in production until all four forms render the widget. With the secret set and no
widget, every one of them is refused.

## Not bound yet: first consumer for each

| Service | Add when |
|---|---|
| R2 | Scan reports or SBOMs need storing (the Action uploads one per run) |
| Durable Objects | A per-org counter must be exact, e.g. metering scans against the repo count |
| Queues | Stripe webhooks arrive and must be handled after a fast 200 |
| Email Routing | The ringosec.com mailbox exists (support@, forwarding only) |
| Zero Trust Access | An internal admin page exists |
| Workers AI | A scan finding needs a plain-language summary |
