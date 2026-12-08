# Payment, refund and data operations

Reviewed 8 December 2026. Owner: director/admin. Real checkout remains gated by BILLING_LIVE_ENABLED and must stay disabled until the release gaps below are closed. This runbook describes the proposed operating process; it does not assert that every control is implemented.

## Daily payment review

Use Operations > Reconciliation. The page requires an MFA-qualified admin session, reads through normal RLS, defaults to live records, separates sandbox receipts and exposes internal exceptions. No page control sends money, changes the ledger or marks a provider/bank match complete.

1. Choose the correct environment. Review unknown-mode, missing-reference, duplicate-reference, invalid-amount, overpayment and pending-over-24-hours flags. Age alone does not establish failure; never void a live payment based on a timer.
2. For Yoco, export the relevant payout's payment records. Match its Online Reference to the stored Checkout reference, then amount, currency and provider transaction. Review both directions: internal payments absent from the export, and export transactions absent from the internal ledger. Payout timing can differ from receipt timing.
3. Reconcile gross sales, refunds, chargebacks, fees, adjustments and net payout against the export and business bank statement. A bank payout is not another customer payment. Do not subtract provider fees from the customer's amount paid.
4. Match each EFT to a cleared bank credit, amount, date and reference. A proof-of-payment screenshot alone is insufficient. Do not allocate the same bank credit twice.
5. Record review date, reviewer, environment, payout/bank reference, totals, exceptions and resolution in a restricted finance register. Keep exports in restricted company storage; never commit customer transaction exports to the public code repository.
6. Resolve pending checkout status with Yoco before another payment allocation. A browser return URL, timeout or cancelled screen is not final provider evidence. A late success after a cancelled booking must be accounted for and reviewed for refund, not discarded.

The page reports gross ledger receipts alongside manually recorded refund/dispute totals. It does not import bank/Yoco exports or persist a reconciled status. Rows without warnings still require external matching.

## Manual adjustment register

After migration `202612080002_payment_adjustment_register.sql` and its matching application release, admins can follow the refund/dispute link on a paid receipt in Reconciliation. Anonymous users and other staff have no register access. Both tables deny direct client writes; checked RPCs append records. This is an evidence register, not a refund executor or automated provider confirmation.

- Open one uniquely referenced case per original receipt and amount. Requests reserve the refundable amount immediately. Case retries with identical details reuse the same case; conflicting details are rejected. Case references are unique across the register.
- Refund progression: requested → approved → processing → confirmed or failed. A requested/approved case may be cancelled before processing. Record approval and provider/bank references privately; marking confirmed requires evidence that funds were returned. A failed state means definitive failure, not a timeout or missing webhook. Retry only after checking the provider and opening a new referenced case.
- Disputes progress from open to won or lost. Open/lost disputes block new refunds and progression to approval/processing. A real dispute may overlap a refund already processing; record its later confirmation and investigate duplicate reimbursement exposure. Dispute amounts are shown separately, never added to refund totals as if they were distinct customer payments.
- The database serialises changes on the original payment row and caps cumulative reserved plus confirmed refunds at its amount. It requires a paid ZAR receipt with a known processing mode. Closed cases are terminal; incorrect terminal evidence needs an explicitly reviewed corrective migration/process, not silent history edits.
- Invoice/PDF amounts remain original gross receipt totals with a disclosure that adjustments are separate. This release does not issue credit notes, change the booking status, reopen a cancelled invoice balance or deduct refunds from customer charges. Never use a gross paid badge as proof that no refund exists.
- No signed refund webhook ingestion, Yoco refund API calls, chargeback feed or automatic payout matching is included in this register. The release gaps below remain live-payment blockers. Test with synthetic sandbox records; do not enable live checkout to test a refund.

Validation uses PostgreSQL through PGlite with synthetic auth fixtures. It checks the migration's limits, history, idempotency, transitions and RLS grants. On 8 December 2026, a rollback-only acceptance test also passed against the actual Supabase admin/MFA helpers, RLS, cumulative limits, retry handling, dispute blocks and terminal outcomes. The migration was then applied and registered as version 202612080002; both register tables started empty. The matching application remains in draft PR #24 until the authenticated browser acceptance test passes. Cloud browser review blocked the protected preview's Vercel account access; no workaround or production promotion was attempted.

## Cancellation and refund handling

The owner chose no company cancellation fee before service work starts. Preserve the request, payment and audit records; do not delete the original payment or edit its amount to represent a refund.

1. Verify the customer through an existing contact channel, the invoice, booking and work-start evidence. Record the cancellation request and stop further dispatch/work. Customer communications must distinguish cancellation, refund approval and refund completion.
2. Determine the amount due under the approved customer policy. Preserve the calculation and owner approval. Handle service-quality complaints without forcing a reschedule or credit instead of an available remedy.
3. Allocate a mixed-payment refund to each original receipt. Example: a fully cancelled R5 booking with R2 EFT and R3 Yoco normally requires R2 EFT return plus R3 original-provider refund. The combined refund must not exceed the original receipts less prior confirmed refunds. Check open disputes and chargebacks to avoid double reimbursement.
4. The authorised owner executes the real refund in Yoco/the bank. Automation must not send money under the current scope. Verify any changed destination independently through a trusted channel; never accept an emailed bank change alone.
5. Capture original payment ID, invoice, currency, amount, reason, approver, provider/bank refund reference, idempotency key if applicable, request time and outcome. Track requested, processing, confirmed and failed separately. An accepted request is not a completed refund.
6. Verify provider/bank completion, send an appropriate receipt and reconcile it with the payout/bank statement. Record failed/partial outcomes and any manual retry against the same obligation.

Yoco's Checkout refund guide requires a live checkout. Do not enable live payments to simulate a refund. Its API acknowledgement is asynchronous; final success requires verified provider evidence. The current webhook route handles payment.succeeded only and acknowledges other event types without recording them.

## Release gaps: refunds and cancelled checkouts

Before broad live use, implement and test:

- An append-only refund/dispute register with original-payment links, cumulative limits, partial refunds, duplicate protection and owner-only approval. Keep original invoice snapshots and payment receipts intact; use credit/refund records for adjustments.
- Authenticated, verified refund/chargeback event handling; monotonic request/outcome states and safe retries. The existing invoice/PDF amount paid is gross receipts, so it must not be represented as net after a refund.
- Provider-confirmed live checkout expiry/cancellation, late-success handling, and a recoverable exception queue. Returning from checkout must never change a payment to failed/cancelled by itself.
- A two-way external matching record and reconciliation sign-off, including fee/payout timing differences. Test missing events, refunds, chargebacks, repeated notifications and duplicate bank allocations.

No real refund, bank transfer or provider configuration change was performed during this review.

## Data handling and retention proposal

These are proposed review targets, not an active deletion job:

| Record | Proposed treatment | Review trigger |
| --- | --- | --- |
| Unconverted enquiries | Remove/de-identify unnecessary contact and free-text details after 12 months without activity, unless a documented purpose/hold remains | Monthly owner review |
| Access instructions and sensitive job notes | Remove door/access codes immediately after use; review other non-accounting notes after 90 days | Job close and monthly review |
| Invoices, payments, refunds and supporting evidence | Restricted accounting record set; use current financial year plus seven completed financial years as a baseline, with accountant confirmation and longer holds where required | Annual financial close |
| Marketing preferences | Keep minimal proof of permission/opt-out; no cross-unit marketing based solely on an enquiry | New campaign and objection |
| Encrypted operational backups | Existing seven-day rolling recovery copy; not the statutory accounting archive | Backup/restore review |

Company accounting retention and tax-return retention have different clocks. SARS describes five years from return submission in the ordinary filed-return case; open returns, audits/disputes and other duties can change the end date. Confirm the applicable longest period before deletion. Foreign electronic accounting storage needs accountant review of SARS authorisation requirements; the EU-hosted database and GitHub backups are not themselves proof of compliant accounting archiving. Maintain an accessible, protected company accounting archive in South Africa as required.

For an access/correction/deletion request, verify identity proportionately, inventory live CRM rows, invoice snapshots, notes, emails, WhatsApp and exports, and document purpose/holds. Delete or de-identify only after approval of the exact record set; current customer foreign keys can cascade into operational history. Preserve legally required financial evidence under restricted access. Record a minimal suppression/deletion register; after restoring a backup, reapply approved deletions/restrictions before reopening access. Do not promise immediate erasure from all backups.

## Security incident response

Suspend affected access, preserve minimal evidence, rotate exposed secrets through the authorised owner and assess scope. Notify the Information Officer promptly. POPIA compromise reporting is not a fixed GDPR-style 72-hour rule: assess notification as soon as reasonably possible and use the Information Regulator's current eServices procedure. Do not wait for the entire investigation before evaluating notification. Keep customer data and secrets out of public issue reports.

## References

- Yoco payout matching: https://developer.yoco.com/guides/online-payments/reconciliation/reconciling-checkout-api-payments-with-daily-payouts
- Yoco Checkout refunds: https://developer.yoco.com/guides/online-payments/refunding-a-payment
- SARS recordkeeping: https://www.sars.gov.za/client-segments/record-keeping/
- Companies Act section 24: https://www.justice.gov.za/legislation/acts/2008-071.pdf
- POPIA: https://www.gov.za/sites/default/files/gcis_document/201409/3706726-11act4of2013protectionofpersonalinforcorrect.pdf
- Regulator compromise procedure: https://inforegulator.org.za/wp-content/uploads/2025/08/Fact-Sheet-on-security-compromises-2.pdf
