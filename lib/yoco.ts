import { checkoutUrl } from "./payment-security";
export type YocoCheckout = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  redirectUrl: string;
  paymentId?: string | null;
  processingMode?: string;
};

export async function createYocoCheckout(input: {
  amountCents: number;
  idempotencyKey?: string;
  quotationId: string;
  quotationNumber: string;
  serviceRequestId: string;
  successUrl: string;
  cancelUrl: string;
  failureUrl: string;
}) {
  const configuredKey = process.env.YOCO_SECRET_KEY;
  const secretKey = configuredKey?.trim() ?? "";
  const mode = secretKey.startsWith("sk_test_") ? "test" : secretKey.startsWith("sk_live_") ? "live" : null;
  const context = ["production", "deploy-preview", "branch-deploy", "dev"].includes(process.env.CONTEXT ?? "")
    ? process.env.CONTEXT : "unknown";
  const diagnostic = { context, mode: mode ?? "unknown", whitespaceNormalised: configuredKey !== undefined && configuredKey !== secretKey };

  if (!mode || !/^sk_(test|live)_[^\s]+$/.test(secretKey)) {
    console.warn("[yoco.checkout] invalid credential configuration", diagnostic);
    throw new Error("Yoco Checkout API secret is missing or malformed.");
  }

  if (mode === "live" && process.env.BILLING_LIVE_ENABLED !== "true") {
    throw new Error("Live payments remain disabled until launch checks are complete.");
  }

  let response: Response;
  try {
    response = await fetch("https://payments.yoco.com/api/checkouts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": input.idempotencyKey ?? `sz-prime-${input.quotationId}`,
      },
      body: JSON.stringify({
        amount: input.amountCents,
        currency: "ZAR",
        successUrl: input.successUrl,
        cancelUrl: input.cancelUrl,
        failureUrl: input.failureUrl,
        clientReferenceId: input.quotationNumber,
        externalId: input.quotationId,
        metadata: {
          quotation_id: input.quotationId,
          quotation_number: input.quotationNumber,
          service_request_id: input.serviceRequestId,
        },
      }),
      cache: "no-store",
    });
  } catch {
    console.warn("[yoco.checkout] provider request failed", diagnostic);
    throw new Error("Unable to reach the Yoco Checkout API.");
  }

  const body = await response.json().catch(() => null);

  if (!response.ok || !body?.id || !body?.redirectUrl) {
    // Never log provider response bodies or credentials; even error payloads can contain sensitive data.
    console.warn("[yoco.checkout] provider rejected or invalid response", { ...diagnostic, httpStatus: response.status });
    if (response.status === 401 || response.status === 403) {
      throw new Error(`Yoco checkout authentication rejected (HTTP ${response.status}).`);
    }
    throw new Error(`Yoco checkout creation failed (HTTP ${response.status}).`);
  }

  if (!Number.isSafeInteger(body.amount) || body.amount !== input.amountCents || body.currency !== "ZAR" ||
      (body.processingMode && body.processingMode !== mode)) {
    console.warn("[yoco.checkout] response validation failed", { ...diagnostic, httpStatus: response.status });
    throw new Error("Yoco checkout does not match the requested payment");
  }
  body.redirectUrl = checkoutUrl(body.redirectUrl);
  return body as YocoCheckout;
}
