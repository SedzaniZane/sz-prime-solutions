import { billingSettlement, paymentMethodLabel } from "./billing-settlement";
import { loadInvoiceCredits } from "./credit-notes";
import { notFound } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

type InvoiceItem = {
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

type Client = Awaited<ReturnType<typeof createClient>>;

export async function loadQuotation(supabase: Client, id: string) {
  const { data: quote, error: quoteError } = await supabase
    .from("quotations")
    .select(`
      id,
      quotation_number,
      issuing_unit,
      service_request_id,
      currency,
      subtotal,
      fees,
      total,
      status,
      approval_status,
      approved_at,
      declined_at,
      valid_until,
      created_at,
      service_requests(
        id,
        service_type,
        unit,
        description,
        customers(
          full_name,
          phone,
          email,
          location_text
        )
      )
    `)
    .eq("id", id)
    .single();

  if (quoteError || !quote) notFound();

  const request = Array.isArray(quote.service_requests)
    ? quote.service_requests[0]
    : quote.service_requests;

  if (!request) notFound();

  const customer = Array.isArray(request.customers)
    ? request.customers[0]
    : request.customers;

  const { data: items, error: itemsError } = await supabase
    .from("quotation_items")
    .select("id, description, quantity, unit_price, line_total, sort_order")
    .eq("quotation_id", id)
    .order("sort_order", { ascending: true });

  if (itemsError) notFound();
  return { quote, request, customer, items };
}

export async function loadInvoice(supabase: Client, id: string) {
  const { data: invoice, error } = await supabase.from("invoices").select("*").eq("id", id).single();
  if (error || !invoice) notFound();
  const creditSummary = await loadInvoiceCredits(supabase,id);

  const { data: payments, error: paymentError } = await supabase.from("payments")
    .select("id, amount, paid_at, payment_method, provider, metadata, currency, status")
    .eq("quotation_id", invoice.quotation_id)
    .eq("currency", invoice.currency)
    .eq("status", "paid")
    .eq("metadata->>processing_mode", invoice.mode)
    .order("paid_at", { ascending: false });
  if (paymentError) throw new Error("Unable to verify invoice settlement.");

  const { paidCents, balanceCents, status: settlementStatus } = billingSettlement(invoice.total, invoice.currency, invoice.mode, payments ?? []);
  const payment = payments?.[0];
  const methodLabel = payment ? paymentMethodLabel(payment.payment_method, payment.provider) : null;
  const date = new Intl.DateTimeFormat("en-ZA", {
    dateStyle: "medium", timeZone: "Africa/Johannesburg",
  });
  const dateTime = new Intl.DateTimeFormat("en-ZA", {
    dateStyle: "medium", timeStyle: "medium", timeZone: "Africa/Johannesburg", hour12: false,
  });
  const money = new Intl.NumberFormat("en-ZA", { style: "currency", currency: invoice.currency });
  const formatMoney = (value: number | string) => money.format(Number(value));
  const items = invoice.items as InvoiceItem[];
  const { data: pendingCheckout, error: checkoutError } = await supabase.from("payments")
    .select("id, checkout_url, amount")
    .eq("quotation_id", invoice.quotation_id).eq("provider", "yoco").eq("status", "pending")
    .eq("currency", invoice.currency).eq("metadata->>processing_mode", invoice.mode)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (checkoutError) throw new Error("Unable to load invoice payment options.");
  const checkoutUrl = !creditSummary.creditHold && pendingCheckout?.checkout_url && Math.round(Number(pendingCheckout.amount) * 100) === balanceCents
    ? pendingCheckout.checkout_url as string : null;
  return { invoice, paidCents, balanceCents, payment, payments, methodLabel, date, dateTime, formatMoney, items, checkoutUrl, hasPendingCheckout: !!pendingCheckout, settlementStatus, ...creditSummary };
}
