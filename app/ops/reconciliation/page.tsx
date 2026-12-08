import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { reviewPayments, type ReviewInvoice, type ReviewPayment } from "@/lib/payment-review";
import { adjustmentSummary, type AdjustmentCase, type AdjustmentEvent } from "@/lib/payment-adjustments";
import "../ops.css";

export default async function ReconciliationPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const supabase = await createClient();
  const { data: admin, error: accessError } = await supabase.rpc("is_admin_staff");
  if (accessError || admin !== true) redirect("/access-denied");
  const mode = (await searchParams).mode === "test" ? "test" : "live";
  const payments: ReviewPayment[] = [];
  const invoices: ReviewInvoice[] = [];
  // Page explicitly: Supabase's default row cap must not silently hide exceptions.
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from("payments")
      .select("id,quotation_id,provider,provider_reference,amount,currency,status,created_at,paid_at,mode:metadata->>processing_mode,payment_reference:metadata->>yoco_payment_id,bank_reference:metadata->>bank_reference")
      .order("created_at", { ascending: false }).order("id").range(offset, offset + 499);
    if (error) throw new Error("Unable to load the complete payment review. No reconciliation result is available.");
    payments.push(...(data ?? []));
    if (!data || data.length < 500) break;
  }
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from("invoices")
      .select("id,quotation_id,invoice_number,mode,currency,total").order("id").range(offset, offset + 499);
    if (error) throw new Error("Unable to load invoices for payment review.");
    invoices.push(...(data ?? []));
    if (!data || data.length < 500) break;
  }
  const result = reviewPayments(payments, invoices, mode, Date.now());
  const cases: AdjustmentCase[] = []; const events: AdjustmentEvent[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from("payment_adjustment_cases").select("*").order("id").range(offset,offset+499);
    if (error) throw new Error("Unable to load refund and dispute cases.");
    cases.push(...(data ?? [])); if (!data || data.length < 500) break;
  }
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from("payment_adjustment_events").select("*").order("id").range(offset,offset+499);
    if (error) throw new Error("Unable to load refund and dispute outcomes.");
    events.push(...(data ?? [])); if (!data || data.length < 500) break;
  }
  const selectedIds = new Set(result.rows.filter(p => p.mode === mode).map(p => p.id));
  const adjustments = adjustmentSummary(cases.filter(c => selectedIds.has(c.payment_id)),events);
  const money = (value: number) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(value / 100);
  const date = new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Johannesburg" });
  const timestamp = (value: string | null) => value && Number.isFinite(Date.parse(value)) ? `${date.format(new Date(value))} SAST` : "Not recorded";
  return <main className="ops-form-page"><section className="ops-form-shell reconciliation-shell">
    <div className="form-topbar"><div><p className="eyebrow">FINANCE REVIEW</p><h1>Payment reconciliation</h1></div>
      <Link href="/ops" className="button-link secondary-action">Back to operations</Link></div>
    <nav className="reconciliation-modes" aria-label="Payment environment">
      <Link href="?mode=live" aria-current={mode === "live" ? "page" : undefined}>Live payments</Link>
      <Link href="?mode=test" aria-current={mode === "test" ? "page" : undefined}>Sandbox payments</Link>
    </nav>
    <p><Link href={`/ops/refund-notifications?mode=${mode}`}>Review Yoco refund notifications</Link> before recording a refund adjustment.</p>
    <p className="reconciliation-notice"><strong>{mode === "test" ? "Sandbox records only. " : "Live records only. "}</strong>
      This is a read-only review of the internal ledger. Gross receipts are not bank payouts or net revenue.
      Refunds and disputes are recorded separately in the manual evidence register. Gross receipts do not subtract them.
      Provider fees and payout matches still require Yoco exports and bank statements.
      No refunds or bank transfers can be initiated on this page.</p>
    <dl className="reconciliation-metrics">
      <div><dt>Recorded gross receipts (ZAR)</dt><dd>{money(result.grossCents)}</dd></div>
      <div><dt>Pending records</dt><dd>{result.pending}</dd></div>
      <div><dt>Rows needing review</dt><dd>{result.needsReview}</dd></div>
      <div><dt>Confirmed refunds</dt><dd>{money(adjustments.confirmedRefundCents)}</dd></div>
      <div><dt>Refunds awaiting outcome</dt><dd>{money(adjustments.reservedRefundCents)}</dd></div>
      <div><dt>Open / lost disputes</dt><dd>{money(adjustments.disputedCents)} / {money(adjustments.lostDisputeCents)}</dd></div>
    </dl>
    <p>Unknown processing modes appear in both views for investigation and are excluded from totals.
      A row without a warning still needs an external Yoco or bank match. Pending records are never treated as received funds.</p>
    <div className="table-wrap"><table className="mobile-card-table"><thead><tr>
      <th>Invoice</th><th>Payment</th><th>References</th><th>Received</th><th>Review</th>
    </tr></thead><tbody>{result.rows.map(row => <tr key={row.id}>
      <td data-label="Invoice">{row.invoice ? <Link href={`/ops/invoices/${row.invoice.id}`}>{row.invoice.invoice_number}</Link> : "No matching invoice"}</td>
      <td data-label="Payment">{row.provider.toUpperCase()} · {row.status}<br />{row.currency} {row.amount}<br />{row.mode ?? "Unknown mode"}</td>
      <td data-label="References"><span className="payment-reference">Ledger: {row.id}</span>
        {row.provider_reference && <span className="payment-reference">Checkout: {row.provider_reference}</span>}
        {row.payment_reference && <span className="payment-reference">Yoco payment: {row.payment_reference}</span>}
        {row.bank_reference && <span className="payment-reference">Bank: {row.bank_reference}</span>}</td>
      <td data-label="Received">{timestamp(row.paid_at)}</td>
      <td data-label="Review">{row.issues.length ? <ul>{row.issues.map(issue => <li key={issue}>{issue}</li>)}</ul> : "External match required"}
        {cases.some(c => c.payment_id === row.id) && <p><strong>Refund/dispute history: review before relying on gross invoice totals.</strong></p>}
        {row.status === "paid" && <p><Link href={`/ops/payments/${row.id}/adjustments`}>Refund and dispute register</Link></p>}
      </td>
    </tr>)}{!result.rows.length && <tr><td colSpan={5}>No {mode === "test" ? "sandbox" : "live"} payment records.</td></tr>}</tbody></table></div>
  </section></main>;
}
