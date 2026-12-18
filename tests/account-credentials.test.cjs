const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

function load(name) {
  const exports = {};
  const source = fs.readFileSync(`app/(website)/account/${name}.ts`, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  new Function("exports", "require", outputText)(exports, require);
  return exports;
}

const { isAccountEmail, isAccountPassword } = load("credentials");
const { accountPhone, defaultPhoneRegion, phoneRegions } = load("phone");

test("account email requires an at-sign and a domain", () => {
  assert.equal(isAccountEmail("client+test@example.co.za"), true);
  for (const value of ["client.example.co.za", "@example.co.za", "client@example", "x@@example.co.za", "a b@x.co.za"]) {
    assert.equal(isAccountEmail(value), false);
  }
});

test("new passwords accept twelve characters and require all three character types", () => {
  assert.equal(isAccountPassword("Prime1!xxxxx"), true);
  for (const password of ["Prime1!x", "Prime1!xxxx", "Primexxxxxxx", "Prime1234567", "Prime!!!!!!!", "12345678901!", `A1!${"x".repeat(70)}`]) {
    assert.equal(isAccountPassword(password), false);
  }
});

test("signup defaults to South Africa and stores valid contact numbers in international format", () => {
  assert.equal(defaultPhoneRegion, "ZA");
  assert.equal(phoneRegions.find((item) => item.region === "ZA").diallingCode, "+27");
  assert.equal(accountPhone("082 123 4567", "ZA"), "+27821234567");
  assert.equal(accountPhone("07400 123456", "GB"), "+447400123456");
  assert.equal(accountPhone("+44 7400 123456", "ZA"), null);
  assert.equal(accountPhone("123", "ZA"), null);
  assert.equal(accountPhone("082 123 4567", "ZZ"), null);
});
