const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const { PGlite } = require('@electric-sql/pglite');

test('verified clients can submit and track only their own CRM quote requests', async () => {
  const db = new PGlite();
  const id = (number) => `00000000-0000-0000-0000-${String(number).padStart(12, '0')}`;
  const [alice, bob, unverified, priorCustomer, key, anotherKey] = [1, 2, 3, 4, 5, 6].map(id);
  const as = (user) => db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
  const submit = (requestKey = key, service = 'cleaning', details = 'Kitchen clean') =>
    db.query("select submit_client_quote_request($1, $2, 'Arcadia', $3) as id", [requestKey, service, details]);
  const list = () => db.query('select * from list_client_quote_requests()');

  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      create type business_unit as enum ('pristine_cleaning', 'prime_relocations', 'prime_living', 'prime_facilities',
        'prime_plug_connect', 'prime_tech_hub', 'prime_business_solutions');
      create type request_status as enum ('new', 'quoted');
      create table customers (id uuid primary key default gen_random_uuid(), full_name text not null, email text, phone text);
      create table service_requests (id uuid primary key default gen_random_uuid(), customer_id uuid not null references customers(id),
        unit business_unit, service_type text, description text, source text, status request_status default 'new', created_at timestamptz default now());
      create table request_events (service_request_id uuid references service_requests(id), event_type text, to_status request_status,
        detail jsonb, created_by text);
      create table client_customer_links (user_id uuid primary key, customer_id uuid not null unique references customers(id));
    `);
    await db.query("insert into auth.users values ($1, 'alice@example.test', now(), '{\"full_name\":\"Alice\"}'), ($2, 'bob@example.test', now(), null), ($3, 'pending@example.test', null, null)", [alice, bob, unverified]);
    await db.query("insert into customers (id, full_name, email) values ($1, 'Previous customer', 'alice@example.test')", [priorCustomer]);
    await db.exec(fs.readFileSync('supabase/migrations/20261210210000_client_quote_requests.sql', 'utf8'));

    await db.exec(fs.readFileSync('supabase/migrations/202612100001_client_profiles.sql', 'utf8'));
    await db.exec(fs.readFileSync('supabase/migrations/20261218143000_client_profile_and_request_contact.sql', 'utf8'));
    await db.query("insert into client_account_profiles (user_id, mobile_phone, date_of_birth) values ($1, '+27820000000', '2000-02-29')", [alice]);
    await db.exec('set role anon');
    await assert.rejects(submit(), /permission denied/);
    await db.exec('reset role; set role authenticated');
    await as(unverified);
    await assert.rejects(submit(), /Verified client account/);
    assert.deepEqual((await list()).rows, []);
    await as(alice);
    await assert.rejects(submit(key, 'invalid'), /Unknown service/);
    await assert.rejects(submit(key, 'cleaning', ' '), /Invalid quote request/);
    const first = (await submit()).rows[0].id;
    assert.equal((await submit()).rows[0].id, first);
    await db.exec('reset role');
    assert.equal((await db.query('select c.phone from customers c join service_requests r on r.customer_id = c.id where r.id = $1', [first])).rows[0].phone, '+27820000000');
    await db.query("update customers set phone = '+27829999999' where id = (select customer_id from service_requests where id = $1)", [first]);
    await db.exec('set role authenticated');
    await as(alice);
    const second = (await submit(anotherKey, 'relocations')).rows[0].id;
    assert.equal((await list()).rows.length, 2);
    await assert.rejects(db.query('select * from client_quote_request_links'), /permission denied/);
    await as(bob);
    assert.deepEqual((await list()).rows, []);
    const bobs = (await submit()).rows[0].id;
    assert.notEqual(bobs, first);
    assert.equal((await list()).rows[0].id, bobs);

    await db.exec('reset role');
    const records = await db.query('select * from service_requests where id in ($1,$2)', [first, second]);
    assert.equal(records.rows.length, 2);
    assert.equal((await db.query('select phone from customers where id = $1', [records.rows[0].customer_id])).rows[0].phone, '+27829999999');
    assert.equal((await db.query('select c.phone from customers c join service_requests r on r.customer_id = c.id where r.id = $1', [bobs])).rows[0].phone, null);
    assert.equal(records.rows[0].customer_id, records.rows[1].customer_id);
    assert.notEqual(records.rows[0].customer_id, priorCustomer, 'Email equality does not link an existing CRM record');
    assert.ok(records.rows.every((record) => record.source === 'client_portal'));
    assert.equal((await db.query('select count(*)::int as count from request_events where service_request_id = $1', [first])).rows[0].count, 1);
    await db.query("update service_requests set status = 'quoted' where id = $1", [first]);
    await db.exec('set role authenticated');
    await as(alice);
    assert.equal((await list()).rows.find((request) => request.id === first).status, 'quoted');
    assert.ok(!(await list()).rows.some((request) => request.id === bobs));
    // Previously submitted requests with a missing CRM phone are repaired on the next enquiry.
    await db.exec('reset role');
    await db.query("update customers set phone = null where id = (select customer_id from service_requests where id = $1)", [first]);
    await db.exec('set role authenticated');
    await as(alice);
    await submit(id(7));
    await db.query("update client_account_profiles set date_of_birth = null where user_id = $1", [alice]);
    await assert.rejects(db.query("update client_account_profiles set date_of_birth = current_date + 1 where user_id = $1", [alice]), /check constraint/);
    await db.exec('reset role');
    assert.equal((await db.query('select phone from customers where id = (select customer_id from service_requests where id = $1)', [first])).rows[0].phone, '+27820000000');
    assert.equal((await db.query('select date_of_birth from client_account_profiles where user_id = $1', [alice])).rows[0].date_of_birth, null);
  } finally {
    await db.close();
  }
});
