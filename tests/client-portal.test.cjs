const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PGlite } = require('@electric-sql/pglite');

test('invoice listing isolates verified clients and excludes sandbox records', async () => {
  const db = new PGlite();
  const ids = Array.from({ length: 12 }, (_, i) => `00000000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`);
  const [alice, bob, unverified, stranger, customerA, customerB, customerC, requestA, requestB, requestC] = ids;

  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users (id uuid primary key, email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      create table public.customers (id uuid primary key);
      create table public.service_requests (id uuid primary key, customer_id uuid);
      create table public.quotations (id integer primary key, service_request_id uuid);
      create table public.invoices (
        quotation_id integer, invoice_number text, issued_at timestamptz,
        service_type text, currency text, total numeric, mode text
      );
      insert into auth.users values
        ('${alice}', now()), ('${bob}', now()), ('${unverified}', null), ('${stranger}', now());
      insert into public.customers values ('${customerA}'), ('${customerB}'), ('${customerC}');
      insert into public.service_requests values
        ('${requestA}', '${customerA}'), ('${requestB}', '${customerB}'), ('${requestC}', '${customerC}');
      insert into public.quotations values (1, '${requestA}'), (2, '${requestA}'), (3, '${requestB}'), (4, '${requestC}');
      insert into public.invoices values
        (1, 'A-LIVE', now(), 'Cleaning', 'ZAR', 500, 'live'),
        (2, 'A-SANDBOX', now(), 'Cleaning', 'ZAR', 500, 'test'),
        (3, 'B-LIVE', now(), 'Moving', 'ZAR', 800, 'live'),
        (4, 'C-LIVE', now(), 'Cleaning', 'ZAR', 600, 'live');
    `);
    await db.exec(fs.readFileSync('supabase/migrations/202612090001_client_invoice_access.sql', 'utf8'));
    await db.query('insert into public.client_customer_links(user_id, customer_id) values ($1,$2),($3,$4),($5,$6)',
      [alice, customerA, bob, customerB, unverified, customerC]);

    await db.exec('set role anon');
    await assert.rejects(db.query('select * from public.list_client_invoices()'), /permission denied/);

    await db.exec('reset role; set role authenticated');
    const asClient = async (user, offset) => {
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
      const result = await db.query('select * from public.list_client_invoices($1)', [offset]);
      return result.rows;
    };

    const aliceInvoices = await asClient(alice, 0);
    assert.deepEqual(aliceInvoices.map(row => row.invoice_number), ['A-LIVE']);
    assert.deepEqual(Object.keys(aliceInvoices[0]).sort(), ['currency', 'invoice_number', 'issued_at', 'service_type', 'total']);
    assert.deepEqual(await asClient(alice, 25), []);
    assert.deepEqual((await asClient(bob, 0)).map(row => row.invoice_number), ['B-LIVE']);
    assert.deepEqual(await asClient(unverified, 0), []);
    assert.deepEqual(await asClient(stranger, 0), []);
    await assert.rejects(db.query('select * from public.client_customer_links'), /permission denied/);
    await assert.rejects(db.query('insert into public.client_customer_links(user_id, customer_id) values ($1, $2)',
      [stranger, customerA]), /permission denied/);
  } finally {
    await db.close();
  }
});
