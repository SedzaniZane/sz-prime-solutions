const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function setup({ existingUrl = null, reserveError = null, attachError = null, mode = "test" } = {}) {
  const calls = [], warnings = [];
  const client = {
    async rpc(name, args) {
      calls.push({ name, args });
      return name === 'reserve_invoice_checkout'
        ? { data: 'payment-1', error: reserveError }
        : { error: attachError };
    },
    from(table) {
      const query = { select() { return query; }, eq() { return query; }, async single() {
        return { data: table === 'payments'
          ? { id: 'payment-1', amount: '3.00', quotation_id: 'quote-1', service_request_id: 'request-1', checkout_url: existingUrl }
          : { quotation_number: 'SZQ-1' } };
      } };
      return query;
    },
  };
  const source = ts.transpileModule(fs.readFileSync('lib/invoice-checkout.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(source, { exports, console: { warn: (...args) => warnings.push(args) }, process: { env: { YOCO_SECRET_KEY: `sk_${mode}_example` } }, require(name) {
    if (name === './payment-security') return { checkoutUrl: value => { if (!value.startsWith('https://c.yoco.com/')) throw new Error('Invalid destination'); return value; } };
    if (name === '@/utils/supabase/admin') return { createAdminClient: () => client };
    if (name === '@/utils/supabase/server') return { createClient: async () => client };
    if (name === './yoco') return { createYocoCheckout: async (args) => {
      calls.push({ name: 'yoco', args });
      return { id: 'checkout-1', amount: 300, redirectUrl: 'https://c.yoco.com/example', processingMode: 'test' };
    } };
    throw new Error(name);
  } });
  return { run: exports.invoiceCheckout, calls, warnings };
}

test('charges the reserved outstanding balance and attaches it before redirect', async () => {
  const { run, calls } = setup();
  assert.equal(await run('invoice-1', 'https://example.com'), 'https://c.yoco.com/example');
  const yoco = calls.find(c => c.name === 'yoco').args;
  assert.equal(yoco.amountCents, 300);
  assert.equal(yoco.idempotencyKey, 'sz-invoice-payment-1');
  assert.equal(yoco.successUrl, 'https://example.com/ops/invoices/invoice-1?payment_return=success');
  assert.equal(calls.at(-1).name, 'attach_invoice_checkout');
  assert.equal(calls.at(-1).args.p_amount_cents, 300);
});
test('reuses a pending checkout without another provider request', async () => {
  const { run, calls } = setup({ existingUrl: 'https://c.yoco.com/existing' });
  assert.equal(await run('invoice-1', 'https://example.com'), 'https://c.yoco.com/existing');
  assert.equal(calls.length, 1);
});
test('refuses checkout when database balance or environment validation fails', async () => {
  const { run, calls } = setup({ reserveError: { message: 'Invoice and Yoco environments do not match' } });
  await assert.rejects(run('invoice-1', 'https://example.com'), /database step failed \(reservation\)/);
  assert.equal(calls.length, 1);
});
test('does not return a checkout URL if reservation attachment fails', async () => {
  const { run } = setup({ attachError: { message: 'Checkout does not match the reserved invoice balance' } });
  await assert.rejects(run('invoice-1', 'https://example.com'), /database step failed \(attachment\)/);
});

test('live checkout reuse stays blocked until explicitly enabled', async () => {
  const {run,calls}=setup({mode:'live',existingUrl:'https://c.yoco.com/existing'});
  await assert.rejects(run('invoice-1','https://example.com'), /Live payments remain disabled/);
  assert.equal(calls.length,0);
});

test('payment returns default to the production site and accept an explicit HTTPS preview origin', () => {
  const source = (file) => ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const site = {};
  vm.runInNewContext(source('lib/site-url.ts'), { exports: site });
  const exports = {};
  const env = {};
  vm.runInNewContext(source('lib/application-origin.ts'), {
    exports, URL, process: { env },
    require(name) {
      assert.equal(name, './site-url');
      return site;
    },
  });
  assert.equal(exports.applicationOrigin(), 'https://szprimesolutions.co.za');
  env.APP_URL = 'https://preview.example.test/';
  assert.equal(exports.applicationOrigin(), 'https://preview.example.test');
  for (const value of ['http://preview.example.test', 'https://preview.example.test/path', 'https://user@preview.example.test', 'https://preview.example.test:444']) {
    env.APP_URL = value;
    assert.throws(() => exports.applicationOrigin(), /Invalid application URL configuration/);
  }
  env.APP_URL = 'https://szprimesolutions.co.za';
  env.SZ_PAYMENT_DEPLOY_CONTEXT = 'deploy-preview';
  env.SZ_PAYMENT_DEPLOY_SITE = 'sz-prime-solutions-sd53';
  env.SZ_PAYMENT_DEPLOY_ORIGIN = 'https://deploy-preview-42--sz-prime-solutions-sd53.netlify.app';
  assert.equal(exports.applicationOrigin(), env.SZ_PAYMENT_DEPLOY_ORIGIN);
  for (const value of [
    'https://szprimesolutions.co.za',
    'https://deploy-preview-42--another-site.netlify.app',
    'https://deploy-preview-42--sz-prime-solutions-sd53.netlify.app.evil.example',
    'https://branch--sz-prime-solutions-sd53.netlify.app',
  ]) {
    env.SZ_PAYMENT_DEPLOY_ORIGIN = value;
    assert.throws(() => exports.applicationOrigin(), /Invalid Netlify preview origin configuration/);
  }
  delete env.SZ_PAYMENT_DEPLOY_ORIGIN;
  assert.throws(() => exports.applicationOrigin(), /Missing Netlify preview origin configuration/);
  env.SZ_PAYMENT_DEPLOY_CONTEXT = 'branch-deploy';
  env.SZ_PAYMENT_DEPLOY_ORIGIN = 'https://staging--sz-prime-solutions-sd53.netlify.app';
  assert.equal(exports.applicationOrigin(), env.SZ_PAYMENT_DEPLOY_ORIGIN);
  env.SZ_PAYMENT_DEPLOY_CONTEXT = 'production';
  assert.equal(exports.applicationOrigin(), 'https://szprimesolutions.co.za');
});

test('distinguishes an admin key failure during attachment and never leaks provider errors', async () => {
  const { run, calls, warnings } = setup({ attachError: { message: 'Invalid API key' } });
  await assert.rejects(run('invoice-1', 'https://example.com'), /database authentication rejected \(attachment\)/);
  assert.equal(calls.at(-1).name, 'attach_invoice_checkout');
  assert.equal(warnings[0][1].stage, 'attachment');
  assert.equal(warnings[0][1].authenticationRejected, true);
  assert.ok(!JSON.stringify(warnings).includes('Invalid API key'));
});
