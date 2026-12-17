# SZ Prime Solutions — Project Memory

## PR42 staging webhook replacement · 17 December 2026 SAST

- The earlier staging secret's masked ending matched the Yoco documentation example, strongly suggesting a sample value had been configured rather than the provider-issued signing secret.
- With owner approval, registered a new Checkout API subscription in test mode for the canonical PR42 webhook endpoint with a distinct staging-v2 query identifier. Registration returned HTTP 201 for payment.succeeded, refund.succeeded and refund.failed; the actual issued signing secret was transferred directly into the existing secret-marked Netlify branch override and its masked ending verified. No secret values are recorded here.
- Production and other deployment-context defaults were left unchanged. The prior staging subscription and existing checkout records were preserved pending verification.
- Redeploy PR42 and require a new provider-signed sandbox event to confirm successful acceptance and idempotent invoice settlement. The previously completed R2 and R40 test checkouts remain a separate reconciliation investigation; do not forge an event, discard the checkout, or manually mark paid.

## PR42 webhook signature diagnostic · 17 December 2026 SAST

- Security/regression workflow #248 passed, including the new fail-closed diagnostic tests.
- Subsequent real provider retries received HTTP 403. PR42 function logs identify `signature_mismatch` with `secretHadOuterWhitespace: false`; the exact subscription key/runtime mismatch or signing-input discrepancy still needs resolution.
- Authenticated Yoco Checkout GET confirmed the R40 synthetic checkout as completed, amount 4000 cents, ZAR, test mode, payment ID present. Both R2 and R40 staging payment rows remain pending/created with no persisted payment or webhook event IDs. No live charges, manual settlements, or checkout discards were performed.
- The registered staging test webhook exists and points to the intended PR42 endpoint. Checkout API webhook listing does not return the signing secret; recover the original subscription secret securely or explicitly replace the staging-only subscription, and preserve historical payment evidence. Require genuine signed delivery and verified settlement before declaring acceptance.

## PR42 Yoco reconciliation retest · 17 December 2026 SAST

- A second sandbox checkout for a synthetic R40 invoice displayed Yoco's success page and returned to the correct PR42 invoice route with `payment_return=success`. Preview redirect isolation passed the hosted retest.
- Staging Supabase still showed payment status `pending`, checkout status `created`, mode `test`, and no stored Yoco payment or webhook event ID. Invoice remained unpaid with R0 received and R40 outstanding.
- Netlify Observability recorded two POST requests to `/api/yoco/webhook` returning HTTP 403 during the retest. Delivery reached the preview, but acceptance/reconciliation failed. Investigate webhook signing-secret configuration and verification; exact cause is not yet confirmed.
- Preserve both existing sandbox checkout records; do not discard, pay again or manually mark paid based on the redirect. Verify a correctly authenticated provider event, a single recorded payment, paid state and zero balance before concluding the test. Keep live billing disabled and PR42 draft.
- Future invoice layout: put EFT/Nedbank details beside the Yoco payment option on live invoices, including payment reference (invoice number) and PayShap; exclude real bank details from sandbox documents and do not commit banking credentials or secret values.

## Yoco sandbox payment checkpoint · 17 December 2026 SAST

- Owner confirmed PR42 Operations admin access; issued `SZQ-202612-PC-0001` and sandbox invoice `SZI-202612-0001` for R2, with zero initial receipts and R2 balance. Yoco displayed Payment successful after the test checkout. No live payment was intended.
- Yoco returned to the production login URL rather than the canonical preview. Root cause: applicationOrigin falls back to the production domain when APP_URL is unset. This patch uses trusted Netlify build-time deployment metadata to isolate preview/branch return URLs, refuses unavailable or mismatched preview metadata, and preserves production behaviour. Already-created Yoco checkout URLs cannot be retroactively changed by this patch.
- Pending: reopen the existing staging invoice, verify authenticated signed webhook delivery, persisted payment reference, paid status and zero balance. Do not retry the payment, discard the reservation or manually settle it based on the browser success page. Keep live billing disabled.

## Staging authentication checkpoint · 17 December 2026 SAST

- Yoco Explorer test checkout succeeded; hosted invoice attachment still requires a fresh end-to-end staging retest. PR #42 remains draft, live billing disabled.
- Owner demonstrated successful manual client sign-in in preview #36; a prior existing session also reached Operations as active staging admin. Fresh browser-based staff password sign-in had failed in #36 and #42.
- Source inspection found a production-only Supabase origin hardcoded in the Content Security Policy. This is incompatible with browser authentication against the staging project. PR #42 changes CSP to use only the deployment's validated hosted Supabase origin and moves Operations password sign-in to the server, retaining the existing staff role and MFA gate.
- Hosted validation pending: fresh incognito Operations sign-in, anonymous/non-staff denial and MFA challenge; then create a fresh R2 sandbox invoice, verify Yoco checkout, test payment, webhook, payment record, balance and paid state. Do not enable live billing or use real cards.
- Next independent deliverables: isolated production backup recovery exercise; PR #41 conflict reconciliation; support assistant with knowledge-based first response and explicit human escalation. Keep AI and outbound email credentials optional until approved.

## Payment diagnostic checkpoint · 17 December 2026 SAST

- Official Yoco API Explorer created a R10 test checkout using the merchant's Checkout API test secret; no funds moved.
- Netlify canonical project `sz-prime-solutions-sd53`, preview #42: test credential saved, masked suffix matched the merchant portal, and the owner added a branch-specific override. Regular rebuild and cache-free branch rebuild completed, but the existing R2 synthetic invoice checkout continued to return "Invalid API key". Matching suffixes do not establish equality of full runtime credentials.
- PR #42 diagnostic change normalises outer key whitespace, validates format before provider access, keeps the live gate closed, reports only allowlisted deployment context, mode, whitespace flag and HTTP status on errors, and suppresses provider error bodies. No raw keys, tokens or response contents are logged. CI and hosted runtime retest required. Webhook configuration and payment reconciliation remain unverified.
- Security/regression workflow #236 passed and canonical Netlify preview was ready for the first diagnostic commit. The same original error remained; no Yoco diagnostic warning was observed in the available preview function log. This may be a separate Supabase RPC error or a stale runtime; a follow-up distinguishes reservation, payment load and attachment errors without emitting raw provider responses. Verify the new hosted error before assigning a root cause.
- No production deployment, credential changes by the assistant, real payment or refund. Preserve the synthetic invoice and continue independent roadmap work; no live activation.

## Release continuation checkpoint · 15 December 2026 SAST

- Production: Netlify project `sz-prime-solutions-sd53`, custom domain https://szprimesolutions.co.za, tracking `main`. Vercel is legacy hosting; preserve the R0 recurring-hosting decision.
- PR #36 (client portal and structured quote requests) and #43 (production build fix) merged on 10 December; #44 (clear quote links and roadmap) merged on 14 December. The portal has shared authenticated navigation, My requests and scoped invoice summaries. Self-service registration/recovery/welcome emails remain disabled until production email is configured.
- Resume [PR #42](https://github.com/SedzaniZane/sz-prime-solutions/pull/42), branch `chore/cleaning-pilot-release-check`. At checkpoint commit `f972b4d`, GitHub security/regression run 207 passed; canonical Netlify preview was ready, secondary Netlify project failed, and PR was draft but mergeable. This is not a production release.
- [PR #41](https://github.com/SedzaniZane/sz-prime-solutions/pull/41) remains open and GitHub reported it not mergeable. It incorporates earlier #42 work, but must be reconciled against current main and the latest #42 before merging; preserve the #44 quote wording and avoid duplicate migrations. Review privacy publication gates separately.
- Controlled Pristine Cleaning staging pilot covered enquiry, quote/invoice PDFs, sandbox EFT/mixed payments, scheduling and completion. Migration replay and synthetic snapshot restore passed. Actual production recovery remains unproven.
- Last paused task: Supabase Free-plan hosted backup/restore limitations; investigate an encrypted logical dump and isolated PostgreSQL restore without changing production. Record recovery evidence, including Auth and storage scope or exclusions. Never commit backup contents or credentials.
- Yoco test checkout and official API Explorer both returned HTTP 401 on 15 December; support escalation already sent. The R2 synthetic checkout remains awaiting payment. Repeat card/wallet/webhook/refund checks only after credential resolution. Live payment activation stays off.
- Continue independent work: invitation-only client acceptance, cross-page session and request persistence, two-account isolation, mobile/keyboard checks, performance measurement, intake ownership and response targets. Resend and Claude remain deferred. Store remains a separate future workstream.
- Wider ecosystem backlog from prior discussions: licence/security review of the fork inventory, master toolbox and agent documentation, Tech Hub AI Starter Package, and separate commerce validation. Do not use CSIR/NWU-owned research, code or confidential assets for commercial work.
- Source of delivery order: [roadmap](roadmap.md); interface conventions: [DESIGN.md](../DESIGN.md). Historical milestones below are not a substitute for the current release gates.

## Canonical company structure

**Parent company:** SZ Prime Solutions (Pty) Ltd

**Final operating units:**
1. SZ Prime Living Accommodations
2. SZ Prime Relocations
3. SZ Pristine Cleaning
4. SZ Prime Plug-Connect
5. SZ Prime Facilities
6. SZ Prime Tech Hub
7. SZ Prime Business Solutions

These names are final for active platform development and should be used consistently across the website, CRM, database, WhatsApp flows, quotations, invoices, dashboards, documentation and future automations.

Legacy ZaNdou names are retired from the active architecture and should only appear in archived historical material where necessary.

## Canonical internal identifiers

- prime_living
- prime_relocations
- pristine_cleaning
- prime_plug_connect
- prime_facilities
- prime_tech_hub
- prime_business_solutions

## Current platform stack

- GitHub: SedzaniZane/sz-prime-solutions
- Frontend: Next.js + TypeScript
- Hosting: Netlify production and deploy previews, with Vercel as the legacy host
- Database/Auth: Supabase PostgreSQL + Supabase Auth
- Security: Row Level Security + staff_profiles
- Production operations route: /ops
- Staff login route: /login

## Current platform status

- Production website deployed on Netlify
- Supabase production database connected through GitHub migrations
- Staff authentication operational
- First administrator profile operational
- Operations dashboard reads live CRM data
- Customer/service data currently at initial/empty state
- First CRM write workflow implemented: staff-facing Customer + Service Request intake
- Intake wording explicitly distinguishes customer data from staff/admin data
- South African mobile numbers and customer emails are validated server-side and mobile numbers are normalised to +27 format
- Submit state prevents accidental repeated request creation
- Intake operation creates customer, service request and initial audit event atomically
- Request detail/customer profile workspace implemented
- Staff can edit customer contacts, reassign business units, change request status and service details
- Internal customer notes and request event history are visible per request
- Quotation workflow supports priced line items, additional fees, calculated totals, validity dates and draft/sent states
- Each quotation receives an SZQ reference number and has a printable SZ Prime-branded document view suitable for browser Print → Save as PDF
- Customer approval is tracked as pending, accepted or declined; accepted quotations advance the request to awaiting_payment
- Sent quotations move requests into the quoted stage and create audit events
- The public enquiry form supports optional Google Maps pins alongside a human-readable suburb or town
- Yoco payment foundation implemented: accepted quotations can create server-side hosted Checkout API sessions; pending payments are stored against quotations and requests
- Yoco webhook verification uses timestamp replay protection plus HMAC-SHA256 signature validation before CRM payment updates
- Successful verified payments move requests to a distinct paid stage; scheduling remains a separate operational action
- Yoco test credentials have been obtained from the Yoco Checkout API console; the actual key values must never be stored in GitHub, project documentation or chat memory
- Required private deployment secrets: YOCO_SECRET_KEY, YOCO_WEBHOOK_SECRET and SUPABASE_SERVICE_ROLE_KEY
- Manual Yoco Payment Links remain a fallback option until Checkout API live credentials/domain verification are complete
- Scheduling/job workflow implemented: paid requests can be scheduled with start/end times, internal staff or Plug-Connect partner fulfilment, operational notes and job lifecycle tracking
- Jobs have a dedicated operations list and job workspace; progress updates synchronise the service-request lifecycle through scheduled, in_progress, completed or cancelled
- Partner-scheduled jobs also create/update Plug-Connect partner assignment records
- Next build priority: payment dashboard/detail view, customer feedback after completion, dedicated generated PDF files, test-data cleanup controls and cross-request customer history

## Operating principle

One company, one customer relationship, multiple specialised solutions.

## Product development principle

Build internal SZ Prime systems first, validate them operationally, then package proven capabilities through SZ Prime Tech Hub for external clients.

## Yoco sandbox verification and billing follow-up

- On 12 November 2026, the R5.00 test checkout for quotation `SZQ-E28BCDE0` succeeded through Apple Pay. Supabase records payment and service request status as paid, with a `payment_succeeded` event at 21:00:46 SAST (19:00:46 UTC).
- The quotation page shows a prominent payment confirmation based on the stored payment status, including the payment method where recorded and the paid timestamp in SAST. Test payments carry a sandbox label.
- Quotation PDF export opens the browser print dialog. The quotation remains the printable document.
- Future invoicing requirement: support South Africa’s 15% standard VAT on applicable supplies once SZ Prime Solutions’ VAT registration is confirmed. Show the supplier VAT number, net amount, VAT amount and gross total on tax invoices. Use the same stored amounts for the customer document and checkout. Reference: https://www.sars.gov.za/tax-rates/other-taxes/ and https://www.sars.gov.za/businesses-and-employers/government/tax-invoices/

## Billing documents

- New quotations use SZQ-YYYYMM-UNIT-NNNN, allocated by business unit and South African calendar month. The unit codes are PC (Cleaning), LA (Living Accommodations), RE (Relocations), PL (Plug-Connect), FA (Facilities), BS (Business Solutions) and TH (Tech Hub).
- An accepted quotation can issue one invoice. It snapshots the customer details, line items and totals, and displays matching settled payments separately. Sandbox invoices are visibly labelled. The portal lists invoices and offers browser PDF export using the document reference as the suggested filename.
- Quotations and invoices show standard totals. Tax handling is deferred pending company registration confirmation.
