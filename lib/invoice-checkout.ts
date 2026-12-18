import { createAdminClient } from "@/utils/supabase/admin";
import { checkoutUrl } from "./payment-security";
import { createClient } from "@/utils/supabase/server";
import { createYocoCheckout } from "./yoco";

function rpcFailure(stage: "reservation" | "payment-load" | "attachment", error: { code?: string; message?: string } | null, status?: number): never {
  const code = typeof error?.code === "string" && /^[A-Z0-9]{1,12}$/.test(error.code) ? error.code : undefined;
  const authenticationRejected = status === 401 || status === 403 || error?.message === "Invalid API key";
  console.warn("[invoice.checkout] database step failed", { stage, code, httpStatus: typeof status === "number" && Number.isInteger(status) ? status : undefined, authenticationRejected });
  throw new Error(authenticationRejected
    ? `Invoice checkout database authentication rejected (${stage}).`
    : `Invoice checkout database step failed (${stage}).`);
}

export async function invoiceCheckout(invoiceId: string, origin: string) {
  const key = process.env.YOCO_SECRET_KEY?.trim();
  const mode = key && /^sk_(test|live)_[^\s]+$/.test(key) ? (key.startsWith("sk_test_") ? "test" : "live") : null;
  if (!mode) throw new Error("Yoco is not configured.");
  if (mode === "live" && process.env.BILLING_LIVE_ENABLED !== "true") throw new Error("Live payments remain disabled until launch checks are complete.");
  const supabase = await createClient();
  const { data: paymentId, error, status: reserveStatus } = await supabase.rpc("reserve_invoice_checkout", { p_invoice_id: invoiceId, p_mode: mode });
  if (error || !paymentId) rpcFailure("reservation", error, reserveStatus);
  const { data: payment, error: loadError, status: loadStatus } = await supabase.from("payments")
    .select("id, amount, quotation_id, service_request_id, checkout_url, metadata")
    .eq("id", paymentId).single();
  if (loadError || !payment) rpcFailure("payment-load", loadError, loadStatus);
  if (payment.checkout_url) return checkoutUrl(payment.checkout_url);
  const { data: invoice } = await supabase.from("invoices").select("quotation_number").eq("id", invoiceId).single();
  if (!invoice) throw new Error("Invoice unavailable.");
  const returnUrl = `${origin}/ops/invoices/${invoiceId}`;
  const checkout = await createYocoCheckout({
    amountCents: Math.round(Number(payment.amount) * 100),
    idempotencyKey: `sz-invoice-${payment.id}`,
    quotationId: payment.quotation_id, quotationNumber: invoice.quotation_number,
    serviceRequestId: payment.service_request_id,
    successUrl: `${returnUrl}?payment_return=success`,
    cancelUrl: `${returnUrl}?payment_return=cancelled`,
    failureUrl: `${returnUrl}?payment_return=failed`,
  });
  const { error: attachError, status: attachStatus } = await createAdminClient().rpc("attach_invoice_checkout", {
    p_payment_id: payment.id, p_reference: checkout.id, p_url: checkout.redirectUrl,
    p_mode: checkout.processingMode ?? mode, p_amount_cents: checkout.amount,
  });
  if (attachError) rpcFailure("attachment", attachError, attachStatus);
  return checkoutUrl(checkout.redirectUrl);
}
