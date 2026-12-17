# Netlify Free acceptance — 8 December 2026

## Scope and budget

Owner constraint: R0 recurring hosting/DNS subscriptions. No paid hosting upgrade, add-on, auto-recharge, mailbox subscription or paid trial is approved. After these hosting checks, the owner separately purchased szprimesolutions.co.za through Domains.co.za; the supplied record reports R99 initially and a quoted R119 annual renewal. See [domain and DNS setup](infrastructure/domain-dns-setup.md) for the limited purchase exception, pending host reconciliation and renewal-date verification. The existing Supabase database and GitHub source remain in place.

Candidate application: https://sz-prime-solutions-sd53.netlify.app
Owner-created Netlify team: SZ Prime Solutions, Free. The deployed app is private behind Netlify team protection. This is hosting acceptance, not a completed public cutover or live-payment launch.

## Checks and evidence

| Check | Result and evidence |
| --- | --- |
| Build | Owner's Netlify log: Next.js 15.5.29 compiled and passed type checks; initial publication was blocked by misclassified public configuration |
| Public configuration | NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY were initially marked secret; instructed owner to recreate only these two as non-secret variables, retaining secret scanning. Subsequent owner screenshots show a running deployment |
| Checkout gate | Owner configured BILLING_LIVE_ENABLED=false. No Netlify Yoco, service-role, WhatsApp or AI secrets were requested for this first hosting test |
| Homepage / staff dashboard | Owner screenshots show the homepage and authenticated admin dashboard reading existing Supabase records |
| Invoice and credit pages | Owner screenshots show original R5 receipts, R1 sandbox credit, R4 revised charges and collection hold |
| Credit-note PDF | Owner-supplied fresh PDF reviewed: R1 sandbox credit against the original R5 invoice, with explicit credit-is-not-refund disclosure |
| Invoice PDF | Owner-supplied fresh PDF reviewed: R5 gross receipts, R1 credit, R4 revised charges, original balance R0 and collection-hold disclosure. An earlier attachment was an old pre-credit export; it was not treated as fresh evidence |
| Live reconciliation | Owner screenshot: R0 gross receipts and no live payment records |
| Sandbox reconciliation | Owner screenshot: R35 gross receipts, R1 confirmed simulated refund, R0 awaiting outcome, one row needing review |
| Manual refund history | Owner screenshot: existing sandbox case remains confirmed with all four requested/approved/processing/confirmed events. No new refund was created |
| Provider refund inbox | Owner screenshot: inbox loads with zero evidence. Actual provider delivery is not established by an empty inbox |
| Netlify private gate | Agent browser and owner Incognito screenshots show an invited Netlify account is required |
| Application signed-out gate | Owner Incognito sequence shows the SZ Prime login page after passing Netlify's gate, before the operations dashboard |
| Fresh MFA challenge | Owner explicitly confirmed that an authenticator code was required after the fresh Incognito sign-in before the dashboard opened |

Evidence is owner-operated browser acceptance plus review of supplied exports, except for the independently observed Netlify private gate. Customer screenshots, financial exports, identity documents and certificates are not copied into this public repository.

## Sandbox reconciliation exception — investigated

Read-only Supabase review on 8 December 2026 identified one paid R5 ZAR test-mode Yoco receipt created on 12 November 2026. It links to an existing R5 quotation, but that quotation has no invoice in any mode. The application matches invoices by quotation and processing mode, so it correctly reports No invoice matched.

The receipt has a received timestamp, checkout reference and provider payment reference. Both references are unique within the reviewed internal test ledger. These checks establish internal record consistency, not independent provider/bank reconciliation. There are six paid test receipts totalling R35, one voided R5 test record excluded from receipts, and no live-mode payment records.

Disposition: investigated historical sandbox data gap; original records and the visible warning retained. No payment, quotation, invoice, adjustment, provider event or financial total was changed. Do not issue a current-dated or backdated invoice just to erase the warning, silently exclude this receipt from the R35 gross figure, or classify it as a completed external match. Any future correction needs a separately reviewed historical-data process.

Detailed identifiers and transaction exports remain outside this public repository. This known sandbox exception does not establish a failed Netlify deployment or a live-payment incident.

## Remaining migration and release work

- Fresh Incognito MFA challenge confirmed by the owner; retain MFA and staff/RLS enforcement during cutover.
- The one pre-existing sandbox exception was investigated read-only as documented below. Preserve its missing-invoice warning; it is not evidence of a Netlify migration regression. Gross totals are not external payout matching.
- Review Netlify's applicable account agreement, DPA, subprocessors and transfer safeguards; retain prior Supabase/GitHub/provider agreement checks. A working free deployment is not a compliance sign-off.
- Keep the deployment private while access testing is incomplete. Public availability and application access must be reviewed separately.
- Review canonical application origin, Supabase redirect/recovery URLs and provider callbacks before cutover. No callback, webhook subscription, key transfer or primary-site change was performed in these checks.
- Public webhook delivery is blocked by Netlify team protection unless an explicitly reviewed routing arrangement is made. Do not point Yoco to this protected candidate and assume delivery works.
- Validate signed sandbox webhook intake and settlement after any separately reviewed test configuration. Do not copy live payment credentials or enable checkout for this migration test.
- Finish customer-policy, PAIA, retention and operational launch gates. Policy drafts remain unpublished.
- Retire or redirect the old business hosting only after successful, reviewed cutover. Vercel Hobby commercial-use limitations remain relevant until the business site is moved.

## References

- Next.js support: https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/
- Free commercial usage: https://www.netlify.com/platform/
- Free-plan limits: https://www.netlify.com/pricing/
- Public Supabase keys: https://supabase.com/docs/guides/getting-started/api-keys
- Secret flags and scanning: https://docs.netlify.com/build/environment-variables/secrets-controller/

Free-plan allowances can change and can pause service when exhausted; R0 is a constraint, not an unlimited availability promise.
