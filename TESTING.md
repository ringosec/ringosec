# Testing every third party

One command per environment. Each exits non-zero on failure and says what to fix.

| Command | Environment | Secret it needs | Where the secret lives |
|---|---|---|---|
| `npm run check:live` | Production (ringosec.com), or `SITE=<url>` | none | - |
| `npm run check:entitlement` | Stripe sandbox | `STRIPE_SECRET_KEY` (`sk_test_`/`rk_test_` only) | Local: macOS keychain `ringosec-stripe-sandbox`. CI: repo secret `STRIPE_SANDBOX_KEY` |
| `npm run check:cloudflare` | Local `wrangler dev` (local D1 + KV, Turnstile always-fail test secret) + Stripe sandbox | `STRIPE_SECRET_KEY` (test only) | Same keychain entry. Proven to fail when the Turnstile check is skipped |
| `npm run check` | Every package under `packages/`, through Turborepo (in-memory SQLite, no network) | none | - |

Test data (org names, test card, price lookup key, probe paths) is in [`test/fixtures.json`](./test/fixtures.json).
Change it there, never inline in a script.

## What each third party is checked for

| Service | Flow | Checked by | How, in test mode |
|---|---|---|---|
| Stripe | Checkout opens a Team session tagged with the org | `check:entitlement` | Sandbox key, real Checkout Session, expired right after |
| Stripe | Entitlement: subscribed org is active, others are not | `check:entitlement`, `check:live` | Sandbox customer paying with test card `pm_card_visa`; live uses an org that never subscribed |
| Stripe | Bad checkout input never reaches Stripe | both | Sends invalid org and repo counts |
| Cloudflare | HTTPS redirect, WAF blocks probe paths | `check:live` | Plain requests |
| Cloudflare | Security headers allow only our outside hosts | `check:live` | Reads the CSP header |
| Cloudflare | Feedback board: posts stay hidden until approved, one vote per browser, rate limit, human check | `check` (rules), `check:cloudflare` (local Worker) | Real migration on local databases |
| Cloudflare | Support and survey: input rules, same-origin, rate limit, human check | `check` (rules), `check:cloudflare` (human check) | Real migrations on local databases |
| Cloudflare | `/admin` refuses missing, forged, expired and wrong-audience Access tokens, and everyone while unconfigured | `check`, `check:cloudflare` | Tokens signed by a key made for the run |
| Cloudflare | Alerts: new message or post, component down or recovered; a failed send loses nothing | `check` | Fake `EMAIL` binding |
| PostHog | Allowed by CSP | `check:live` | Events themselves: PostHog MCP, project 823769 |

Never test with a live card or a real purchase: the sandbox runs the same code with Stripe's test cards.

## Stripe billing scenarios

Every billing case the entitlement must answer right lives as one row in `test/fixtures.json`
(`stripe.scenarios`). `check:entitlement` runs them all in parallel on Stripe test clocks, which move
time forward a month in seconds, and deletes each clock afterwards (that removes its customer too).

| Scenario | Card or steps | Stripe leaves it | Entitled |
|---|---|---|---|
| `active` | `pm_card_visa` | active | yes, 3 repos |
| `declined` | `pm_card_chargeDeclined` | refuses the card, no subscription | no |
| `insufficient-funds` | `pm_card_chargeDeclinedInsufficientFunds` | refuses the card, no subscription | no |
| `expired-card` | `pm_card_chargeDeclinedExpiredCard` | refuses the card, no subscription | no |
| `3ds-required` | `pm_card_authenticationRequired` | incomplete | no |
| `3ds-on-setup` | `pm_card_authenticationRequiredOnSetup` | incomplete (no one there to approve) | no |
| `first-charge-fails` | `pm_card_chargeCustomerFail` | incomplete | no |
| `renewal-fails` | card starts failing, a month passes | past_due | yes (grace while Stripe retries) |
| `renewal-gives-up` | card fails, two months pass | canceled | no |
| `canceled` | canceled now | canceled | no |
| `cancel-at-period-end` | cancel at period end, a month passes | canceled | no |
| `seats-change` | quantity 3 → 5 | active | yes, 5 repos |

To reproduce one case by hand and keep it: `npm run stripe:scenario -- renewal-fails`. It prints the
org, customer, subscription and clock; ask `/api/entitlement?org=<org>` against a local worker, then
delete the clock in the Stripe dashboard (Billing → Test clocks). A new case is a new row: card or
steps, the status Stripe should reach, and whether that org should be entitled.

## Not yet covered

- **GitHub App sign-in (app 6258062):** no check until the App's private key is stored as a repo secret.
- **WorkOS:** planned, not built.
- **Cloudflare Access:** the application is live and `/admin` redirects to its sign-in, but a full sign-in is only proven in production, once the admin page is deployed.
- **Alert emails:** a real email from `alerts@ringosec.com` was delivered through the API on 2026-12-22. No check sends one through the Worker's `EMAIL` binding.
- **Support, survey and admin UI:** no automated browser check.
- **Turnstile on these forms:** none of the feedback, support or survey forms renders a widget, so setting `TURNSTILE_SECRET` would refuse all three.

## Adding a third party

Add its row to `foundation/strategy/third-parties.md`, its test data to `test/fixtures.json`, and its check
to one of the two scripts. A service with no check is not done.
