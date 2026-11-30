# Security and recovery follow-up — 30 November 2026

**Release decision: keep real payments disabled.** This updates the evidence in the 27 November security review; it is not an independent penetration-test certificate.

## Verified recovery

- The first encrypted production database export succeeded on 30 November. Daily backups are enabled for approximately 02:17 SAST, with seven-day encrypted artifact retention. GitHub schedules can be delayed; the first scheduled execution still needs observation.
- An existing saved artifact was restored into a disposable local Supabase/Postgres 17 environment. All 46 exported table counts matched. Public-schema foreign keys, invoice totals, RLS, payment amount/currency/mode/idempotency guards, anonymous/non-staff restrictions, ledger/audit restrictions and enrolled-staff MFA claims passed. The database exercise took 78 seconds, excluding runner queue/setup.
- The restore job receives no production database connection secret. Non-database services are removed and the local database is disconnected from Docker networks before real backup data is loaded. Temporary SQL, local containers and volumes are cleaned up; plaintext SQL is not uploaded or committed.
- Recovery preparation must match the hosted managed Auth schema. This pinned test stack needed two newer provider metadata columns. Extra destination default grants must be cleared before creating restored application objects, so they cannot broaden the source permissions. Preserve these steps from the private recovery runbook.
- Database archive integrity and SQL recovery are established. A full recovered website/browser login, external Auth/provider configuration and provider-account recovery remain separate checks.
- Storage inventory returned zero buckets and zero objects at this check. There are no current Storage object files to copy; logical database exports do not protect future uploaded file contents. Add object backup coverage before introducing uploads.
- Retention is finite. Keep protected recovery access to the encryption passphrase and an occasional separate encrypted copy. No paid Supabase plan was enabled. GitHub Actions allowances are shared across the account; account billing limits and failure notification delivery remain operator checks.

## Protected release process

The main branch now requires a pull request, an up-to-date branch, passing `verify` and `Analyze (javascript-typescript)` checks from GitHub Actions, and resolved review conversations. Force pushes and deletion are blocked; administrators are included. The sole maintainer can merge after checks without an unavailable second-person approval. Independent review is still advisable for consequential payment or access-control changes.

The regression workflow performs the locked production-dependency audit, tests and production build. Secret scanning and push protection are enabled. Dependabot alerts were enabled manually by the owner and independently confirmed through the alerts API on 30 November. The open-alert query returned zero alerts at that time; this is not proof that every dependency or application path is vulnerability-free. The existing dependency-update workflow is separate from alert coverage.

## Remaining launch requirements

- Complete provider-account MFA/recovery and repository alert settings privately; never publish setup keys or recovery codes.
- Confirm backup/security failure notifications reach the operator and observe the first successful scheduled backup.
- Test password and MFA recovery plus an inactive/low-privilege account in an isolated application setup.
- Review direct-database network restrictions using known administrator/integration ranges; do not guess ranges or block the backup runner.
- Complete privacy/retention terms, least-privilege staff design and payment incident/reconciliation procedures.
- Confirm Yoco domain approval and coordinated live credentials/webhook settings before a deliberate low-value live-payment test.

The production environment inspection found no `BILLING_LIVE_ENABLED` flag. Keep it absent until the outstanding release requirements are satisfied.
