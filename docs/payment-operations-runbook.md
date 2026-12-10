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
- Invoice/PDF amounts remain original gross receipt totals with a disclosure that adjustments are separate. The refund register does not issue credit notes, change the booking status, reopen a cancelled invoice balance or deduct refunds from customer charges. Use the separate credit-note process below for agreed charge reductions. Never use a gross paid badge as proof that no refund exists.
- Signed refund notifications are preserved separately as described below. The register does not call Yoco's refund API, receive a chargeback feed or automatically match payouts. Test with synthetic sandbox records; do not enable live checkout to test a refund.

Validation uses PostgreSQL through PGlite with synthetic auth fixtures. On 8 December 2026, rollback-only acceptance also passed against the actual Supabase admin/MFA helpers, RLS, cumulative limits, retries, dispute blocks and terminal outcomes. Migration 202612080002 was applied and registered. Owner-operated browser acceptance passed a labelled R1 sandbox request through all four refund stages; reconciliation retained R35 gross receipts and showed the R1 simulated refund separately. PR #24 merged and deployed at 8570c07. The main-site register and summary were verified. No real refund or transfer occurred.

## Invoice credit notes

Migration `202612080004_invoice_credit_notes.sql` and the matching release add Operations > Invoices > Credit notes. An MFA-qualified admin can issue a positive ZAR price reduction with a unique reference, a reason and explicit approval. An identical retry reuses the document; conflicting retry details are rejected. Cumulative credits cannot exceed the original invoice charges. Each note preserves the original invoice snapshot and an attributed audit event. Active staff can read the notes; clients cannot insert, edit or delete them directly.

Resolve every pending Yoco checkout for the quotation before issuing a credit. Issuance and payment reservations share a quotation lock. Once a credit exists, further checkout and EFT allocation are held in both the database and the application. Previously downloaded payment instructions cannot be recalled; review and separately account for any unexpected bank receipt. The hold is deliberate: this release has no reviewed process for reopening collection or allocating a revised balance.

A credit reduces the price owed; it does not return money. A refund returns a receipt and does not by itself reduce the agreed service charges. Review both where a cancellation or price reduction requires both documents. Preserve original receipts and gross invoice totals. The invoice shows credit totals and revised charges separately, with a collection hold instead of payment controls. Credit-note PDFs reference the original invoice and do not claim a completed refund. This release does not add VAT or claim to issue a VAT tax credit note; resolve the company's VAT status separately.

Issued notes are terminal and cannot be edited, deleted or reversed through this release. Incorrect issuance requires an explicitly reviewed corrective process; never alter the snapshot or silently reopen collection. Test using clearly labelled sandbox documents only.

Validation: 48 tests pass, including amount limits, retry conflicts, attribution, immutable snapshots, direct-write denial, collection holds and credit-note PDF text. Rollback-only acceptance passed against the actual Supabase admin/MFA helpers and payment RPCs; all synthetic credit documents and fixtures were rolled back. Browser acceptance and the matching deployment must be recorded separately after rollout.

## Cancellation and refund handling

The owner chose no company cancellation fee before service work starts. Preserve the request, payment and audit records; do not delete the original payment or edit its amount to represent a refund.

1. Verify the customer through an existing contact channel, the invoice, booking and work-start evidence. Record the cancellation request and stop further dispatch/work. Customer communications must distinguish cancellation, refund approval and refund completion.
2. Determine the amount due under the approved customer policy. Preserve the calculation and owner approval. Handle service-quality complaints without forcing a reschedule or credit instead of an available remedy.
3. Allocate a mixed-payment refund to each original receipt. Example: a fully cancelled R5 booking with R2 EFT and R3 Yoco normally requires R2 EFT return plus R3 original-provider refund. The combined refund must not exceed the original receipts less prior confirmed refunds. Check open disputes and chargebacks to avoid double reimbursement.
4. The authorised owner executes the real refund in Yoco/the bank. Automation must not send money under the current scope. Verify any changed destination independently through a trusted channel; never accept an emailed bank change alone.
5. Capture original payment ID, invoice, currency, amount, reason, approver, provider/bank refund reference, idempotency key if applicable, request time and outcome. Track requested, processing, confirmed and failed separately. An accepted request is not a completed refund.
6. Verify provider/bank completion, send an appropriate receipt and reconcile it with the payout/bank statement. Record failed/partial outcomes and any manual retry against the same obligation.

Yoco's Checkout refund guide requires a live checkout. Do not enable live payments to simulate a refund. Its API acknowledgement is asynchronous; final success requires verified provider evidence.

## Verified Yoco refund notification intake

With migration 202612080003 and its matching release, the existing signature-verified webhook also preserves `refund.succeeded` and `refund.failed`. Both full and partial refund examples use these event types. The bounded request body, signature/freshness checks and success-payment settlement path remain in place. A refund is acknowledged only after its evidence is durable; database failures return HTTP 500 for provider retry. Invalid refund shapes return HTTP 400 and invalid signatures HTTP 403.

Operations > Reconciliation > Review Yoco refund notifications opens the admin-only inbox, separated by environment. It stores only provider references, integer cents, mode, outcome, provider/receipt times and a body hash; raw webhook bodies, free-form metadata and failure messages are not retained. Exact event/body retries reuse a row. Different signed bodies for the same event ID are retained and flagged, as are inconsistent outcomes/details for a refund ID. No last-arriving event overwrites an earlier outcome.

At capture time, checkout reference and mode link evidence to a receipt. Missing checkouts, environment mismatches, non-paid receipts and amounts above the original receipt remain visible exceptions. An environment mismatch never links to the other environment's receipt. These are capture-time classifications; delayed payment events or newly discovered receipts require manual comparison later.

Provider evidence is not summed into the manual register, does not create a refund case, does not approve a refund, does not change a paid receipt and does not send funds. Compare checkout/refund IDs, exact amount and outcome with existing cases before adding or retrying an adjustment. Multiple event rows must not be treated as multiple refunds. Missing evidence does not establish that no refund occurred. The inbox currently retains all evidence for manual comparison; it does not persist a resolved/reconciled sign-off.

No chargeback event name or payload has been assumed. Disputes remain manually recorded until an authenticated provider feed and its contract are verified. No real refund is required or authorised by intake tests. Synthetic signed request tests and rolled-back database fixtures validate the code; actual provider delivery and the subscription's coverage must still be checked before live payments.

Intake validation: 44 tests and a production build pass, including signed full/partial success/failure routing, malformed/unsigned rejection, database failure retry responses, event conflicts, duplicate storage, orphan/mode/amount exceptions and client write denial. Rollback-only acceptance against the actual Supabase auth helpers also passed; all synthetic provider evidence was rolled back.

Authoritative payload references (reviewed 8 December 2026):
- https://developer.yoco.com/api-reference/checkout-api/webhook-events/refund-notification-success-full
- https://developer.yoco.com/api-reference/checkout-api/webhook-events/refund-notification-success-partial
- https://developer.yoco.com/api-reference/checkout-api/webhook-events/refund-notification-failure-full
- https://developer.yoco.com/api-reference/checkout-api/webhook-events/refund-notification-failure-partial

## Release gaps: refunds and cancelled checkouts

Before broad live use, implement and test:

- Complete provider-to-case matching/sign-off and exception resolution on top of the implemented manual refund/dispute register and verified refund inbox. Preserve invoice snapshots and original receipts; issue separate credit/refund records.
- Verify actual provider delivery and refund subscription coverage, and establish an authenticated chargeback feed. The existing invoice/PDF amounts remain gross receipts, so they must not be represented as net after a refund.
- Provider-confirmed live checkout expiry/cancellation, late-success handling, and a recoverable exception queue. Returning from checkout must never change a payment to failed/cancelled by itself.
- A two-way external matching record and reconciliation sign-off, including fee/payout timing differences. Test missing events, refunds, chargebacks, repeated notifications and duplicate bank allocations.

No real refund, bank transfer or provider configuration change was performed during this review.

## Data handling and retention proposal

This schedule is for owner-led review. The inactive-account reminder and closure steps are proposed and require a tested process before rollout.

| Record | Proposed treatment | Review trigger |
| --- | --- | --- |
| Unconverted enquiries | Remove/de-identify unnecessary contact and free-text details after 12 months without activity, unless a documented purpose/hold remains | Monthly owner review |
| Completed service records | Keep up to five years from service closure if needed for follow-up, support or disputes. Remove or de-identify earlier when the purpose ends. Apply the accounting schedule or a documented hold where it governs specific records. | Service closure and annual review |
| Client portal account | Send a service email at three years without a successful client sign-in. Use account creation where a client has never signed in. Give 30 days to sign in or contact support before considering closure. | Monthly review once the reminder workflow is in place |
| Access instructions and sensitive job notes | Remove door/access codes immediately after use; review other non-accounting notes after 90 days | Job close and monthly review |
| Invoices, payments, refunds and supporting evidence | Restricted accounting record set; use current financial year plus seven completed financial years as a baseline, with accountant confirmation and longer holds where required | Annual financial close |
| Marketing preferences | Keep minimal proof of permission/opt-out; no cross-unit marketing based solely on an enquiry | New campaign and objection |
| Encrypted operational backups | Existing seven-day rolling recovery copy; not the statutory accounting archive | Backup/restore review |

Company accounting retention and tax-return retention have different clocks. SARS describes five years from return submission in the ordinary filed-return case; open returns, audits/disputes and other duties can change the end date. Confirm the applicable longest period before deletion. Foreign electronic accounting storage needs accountant review of SARS authorisation requirements; the EU-hosted database and GitHub backups are not themselves proof of compliant accounting archiving. Maintain an accessible, protected company accounting archive in South Africa as required.

Before closing an inactive portal account, confirm that the notice was sent, check for a subsequent sign-in or reply, and check for open jobs, balances, disputes and applicable holds. Escalate failed delivery for manual review. Verify that portal access can be removed independently of invoices and required records. Keep a minimal record of the notice and decision. Test these checks and repeat-run behaviour before enabling a scheduled process.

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
