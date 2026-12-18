# SZ Prime Ecosystem Product Roadmap

## Production recovery exercise — 18 December 2026 (SAST)

- **PASS — owner-executed production logical backup and isolated recovery:** production PostgreSQL 17.11 to local PostgreSQL 17.12 on the owner's BitLocker-protected workstation. TLS server certificate verified; backup generated at approximately 10:46 SAST (08:46 UTC), exit code 0, 572,239 bytes. SHA-256 calculated locally. Archive inventory and full decode checks both returned 0.
- **PASS — recovery execution with documented compatibility patches:** isolated Docker network mode `none`, no published ports, fresh database from template0. Initial atomic restore failed due to managed event-trigger ownership; rollback confirmed empty target. Restored with only `ensure_rls` excluded from the TOC, exit code 0; recreated the trigger as its original `postgres` owner, aligned local database ownership to production, and proved auto-RLS on a transactionally rolled-back probe table. Original archive was preserved; no production restore occurred.
- **PASS — measured reconciliation:** all 16 aggregate metrics matched between source and target (business records, authentication records, migration history, RLS-enabled tables, policies, validated foreign keys and Storage inventory). All four definition fingerprints matched (RLS policies across public/auth/storage, public table owners and RLS flags, public foreign key definitions, automatic RLS function). No Storage buckets or objects existed at validation. These checks are not a byte-for-byte comparison of every data row or an exhaustive role/ACL/auth-service recovery test.
- **PASS — independent archive encryption:** password-protected 7zAES archive (103,218 bytes), encrypted headers, successful password-based full archive test, SHA-256 calculated locally. No archive, raw records, keys or passwords uploaded to GitHub. Exact restore duration was not measured.
- **PENDING — recovery operations/retention:** keep a verified encrypted second copy off-device in owner-approved storage; verify copied SHA-256, securely retain the passphrase separately, document backup cadence and role/credential/managed-service recreation procedures. Keep real restored data offline; do not relaunch the default Supabase CLI stack against the recovery volume. Production password was rotated during access troubleshooting; subsequent authenticated backup/validation passed, but production application smoke test still required.
- **RELEASE HOLD:** recovery database exercise passed; off-device retention and remaining application/release checks still open. PR #42 stays draft, live billing and public signup/recovery remain disabled. Reconcile PR #41, canonical CI/deployment, authorisation and negative paths, and separately configure/verify production SMTP before enabling public authentication.

## Release gate checkpoint — 17 December 2026 (SAST), after sandbox lifecycle test

- **PASS (sandbox, internal fulfilment):** fresh R2 Google Pay checkout, provider-signed success event, invoice zero balance, paid quotation/request, scheduling, staff assignment, in-progress and completed transitions, parent request completed and active jobs reduced to zero. The older unmatched pending sandbox checkout remains unresolved; do not manufacture a settlement or delete its evidence.
- **BLOCKED (production recovery):** production dashboard confirms Free plan has no scheduled platform backups. Synthetic migration/snapshot replay is not a production recovery exercise. Use an owner-controlled trusted workstation, official Supabase backup/restore procedures, encrypted storage, and a fresh isolated restore target, not production or existing staging. Validate application schema, migration history, critical table counts and relationships, Auth/roles/RLS, and separately backed-up Storage objects. Record the checksum, UTC timestamp, restore duration, validation outcomes and any exclusions, without storing raw data or credentials in GitHub. Do not restore or run destructive commands on production.
- **BLOCKED (public authentication):** production Auth > Emails confirms no custom SMTP is set up. Verify an authorised sender and SMTP service, install the repository confirmation/recovery templates, check production-only callback allowlists, and test new-user email verification, password recovery, client record isolation, staff MFA and logout. Keep client signup/recovery feature flags off in production until all checks pass. Provider choice and credentials remain owner-controlled. Google sign-in is a separate optional gate.
- **RELEASE HOLD:** leave PR #42 draft and live billing disabled until actual recovery evidence and release checks are complete; reconcile PR #41 and the canonical deployment check. Verify fresh sessions, mobile formatting/timezone and partner fulfilment separately. No production data restore, feature flag change, deployment or paid plan upgrade occurred during this review.

## Execution checkpoint — 17 December 2026 (SAST)

1. **Staging staff authentication:** fix the production-only CSP and staff sign-in path in draft PR #42; repeat fresh-session authentication and role/MFA regression checks.
2. **Yoco sandbox:** PR42 staff access and R2 invoice issuance confirmed; Yoco displayed payment success. Correct return URL environment isolation, then verify signed webhook and persisted receipt, paid status and zero balance on the existing invoice. Do not repeat the payment. Keep live billing disabled.
3. **Infrastructure:** reconcile PR #41 against current main and #42; exercise isolated production backup recovery; record evidence before release.
4. **Customer support assistant:** design a provider-independent, knowledge-based first response and guided triage, offering human escalation if the customer requests it or the answer is unresolved. No paid AI dependency required for the initial design; protect account-specific data behind authentication.


## Production checkpoint — 14 December 2026 (SAST)

Reconciled against the production domain, the client portal release in PR #36, the public website release in PR #35, the Netlify cutover work and the current repository. The original phases below remain the wider ecosystem plan.

| Workstream | Current production status | Next verifiable step |
| --- | --- | --- |
| Public website | The branded multi-page website is live on [szprimesolutions.co.za](https://szprimesolutions.co.za). It includes seven service pages, persistent navigation, service-specific loading, social links and clear quote-request entry points. Design conventions are in [DESIGN.md](../DESIGN.md). | Complete recorded phone, keyboard and throttled-mobile acceptance checks. Measure cold and warm performance before making speed claims. |
| Domain and release | The custom domain is serving the Netlify deployment over HTTPS. The 10 December client-portal commits are present on the production site. | Confirm redirects, Supabase callback origins and a fresh staff MFA session after each material release. Preserve the R0 recurring-hosting decision. |
| Client access | Email signup, confirmation, sign-in, recovery, profile preferences, client invoices and quote requests are implemented. The shared website layout reads the authenticated session on every public page and shows “My account” with the client’s first name when available. Repository access-isolation tests passed for two clients. | Keep self-service registration, password-reset email delivery and welcome email delivery disabled until production email is configured. Continue invitation-only synthetic client checks across navigation, quote requests and sign-out. |
| Quote journey | Signed-in clients submit structured quote requests into the CRM and track their own records. Signed-out visitors can prepare a WhatsApp or email enquiry. The homepage, header and page dock use consistent “Request a quote” wording. | Add an operations response target and test staff-to-client status updates with synthetic records. Do not send real customer messages during acceptance testing. |
| Operations and billing | Staff request, quotation, invoice, payment, credit-note and job workflows are the operational baseline. The controlled staging pilot passed enquiry, quotation and invoice PDF export, sandbox mixed-payment evidence, scheduling, in-progress/completed status and close-out. Duplicate follow-up submission and invoice layout defects were corrected and redeployed. | Assign an intake owner and record time to first response, time to quote, conversion and exceptions. Keep production-payment activation separately reviewed. |
| Database releases | Production migration history matches the repository version `20261208092741`. The full migration chain replayed successfully and a synthetic snapshot restored in an isolated database. | Complete an encrypted production backup restore into a separate target and record the recovery evidence. |
| Payments | Sandbox EFT and wallet evidence reconciled to the R5 pilot invoice, with duplicate receipt protection retained. On 15 December, the current Yoco test secret returned `401 Unauthorized` from both the staging checkout and Yoco's official API Explorer. The case is with Yoco support; live activation remains off. | After Yoco validates or reprovisions the test key, rerun the R2 card checkout and capture checkout creation, webhook delivery, internal payment state and reconciliation. Record fresh wallet and refund evidence before any live activation. |
| Search visibility | The custom domain is live. Search Console inspection remains blocked by the connected account’s unverified property access. | Review the homepage, service index and cleaning page with a verified property owner and capture canonical/indexing status. |
| Reliability | Automated migration, restore and regression checks provide a repeatable baseline. A 15 December browser check reached the production home, services, contact, privacy and account routes with their expected page titles. This is availability evidence, not a calibrated performance test. | Measure cold and warm latency with a repeatable harness, PDF errors, Netlify usage and enquiry-handling exceptions during the pilot. |
| Marketing and retention | Brand presentation, organic social links and direct WhatsApp contact are live on a R0 subscription budget. Client marketing and birthday preferences are stored with consent history. | Review account ownership, consent wording and opt-out handling before connecting inboxes, syncing leads, scheduling campaigns or sending promotions. |
| Store and expansion | A product catalogue, cart, inventory, checkout, delivery and returns are not yet implemented. They remain a separate future commerce workstream and do not share state with the current service-request portal. | Validate demand, product eligibility, supplier credentials, delivery costs, returns handling and tax treatment before selecting commerce software or building a cart. |
| Intelligent operations | Claude/API-assisted features and automated outbound email remain deferred until the relevant API credentials and operating rules are approved. | Define allowed data, human review, cost limits, failure handling and audit logging before connecting Resend or an AI provider. |

## Immediate delivery sequence

1. Continue invitation-only synthetic-client browser acceptance across desktop and mobile; keep self-service registration and password-recovery email delivery off.
2. Verify the full quote lifecycle from client submission to staff response and client-visible status.
3. Complete the production backup restore and fresh card/wallet reconciliation, then close the remaining policy-publication gates.
4. Add operations notifications only after Resend credentials and sender-domain settings are ready.
5. Design the store as a separate validated workstream; do not treat service requests as shopping-cart items.
6. Introduce AI assistance only with human approval, data-minimisation and cost controls.

## Phase 1 — Foundation
- Public ecosystem website
- Final master-brand and business-unit architecture
- Central data model
- Operations dashboard
- Staff authentication and RLS
- Manual customer routing with structured records

## Phase 2 — CRM + WhatsApp
- Customer and service-request create/edit workflows
- WhatsApp Business integration
- Customer intake and service router
- Human escalation
- Multilingual support foundations
- Automated follow-ups

## Phase 3 — Commerce + Operations
- Quotations
- Yoco/payment links
- Booking lifecycle
- Partner assignments through SZ Prime Plug-Connect
- Service completion and feedback
- Revenue reporting

## Phase 4 — Intelligent operations
- AI customer assistant
- Agent-assisted quotations
- Partner matching
- Tender discovery and qualification
- Compliance-document tracking
- Internal knowledge assistant

## Phase 5 — Platform + external products
- Customer portal
- Partner portal
- SZ Prime Living Accommodations marketplace capabilities
- Recurring SZ Prime Facilities workflows
- SZ Prime Business Assistant
- SZ Prime Tender Assistant
- SZ Prime Booking Suite
- SME AI/automation packages through SZ Prime Tech Hub
