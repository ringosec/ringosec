# Testing every third party

One command per environment. Each exits non-zero on failure and says what to fix.

| Command | Environment | Secret it needs | Where the secret lives |
|---|---|---|---|
| `npm run check:live` | Production (ringosec.com), or `SITE=<url>` | none | - |
| `npm run check:entitlement` | Stripe sandbox | `STRIPE_SECRET_KEY` (`sk_test_`/`rk_test_` only) | Local: macOS keychain `ringosec-stripe-sandbox`. CI: repo secret `STRIPE_SANDBOX_KEY` |
| `npm run check:accounts` (planned, [spec](https://github.com/ringosec/lab/blob/main/.sdlc/intents/accounts-app/spec.md)) | WorkOS staging + Stripe sandbox, the `ringosec` Worker on two localhost ports (site, accounts) | `WORKOS_API_KEY` (staging only), `WORKOS_COOKIE_PASSWORD`, `STRIPE_SECRET_KEY` (sandbox) | Local: macOS keychain `ringosec-workos-staging`, `ringosec-stripe-sandbox`. CI: repo secrets `WORKOS_STAGING_API_KEY`, `WORKOS_STAGING_COOKIE_PASSWORD`, `STRIPE_SANDBOX_KEY` |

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
| WorkOS | Sign-up, redirect back, profile edit, sign-out on every app | `check:accounts` | Staging environment; one throwaway sign-up user per run (deleted at the end) plus the workos `member` user |
| PostHog | Allowed by CSP | `check:live` | Events themselves: PostHog MCP, project 823769 |

Never test with a live card or a real purchase: the sandbox runs the same code with Stripe's test cards.

## Not yet covered

- **GitHub App sign-in (app 6258062):** no check until the App's private key is stored as a repo secret.
- **WorkOS:** `check:accounts` is specified, not built yet.

## Adding a third party

Add its row to `foundation/strategy/third-parties.md`, its test data to `test/fixtures.json`, and its check
to one of the two scripts. A service with no check is not done.
