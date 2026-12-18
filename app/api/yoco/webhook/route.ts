import { NextResponse } from "next/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { MAX_WEBHOOK_BYTES, successfulPayment, refundNotification, verifyYocoSignature } from "@/lib/payment-security";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_WEBHOOK_BYTES) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  }
  // Bound the stream too: Content-Length is not trustworthy and may be absent.
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (reader) {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_WEBHOOK_BYTES) {
        await reader.cancel();
        return NextResponse.json({ error: "Payload too large" }, { status: 413 });
      }
      chunks.push(value);
    }
  }
  const rawBody = Buffer.concat(chunks).toString("utf8");
  const configuredSecret = process.env.YOCO_WEBHOOK_SECRET;
  const signingSecret = configuredSecret?.trim();
  if (!verifyYocoSignature(rawBody, request.headers, signingSecret)) {
    // Only coarse diagnostics: never log headers, signatures, payloads or secret values.
    const timestamp = request.headers.get("webhook-timestamp");
    const validTimestamp = timestamp !== null && /^\d+$/.test(timestamp) &&
      Number.isSafeInteger(Number(timestamp));
    const reason = !signingSecret ? "secret_missing"
      : !signingSecret.startsWith("whsec_") ? "secret_format"
      : !request.headers.get("webhook-id") || !request.headers.get("webhook-signature") || !timestamp ? "headers_missing"
      : !validTimestamp ? "timestamp_invalid"
      : Math.abs(Date.now() - Number(timestamp) * 1000) > 180_000 ? "timestamp_outside_window"
      : "signature_mismatch";
    console.warn("Yoco webhook verification rejected", {
      reason,
      secretHadOuterWhitespace: configuredSecret !== signingSecret,
    });
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 403 });
  }
  let event;
  try { event = JSON.parse(rawBody); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (event?.type === "refund.succeeded" || event?.type === "refund.failed") {
    let refund;
    try { refund = refundNotification(event, rawBody); }
    catch { return NextResponse.json({ error: "Invalid refund event" }, { status: 400 }); }
    const { error } = await createAdminClient().rpc("capture_yoco_refund_notification", {
      p_event_id: refund.eventId, p_refund_id: refund.refundId, p_reference: refund.reference,
      p_mode: refund.mode, p_outcome: refund.outcome, p_amount_cents: refund.amountCents,
      p_currency: refund.currency, p_refundable_amount_cents: refund.refundableAmountCents,
      p_occurred_at: refund.occurredAt, p_body_hash: refund.bodyHash,
    });
    if (error) {
      console.error("Yoco refund capture rejected", { code: error.code });
      return NextResponse.json({ error: "Unable to preserve refund notification" }, { status: 500 });
    }
    return NextResponse.json({ received: true });
  }
  if (event?.type !== "payment.succeeded") return NextResponse.json({ received: true });
  let payment;
  try { payment = successfulPayment(event); }
  catch { return NextResponse.json({ error: "Invalid payment event" }, { status: 400 }); }
  const { error } = await createAdminClient().rpc("settle_yoco_checkout_verified", {
    p_reference: payment.reference, p_mode: payment.mode, p_method: payment.method,
    p_payment_reference: payment.paymentId, p_event_id: payment.eventId,
    p_amount_cents: payment.amountCents, p_currency: payment.currency,
  });
  if (error) {
    // Only a code is logged; never log payloads, keys or customer details.
    console.error("Yoco settlement rejected", { code: error.code });
    return NextResponse.json({ error: "Unable to settle payment" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
