const assert = require('node:assert/strict');
const { readdir, readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { test } = require('node:test');
const { PGlite } = require('@electric-sql/pglite');
const { pgcrypto } = require('@electric-sql/pglite/contrib/pgcrypto');

const staffId = '00000000-0000-0000-0000-000000000001';
const nonStaffId = '00000000-0000-0000-0000-000000000002';
const authFixtures = `
  create role anon;
  create role authenticated;
  create role service_role;
  create schema auth;
  create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb);
  create table auth.mfa_factors(user_id uuid, status text);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable
    as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.role() returns text language sql stable
    as $$ select current_setting('role') $$;
  grant usage on schema auth to anon, authenticated, service_role;
  alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
  alter default privileges in schema public grant usage, select on sequences to authenticated;
`;

async function applyMigrations(db) {
  await db.exec(authFixtures);
  const directory = join(__dirname, '..', 'supabase', 'migrations');
  const filenames = (await readdir(directory)).filter((name) => /^\d+_.*\.sql$/.test(name)).sort();
  assert.ok(filenames.length > 0, 'No migrations found');
  for (const filename of filenames) {
    try {
      await db.exec(await readFile(join(directory, filename), 'utf8'));
    } catch (error) {
      throw new Error(`Migration ${filename} failed: ${error.message}`, { cause: error });
    }
  }
}

test('the complete migration chain supports cleaning intake, payment, scheduling and an isolated restore', async () => {
  const db = await PGlite.create({ extensions: { pgcrypto } });
  let restored;
  try {
    await applyMigrations(db);
    await db.query('insert into auth.users (id) values ($1), ($2)', [staffId, nonStaffId]);
    await db.query("insert into staff_profiles (user_id, role) values ($1, 'admin')", [staffId]);
    await db.exec('set role authenticated');
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [staffId]);

    const intake = await db.query(`
      select create_customer_service_request(
        p_full_name => 'Synthetic Pilot Customer',
        p_email => 'cleaning-pilot@example.test',
        p_unit => 'pristine_cleaning',
        p_service_type => 'Standard Apartment Clean',
        p_source => 'website'
      ) as id`);
    const requestId = intake.rows[0].id;
    const schedule = () => db.query(`
      select schedule_service_job($1, now() + interval '1 day', p_assigned_staff_user_id => $2) as id`,
      [requestId, staffId]);
    await assert.rejects(schedule(), /Only paid requests/);

    const items = JSON.stringify([{ description: 'Standard Apartment Clean', quantity: 1, unit_price: 25 }]);
    const quotation = await db.query(
      "select create_quotation_with_items($1, $2, 0, 'sent', current_date + 7) as id", [requestId, items]);
    const quoteId = quotation.rows[0].id;
    await assert.rejects(db.query("select issue_invoice($1, 'test')", [quoteId]), /accept/i);
    // Record the same accepted-quote fields written by the staff approval form.
    await db.query("update quotations set approval_status = 'accepted', approved_at = now() where id = $1", [quoteId]);
    await db.query("update service_requests set status = 'awaiting_payment' where id = $1", [requestId]);

    const invoice = await db.query("select issue_invoice($1, 'test') as id", [quoteId]);
    const invoiceId = invoice.rows[0].id;
    const receiptTime = new Date(Date.now() - 1000);
    const recordEft = () => db.query("select record_invoice_eft($1, 25, 'TEST-CLEANING-001', $2) as id", [invoiceId, receiptTime]);
    const receipt = await recordEft();
    assert.equal((await recordEft()).rows[0].id, receipt.rows[0].id);
    assert.equal((await db.query('select status from service_requests where id = $1', [requestId])).rows[0].status, 'paid');

    const jobId = (await schedule()).rows[0].id;
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [nonStaffId]);
    for (const [table, id] of [['service_requests', requestId], ['quotations', quoteId], ['invoices', invoiceId], ['jobs', jobId]]) {
      assert.equal((await db.query(`select id from ${table} where id = $1`, [id])).rows.length, 0, table);
    }

    const snapshot = await db.dumpDataDir('gzip');
    restored = await PGlite.create({ extensions: { pgcrypto }, loadDataDir: snapshot });
    const result = await restored.query(`
      select r.source, r.status, i.mode, p.status as payment_status, j.assigned_staff_user_id,
        (select count(*)::int from request_events where service_request_id = r.id and event_type = 'eft_payment_recorded') as payment_events
      from service_requests r
      join quotations q on q.service_request_id = r.id
      join invoices i on i.quotation_id = q.id
      join payments p on p.quotation_id = q.id
      join jobs j on j.service_request_id = r.id
      where r.id = $1`, [requestId]);
    assert.deepEqual(result.rows, [{
      source: 'website', status: 'scheduled', mode: 'test', payment_status: 'paid',
      assigned_staff_user_id: staffId, payment_events: 1,
    }]);
    await restored.exec('set role authenticated');
    await restored.query("select set_config('request.jwt.claim.sub', $1, false)", [nonStaffId]);
    assert.equal((await restored.query('select id from invoices where id = $1', [invoiceId])).rows.length, 0);
  } finally {
    if (restored) await restored.close();
    await db.close();
  }
});
