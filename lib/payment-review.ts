import type { BillingMode } from "./billing-settlement";

export type ReviewPayment = {
  id: string; quotation_id: string | null; provider: string;
  provider_reference: string | null; payment_reference: string | null;
  bank_reference: string | null; mode: string | null; amount: number | string;
  currency: string; status: string; created_at: string; paid_at: string | null;
};
export type ReviewInvoice = {
  id: string; quotation_id: string; invoice_number: string; mode: string;
  currency: string; total: number | string;
};

function cents(amount: number | string): number | null {
  if (String(amount).trim() === "") return null;
  const value = Number(amount);
  const rounded = Math.round(value * 100);
  return Number.isFinite(value) && value >= 0 && Number.isSafeInteger(rounded)
    && Math.abs(value * 100 - rounded) < 0.00001 ? rounded : null;
}

export function reviewPayments(payments: ReviewPayment[], invoices: ReviewInvoice[], mode: BillingMode, now: number) {
  // Unknown modes remain visible in both views; never count them as receipts.
  const selected = payments.filter(p => p.mode === mode || !["test", "live"].includes(p.mode ?? ""));
  const checkoutCounts = new Map<string, number>();
  const paymentCounts = new Map<string, number>();
  for (const p of selected) {
    if (p.provider !== "yoco") continue;
    if (p.provider_reference) checkoutCounts.set(p.provider_reference, (checkoutCounts.get(p.provider_reference) ?? 0) + 1);
    if (p.payment_reference && p.status === "paid") paymentCounts.set(p.payment_reference, (paymentCounts.get(p.payment_reference) ?? 0) + 1);
  }
  let grossCents = 0;
  const rows = selected.map(p => {
    const issues: string[] = [];
    const amountCents = cents(p.amount);
    const invoice = invoices.find(i => i.quotation_id === p.quotation_id && i.mode === p.mode);
    if (p.mode !== mode) issues.push("Unknown processing mode");
    if (p.currency !== "ZAR") issues.push("Unexpected currency");
    if (amountCents === null || amountCents === 0) issues.push("Invalid payment amount");
    if (!["yoco", "eft"].includes(p.provider)) issues.push("Unknown payment provider");
    if (!invoice) issues.push("No invoice matched");
    else if (invoice.currency !== p.currency) issues.push("Invoice currency mismatch");
    if (p.provider === "yoco") {
      if (!p.provider_reference) issues.push("Missing checkout reference");
      if (p.status === "paid" && !p.payment_reference) issues.push("Missing Yoco payment reference");
      if (p.provider_reference && (checkoutCounts.get(p.provider_reference) ?? 0) > 1) issues.push("Duplicate checkout reference");
      if (p.payment_reference && (paymentCounts.get(p.payment_reference) ?? 0) > 1) issues.push("Duplicate Yoco payment reference");
    }
    if (p.provider === "eft" && p.status === "paid" && !p.bank_reference) issues.push("Missing bank reference");
    if (p.status === "paid" && (!p.paid_at || !Number.isFinite(Date.parse(p.paid_at)))) issues.push("Missing or invalid received time");
    if (p.status === "pending") {
      const created = Date.parse(p.created_at);
      if (!Number.isFinite(created)) issues.push("Invalid checkout creation time");
      else if (now - created >= 24 * 60 * 60 * 1000) issues.push("Pending over 24 hours: check provider");
    }
    if (!["paid", "pending", "failed", "cancelled", "voided"].includes(p.status)) issues.push("Unrecognised payment status");
    if (p.status === "paid" && p.mode === mode && p.currency === "ZAR" && amountCents !== null) grossCents += amountCents;
    return { ...p, amountCents, invoice, issues };
  });
  for (const invoice of invoices.filter(i => i.mode === mode)) {
    const matched = rows.filter(p => p.invoice?.id === invoice.id && p.status === "paid" && p.currency === invoice.currency);
    const paid = matched.reduce((sum, p) => sum + (p.amountCents ?? 0), 0);
    const total = cents(invoice.total);
    if (total !== null && paid > total) for (const row of matched) row.issues.push("Invoice receipts exceed total");
  }
  return { rows, grossCents, pending: rows.filter(p => p.mode === mode && p.status === "pending").length,
    needsReview: rows.filter(p => p.issues.length > 0).length };
}
