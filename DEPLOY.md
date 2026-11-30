# Deploy: Supabase Free + Railway

Do these in order. Total time about 30 minutes. No keys go in git; they live in Railway variables.

## 0. Security first (5 minutes)

1. **Rotate the Paynow integration key.** An old key was committed to this repo's `.env.local.example` and is in git history. Paynow dashboard > Integrations > regenerate the key. Use the NEW key only in Railway variables.
2. **Make the GitHub repo private.** GitHub > repo Settings > General > Danger Zone > Change visibility.

## 1. Supabase (Free plan)

1. Use the existing Supabase project, or create one at supabase.com (Free plan).
2. SQL Editor > run, in order: `supabase/migrations/001_initial.sql`, `002_phase2.sql`, `003_phase3_payments.sql`, `004_devices_grading.sql`. Skip any that already ran on this project.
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
   | `EVOLUTION_API_URL`, `EVOLUTION_INSTANCE`, `EVOLUTION_API_KEY` | existing Evolution server (leave blank until the Isibaya instance exists) |
   | `NOTIFY_DRY_RUN` | `true` until messages are tested, then `false` |
   | `NEXT_PUBLIC_SUPPORT_WHATSAPP` | digits with country code, e.g. `263771234567` |

3. Settings > Build: build command `npm run build`, start command `npm run start`. Railway's Nixpacks detects Next.js automatically.
4. Settings > Networking > Generate Domain. Copy the URL into `NEXT_PUBLIC_SITE_URL` (2.2) and Supabase Site URL (1.4). Redeploy.
5. Variables prefixed `NEXT_PUBLIC_` are baked in at build time, so **redeploy after changing any of them**.

## 3. Smoke test

1. Open the URL: the home page should show the device grid (empty until you seed).
2. Sign up a seller account in the app (this becomes Silver's account for now).
3. SQL Editor > run `supabase/seed_placeholder_devices.sql`. Refresh the home page: 10 placeholder devices.
4. Open a device page: grade badge, warranty box and spec table show.
5. Paynow callback check: in the Paynow dashboard set the integration's Result URL to `<your-url>/api/payments/callback`. A real paid order should flip to `confirmed`; a request with a wrong hash returns 401 (see Railway logs: `rejected: bad or missing hash`).

## 4. Brand swap

Edit `src/config/brand.ts` (name, promise, tagline, palette, logo path, support number). Redeploy. The whole UI follows.

## 5. Known gaps (scheduled)

- Guest checkout (phone number, no account): Day 3. Until then the cart needs a sign-in.
- Runner dispatch, delivery code, payouts: Days 3-5.
- Warranty claim form/WhatsApp flow: Day 5.
- Stock sync from Silver's Google Sheet: Day 2.
