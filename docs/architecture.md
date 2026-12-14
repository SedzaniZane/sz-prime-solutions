# SZ Prime Solutions Platform Architecture

## Core principle
One customer relationship, multiple specialised service pathways under one SZ Prime master brand.

## Experience layer
- WhatsApp Business
- Public website
- Client portal on Netlify production with separate staging; public signup and recovery await SMTP
- Future partner portal

## Intelligence and routing layer
- Customer intent classification
- Language detection and multilingual replies
- Business-unit routing
- Human escalation
- Future specialised agents

## Operations layer
- CRM / customer records
- Service requests
- Quotations
- Bookings
- Payments
- Partner assignments
- Service delivery
- Feedback and cross-sell

## Canonical business units
- SZ Prime Living Accommodations
- SZ Prime Relocations
- SZ Pristine Cleaning
- SZ Prime Plug-Connect
- SZ Prime Facilities
- SZ Prime Tech Hub
- SZ Prime Business Solutions

## Master brand
**SZ Prime Solutions (Pty) Ltd** owns and coordinates the operating system, customer data, governance, technology, finance and cross-unit customer journey.

## Technology
- Next.js and TypeScript for the public website, client portal and staff Operations
- Netlify project `sz-prime-solutions-sd53` for production and deploy previews
- Cloudflare DNS for the canonical production domain `szprimesolutions.co.za`
- Supabase PostgreSQL and Auth, with a separate staging project for the client portal
- GitHub for source control and regression checks
- Customer-reviewed WhatsApp and email drafts for public enquiries
- Yoco Checkout and signed webhooks for sandbox payment workflows

Yoco returns to the production domain by default. Set the server-side `APP_URL` to the HTTPS preview origin for sandbox checkout acceptance. Vercel is the legacy host. Inventory public redirects, staff links, Supabase callbacks and provider endpoints before retiring it. Make or n8n, the WhatsApp Business Platform and AI services are future integrations.

## Productisation model
1. Solve an internal SZ Prime problem.
2. Run the solution operationally.
3. Measure reliability and business value.
4. Standardise it.
5. Package it through SZ Prime Tech Hub for external clients.

## Safety and governance
Human approval remains required for financial commitments, tender submissions, sensitive customer decisions and high-risk automated actions.
