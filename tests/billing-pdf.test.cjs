const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');
const { PDFDocument } = require('pdf-lib');
require.extensions['.ts'] = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
}).outputText, filename);
const { renderBillingPdf } = require('../lib/billing-pdf.ts');
const fixture = {
  title: 'Invoice', reference: 'SZI-TEST-0002', unit: 'SZ Pristine Cleaning', sandbox: true,
  metadata: [['Issue date', '23 Nov 2026'], ['Currency', 'ZAR']],
  customer: ['Customer name: Test Customer'], service: ['Move-out clean'],
  items: [{ description: 'Cleaning service', quantity: '1.00', unitPrice: 'R 5,00', total: 'R 5,00' }],
  totals: [['Invoice total', 'R 5,00'], ['Amount paid', 'R 5,00'], ['Balance due', 'R 0,00']],
  note: 'Paid in full', payments: [
    { method: 'EFT', amount: 'R 2,00', receivedAt: '23 Nov 2026, 22:19:00 SAST', reference: 'TEST-EFT-001' },
    { method: 'Apple Pay', amount: 'R 3,00', receivedAt: '23 Nov 2026, 23:13:31 SAST' },
  ],
};

test('mixed-payment invoice is one A4 page with readable payment details', async () => {
  const bytes = await renderBillingPdf(fixture);
  const pdf = await PDFDocument.load(bytes);
  assert.equal(pdf.getPageCount(), 1);
  assert.equal(pdf.getPages()[0].getWidth(), 595);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-invoice-pdf-'));
  try {
    const filename = path.join(dir, 'invoice.pdf'); fs.writeFileSync(filename, bytes);
    const result = spawnSync('pdftotext', [filename, '-'], { encoding: 'utf8' });
    if (result.error?.code === 'ENOENT') return;
    assert.equal(result.status, 0);
    for (const text of [
      'SZ PRIME SOLUTIONS (PTY) LTD', 'Invoice No: SZI-TEST-0002', 'BILL TO', 'SERVICE',
      'Customer name: Test Customer', 'Move-out clean', 'PAYMENT BREAKDOWN', 'EFT',
      'Apple Pay', 'TEST-EFT-001', 'SAST', 'Paid in full', 'Balance due',
    ]) assert.ok(result.stdout.includes(text), text);
    assert.match(result.stdout, /R\s+2,00/); assert.match(result.stdout, /R\s+3,00/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test('long payment history paginates and retains every payment', async () => {
  const payments = Array.from({ length: 40 }, (_, index) => ({ method: 'EFT', amount: 'R 1,00', receivedAt: '23 Nov 2026 SAST', reference: `BANK-REFERENCE-${index}` }));
  const bytes = await renderBillingPdf({ ...fixture, payments });
  const pdf = await PDFDocument.load(bytes);
  assert.ok(pdf.getPageCount() > 1);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-invoice-pages-'));
  try {
    const filename = path.join(dir, 'invoice.pdf'); fs.writeFileSync(filename, bytes);
    const result = spawnSync('pdftotext', [filename, '-'], { encoding: 'utf8' });
    if (result.error?.code === 'ENOENT') return;
    assert.equal(result.status, 0);
    for (const payment of payments) assert.ok(result.stdout.includes(payment.reference), payment.reference);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
// The fixture is also available for the local rendering review.
module.exports = { fixture };
test('credit note PDF identifies the original invoice and never presents a refund or collection link',async()=>{
  const bytes=await renderBillingPdf({...fixture,title:'Credit note',reference:'SZC-TEST-0001',
    metadata:[['Original invoice','SZI-TEST-0002']],items:[{description:'Sandbox price reduction',quantity:'1.00',unitPrice:'R 1,00',total:'R 1,00'}],
    totals:[['Credit amount','R 1,00']],payments:undefined,paymentOptions:undefined,checkoutUrl:undefined,
    note:'This credit reduces invoice charges. It does not confirm a refund.'});
  const pdf=await PDFDocument.load(bytes);assert.ok(pdf.getPageCount()>=1);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sz-credit-pdf-'));
  try{
    const filename=path.join(dir,'credit.pdf');fs.writeFileSync(filename,bytes);
    const result=spawnSync('pdftotext',[filename,'-'],{encoding:'utf8'});if(result.error?.code==='ENOENT')return;
    assert.equal(result.status,0);for(const text of ['Credit note','SANDBOX CREDIT NOTE','SZI-TEST-0002','Credit amount','does not confirm a refund'])assert.ok(result.stdout.includes(text),text);
    assert.ok(!result.stdout.includes('Pay with Yoco'));
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('short quotations and invoices fit on one page with contact links', async () => {
  const pilot = {
    ...fixture,
    customer: ['Customer name: Test Customer', 'Customer email: customer@example.com', 'Customer location: Pretoria'],
    service: ['Move-out clean'],
    items: [
      { description: 'Move-out clean', quantity: '1.00', unitPrice: 'R 15,00', total: 'R 15,00' },
      { description: 'Cleaning add-on', quantity: '1.00', unitPrice: 'R 5,00', total: 'R 5,00' },
    ],
  };
  const documents = [
    {
      ...pilot,
      title: 'Quotation',
      reference: 'SZQ-TEST-0004',
      sandbox: false,
      metadata: [['Date', '09 Dec 2026'], ['Valid until', '31 Jan 2027'], ['Currency', 'ZAR']],
      payments: undefined,
      totals: [['Subtotal', 'R 20,00'], ['Additional fees', 'R 20,00'], ['Total', 'R 40,00']],
      note: 'We confirm the schedule after customer approval and any required payment.',
    },
    {
      ...pilot,
      metadata: [['Issue date', '09 Dec 2026'], ['Quotation No', 'SZQ-TEST-0004'], ['Currency', 'ZAR']],
      totals: [
        ['Subtotal', 'R 20,00'], ['Additional fees', 'R 20,00'], ['Invoice total', 'R 40,00'],
        ['Gross payments received', 'R 40,00'], ['Balance due', 'R 0,00'],
      ],
      note: 'Original gross payments received. Refunds, disputes and credit adjustments are recorded separately and are not deducted here.',
      payments: [{ method: 'Apple Pay', amount: 'R 40,00', receivedAt: '09 Dec 2026, 12:53:36 SAST' }],
    },
    {
      ...pilot,
      sandbox: false,
      payments: undefined,
      note: undefined,
      checkoutUrl: 'https://example.com/checkout',
      paymentOptions: {
        yocoRequestUrl: 'mailto:billing@example.com',
        eft: [
          ['Account holder', 'Sample Company'], ['Bank', 'Sample Bank'], ['Account number', '1234567890'],
          ['Branch code', '123456'], ['Payment reference', 'SZI-TEST-0002'],
        ],
      },
      totals: [['Subtotal', 'R 20,00'], ['Invoice total', 'R 20,00'], ['Balance due', 'R 20,00']],
    },
  ];
  for (const document of documents) {
    const pdf = await PDFDocument.load(await renderBillingPdf(document));
    assert.equal(pdf.getPageCount(), 1, document.title);
    assert.ok(pdf.getPages()[0].node.Annots().size() >= 4, document.title);
  }
});
