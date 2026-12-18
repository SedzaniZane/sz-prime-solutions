const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('customer follow-up blocks repeat clicks and suppresses immediate retries', () => {
  const page = fs.readFileSync('app/ops/requests/[id]/page.tsx', 'utf8');
  const button = fs.readFileSync('app/ops/requests/[id]/note-submit-button.tsx', 'utf8');

  assert.ok(button.includes('useFormStatus'));
  assert.ok(button.includes('disabled={pending}'));
  assert.ok(button.includes('Adding note...'));
  assert.ok(page.includes('.eq("customer_id", customerId)'));
  assert.ok(page.includes('.eq("created_by", user.id)'));
  assert.ok(page.includes('.eq("note", note)'));
  assert.ok(page.includes('.gte("created_at", duplicateSince)'));
  assert.ok(page.includes('if (!existing?.length)'));
});
