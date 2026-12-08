import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { adjustmentSummary, adjustmentTransitions, type AdjustmentCase, type AdjustmentEvent } from "@/lib/payment-adjustments";
import { recordAdjustment } from "./actions";
import "../../../ops.css";

export default async function AdjustmentsPage({ params, searchParams }: {
  params: Promise<{id:string}>; searchParams: Promise<{error?:string;saved?:string}>;
}) {
  const supabase = await createClient();
  const {data:admin,error:accessError} = await supabase.rpc("is_admin_staff");
  if (accessError || admin !== true) redirect("/access-denied");
  const {id} = await params; const query = await searchParams;
  const {data:payment,error} = await supabase.from("payments")
    .select("id,amount,currency,status,provider,mode:metadata->>processing_mode").eq("id",id).single();
  if (error || !payment) notFound();
  const cases: AdjustmentCase[] = []; const events: AdjustmentEvent[] = [];
  for (const [table,target] of [["payment_adjustment_cases",cases],["payment_adjustment_events",events]] as const) {
    // Fetch events through an inner join to avoid loading unrelated financial history.
    for (let offset=0;;offset+=500) {
      let request = supabase.from(table).select(table === "payment_adjustment_cases" ? "*" : "*,payment_adjustment_cases!inner(payment_id)");
      request = table === "payment_adjustment_cases" ? request.eq("payment_id",id) : request.eq("payment_adjustment_cases.payment_id",id);
      const {data,error:readError} = await request.order("id").range(offset,offset+499);
      if (readError) throw new Error("Unable to load the complete adjustment history.");
      target.push(...(data ?? []) as any);
      if (!data || data.length<500) break;
    }
  }
  const summary = adjustmentSummary(cases,events);
  const money = (cents:number) => new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR"}).format(cents/100);
  const date = (value:string) => new Intl.DateTimeFormat("en-ZA",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Johannesburg"}).format(new Date(value))+" SAST";
  const action = recordAdjustment.bind(null,id);
  return <main className="ops-form-page"><section className="ops-form-shell reconciliation-shell">
    <div className="form-topbar"><div><p className="eyebrow">FINANCE EVIDENCE</p><h1>Refunds and disputes</h1></div>
      <Link href={`/ops/reconciliation?mode=${payment.mode === "test" ? "test" : "live"}`}>Back to reconciliation</Link></div>
    <p className="reconciliation-notice"><strong>{payment.mode === "test" ? "Sandbox evidence only. " : "Manual evidence register. "}</strong>
      Recording an event does not send money or contact Yoco. Confirm outcomes against provider or bank evidence.
      Original invoice totals, receipts and PDFs remain gross historical records; this register is separate and does not issue credit notes or reopen a balance.</p>
    {query.error && <p className="form-error" role="alert">{query.error}</p>}
    {query.saved && <p className="form-success" role="status">Evidence recorded. No money was sent.</p>}
    <p>Receipt {id} · {payment.provider.toUpperCase()} · {payment.currency} {payment.amount} · {payment.status}</p>
    {payment.provider === "yoco" && <p><Link href={`/ops/refund-notifications?mode=${payment.mode === "test" ? "test" : "live"}`}>Review Yoco refund notifications</Link> against this receipt before recording or retrying an adjustment.</p>}
    <dl className="reconciliation-metrics">
      <div><dt>Confirmed refunds</dt><dd>{money(summary.confirmedRefundCents)}</dd></div>
      <div><dt>Refunds awaiting outcome</dt><dd>{money(summary.reservedRefundCents)}</dd></div>
      <div><dt>Open disputes</dt><dd>{money(summary.disputedCents)}</dd></div>
      <div><dt>Lost disputes</dt><dd>{money(summary.lostDisputeCents)}</dd></div>
    </dl>
    {(summary.disputedCents>0 || summary.lostDisputeCents>0) && <p className="form-error">Dispute exposure: review refunds and chargebacks together to avoid reimbursing the customer twice.</p>}
    {summary.rows.map(c => <section className="approval-panel" key={c.id}><div>
      <h2>{c.kind === "refund" ? "Refund" : "Dispute"} · {money(Math.round(Number(c.amount)*100))} · {c.latest?.status ?? "Missing outcome"}</h2>
      <p>Case: {c.case_reference}</p><p>{c.reason}</p>
      <details><summary>Evidence history ({c.history.length})</summary><ol>{c.history.map(e=><li key={e.id}>
        <strong>{e.status}</strong> · {date(e.recorded_at)}<br/>Reference: {e.evidence_reference}<br/>{e.note}<br/>Recorded by: {e.recorded_by}
      </li>)}</ol></details>
    </div>{adjustmentTransitions(c.kind,c.latest?.status ?? "").length>0 && <form action={action} className="invoice-eft-form">
      <input type="hidden" name="case_id" value={c.id}/>
      <label>Record next outcome<select name="status" required>{adjustmentTransitions(c.kind,c.latest?.status ?? "").map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Provider/bank or approval evidence reference<input name="evidence" minLength={3} maxLength={200} required/></label>
      <label>Review note<textarea name="note" minLength={3} maxLength={1000} required/></label>
      <label><input type="checkbox" name="confirmed" value="yes" required/>I reviewed the evidence. For confirmed refunds, funds have been returned; for failed refunds, failure is final.</label>
      <button type="submit">Record evidence only</button>
    </form>}</section>)}
    {payment.status === "paid" && <section className="approval-panel"><div><h2>Open a case</h2>
      <p>Use a unique internal reference. Allocate mixed-payment refunds to each original receipt. No cancellation fee applies before work starts.</p>
      <p>Keep passwords, card details and customer identity documents out of notes. Evidence references should identify restricted records.</p></div>
      <form action={action} className="invoice-eft-form">
        <label>Case type<select name="kind"><option value="refund">Refund request</option><option value="dispute">Dispute received</option></select></label>
        <label>Amount (ZAR)<input name="amount" type="number" min="0.01" max={Number(payment.amount)} step="0.01" required/></label>
        <label>Unique case reference<input name="reference" minLength={3} maxLength={120} required/></label>
        <label>Reason<textarea name="reason" minLength={3} maxLength={1000} required/></label>
        <label><input type="checkbox" name="confirmed" value="yes" required/>I checked the original receipt and supporting request or dispute evidence.</label>
        <button type="submit">Open evidence case</button>
      </form></section>}
  </section></main>;
}
