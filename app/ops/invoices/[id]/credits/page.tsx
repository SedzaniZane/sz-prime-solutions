import Link from "next/link";
import { redirect,notFound } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { loadInvoiceCredits } from "@/lib/credit-notes";
import { issueCredit } from "./actions";
import "../../../ops.css";
export default async function InvoiceCreditsPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{error?:string}>}) {
  const client=await createClient();const {data:active,error:access}=await client.rpc("is_active_staff");
  if(access || active!==true) redirect("/access-denied");
  const {id}=await params;const query=await searchParams;
  const {data:invoice,error}=await client.from("invoices").select("id,invoice_number,total,currency,mode").eq("id",id).single();
  if(error || !invoice) notFound();
  const {data:admin}=await client.rpc("is_admin_staff");
  const {credits,creditedCents,creditHold}=await loadInvoiceCredits(client,id);
  const money=(amount:number|string)=>new Intl.NumberFormat("en-ZA",{style:"currency",currency:invoice.currency}).format(Number(amount));
  const remaining=Math.max(0,Math.round(Number(invoice.total)*100)-creditedCents);
  return <main className="ops-form-page"><section className="ops-form-shell reconciliation-shell">
    <div className="form-topbar"><div><p className="eyebrow">INVOICE ADJUSTMENTS</p><h1>Credit notes</h1></div><Link href={`/ops/invoices/${id}`}>Back to invoice</Link></div>
    <p className="reconciliation-notice"><strong>{invoice.mode==="test"?"Sandbox documents only. ":"Invoice price adjustments. "}</strong>
      Credit notes reduce charges. They do not send money or confirm a refund. The original invoice and receipts remain intact.
      Issuing a credit holds further payment collection until the account is reviewed. Issued notes cannot be edited or deleted here.</p>
    {query.error && <p className="form-error" role="alert">{query.error}</p>}
    <p>Invoice {invoice.invoice_number}: {money(invoice.total)} · Credits: {money(creditedCents/100)} · Revised charges: {money(remaining/100)}</p>
    {creditHold && <p className="form-error">Payment collection is on hold. Review refunds, credits and any existing payment links.</p>}
    <ul>{credits.map(c=><li key={c.id}><Link href={`/ops/credit-notes/${c.id}`}>{c.credit_note_number}</Link> · {money(c.amount)} · {c.reason}</li>)}</ul>
    {admin===true && remaining>0 && <section className="approval-panel"><div><h2>Issue a credit note</h2>
      <p>Confirm the agreed price reduction and use a unique adjustment reference. Reuse that reference when retrying the same adjustment.</p>
      <p>No company cancellation fee applies before work starts. Resolve open Yoco checkouts before issuing a credit.</p></div>
      <form action={issueCredit.bind(null,id)} className="invoice-eft-form">
        <label>Credit amount (ZAR)<input name="amount" type="number" min="0.01" step="0.01" max={remaining/100} required/></label>
        <label>Unique adjustment reference<input name="reference" minLength={3} maxLength={120} required/></label>
        <label>Reason for reducing invoice charges<textarea name="reason" minLength={3} maxLength={1000} required/></label>
        <label><input name="confirmed" type="checkbox" value="yes" required/>I approve this price reduction and the hold on payment collection. This does not confirm a refund.</label>
        <button type="submit">Issue {invoice.mode==="test"?"sandbox ":""}credit note</button>
      </form></section>}
    {admin!==true && <p>An admin must approve and issue credit notes.</p>}
  </section></main>;
}
