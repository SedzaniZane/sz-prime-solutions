const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { stripTypeScriptTypes } = require('node:module');

const source = stripTypeScriptTypes(fs.readFileSync('lib/yoco.ts', 'utf8'))
  .replace('import { checkoutUrl } from "./payment-security";', 'const { checkoutUrl } = require("./payment-security");')
  .replace('export async function createYocoCheckout', 'async function createYocoCheckout') + '\nexports.createYocoCheckout = createYocoCheckout;';

const input = {
  amountCents: 200, quotationId: 'quote-test', quotationNumber: 'SZQ-TEST', serviceRequestId: 'request-test',
  successUrl: 'https://example.test/success', cancelUrl: 'https://example.test/cancel', failureUrl: 'https://example.test/failed'
};
const success = { id: 'checkout-test', status: 'created', amount: 200, currency: 'ZAR', redirectUrl: 'https://c.yoco.com/example', processingMode: 'test' };

function setup(key, { status = 200, body = success, networkError = false, live = false } = {}) {
  const calls = [], warnings = [], exports = {};
  vm.runInNewContext(source, {
    exports, process: { env: { YOCO_SECRET_KEY: key, CONTEXT: 'deploy-preview', BILLING_LIVE_ENABLED: live ? 'true' : 'false' } },
    console: { warn: (...args) => warnings.push(args) },
    require(name) {
      assert.equal(name, './payment-security');
      return { checkoutUrl(value) { if (!value.startsWith('https://c.yoco.com/')) throw new Error('Invalid destination'); return value; } };
    },
    async fetch(url, options) {
      calls.push({ url, options });
      if (networkError) throw new Error('sensitive transport detail ' + key);
      return { ok: status >= 200 && status < 300, status, async json() { return { ...body }; } };
    }
  });
  return { run: () => exports.createYocoCheckout(input), calls, warnings };
}

test('trims only outer whitespace and preserves the intended request', async () => {
  const { run, calls, warnings } = setup('  sk_test_example\n');
  assert.equal((await run()).id, 'checkout-test');
  assert.equal(calls[0].url, 'https://payments.yoco.com/api/checkouts');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer sk_test_example');
  assert.equal(calls[0].options.headers['Idempotency-Key'], 'sz-prime-quote-test');
  assert.equal(JSON.parse(calls[0].options.body).amount, 200);
  assert.equal(warnings.length, 0);
});

test('rejects missing, wrong-type, empty and internally malformed credentials before fetch', async () => {
  for (const key of [undefined, '', 'pk_test_example', 'yoco_live_example', 'sk_test_', 'sk_test_example embedded', 'Bearer sk_test_example']) {
    const { run, calls, warnings } = setup(key);
    await assert.rejects(run(), /missing or malformed/);
    assert.equal(calls.length, 0);
    assert.equal(warnings.length, 1);
    if (key) assert.ok(!JSON.stringify(warnings).includes(key));
  }
});

test('keeps the live gate closed after normalisation', async () => {
  const { run, calls } = setup('  sk_live_example ');
  await assert.rejects(run(), /Live payments remain disabled/);
  assert.equal(calls.length, 0);
});

test('reports provider HTTP status but never emits secret or provider error content', async () => {
  for (const status of [401, 403, 400]) {
    const secret = 'sk_test_example';
    const { run, warnings } = setup(secret, { status, body: { error: 'private provider detail', message: secret } });
    await assert.rejects(run(), error => error.message.includes('HTTP ' + status) && !error.message.includes(secret) && !error.message.includes('private provider'));
    assert.equal(warnings[0][1].httpStatus, status);
    assert.equal(warnings[0][1].mode, 'test');
    assert.equal(warnings[0][1].context, 'deploy-preview');
    assert.ok(!JSON.stringify(warnings).includes(secret));
    assert.ok(!JSON.stringify(warnings).includes('private provider'));
  }
});

test('sanitises transport failures and records whether outer whitespace was normalised', async () => {
  const { run, warnings } = setup(' sk_test_example ', { networkError: true });
  await assert.rejects(run(), /Unable to reach the Yoco Checkout API/);
  assert.equal(warnings[0][1].whitespaceNormalised, true);
  assert.ok(!JSON.stringify(warnings).includes('sk_test_example'));
});

test('rejects a response for the wrong amount, currency or processing mode', async () => {
  for (const body of [{ ...success, amount: 201 }, { ...success, currency: 'USD' }, { ...success, processingMode: 'live' }]) {
    const { run } = setup('sk_test_example', { body });
    await assert.rejects(run(), /does not match the requested payment/);
  }
});
