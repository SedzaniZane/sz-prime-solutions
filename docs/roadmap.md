# SZ Prime Ecosystem Product Roadmap

## Website release checkpoint — 9 December 2026 (SAST)

Reconciled against the saved Website and Customer Ecosystem Roadmap, the digital marketing planning transcript, the domain handover and [PR #35](https://github.com/SedzaniZane/sz-prime-solutions/pull/35). The original phases below remain the wider ecosystem plan.

| Workstream | Status | Next verifiable step |
| --- | --- | --- |
| Public website | PR #35 preview covers the branded homepage, seven service detail pages, persistent navigation, service-specific loading, and a quote enquiry page that opens a WhatsApp or email draft. Design conventions are in [DESIGN.md](../DESIGN.md). | Verify on a phone and by keyboard. Measure cold/warm and throttled mobile performance, including navigation and document flows, before making speed claims. |
| Domain and release | Domain setup and the Netlify attachment gap are tracked in [PR #33](https://github.com/SedzaniZane/sz-prime-solutions/pull/33). Netlify preview acceptance is separate from the public cutover. | Confirm the production site attachment, DNS, HTTPS, redirects, callback URLs and staff MFA. Then review the proposed cutover. |
| Client access | Preview includes invitation-only sign-in behind a configuration flag. | Verify login, logout and recovery with a synthetic invited account. Design and test a customer ownership check before linking quotes, invoices or PDFs. |
| Operations and billing | Staff request, quotation, invoice, payment and job workflows are the operational baseline. | Continue test-mode checks and the release gates in [policy readiness](policies/publication-readiness-2026-12-08.md). Keep production activation separately reviewed. |
| Marketing and retention | The saved plan starts with a consistent brand kit, organic social content and direct WhatsApp contact on a R0 subscription budget. | Review account ownership and consent rules before connecting inboxes, syncing CRM leads, scheduling campaigns or sending promotions. |
| Store and expansion | Future scope covers a small catalogue, inventory, guest checkout, delivery, returns, business accounts and documents. | Validate demand and operating costs before choosing commerce software. Verify tax status, supplier credentials and product eligibility before listing regulated products. |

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
