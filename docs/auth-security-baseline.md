# SZ Prime Solutions authentication security baseline

## Scope and provenance
This baseline versions the approved common security footer (18 December 2026). Confirmation and recovery retain the repository's existing event-specific callback contracts; the other eleven bodies and their subjects are proposed branded equivalents based on documented Supabase template variables, not exports or verified copies of production. Review against each hosted template before replacing it. Never paste the confirmation message into unrelated events. All 13 complete HTML files are ready for dashboard review; `security-footer.html` is their canonical suffix and `subjects.json` maps subjects to files. Supabase hosted projects do not read these files automatically.

## Environment boundaries
- Production: `sz-prime-solutions`, project reference `rhcpwraaobjuzgzvsoxr`. Live site https://szprimesolutions.co.za. No production change is authorised by this document.
- Staging: `sz-prime-solutions-staging`, project reference `fdizqujzxkhwgyebsgcb`. PR #46 origin https://deploy-preview-46--sz-prime-solutions-sd53.netlify.app.
- Use matching environment-specific Supabase URL, publishable key and privileged server-only key. No credentials belong in this repository or screenshots. Billing and recovery flags remain false in the preview until explicitly tested.
- Preserve each project's separate SMTP credentials, database, users, MFA enrolments and payment configuration. Do not copy production records or secrets into staging.

## Staging checklist
1. On Supabase Authentication → Emails, review each of the 13 templates and append the canonical footer to the existing body if missing. For confirmation and recovery compare callback links with the repository before editing. Do not double-append the footer, change token variables, or alter a template's event-specific meaning. Review subjects against the manifest. The remaining eleven proposed templates are optional replacements only after review. Verify custom SMTP is configured and working independently.
2. Review the seven security notification switches (password, email, phone, identity linked/unlinked, verification method added/removed). Enable them in staging if not already enabled, then test notifications using authorised synthetic accounts. A saved template does not imply that the notification is enabled.
3. Confirm email verification and signup enabled, anonymous sign-in and manual linking disabled, OTP length 6; retain expiry of 3600 seconds for this rollout. Verify min length 8 and match server password character classes to client validation. Confirm staff TOTP enrolment and AAL2 enforcement in staging using a staff test account; ordinary client access must not grant staff access. Review secure password change, secure email change, rates and leaked-password protection availability; document differences rather than silently overriding settings.
4. Confirm site URL and exact allow-listed /account/confirm, /account/confirm?intent=signup, /account/confirm?intent=recovery for the chosen preview. Keep production redirect configuration separate. Test that emails lead to the preview rather than live.
5. Staging migration logical filename `20261218143000_client_profile_and_request_contact.sql` recorded as version `20261218132317` (name `20261218143000_client_profile_and_request_contact`). Reconcile the mapping before any CLI migration push; do not replay or rewrite migration history blindly.
6. Confirm database isolation, RLS and anonymous/authenticated RPC privileges. Staging SQL regression passed DOB persistence/future rejection and contact sync, blank phone backfill, staff phone protection and request deduplication in rolled-back synthetic data. Browser acceptance is still required.
7. Review the Netlify deploy preview build and secret scan; test signup OTP/email, profile save, request submission/operations contact and denied staff access. No production merge, migration or deploy before approval. Do not exercise live payment processing.

## Production promotion
Compare live security notification templates and settings to the approved baseline without exposing credentials. Record exceptions. Confirm backup verification and migration history. Apply the additive production migration only after staging acceptance and explicit rollout approval; then publish and run smoke tests. Keep production payment flags disabled until payment readiness is explicitly approved.

Docs: https://supabase.com/docs/guides/auth/auth-email-templates ; https://supabase.com/docs/guides/auth/redirect-urls ; https://supabase.com/docs/guides/auth/auth-mfa
