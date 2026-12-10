# Supabase Setup

## Project
Use the SZ Prime Solutions Supabase project.

## Required public environment variables

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

The publishable key is safe for browser use when Row Level Security is correctly configured.

## Secret variables

```env
SUPABASE_SERVICE_ROLE_KEY=...
```

Never expose the service role key in client code, screenshots, commits or `NEXT_PUBLIC_*` variables.

## Database initialization

For a new environment, run the versioned SQL files in `supabase/migrations/` in order. The regression suite starts with only a minimal Auth fixture and then replays the full chain. Run `npm test` or `node --test tests/migration-replay.test.cjs` to check replay and snapshot restore with synthetic data.

Production records `atomic_request_update` as version `20261208092741`. The matching repository file was previously numbered `202612080001`; only the filename changed. Staging recorded migrations under a separate timestamp series. Compare the target's applied history and SQL before using CLI migration commands against it.

The synthetic PGlite restore validates the local data snapshot. Production recovery also needs an encrypted backup, a separate restore target and a recorded recovery test that covers database and stored objects.

## Immediate validation

After the schema runs, confirm these tables exist:

- customers
- service_requests
- partners
- quotations
- payments
- partner_assignments
- customer_notes
- request_events
