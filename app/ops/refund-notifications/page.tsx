import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { reviewRefundNotifications,type RefundNotice } from "@/lib/refund-notifications";
import "../ops.css";

export default async function RefundNotificationsPage({searchParams}:{searchParams:Promise<{mode?:string}>}) {
  const supabase=await createClient();
  const {data:admin,error:accessError}=await supabase.rpc("is_admin_staff");
  if(accessError || admin!==true) redirect("/access-denied");
  const mode=(await searchParams).mode==="test"?"test":"live";
  const notices:RefundNotice[]=[];
  for(let offset=0;;offset+=500) {
    const {data,error}=await supabase.from("yoco_refund_notifications").select("*").eq("mode",mode)
      .order("received_at",{ascending:false}).order("id").range(offset,offset+499);
    if(error) throw new Error("Unable to load the complete provider refund evidence.");
    notices.push(...(data??[])); if(!data || data.length<500) break;
  }
  const rows=reviewRefundNotifications(notices);
  const money=(n:number)=>new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR"}).format(n/100);
  const date=(s:string)=>new Intl.DateTimeFormat("en-ZA",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Johannesburg"}).format(new Date(s))+" SAST";
  return <main className="ops-form-page"><section className="ops-form-shell reconciliation-shell">
    <div className="form-topbar"><div><p className="eyebrow">PROVIDER EVIDENCE</p><h1>Yoco refund notifications</h1></div>
      <Link href={`/ops/reconciliation?mode=${mode}`}>Back to reconciliation</Link></div>
    <nav className="reconciliation-modes" aria-label="Notification environment">
      <Link href="?mode=live" aria-current={mode==="live"?"page":undefined}>Live notifications</Link>
      <Link href="?mode=test" aria-current={mode==="test"?"page":undefined}>Sandbox notifications</Link>
    </nav>
    <p className="reconciliation-notice"><strong>{mode==="test"?"Sandbox evidence only. ":"Live provider evidence. "}</strong>
      These notifications passed webhook signature checks. They are separate from manual refund totals and do not issue refunds,
      credit notes or payments. Compare checkout, refund ID, amount and outcome with the existing register before adding an adjustment.
      A missing notification does not prove that no refund occurred. Unmatched or conflicting evidence needs investigation.</p>
    <p>{rows.length} evidence record{rows.length===1?"":"s"} for manual comparison. Identical event deliveries are stored once.</p>
    <div className="table-wrap"><table className="mobile-card-table"><thead><tr>
      <th>Refund</th><th>References</th><th>Times</th><th>Review</th>
    </tr></thead><tbody>{rows.map(n=><tr key={n.id}>
      <td data-label="Refund">{n.outcome} · {money(n.amount_cents)}<br/>{n.mode}
        {n.refundable_amount_cents!==null && <p>Provider remaining refundable: {money(n.refundable_amount_cents)}</p>}</td>
      <td data-label="References"><span className="payment-reference">Event: {n.event_id}</span>
        <span className="payment-reference">Refund: {n.refund_id}</span><span className="payment-reference">Checkout: {n.checkout_reference}</span></td>
      <td data-label="Times">Provider: {date(n.occurred_at)}<br/>Received: {date(n.received_at)}</td>
      <td data-label="Review"><ul>{n.warnings.map(w=><li key={w}>{w}</li>)}</ul>
        {n.payment_id && <Link href={`/ops/payments/${n.payment_id}/adjustments`}>Open receipt adjustment register</Link>}</td>
    </tr>)}{!rows.length && <tr><td colSpan={4}>No {mode==="test"?"sandbox":"live"} refund notifications captured.</td></tr>}</tbody></table></div>
  </section></main>;
}
