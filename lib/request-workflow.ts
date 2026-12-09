export const requestStages = ["Enquiry", "Quotation", "Approval", "Payment", "Job", "Close-out"] as const;

type Quote = { id: string; progress: string };

export function requestWorkflow({
  requestId, status, quotes, jobId, invoiceIdByQuote,
}: {
  requestId: string;
  status: string;
  quotes: Quote[];
  jobId?: string;
  invoiceIdByQuote: Record<string, string>;
}) {
  if (status === "cancelled") return null;
  const request = `/ops/requests/${requestId}`;

  if (status === "completed") {
    return { stage: "Close-out", action: "Record follow-up", href: "#customer-follow-up",
      detail: "Add customer feedback and any follow-up agreed with the customer." } as const;
  }
  if (jobId) {
    return { stage: "Job", action: "Manage job", href: `/ops/jobs/${jobId}`,
      detail: "Confirm the assignment and update progress as the work is done." } as const;
  }
  if (status === "paid") {
    return { stage: "Job", action: "Schedule job", href: `${request}/schedule`,
      detail: "Check the service location, then choose a date and assign the job." } as const;
  }

  // Prefer the active payment or approval over a newer draft or declined quotation.
  const quote = quotes.find(item => ["Paid", "Partially paid", "Awaiting payment", "No payment due"].includes(item.progress))
    ?? quotes.find(item => item.progress === "Awaiting approval")
    ?? quotes.find(item => item.progress === "Draft");

  if (quote) {
    const href = `/ops/quotations/${quote.id}`;
    const invoiceId = invoiceIdByQuote[quote.id];

    switch (quote.progress) {
      case "Paid":
      case "Partially paid":
      case "Awaiting payment":
        return { stage: "Payment", action: invoiceId ? "View invoice" : "Review payment",
          href: invoiceId ? `/ops/invoices/${invoiceId}` : href,
          detail: quote.progress === "Paid" ? "Review payment and the request status before scheduling." :
            "Check the invoice and confirm payment before scheduling." } as const;
      case "No payment due":
        return { stage: "Payment", action: "Review quotation", href,
          detail: "This quotation has no balance. Review it before arranging the job." } as const;
      case "Awaiting approval":
        return { stage: "Approval", action: "Record customer response", href: `${href}#customer-approval`,
          detail: "Record acceptance or a decline before requesting payment." } as const;
      case "Draft":
        return { stage: "Quotation", action: "Review quotation", href,
          detail: "Check the draft and share it with the customer when ready." } as const;
    }
  }
  if (status === "new" && quotes.length === 0) {
    return { stage: "Enquiry", action: "Review request details", href: "#request-management",
      detail: "Check the service, customer contact details and location. Mark the request Qualified when it is ready to quote." } as const;
  }
  return { stage: "Quotation", action: "Create quotation", href: `${request}/quotation/new`,
    detail: quotes.length ? "Create a fresh quotation if the customer wants to continue." : "Add the service items, quantities and prices." } as const;
}
