const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
function load(path, dependencies = {}) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("exports", "require", code)(exports, name => {
    assert.ok(name in dependencies, "unexpected dependency: " + name);
    return dependencies[name];
  });
  return exports;
}
const { supabaseConnectSources } = load("utils/supabase/connect-sources.ts");
test("CSP permits only the configured Supabase HTTPS and WSS origins", () => {
  for (const project of ["fdizqujzxkhwgyebsgcb", "rhcpwraaobjuzgzvsoxr"]) {
    assert.deepEqual(supabaseConnectSources("https://" + project + ".supabase.co"), [
      "https://" + project + ".supabase.co", "wss://" + project + ".supabase.co",
    ]);
  }
  for (const invalid of [undefined, "", "http://project.supabase.co", "https://evil.example",
    "https://project.supabase.co.evil.example", "https://project.supabase.co/path",
    "https://user@project.supabase.co", "https://project.supabase.co:444",
    "https://project.supabase.co/?x=1", "https://project.supabase.co#fragment"]) {
    assert.deepEqual(supabaseConnectSources(invalid), []);
  }
});
function setup(error) {
  const calls = [];
  const { staffSignIn } = load("app/login/actions.ts", {
    "next/navigation": { redirect: path => { throw new Error("redirect:" + path); } },
    "@/utils/supabase/server": { createClient: async () => ({
      auth: { signInWithPassword: async data => { calls.push(data); return { error }; } },
    }) },
  });
  return { staffSignIn, calls };
}
function form(email = " Staff@Example.co.za ", password = "test-only-password") {
  const data = new FormData();
  data.set("email", email);
  data.set("password", password);
  return data;
}
test("staff sign-in authenticates server-side and redirects to gated operations", async () => {
  const { staffSignIn, calls } = setup(null);
  await assert.rejects(staffSignIn("", form()), /redirect:\/ops/);
  assert.deepEqual(calls, [{ email: "staff@example.co.za", password: "test-only-password" }]);
});
test("staff sign-in handles invalid credentials, throttling and service errors without redirect", async () => {
  for (const [status, message] of [[400, /Check your email/], [429, /Too many/], [503, /unavailable/]]) {
    const { staffSignIn } = setup({ status });
    assert.match(await staffSignIn("", form()), message);
  }
  const { staffSignIn, calls } = setup(null);
  assert.match(await staffSignIn("", form("", "")), /Enter your email/);
  assert.equal(calls.length, 0);
});
