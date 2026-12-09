# SZ Prime Solutions — Project Memory

## Website preview checkpoint — 9 December 2026 (SAST)

- The customer website is being reviewed in [PR #35](https://github.com/SedzaniZane/sz-prime-solutions/pull/35). It keeps the master brand, groups the seven canonical units, and provides service pages, quote preparation, direct enquiries and a distinct client sign-in entry.
- Vercel is the recorded legacy host. The Netlify candidate is used for preview review. Custom-domain cutover and launch checks remain tracked separately in [PR #33](https://github.com/SedzaniZane/sz-prime-solutions/pull/33).
- Use the [roadmap](roadmap.md#website-release-checkpoint--9-december-2026-sast) for the current delivery sequence and [DESIGN.md](../DESIGN.md) for public interface conventions. The platform history below records earlier implementation milestones.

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
- Hosting: Vercel
- Database/Auth: Supabase PostgreSQL + Supabase Auth
- Security: Row Level Security + staff_profiles
- Production operations route: /ops
- Staff login route: /login

## Current platform status

- Production website deployed on Vercel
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
- Planned location enhancement: customer/service addresses should later support map pin capture and geocoding (e.g. Google Maps or equivalent), while keeping a human-readable suburb/address field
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
