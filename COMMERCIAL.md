# Launching AnUIme commerce

Use Node 24+, Bun 1.3.13 and Vite+. Run vp install, vp dev, vp test run src/shop/catalog.test.ts, and vp build. Keep the commercial checkout separate from this public repository. Only the private release job writes premium assets.

## Provision a preview

1. Apply supabase/migrations/20261216_shop.sql in a dedicated Supabase project. Enable email magic links and GitHub auth. Allow the site origin and /login with query parameters in redirect settings. Set SHOP_ORIGIN to your exact origin without a trailing slash.
2. Copy shop.env.example to .env.local for local development. VITE\_ variables are public. Supply identical server variables in deployment settings. Use separate Supabase projects, Stripe environments and keys for test and live. Add verified admin UUIDs to SHOP_ADMIN_IDS separated by commas without spaces. Use a verified Resend sender and an operator inbox.
3. Create Stripe products for Pro USD 49 and Agency USD 299 recurring each year and Kira USD 79, Mochi USD 99 and Atlas USD 149 one time. Set the five price IDs. Enable billing portal billing updates and end-of-period cancellation. Disable portal plan swaps. Set the tax and receipt options for your business.
4. Add a signed webhook at /api/stripe receiving checkout.session.completed, checkout.session.async_payment_succeeded, invoice.paid, invoice.payment_failed, customer.subscription.created, customer.subscription.updated, customer.subscription.deleted and charge.refunded. Keep the webhook API version consistent with the installed SDK. Use Stripe CLI forwarding to the same route locally.
5. Build, test and publish the premium packages to the private premium bucket using the separate private release job. Verify the four release rows and Pro registry JSON before taking payments. Do not commit private ZIPs, compiled previews containing commercial source or service keys here.
6. In Vercel use the existing TanStack Start build with the domain anuime.com. Test the preview URL with isolated keys before changing production. Disable purchases by unsetting price IDs if release verification fails.

## Operations

Use /admin for account lookup, access blocks and project status changes. Review Stripe for authoritative revenue, refund and failed invoice records. For custom work agree scope, rights and milestones in writing before manually creating an invoice in Stripe. Never collect card details via the brief. Admin tables show up to 100 rows each.

Verify a fresh account checkout in test mode, duplicate webhooks, delayed payment, renewal, cancellation, full refund, partial refund, team seats, download expiration, an unauthorized account, a revoked token and template ownership after Pro expiry. A partial refund leaves access intact. A fully refunded latest subscription invoice cancels that subscription. Reconcile missed events using Stripe event resend. Keep this endpoint separate from Atlas starter deployments.

Use a token generated in /account/library as a bearer header for GET /api/premium/pro. Configure the shadcn registry with a secret environment variable and URL https://anuime.com/api/premium/{name}. Never include tokens in URLs. Replacing a token invalidates its predecessor.

Before launch finalize commercial terms, refund and privacy policy, support contact and asset rights. Review API errors and webhook retries daily. Review paid conversion, recurring revenue, refunds, download counts and lead status at 30, 60 and 90 days.
