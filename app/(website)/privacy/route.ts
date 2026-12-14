import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export const dynamic = "force-static";

const sections = [
  {
    title: "Information we use",
    law: "POPIA sections 10, 11, 13 and 18",
    text: "We use contact, account, booking and billing details for enquiries and service delivery. Signed-in requests are saved to our system. Optional profile details and a map pin are provided by choice. Opening WhatsApp or email shares the draft with that service.",
  },
  {
    title: "Cookies and account access",
    law: "POPIA sections 11 and 18",
    text: "Sign-in cookies keep your session working. Clearing them may sign you out. Our site uses no advertising cookies. Linked services such as WhatsApp and payment providers have their own privacy terms.",
  },
  {
    title: "Sharing and security",
    law: "POPIA sections 19 to 22 and 72",
    text: "We share relevant information with providers that help us deliver services, host the site, process payments or manage accounts. Some providers may process information abroad. POPIA sets requirements for these transfers. Contact our Information Officer for details.",
  },
  {
    title: "Retention and account closure",
    law: "POPIA section 14 | Companies Act section 24 | Tax Administration Act section 29",
    text: "Our target for completed service records is up to five years after closure, subject to purpose and applicable legal periods. Accounting, tax and dispute records may require different periods. A three-year inactivity reminder is planned.",
  },
  {
    title: "Email choices and privacy rights",
    law: "POPIA sections 11, 23, 24, 69 and 74",
    text: "You can opt into offers and change your choice. You can request access, correction or deletion, or object where applicable. Contact our Information Officer or lodge a complaint with the Information Regulator.",
  },
];

export async function GET() {
  const pdf = await PDFDocument.create();
  pdf.setTitle("Privacy & cookies notice | SZ Prime Solutions");
  pdf.setAuthor("SZ Prime Solutions (Pty) Ltd");
  pdf.setLanguage("en-ZA");

  const page = pdf.addPage([595.28, 841.89]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const shield = await pdf.embedPng(await readFile(join(process.cwd(), "public", "brand", "sz-shield-print.png")));
  const ink = rgb(0.09, 0.17, 0.23);
  const accent = rgb(0.05, 0.30, 0.34);
  const muted = rgb(0.28, 0.35, 0.40);
  const rule = rgb(0.82, 0.87, 0.88);
  const left = 51;
  const right = page.getWidth() - left;

  page.drawRectangle({ x: left, y: 800, width: right - left, height: 3, color: accent });
  page.drawImage(shield, { x: left, y: 731, width: 43, height: 47 });
  page.drawText("SZ PRIME SOLUTIONS (PTY) LTD", { x: 110, y: 765, font: bold, size: 11, color: accent });
  page.drawText("Privacy & cookies notice", { x: 110, y: 739, font: bold, size: 24, color: ink });
  page.drawText("Constitution of the Republic of South Africa, 1996 | Section 14: Privacy", {
    x: left, y: 706, font: regular, size: 10, color: muted,
  });

  page.drawText("POPIA is the Protection of Personal Information Act 4 of 2013. See page 2 for section titles.", {
    x: left, y: 690, font: regular, size: 9.5, color: muted,
  });

  let y = 671;
  for (const { title, law, text } of sections) {
    page.drawLine({ start: { x: left, y: y + 11 }, end: { x: right, y: y + 11 }, color: rule, thickness: 0.6 });
    page.drawText(title, { x: left, y: y - 10, font: bold, size: 13, color: ink });
    page.drawText(law, { x: left, y: y - 26, font: regular, size: 9.5, color: accent });
    page.drawText(text, {
      x: left, y: y - 44, font: regular, size: 10.5, color: ink, lineHeight: 14, maxWidth: right - left,
    });
    y -= 105;
  }

  page.drawRectangle({ x: left, y: 55, width: right - left, height: 95, color: rgb(0.93, 0.97, 0.97) });
  page.drawText("Information Officer", { x: left + 13, y: 130, font: bold, size: 11, color: ink });
  page.drawText("Sedzani Ndouvhada | szprimesolutions@gmail.com", { x: left + 13, y: 114, font: regular, size: 10, color: ink });
  page.drawText("Formal notices | 1164 Zone 14, Letlhabile, Brits, North West, 0264", { x: left + 13, y: 98, font: regular, size: 10, color: ink });
  page.drawText("Information Regulator | POPIAComplaints@inforegulator.org.za | 010 023 5200", { x: left + 13, y: 82, font: regular, size: 10, color: ink });

  const references = pdf.addPage([595.28, 841.89]);
  references.drawRectangle({ x: left, y: 800, width: right - left, height: 3, color: accent });
  references.drawImage(shield, { x: left, y: 731, width: 43, height: 47 });
  references.drawText("SZ PRIME SOLUTIONS (PTY) LTD", { x: 110, y: 765, font: bold, size: 11, color: accent });
  references.drawText("Statutory section titles", { x: 110, y: 739, font: bold, size: 24, color: ink });

  const acts = [
    {
      name: "Constitution of the Republic of South Africa, 1996",
      entries: ["Section 14 | Privacy"],
    },
    {
      name: "Protection of Personal Information Act 4 of 2013",
      entries: [
        "Section 10 | Minimality",
        "Section 11 | Consent, justification and objection",
        "Section 13 | Collection for specific purpose",
        "Section 14 | Retention and restriction of records",
        "Section 18 | Notification to data subject when collecting personal information",
        "Section 19 | Security measures on integrity and confidentiality of personal information",
        "Section 20 | Information processed by operator or person acting under authority",
        "Section 21 | Security measures regarding information processed by operator",
        "Section 22 | Notification of security compromises",
        "Section 23 | Access to personal information",
        "Section 24 | Correction of personal information",
        "Section 69 | Direct marketing by means of unsolicited electronic communications",
        "Section 72 | Transfers of personal information outside Republic",
        "Section 74 | Complaints",
      ],
    },
    {
      name: "Companies Act 71 of 2008",
      entries: ["Section 24 | Form and standards for company records"],
    },
    {
      name: "Tax Administration Act 28 of 2011",
      entries: ["Section 29 | Duty to keep records"],
    },
  ];

  let referenceY = 704;
  for (const { name, entries } of acts) {
    references.drawText(name, { x: left, y: referenceY, font: bold, size: 12, color: accent });
    referenceY -= 22;
    for (const entry of entries) {
      references.drawText(entry, { x: left, y: referenceY, font: regular, size: 10.25, color: ink });
      referenceY -= 18;
    }
    referenceY -= 12;
  }

  for (const [index, sheet] of pdf.getPages().entries()) {
    sheet.drawText(`${index + 1} / 2`, { x: right - 20, y: 29, font: regular, size: 9, color: muted });
  }

  return new Response(new Uint8Array(await pdf.save()), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="SZ-Prime-Solutions-Privacy-and-Cookies.pdf"',
      "Content-Security-Policy": "frame-ancestors 'self'",
      "X-Frame-Options": "SAMEORIGIN",
    },
  });
}
