const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname, '..', 'supabase', 'templates');
const read = file => fs.readFileSync(path.join(dir, file), 'utf8');
const subjects = JSON.parse(read('subjects.json'));
const footer = read('security-footer.html');
const authentication = ['confirmation','recovery','invite','magic_link','email_change','reauthentication'];
const notifications = ['password_changed_notification','email_changed_notification','phone_changed_notification','identity_linked_notification','identity_unlinked_notification','mfa_factor_enrolled_notification','mfa_factor_unenrolled_notification'];
test('all 13 distinct auth and security templates have exactly one canonical footer', () => {
  assert.deepEqual(Object.keys(subjects).sort(), [...authentication, ...notifications].sort());
  for (const [key, {subject,file}] of Object.entries(subjects)) {
    assert.ok(subject.includes('SZ Prime Solutions'),key);
    const body = read(file);
    assert.ok(body.endsWith(footer),key);
    assert.equal(body.split(footer).length,2,key);
  }
});
test('confirmation and recovery preserve application callback contracts', () => {
  assert.ok(read('confirmation.html').includes('{{ .SiteURL }}/account/confirm?intent=signup&amp;token_hash={{ .TokenHash }}'));
  assert.ok(read('confirmation.html').includes('{{ .Token }}'));
  assert.ok(read('recovery.html').includes('{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}'));
});
test('security notifications do not contain credential delivery or action links', () => {
  for (const key of notifications) {
    const body = read(subjects[key].file).slice(0,-footer.length);
    assert.doesNotMatch(body,/\{\{\s*\.(Token|TokenHash|ConfirmationURL|RedirectTo)\s*\}\}/);
    assert.doesNotMatch(body,/<a\s/i);
  }
});
