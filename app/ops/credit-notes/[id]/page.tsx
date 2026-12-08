import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/utils/supabase/server";
import { loadCreditNote } from "@/lib/credit-notes";
import { unitLabels } from "@/lib/business-unit-labels";
import { billingPdfFilename } from "@/lib/billing-pdf-filename";
import BillingPdfLink from "../../billing-pdf-link";
import BillingEnquiries from "../../billing-enquiries";
import "../../ops.css";
export default async function CreditNotePage({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;const {note,invoice}=await loadCreditNote(await createClient(),id);
  const money=(value:number|string)=>new Intl.NumberFormat("en-ZA",{style:"currency",currency:note.currency}).format(Number(value));
  const date=new Intl.DateTimeFormat("en-ZA",{dateStyle:"medium",timeZone:"Africa/Johannesburg"});
  return <main className="quote-document-page"><section className="quote-toolbar no-print">
    <strong>Credit note: {note.credit_note_number}</strong><div className="quote-toolbar-actions">
      <Link href={`/ops/invoices/${note.invoice_id}/credits`}>Back to invoice credits</Link>
      <BillingPdfLink href={`/ops/credit-notes/${id}/pdf/${billingPdfFilename(note.credit_note_number)}`}/></div>
    </section><article className="quote-document">
      <header className="quote-brand-header"><div><Image src="/brand/sz-shield.webp" width={48} height={52} className="billing-shield" alt=""/>
        <p className="eyebrow">SZ PRIME SOLUTIONS (PTY) LTD</p><h1>Credit note</h1><p>{unitLabels[invoice.unit]??invoice.unit}</p>
        {note.mode==="test" && <p className="eyebrow">SANDBOX CREDIT NOTE</p>}</div>
        <div className="quote-meta"><div><span>Credit note No:</span><strong>{note.credit_note_number}</strong></div>
          <div><span>Issued</span><strong>{date.format(new Date(note.issued_at))}</strong></div>
          <div><span>Original invoice</span><strong>{invoice.invoice_number}</strong></div></div></header>
      <section className="quote-customer-grid"><div><p className="eyebrow">BILL TO</p><h2>{invoice.customer_name}</h2>
        {invoice.customer_email && <p>{invoice.customer_email}</p>}{invoice.customer_location && <p>{invoice.customer_location}</p>}</div>
        <div><p className="eyebrow">SERVICE</p><h2>{invoice.service_type}</h2><p>Adjustment reference: {note.request_reference}</p></div></section>
      <section className="quote-items-section"><h2>Reason for credit</h2><p>{note.reason}</p></section>
      <section className="quote-totals"><div><span>Original invoice total</span><strong>{money(invoice.total)}</strong></div>
        <div className="quote-grand-total"><span>Credit amount</span><strong>{money(note.amount)}</strong></div></section>
      <section className="quote-footer"><p>This credit reduces charges on the original invoice. It does not confirm that money has been refunded.
        The original invoice and payment receipts remain unchanged. See the invoice credit summary for all adjustments.</p></section>
      <BillingEnquiries/>
    </article></main>;
}
