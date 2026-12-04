# Deploy: Supabase Free + Railway

Do these in order. Total time about 30 minutes. No keys go in git; they live in Railway variables.

## 0. Security first (5 minutes)

1. **Rotate the Paynow integration key.** An old key was committed to this repo's `.env.local.example` and is in git history. Paynow dashboard > Integrations > regenerate the key. Use the NEW key only in Railway variables.
2. **Make the GitHub repo private.** GitHub > repo Settings > General > Danger Zone > Change visibility.

## 1. Supabase (Free plan)

1. Use the existing Supabase project, or create one at supabase.com (Free plan).
2. SQL Editor > run, in order: `supabase/migrations/001_initial.sql`, `002_phase2.sql`, `003_phase3_payments.sql`, `004_devices_grading.sql`, `005_guest_checkout.sql`. Skip any that already ran on this project. 005 is required for checkout, the delivery code and runner approval.
3. Authentication > Providers > Email: for launch week turn **Confirm email OFF** (phone-first customers won't wait for an email link). Turn it on again later if you add email.
4. Authentication > URL Configuration: Site URL = your Railway URL (step 2.4). Add `<your-url>/auth/callback` to Redirect URLs.
5. Project Settings > API: copy the Project URL, the `anon` key and the `service_role` key (secret, server only).

Free plan note: Supabase pauses a Free project after 1 week with no activity. Live traffic prevents this. Add the nightly n8n backup (Day 5) as the safety net.

## 2. Railway (existing account)

1. Railway > New Project > Deploy from GitHub repo > `ayahkhumalo-zinhle/vendors-community`. Pick branch `mvp-7day` until it is merged to `main`.
   - To reuse an existing Railway service for this repo instead: open it > Settings > Source > connect this repo and branch.
2. Service > Variables, add:

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | from Supabase step 5 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from Supabase step 5 |
   | `SUPABASE_SERVICE_ROLE_KEY` | from Supabase step 5 |
   | `NEXT_PUBLIC_SITE_URL` | the public URL, no trailing slash (set after 2.4) |
   | `PAYNOW_INTEGRATION_ID` | Paynow dashboard |
   | `PAYNOW_INTEGRATION_KEY` | the NEW rotated key |
   | `PAYNOW_AUTH_EMAIL` | your Paynow account email (used when a customer gives none) |
   | `EVOLUTION_API_URL`, `EVOLUTION_INSTANCE`, `EVOLUTION_API_KEY` | existing Evolution server (leave blank until the Isibaya instance exists) |
   | `NOTIFY_DRY_RUN` | `true` until messages are tested, then `false` |
   | `NEXT_PUBLIC_SUPPORT_WHATSAPP` | digits with country code, e.g. `263771234567` |

3. Settings > Build: build command `npm run build`, start command `npm run start`. Railway's Nixpacks detects Next.js automatically.
4. Settings > Networking > Generate Domain. Copy the URL into `NEXT_PUBLIC_SITE_URL` (2.2) and Supabase Site URL (1.4). Redeploy.
5. Variables prefixed `NEXT_PUBLIC_` are baked in at build time, so **redeploy after changing any of them**.

## 3. Smoke test (in this order)

1. Open the URL: the home page shows the device grid (empty until you seed or load real stock).
2. Sign up a **seller** account in the app (Silver's login, or yours for now). Add Silver's real devices in Seller > Products, or run `supabase/seed_placeholder_devices.sql` for test devices.
3. Sign up two **runner** accounts (role: courier) with their WhatsApp numbers on the profile page. In Supabase > Table Editor > `profiles`, set `is_approved = true` for each runner you have checked (ID and selfie on WhatsApp). Unapproved runners see "Waiting for approval" and cannot take jobs.
4. Paynow dashboard: set the integration's Result URL to `<your-url>/api/payments/callback`.
5. Place a real $1 test order on the site as a guest (a $1 test device works). Pay with EcoCash. The tracking page should flip to "Payment received" on its own and show a 4-digit delivery code. You also get the code on WhatsApp once `NOTIFY_DRY_RUN=false` and Evolution is connected.
6. As the seller, the order appears under Incoming Orders (paid orders only). Mark it Preparing.
7. As an approved runner, open Jobs > Accept job (first to accept wins) and step through the statuses. At the last step you must type the customer's code. A wrong code is refused, and after 5 wrong tries the order locks.
8. Check the stock count of the device dropped by 1.

A request to the callback with a wrong signature returns 401 (Railway logs: `rejected: bad or missing hash`).

## 4. Brand swap

Edit `src/config/brand.ts` (name, promise, tagline, palette, logo path, support number). Redeploy. The whole UI follows.

## 5. Known gaps (be aware on launch day)

- Not yet automated: payouts to runner and supplier (pay by hand from the paid-orders list), stock sync from Silver's Sheet (edit stock in Seller > Products), IMEI and photo at pickup, warranty claim form (WhatsApp chat, log it by hand), nightly backup export.
- Refunds are manual from the Paynow wallet. Cancelling a paid order in the app does not refund automatically.
- Stock is reduced when an order is paid, with no reservation while a customer is paying. Two buyers paying for the last unit at once can oversell.
- Delivery code is 4 digits with 5 tries per order. Runner approval is a manual switch in Supabase.
- WhatsApp messages need `NOTIFY_DRY_RUN=false` and a connected Evolution instance. Until then they only print in the logs.
