# Release readiness review - 8 December 2026

## Completed sandbox journey

Clearly labelled internal test request a0c7a3b2-84ba-44ef-b851-a6a9a43f6339 passed intake, quotation SZQ-202612-PC-0001, simulated approval, sandbox invoice SZI-202612-0004, R2 EFT plus R3 Google Pay, R0 balance, and scheduled/in-progress/completed job 56055ffc-2562-4042-80b4-d4a893a5c152. Final dashboard: six pre-existing open leads, zero active jobs, zero pending checkouts. Database read-back confirmed test mode, R5 paid and complete job/payment events. The downloaded PDF contained all payments and totals; support details occupied its second page.

The automatic Yoco card attempt stalled; the owner completed the sandbox checkout via Google Pay. That confirms the completed wallet path, not a successful automatic card path. No real funds or real dispatch were involved.

Found and fixed: request editor saved a status without an attributable history record. PR #22 introduced an atomic, security-invoker request edit RPC with rollback tests; production deployment ebefffc2d9b206eb1d521be560b2ce2ec91bc71c was READY. Retest showed saved status changes and their history. The originally failed New-to-Qualified history entry was not fabricated retrospectively.

## Findings and disposition

| Finding | Result |
| --- | --- |
| No public privacy/cancellation policy | Drafts prepared in policies/customer-policy-drafts.md; publication pending address, officer/provider checks and approval |
| Cancellation policy undecided | Owner chose no company cancellation fee before work starts |
| No useful internal reconciliation view | Admin-only read-only screen added; separate live/sandbox views, references and exception detection |
| No external bank/provider matching or durable sign-off | Manual procedure documented; matching/import remains a release task |
| No refund ledger; refund/dispute events not applied | Explicit live-release blocker; no refund action added and no money sent |
| Broad staff CRM access | Existing RLS still applies; new finance screen requires admin. Least-privilege staff redesign remains open |
| Retention not scheduled or enforced | Proposed owner-reviewed schedule, legal holds and restore re-deletion procedure; no data deleted |
| Overseas accounting copies | Accountant review of local accessibility/storage/authorisation required; no location-compliance claim |

Real payment activation, Yoco domain approval and provider webhook changes are outside this change. Keep live checkout disabled. This review is not a legal compliance certification.
