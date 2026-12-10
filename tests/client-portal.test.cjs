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

test('verified clients can manage only their own profile and preference history records changes once', async () => {
  const db = new PGlite();
  const alice = '00000000-0000-0000-0000-000000000001';
  const bob = '00000000-0000-0000-0000-000000000002';
  const unverified = '00000000-0000-0000-0000-000000000003';
  const setUser = (user) => db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
  const save = (marketing) => db.query(`
    insert into public.client_account_profiles (user_id, mobile_phone, birthday_month, birthday_day, birthday_email, marketing_email)
    values ($1, '+27820000000', 2, 29, true, $2)
    on conflict (user_id) do update set
      birthday_month = excluded.birthday_month, birthday_day = excluded.birthday_day,
      birthday_email = excluded.birthday_email, marketing_email = excluded.marketing_email
  `, [alice, marketing]);

  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users (id uuid primary key, email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      insert into auth.users values
        ('${alice}', now()), ('${bob}', now()), ('${unverified}', null);
    `);
    await db.exec(fs.readFileSync('supabase/migrations/202612100001_client_profiles.sql', 'utf8'));

    await db.exec('set role anon');
    await assert.rejects(db.query('select * from public.client_account_profiles'), /permission denied/);
    await db.exec('reset role; set role authenticated');

    await setUser(unverified);
    await assert.rejects(db.query('insert into public.client_account_profiles (user_id) values ($1)', [unverified]), /row-level security/);

    await setUser(alice);
    await save(true);
    await save(true);
    await save(false);
    await assert.rejects(db.query('update public.client_account_profiles set birthday_day = 30'), /check constraint/);
    await assert.rejects(db.query('select * from public.client_email_preference_events'), /permission denied/);
    await assert.rejects(db.query('update public.client_account_profiles set user_id = $1', [bob]), /row-level security/);
    assert.equal((await db.query('select marketing_email from public.client_account_profiles')).rows[0].marketing_email, false);

    await setUser(bob);
    assert.deepEqual((await db.query('select * from public.client_account_profiles')).rows, []);
    assert.equal((await db.query('update public.client_account_profiles set title = $1 where user_id = $2 returning user_id', ['Dr', alice])).rows.length, 0);
    await assert.rejects(save(true), /row-level security/);

    await db.exec('reset role');
    const { rows } = await db.query('select purpose, allowed, wording_version from public.client_email_preference_events order by id');
    assert.deepEqual(rows, [
      { purpose: 'birthday', allowed: true, wording_version: 'client-profile-v1' },
      { purpose: 'sz_promos', allowed: true, wording_version: 'client-profile-v1' },
      { purpose: 'sz_promos', allowed: false, wording_version: 'client-profile-v1' },
    ]);
  } finally {
    await db.close();
  }
});
