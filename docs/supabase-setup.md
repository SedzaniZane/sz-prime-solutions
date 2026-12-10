# Supabase Setup

## Project
Use the SZ Prime Solutions Supabase project.

## Required public environment variables

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

The publishable key is safe for browser use when Row Level Security is correctly configured.

## Secret variables

```env
SUPABASE_SERVICE_ROLE_KEY=...
```

Never expose the service role key in client code, screenshots, commits or `NEXT_PUBLIC_*` variables.

## Database initialization

Run `supabase/schema.sql` in the Supabase SQL Editor.

Before production use, apply Row Level Security policies and staff authentication.

## Immediate validation

After the schema runs, confirm these tables exist:

- customers
- service_requests
- partners
- quotations
- payments
- partner_assignments
- customer_notes
- request_events

## Client portal rollout

The client portal reuses the project configured by the two public Supabase variables above. It does not use a service-role key. Leave the three client flags off in production until the readiness checks below pass on an isolated environment.

1. Apply the new client invoice access migration using the existing migration process after checking the target environment's migration history. Use a non-production Supabase project with synthetic accounts and billing data when testing signup or invoice access.
2. In Supabase Auth URL Configuration, allow the exact production callback `https://szprimesolutions.co.za/account/confirm` and its recovery variant ending in `?intent=recovery`. Add the same two URLs for the chosen test deployment. In a test deployment set `CLIENT_AUTH_ORIGIN` to that deployment's origin. Signup confirmation uses PKCE and opens in the browser that started signup. After deploying the recovery callback, install [the recovery email template](../supabase/templates/recovery.html) under Reset Password in Supabase. Keep email confirmation enabled and configure custom SMTP for delivery to clients.
3. Set `CLIENT_ACCOUNTS_ENABLED=true` in the test deployment to enable email login and recovery. Enable Supabase user registration and set `CLIENT_SIGNUP_ENABLED=true` to expose self-registration. Configure Supabase's Google OAuth provider and authorised callback in Google before setting `CLIENT_GOOGLE_ENABLED=true`.
4. Verify signup, email confirmation, sign-in, sign-out and password recovery with a synthetic client. If Google is enabled, test it too. Confirm that non-staff users are denied Operations access and that staff sign-in and MFA still work. Confirm that two synthetic clients see only their own invoice summaries and that sandbox invoices never appear.
5. To link an existing customer, a database administrator must verify the account holder against the intended CRM record and insert the specific Auth user UUID and CRM customer UUID into `public.client_customer_links` using a trusted admin connection. Never auto-link by email. Review and remove a link before changing which customer record an account represents. Use a synthetic live-mode fixture solely in the isolated database to test what clients can see.

The dashboard links to the existing website enquiry flow and shows the original totals of linked invoices. Clients can request an invoice copy by email. Staff PDFs, outstanding balances, payment records and internal customer notes stay in Operations.
