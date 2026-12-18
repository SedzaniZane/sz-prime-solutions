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

For a new environment, run the versioned SQL files in `supabase/migrations/` in order. The regression suite starts with only a minimal Auth fixture and then replays the full chain. Run `npm test` or `node --test tests/migration-replay.test.cjs` to check replay and snapshot restore with synthetic data.

Production records `atomic_request_update` as version `20261208092741`. The matching repository file was previously numbered `202612080001`; only the filename changed. Staging recorded migrations under a separate timestamp series. Compare the target's applied history and SQL before using CLI migration commands against it.

The synthetic PGlite restore validates the local data snapshot. Production recovery also needs an encrypted backup, a separate restore target and a recorded recovery test that covers database and stored objects.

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

The client portal reuses the project configured by the two public Supabase variables above. It does not use a service-role key. Leave self-service signup, password-recovery email delivery, Google sign-in and welcome email delivery off in production until the readiness checks below pass and production email delivery is configured.

1. Apply the new client invoice access migration using the existing migration process after checking the target environment's migration history. Use a non-production Supabase project with synthetic accounts and billing data when testing signup or invoice access.
2. In Supabase Auth URL Configuration, allow the exact production callback `https://szprimesolutions.co.za/account/confirm` and its signup and recovery variants ending in `?intent=signup` and `?intent=recovery`. Add the same three URLs for the chosen test deployment. In a test deployment set `CLIENT_AUTH_ORIGIN` to that deployment's origin. Signup links ask the client to confirm before consuming the verification token. The client can also enter the code or request a fresh email on the Check your email page. Older PKCE links can still complete in the browser used for signup. After deploying that page, install [the confirmation email template](../supabase/templates/confirmation.html) under Confirm sign up in Supabase. After deploying the recovery callback, install [the recovery email template](../supabase/templates/recovery.html) under Reset Password in Supabase. Keep email confirmation enabled and configure custom SMTP for delivery to clients.
3. Set `CLIENT_ACCOUNTS_ENABLED=true` in the test deployment to enable email login and recovery. Enable Supabase user registration and set `CLIENT_SIGNUP_ENABLED=true` to expose self-registration. Configure Supabase's Google OAuth provider and authorised callback in Google before setting `CLIENT_GOOGLE_ENABLED=true`.
4. Verify signup, email confirmation, sign-in, sign-out and password recovery with a synthetic client. If Google is enabled, test it too. Confirm that non-staff users are denied Operations access and that staff sign-in and MFA still work. Confirm that two synthetic clients see only their own invoice summaries and that sandbox invoices never appear.
5. To link an existing customer, a database administrator must verify the account holder against the intended CRM record and insert the specific Auth user UUID and CRM customer UUID into `public.client_customer_links` using a trusted admin connection. Never auto-link by email. Review and remove a link before changing which customer record an account represents. Use a synthetic live-mode fixture solely in the isolated database to test what clients can see.

The dashboard links to the existing website enquiry flow and shows the original totals of linked invoices. Clients can request an invoice copy by email. Staff PDFs, outstanding balances, payment records and internal customer notes stay in Operations.

### Client profile and email choices

Apply `202612100001_client_profiles.sql` after the client invoice migration and verify it in staging before opening the client portal. Registration keeps the name and verified email in Supabase Auth. After signing in, clients can store optional profile, contact and service-address details. Account profiles belong to the verified Auth user and are independent of staff-managed customer records and invoice links.

The profile has separate unchecked email preferences for SZ Promos and birthday greetings. The birthday setting retains only month and day when enabled. Changes produce access-restricted events with the wording version and time. Review the published privacy wording and the electronic direct-marketing consent text before any mailing. Signup, login, invoice and other account emails stay independent of those choices.

Birthday and promotional sends are planned. For a birthday sender, confirm staff use a separate opt-in from the staff directory and that client greetings use current consent and the verified email. Use Johannesburg dates, define the 29 February behaviour, and prevent duplicate sends when a job is retried. Keep mailing inactive until these behaviours and unsubscribe handling have been tested.

The client portal accepts passwords of at least eight characters with lowercase and uppercase letters, a digit and a supported symbol. Set the Supabase Auth minimum password length to eight and select the matching four-character-class requirement for the environment where the portal is enabled. Optional signup cell numbers are normalised to international format as contact details. Email remains the verification channel until a staging SMS provider is provisioned and a single-account flow is validated.
