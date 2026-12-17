# SZ Prime website and ecosystem audit
Date: 8 December 2026 (SAST)
Status: assessment and proposed changes; no application or infrastructure changes authorised by this report.
Repository reviewed: SedzaniZane/sz-prime-solutions
Source revision: abf998388c7c03f80071523c0192aff984a4d3dd

## Assessment

The operating platform is substantially further developed than the customer-facing website. SZ Prime has a tested internal service-to-billing workflow, but its homepage remains a strategy presentation rather than an effective service enquiry journey. Public launch, successful real-money processing and operational readiness across all seven units are not established.

The immediate objective is a clear, trustworthy, mobile-friendly service website connected to the existing operations platform. Customer accounts, the store and AI marketing automation remain later phases.

## Scope and evidence

Reviewed current main source: app/page.tsx, app/layout.tsx, app/globals.css, index.html, app/ops/page.tsx, app/ops/ops.css, app/login/page.tsx, middleware.ts, utils/supabase/middleware.ts, package.json, billing contact configuration and repository roadmap, brand, memory and readiness documents. Also reconciled owner-supplied ecosystem roadmap and marketing transcript with earlier acceptance evidence.

The Next.js homepage and the older static index.html are different experiences. The static file is present in the repository; its current public routing and deployment are not confirmed. Public fetches of the custom domain and legacy Vercel origin were unavailable through the research tool during this audit. No fresh desktop/mobile rendered-page test, assistive-technology test, customer interview, production benchmark or load test was performed. Visual observations from earlier owner screenshots are supporting context only. This is a source-based UX/content audit, not a claim of measured usability or accessibility compliance.

The exact phrase “This is the home page” was not found in the reviewed homepage files; the broader notebook-style concern is supported by the actual wording below.

## Reconciled milestone register

| Area | Evidence and status |
|---|---|
| Brand and structure | Seven canonical units documented; older static homepage still contains the earlier four-unit structure |
| Staff operations | Authenticated CRM, intake, request editing/history, quotations and job scheduling/completion implemented and exercised with test data |
| Authentication | Staff gate, active-staff check and enrolled MFA challenge implemented; owner confirmed fresh Incognito authenticator challenge |
| Billing | Numbered quotation/invoice documents, PDFs, sandbox Yoco/EFT journey, credit notes and manual refund evidence tested |
| Finance limits | Manual simulated refund history is not an actual provider refund; empty notification inbox does not establish webhook delivery; external settlement matching remains separate |
| Hosting | Working private Netlify sd53 candidate accepted; public production cutover incomplete |
| Domain | Purchased domain and Cloudflare setup reported; public recursive DNS now returns the assigned nameservers and Netlify destinations |
| Domain blocker | www targets the unsuffixed Netlify host, while acceptance covered sd53; signed-in project/domain reconciliation and certificate verification pending |
| Governance | Information Officer certificate reviewed; customer policy drafts prepared but unpublished; provider, retention and remaining publication checks pending |
| Customer-facing product | Marketing homepage exists; customer signup, historical-document claim flow, dashboard and public service-request workflow are not established |
| Marketing and expansion | Supplied social/AI plan is proposed; no evidence that accounts, automation, store or campaigns have been implemented |

Documentation itself has drifted: README still lists Yoco as planned; project-memory still describes an earlier empty-data state and Vercel-only hosting; the initial readiness review predates refund/credit implementation. Preserve these as dated evidence where useful, but maintain one current status register with links to subsequent verified milestones. Do not relabel all old checklist items as current blockers or completed production features.

## Findings and priority

| Priority | Finding and source evidence | Proposed correction |
|---|---|---|
| P0 | Public host/project selection remains unresolved; private acceptance does not establish a public launch | Confirm intended Netlify project, domain attachment, latest deploy, HTTPS, redirects and anonymous access before advertising the domain |
| P1 | Homepage buttons are “Explore the ecosystem”, “See the platform vision” and “Open operations portal”; none starts a public service enquiry | Make “Request a quote” or “Enquire on WhatsApp” the primary action; give it a working destination and accurately describe what happens next |
| P1 | Homepage copy describes “shared infrastructure”, “governance”, a “central customer record”, “cross-sell” and productisation | Replace with customer needs, service scope, location, enquiry process and useful contact information |
| P1 | Seven equal-weight unit cards have no enquiry/detail links and no availability indication | Lead with verified launch services. Keep the seven-unit brand architecture, but do not imply every unit is bookable. Show other units only with accurate availability or enquiry wording |
| P1 | Next.js homepage has no site header/navigation, contact section, WhatsApp/email action, FAQ or customer policy links; footer has company name and slogan only | Add concise navigation, useful footer, clear service-area/contact details and reviewed customer information. Link policies only when approved and actually published |
| P1 | Older index.html navigation and “Request a Service” all use href="#" and show the obsolete four-unit structure | Identify the canonical deployed website; retire/redirect the obsolete customer experience after reviewed cutover, rather than maintaining conflicting public journeys |
| P1 | app/layout.tsx sets maximumScale: 1 | Remove the configured zoom restriction; verify pinch zoom, text enlargement and reflow on real devices. Browser behaviour varies; this audit does not claim every browser blocks zoom |
| P1 | Oversized generic hero consumes at least 78vh with substantial padding; global h1 can reach 6.7rem; mobile h1 also remains large | Use a shorter service-led headline and deliberate type scale; verify key service and enquiry action are discoverable at narrow widths without crowding |
| P2 | Operations dashboard exposes development commentary: “LIVE FOUNDATION”, “CRM is now reading from the production database” and “Next: WhatsApp lead ingestion” | Remove progress notes from the operational home. Keep them in internal docs/issues and replace the panel with useful work requiring attention |
| P2 | Staff navigation “Quotations” links to recent requests, “Payments” links to invoices, and “Service requests” is only a recent-eight section | Label destinations honestly until dedicated searchable lists exist; build task-specific lists when justified. Do not present a recent subset as a complete list |
| P2 | Dashboard ignores returned query errors and renders missing counts as zero; activity fetch selects every request's unit/status | Distinguish “Unable to load” from genuine zero; add recovery states. Evaluate database aggregation or bounded queries as volume grows |
| P2 | No route loading.tsx or error.tsx found in the reviewed app tree; login has local pending state, so feedback is not wholly absent | Add contextual loading/error states to slow actions and routes. Measure first; do not add artificial delays or a heavy loading framework |
| P2 | Root rendering is forced dynamic for CSP nonces; middleware calls getUser for public requests too | Measure public-route auth/network work and caching constraints. Consider narrowly scoped optimisation that preserves CSP and staff protections; do not remove security controls as a performance shortcut |
| P3 | Premium visuals, customer identity, CRM marketing, store and platform expansion are proposed together | Separate into small deliverable phases; require evidence of customer value and sustainable free-tier operation before additional infrastructure |

## What belongs on the public website?

Keep internal: implementation roadmap, tool lists, database/RLS details, development milestones, planned integrations and the plan to package internal software later. They help the team build, but do not help a customer request today's service.

Keep customer-facing: services available, coverage, what is included, how to enquire, how quotes/confirmation work, reviewed payment/cancellation information, support and genuine evidence of delivery.

A short company vision can live on About. A future service announcement is optional and should be clearly labelled. A public product roadmap is unnecessary for this service-business homepage.

Do not delete sandbox/financial warnings, payment-history distinctions, approval controls or evidence history simply because their copy is technical. Rewrite explanations where helpful while preserving their meaning and visibility at the relevant decision.

## Proposed customer-facing structure

1. Header: brand/shield, Services, How it works, About, Contact, primary enquiry action. Staff sign-in can sit unobtrusively in the footer.
2. Hero: service benefit, verified location and one clear next action.
3. Available services: customer-friendly names, inclusions/exclusions and a working enquiry destination.
4. How it works: enquire, review quote, confirm arrangements, receive service. Do not imply that payment alone guarantees scheduling.
5. Trust: genuine company details, real process commitments and authentic photos/reviews only when available.
6. FAQ: service area, requesting a quote, availability, supplies/access where relevant, reviewed payment and cancellation wording.
7. Contact/footer: business email, WhatsApp, approved service-area wording, reviewed policies, legal identity and discreet staff link.

Candidate first release: a strong single-page service site is sufficient; separate pages can follow when useful content exists. Customer login and a store are not prerequisites for a useful enquiry website.

## Proposed wording for owner review

These are copy proposals, not confirmation that a service is staffed, available or priced.

| Current | Proposed direction |
|---|---|
| “One company. Multiple specialised solutions. One coordinated customer experience.” | “Practical help for your home and business in Pretoria.” Confirm the advertised launch scope before publication |
| “SZ Prime Solutions is building an integrated South African service ecosystem…” | “Tell us what you need, where you need it and your preferred date. We'll confirm availability and provide a quote.” Use only where this matches the actual enquiry process |
| “Explore the ecosystem” | “View services” |
| “See the platform vision” | “How it works” |
| “Open operations portal” as a hero action | Footer: “Staff sign in” |
| “Specialised units, shared infrastructure” | “How we can help” |
| “MASTER PLATFORM” and seven internal routing steps | “How it works” with a short customer journey |
| “Build first, productise later” | Remove from sales homepage; retain in internal strategy |
| “Here is the live SZ Prime operating picture.” | Staff dashboard: “Operations overview” |
| “Qualified requests needing commercial action” | Staff dashboard: “Requests ready for a quote” |

Avoid claims such as fully vetted, insured, guaranteed, best, nationwide, instant booking or real-time automation unless verified. Do not invent customer counts, reviews, partner badges, prices or finished project imagery.

## Delivery sequence

### Phase A — Finish hosting and define today's offer
- Resolve Netlify/domain mismatch, HTTPS and public/private release settings.
- Confirm which services, areas and fulfilment arrangements can actually be offered now.
- Reconcile provider/policy release checks and document versioned customer information.
- Acceptance: one canonical destination; anonymous homepage access verified; operations still staff/MFA-protected; no unapproved live-payment activation.

### Phase B — Customer website rewrite
- Replace strategy-led homepage copy and internal panels with the proposed enquiry structure.
- Add working contact actions, service navigation, accurate availability and useful footer.
- Preserve branding, invoice numbering, payments, RLS and financial history.
- Acceptance: a first-time visitor can identify the offer, coverage and next action; service/contact links work; no placeholder links or developer roadmap in the public sales journey.

### Phase C — Mobile, feedback and performance
- Fix zoom setting, responsive hierarchy, focus/keyboard behaviour and meaningful loading/error states.
- Establish mobile/desktop baselines before targeted speed work; do not claim current load capacity.
- Acceptance: check 320/375/390px widths and desktop, text enlargement, keyboard flow, pending/failure recovery, and absence of unintended horizontal overflow.
- Run relevant existing finance/auth regression checks for shared-layout changes; use synthetic data.
- Start authorised load tests gently on a suitable staging setup, with agreed stop conditions and free-plan budget awareness.

### Phase D — Launch and organic marketing
- Add the social/AI workstream missing from the supplied Markdown roadmap: consistent master-brand account register, Meta/WhatsApp configuration where supported, MFA, reusable templates, manual content review and a modest organic content calendar.
- Verify current platform eligibility, terms, pricing and asset rights at implementation time.
- No paid ads, subscriptions, account creation, external publishing or automated messages are authorised by this audit.
- Use the existing Gmail business contact until domain-email needs and costs are separately decided.

### Phase E — Customer self-service and expansion
- SZ Prime ID using the existing compatible auth stack, ownership-checked document access and customer/staff privilege separation.
- Consent-based retention/campaign features after the transactional customer journey works.
- Store and inventory only after product, supplier, fulfilment, returns, payment and tax requirements are ready.
- Optional 3D assets and AI automation come after clarity, accessibility and speed.

## Recommended next implementation scope

Start with homepage copy, public navigation/contact actions and the internal dashboard progress panel; pair this with the independently tracked hosting cutover. Review the proposed copy and available services before publishing. The task is a focused customer-experience rebuild on the existing stack, not a replacement of the operating platform.

No source code, database, DNS, hosting access control, live billing setting, policy publication or external marketing was changed by this audit.
