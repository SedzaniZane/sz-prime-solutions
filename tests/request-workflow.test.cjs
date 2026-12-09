const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test } = require("node:test");
const ts = require("typescript");

require.extensions[".ts"] = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, filename);

const { requestWorkflow } = require("../lib/request-workflow.ts");
const { googleMapsCoordinates, googleMapsDirections, googleMapsPin } = require("../lib/google-maps.ts");

test("request guidance follows the existing enquiry, billing and job records", () => {
  const workflow = (status, quotes = [], jobId) => requestWorkflow({
    requestId: "request",
    status,
    quotes: quotes.map(([id, progress]) => ({ id, progress })),
    jobId,
    invoiceIdByQuote: { accepted: "invoice" },
  });

  assert.equal(workflow("new").stage, "Enquiry");
  assert.equal(workflow("qualified").href, "/ops/requests/request/quotation/new");
  assert.equal(workflow("quoted", [["draft", "Draft"]]).href, "/ops/quotations/draft");
  assert.equal(workflow("quoted", [["recent", "Declined"], ["sent", "Awaiting approval"]]).href,
    "/ops/quotations/sent#customer-approval");
  assert.equal(workflow("awaiting_payment", [["draft", "Draft"], ["accepted", "Partially paid"]]).href, "/ops/invoices/invoice");
  assert.equal(workflow("awaiting_payment", [["free", "No payment due"]]).href, "/ops/quotations/free");
  assert.equal(workflow("paid").href, "/ops/requests/request/schedule");
  assert.equal(workflow("in_progress", [], "job").href, "/ops/jobs/job");
  assert.equal(workflow("completed", [], "job").href, "#customer-follow-up");
  assert.equal(workflow("cancelled"), null);
});

test("map pins accept Google Maps share links and coordinates, with encoded directions", () => {
  const pin = googleMapsCoordinates(-25.74611, 28.18806);
  assert.equal(googleMapsPin(pin), pin);
  assert.equal(new URL(pin).searchParams.get("query"), "-25.74611,28.18806");
  assert.equal(googleMapsPin("https://maps.app.goo.gl/Abc123"), "https://maps.app.goo.gl/Abc123");
  assert.equal(new URL(googleMapsDirections("Hatfield & Arcadia, Pretoria")).searchParams.get("destination"),
    "Hatfield & Arcadia, Pretoria");

  for (const unsafe of ["https://maps.app.goo.gl.example.com/Abc", "https://example.com/maps",
    "https://www.google.com/url?q=https://example.com", "https://user@www.google.com/maps", "javascript:alert(1)",
    "http://www.google.com/maps", "https://www.google.com/maps\nInjected text"]) {
    assert.equal(googleMapsPin(unsafe), null, unsafe);
  }
});
