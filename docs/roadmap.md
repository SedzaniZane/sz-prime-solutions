# SZ Prime Ecosystem Product Roadmap

## Delivery checkpoint · 14 December 2026 SAST

Production is [szprimesolutions.co.za](https://szprimesolutions.co.za/) on the Netlify project `sz-prime-solutions-sd53`, released from GitHub `main`. The operating milestone is a controlled SZ Pristine Cleaning pilot from enquiry through fulfilment and follow-up.

| Workstream | Verified state | Open acceptance |
| --- | --- | --- |
| Website and hosting | The production homepage and enquiry form load on the custom domain. Selecting SZ Pristine Cleaning produced WhatsApp and email drafts containing the chosen service and synthetic details. The source behind the current release includes the Maps pin and social links. | The site reorganisation is consolidated in [PR #41](https://github.com/SedzaniZane/sz-prime-solutions/pull/41). Audit links, callbacks and provider webhooks on the legacy Vercel host before any redirect or retirement. |
| Client access | [PR #36](https://github.com/SedzaniZane/sz-prime-solutions/pull/36) was released to production on 10 December. Staging screenshots show email verification reaching the client dashboard and password recovery reaching a signed-in session. | Complete production SMTP, auth redirects and registration/recovery verification. Verify the signed-in flow in production; welcome email activation is deferred. |
| Database releases | The production migration history contains the same 20 migrations as the repository after the version correction. The full chain replays on isolated PostgreSQL and a synthetic snapshot restores successfully. The failing Supabase Preview check reported a remote version missing from Git. | The hosted Supabase check passed after the portal production migration history was reconciled. Staging has separately registered versions. Production recovery requires an encrypted export and a successful isolated restore. The Management API returned an empty backup list and PITR disabled at this checkpoint. |
| Operations pilot | The automated rehearsal verifies staff intake, quotation creation, accepted-quote invoicing, sandbox EFT, retry deduplication, job assignment and restricted access for a non-staff identity. Existing tests exercise billing PDF rendering. | Run the full staging browser journey through PDF download, job completion and follow-up. Assign an intake owner and record time to first response, time to quote, conversion and exceptions. |
| Payments | Existing sandbox workflows cover recording EFT and processing verified Yoco events. | Record fresh card and wallet results, provider delivery, bank and provider reconciliation, and refund evidence. Live activation is a separate release decision. |
| WhatsApp and marketing | Customer-reviewed WhatsApp and email drafts are available. | A shared inbox and automated routing require the business WhatsApp connection. Record enquiry sources and handoffs in the manual pilot. Activate promotions only for contacts with the appropriate consent. |
| Search visibility | The custom domain is live and the Search Console account lists the domain property as unverified. Its inspection API returned permission denied. | Review homepage, service index and cleaning page with a Search Console property owner. Capture the selected canonical and indexing state for each. |
| Reliability and later phases | Automated migration, restore and regression checks give a repeatable release baseline. | Measure public latency and error rates, PDF errors, Netlify credits and enquiry handling. Use observed pilot demand to sequence partner access, commerce and automation. Claude integration is deferred. |

The hosting findings replace the preview-era status recorded in [PR #33](https://github.com/SedzaniZane/sz-prime-solutions/pull/33). The older [PR #34](https://github.com/SedzaniZane/sz-prime-solutions/pull/34) remains a point-in-time audit. See [DESIGN.md](../DESIGN.md) for interface conventions and [policy readiness](policies/publication-readiness-2026-12-08.md) for the customer-facing launch gates.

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
