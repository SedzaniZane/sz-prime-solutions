import type { invoicePaymentOptions } from "./invoice-payment-options";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDocument, StandardFonts, PDFString, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { phoneIcon, whatsappIcon } from "./contact-icons";
import { billingPdfFilename } from "./billing-pdf-filename";
import { billingContact } from "./billing-contact";

type BillingPdf = {
  title: "Quotation" | "Invoice" | "Credit note";
  reference: string;
  unit: string;
  metadata: [string, string][];
  customer: string[];
  service: string[];
  items: { description: string; quantity: string; unitPrice: string; total: string }[];
  totals: [string, string][];
  note?: string;
  payments?: { method: string; amount: string; receivedAt: string; reference?: string }[];
  paymentOptions?: ReturnType<typeof invoicePaymentOptions>;
  sandbox?: boolean;
  checkoutUrl?: string;
};

export async function renderBillingPdf(doc: BillingPdf) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(doc.reference);
  pdf.setAuthor("SZ Prime Solutions (Pty) Ltd");

  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const referenceLabel = doc.title + ' No: ' + doc.reference;
  const supported = new Set(regular.getCharacterSet());
  const logo = await pdf.embedPng(await readFile(join(process.cwd(), "public", "brand", "sz-shield-print.png")));
  const ink = rgb(0.09, 0.17, 0.23);
  const muted = rgb(0.31, 0.37, 0.41);
  const rule = rgb(0.81, 0.85, 0.87);
  const left = 38;
  const right = 557;
  const lineHeight = 13;
  const sandboxLabel = doc.title === "Credit note" ? "SANDBOX CREDIT NOTE" : "SANDBOX INVOICE";
  let page = pdf.addPage([595, 842]);
  let y = 790;

  function clean(value: string) {
    return Array.from(value.normalize("NFC").replace(/\s+/gu, " "), (char) =>
      supported.has(char.codePointAt(0)!) ? char : "?").join("");
  }

  function draw(value: string, x: number, baseline: number, size = 10, strong = false, alignRight = false) {
    const font = strong ? bold : regular;
    const safe = clean(value);
    page.drawText(safe, {
      x: alignRight ? x - font.widthOfTextAtSize(safe, size) : x,
      y: baseline, size, font, color: strong ? ink : muted,
    });
  }

  function drawFitted(value: string, x: number, baseline: number, maxWidth: number, size = 10, strong = false) {
    const font = strong ? bold : regular;
    const safe = clean(value);
    let fittedSize = size;
    while (fittedSize > 7 && font.widthOfTextAtSize(safe, fittedSize) > maxWidth) fittedSize -= 0.5;
    draw(safe, x, baseline, fittedSize, strong);
  }

  function line() {
    page.drawLine({ start: { x: left, y }, end: { x: right, y }, thickness: 0.7, color: rule });
  }

  function wrap(value: string, width: number) {
    const lines: string[] = [];
    let current = "";
    for (const word of clean(value).trim().split(" ")) {
      const next = current ? current + " " + word : word;
      if (regular.widthOfTextAtSize(next, 10) <= width) {
        current = next;
        continue;
      }
      if (current) lines.push(current);
      current = "";
      for (const char of word) {
        if (regular.widthOfTextAtSize(current + char, 10) > width) {
          lines.push(current);
          current = "";
        }
        current += char;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function ensureSpace(height: number) {
    if (y - height >= 50) return;
    page = pdf.addPage([595, 842]);
    y = 790;
    draw(referenceLabel, left, y, 11, true);
    if (doc.sandbox) draw(sandboxLabel, right, y, 10, true, true);
    y -= 18;
    line();
    y -= 20;
  }

  function paragraph(value: string) {
    for (const row of wrap(value, right - left)) {
      ensureSpace(lineHeight);
      draw(row, left, y);
      y -= lineHeight;
    }
  }

  page.drawImage(logo, { x: left, y: 745, width: 37, height: 40 });
  drawFitted("SZ PRIME SOLUTIONS (PTY) LTD", 94, 778, 205, 10, true);
  draw(doc.title, 94, 751, 24, true);
  draw(referenceLabel, right, 778, 11, true, true);
  if (doc.sandbox) draw(sandboxLabel, right, 757, 10, true, true);
  y = 733;
  line();
  y -= 16;
  paragraph(doc.unit);
  for (const [label, value] of doc.metadata) paragraph(label + ": " + value);

  const customerHeading = doc.title === "Quotation" ? "PREPARED FOR" : "BILL TO";
  const serviceX = 310;
  const customerRows = doc.customer.flatMap(value => wrap(value, serviceX - left - 22));
  const serviceRows = doc.service.flatMap(value => wrap(value, right - serviceX));
  const detailsHeight = 16 + Math.max(customerRows.length, serviceRows.length) * lineHeight;
  y -= 9;
  if (doc.title === "Quotation" && y - detailsHeight >= 50) {
    draw(customerHeading, left, y, 10, true);
    draw("SERVICE", serviceX, y, 10, true);
    customerRows.forEach((row, index) => draw(row, left, y - 16 - index * lineHeight));
    serviceRows.forEach((row, index) => draw(row, serviceX, y - 16 - index * lineHeight));
    y -= detailsHeight;
  } else {
    ensureSpace(29);
    draw(customerHeading, left, y, 10, true);
    y -= 16;
    doc.customer.forEach(paragraph);
    y -= 8;
    ensureSpace(29);
    draw("SERVICE", left, y, 10, true);
    y -= 16;
    doc.service.forEach(paragraph);
  }

  function tableHeader() {
    line();
    y -= 17;
    draw("Description", left, y, 10, true);
    draw("Quantity", 360, y, 10, true, true);
    draw("Unit price", 452, y, 10, true, true);
    draw("Line total", right, y, 10, true, true);
    y -= 17;
  }

  y -= 9;
  ensureSpace(52);
  tableHeader();

  for (const item of doc.items) {
    const previousPage = page;
    ensureSpace(lineHeight);
    if (page !== previousPage) tableHeader();
    draw(item.quantity, 360, y, 10, false, true);
    draw(item.unitPrice, 452, y, 10, false, true);
    draw(item.total, right, y, 10, true, true);
    for (const row of wrap(item.description, 275)) {
      const descriptionPage = page;
      ensureSpace(lineHeight);
      if (page !== descriptionPage) tableHeader();
      draw(row, left, y);
      y -= lineHeight;
    }
    y -= 5;
  }

  y -= 5;
  ensureSpace(doc.totals.length * 17 + 16);
  line();
  y -= 16;
  doc.totals.forEach(([label, value], index) => {
    const last = index === doc.totals.length - 1;
    draw(label, 312, y, last ? 13 : 10, last);
    draw(value, right, y, last ? 13 : 10, true, true);
    y -= 17;
  });
  if (doc.note) {
    y -= 5;
    paragraph(doc.note);
  }

  if (doc.payments?.length) {
    function paymentHeading() {
      line(); y -= 15;
      draw("PAYMENT BREAKDOWN", left, y, 10, true); y -= 16;
    }
    y -= 8;
    ensureSpace(62);
    paymentHeading();
    for (const payment of doc.payments) {
      const referenceLines = payment.reference ? wrap("Reference: " + payment.reference, right - left).length : 0;
      const previousPage = page;
      ensureSpace(31 + referenceLines * lineHeight);
      if (page !== previousPage) paymentHeading();
      draw(payment.method, left, y, 10, true);
      draw(payment.amount, right, y, 10, true, true);
      y -= lineHeight;
      paragraph("Received: " + payment.receivedAt);
      if (payment.reference) paragraph("Reference: " + payment.reference);
      y -= 5;
    }
  }

  function linkedText(label: string, url: string, x: number, baseline: number) {
    const width = regular.widthOfTextAtSize(clean(label), 10);
    page.drawText(clean(label), { x, y: baseline, size: 10, font: regular, color: rgb(0.05, 0.35, 0.30) });
    page.drawLine({ start: { x, y: baseline - 2 }, end: { x: x + width, y: baseline - 2 }, thickness: 0.5, color: muted });
    const annotation = pdf.context.obj({
      Type: "Annot", Subtype: "Link", Rect: [x, baseline - 3, x + width, baseline + 11],
      Border: [0, 0, 0], A: { S: "URI", URI: PDFString.of(url) },
    });
    page.node.addAnnot(pdf.context.register(annotation));
  }

  if (doc.paymentOptions) {
    y -= 15;
    ensureSpace(140);
    line();
    y -= 18;
    draw("PAYMENT OPTIONS", left, y, 10, true);
    y -= 17;
    if (doc.checkoutUrl) linkedText("Pay securely with Yoco", doc.checkoutUrl, left, y);
    else linkedText("Request a Yoco payment link", doc.paymentOptions.yocoRequestUrl, left, y);
    y -= 19;
    draw("EFT", left, y, 10, true);
    y -= 15;
    for (const [label, value] of doc.paymentOptions.eft) paragraph(label + ": " + value);
  }

  const { email, whatsapp, whatsappUrl } = billingContact();
  y -= 9;
  ensureSpace(whatsappUrl ? 85 : 36);
  line();
  y -= 15;
  draw("CONTACT & SUPPORT", left, y, 10, true);
  linkedText("Email: " + email, "mailto:" + email, left, y - 15);

  if (whatsapp && whatsappUrl) {
    page.drawSvgPath(phoneIcon, { x: left, y: y - 20, scale: 0.53, borderWidth: 0.8, borderColor: muted });
    linkedText("Contact phone: " + whatsapp, "tel:" + whatsapp, left + 17, y - 30);
    page.drawSvgPath(whatsappIcon, { x: left, y: y - 35, scale: 0.53, borderWidth: 0.8, borderColor: rgb(0.05, 0.42, 0.29) });
    linkedText("WhatsApp: " + whatsappUrl, whatsappUrl, left + 17, y - 45);
    const qr = await pdf.embedPng(await QRCode.toBuffer(whatsappUrl, { margin: 4, scale: 6 }));
    page.drawImage(qr, { x: right - 89, y: y - 57, width: 60, height: 60 });
    linkedText("Chat on WhatsApp", whatsappUrl, right - 101, y - 68);
  }

  const pages = pdf.getPages();
  pages.forEach((sheet, index) => sheet.drawText(`${index + 1} / ${pages.length}`, {
    x: right - 23, y: 28, size: 9, font: regular, color: muted,
  }));

  return pdf.save();
}

export async function billingPdfResponse(doc: BillingPdf) {
  const bytes = await renderBillingPdf(doc);
  const filename = billingPdfFilename(doc.reference);
  return new Response(Uint8Array.from(bytes).buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
