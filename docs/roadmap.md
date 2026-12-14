# SZ Prime Ecosystem Product Roadmap

## Production checkpoint — 14 December 2026 (SAST)

Reconciled against the production domain, the client portal release in PR #36, the public website release in PR #35, the Netlify cutover work and the current repository. The original phases below remain the wider ecosystem plan.

| Workstream | Current production status | Next verifiable step |
| --- | --- | --- |
| Public website | The branded multi-page website is live on [szprimesolutions.co.za](https://szprimesolutions.co.za). It includes seven service pages, persistent navigation, service-specific loading, social links and clear quote-request entry points. Design conventions are in [DESIGN.md](../DESIGN.md). | Complete recorded phone, keyboard and throttled-mobile acceptance checks. Measure cold and warm performance before making speed claims. |
| Domain and release | The custom domain is serving the Netlify deployment over HTTPS. The 10 December client-portal commits are present on the production site. | Confirm redirects, Supabase callback origins and a fresh staff MFA session after each material release. Preserve the R0 recurring-hosting decision. |
| Client access | Email signup, confirmation, sign-in, recovery, profile preferences, client invoices and quote requests are implemented. The shared website layout reads the authenticated session on every public page and shows “My account” with the client’s first name when available. | Run browser acceptance with a synthetic verified client: sign in, navigate across pages, submit a quote, confirm it appears under My requests, sign out and recover the password. |
| Quote journey | Signed-in clients submit structured quote requests into the CRM and track their own records. Signed-out visitors can prepare a WhatsApp or email enquiry. The homepage, header and page dock use consistent “Request a quote” wording. | Add an operations response target and test staff-to-client status updates with synthetic records. Do not send real customer messages during acceptance testing. |
| Operations and billing | Staff request, quotation, invoice, payment, credit-note and job workflows are the operational baseline. Yoco settlement and webhook protections remain in place. | Continue test-mode checks and the release gates in [policy readiness](policies/publication-readiness-2026-12-08.md). Keep any production-payment activation separately reviewed. |
| Marketing and retention | Brand presentation, organic social links and direct WhatsApp contact are live on a R0 subscription budget. Client marketing and birthday preferences are stored with consent history. | Review account ownership, consent wording and opt-out handling before connecting inboxes, syncing leads, scheduling campaigns or sending promotions. |
| Store and expansion | A product catalogue, cart, inventory, checkout, delivery and returns are not yet implemented. They remain a separate future commerce workstream and do not share state with the current service-request portal. | Validate demand, product eligibility, supplier credentials, delivery costs, returns handling and tax treatment before selecting commerce software or building a cart. |
| Intelligent operations | Claude/API-assisted features and automated outbound email remain deferred until the relevant API credentials and operating rules are approved. | Define allowed data, human review, cost limits, failure handling and audit logging before connecting Resend or an AI provider. |

## Immediate delivery sequence

1. Complete synthetic-client browser acceptance across desktop and mobile.
2. Verify the full quote lifecycle from client submission to staff response and client-visible status.
3. Close the remaining backup, recovery and policy-publication gates.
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
