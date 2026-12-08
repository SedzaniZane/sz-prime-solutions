import { createClient } from "@/utils/supabase/server";
import { loadCreditNote } from "@/lib/credit-notes";
import { billingPdfResponse } from "@/lib/billing-pdf";
import { unitLabels } from "@/lib/business-unit-labels";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;const {note,invoice}=await loadCreditNote(await createClient(),id);
  const money=(value:number|string)=>new Intl.NumberFormat("en-ZA",{style:"currency",currency:note.currency}).format(Number(value));
  return billingPdfResponse({title:"Credit note",reference:note.credit_note_number,unit:unitLabels[invoice.unit]??invoice.unit,
    metadata:[["Issued",new Intl.DateTimeFormat("en-ZA",{dateStyle:"medium",timeZone:"Africa/Johannesburg"}).format(new Date(note.issued_at))],
      ["Original invoice",invoice.invoice_number],["Adjustment reference",note.request_reference]],
    customer:[invoice.customer_name,...(invoice.customer_email?[invoice.customer_email]:[]),...(invoice.customer_location?[invoice.customer_location]:[])],
    service:[invoice.service_type],items:[{description:note.reason,quantity:"1.00",unitPrice:money(note.amount),total:money(note.amount)}],
    totals:[["Original invoice total",money(invoice.total)],["Credit amount",money(note.amount)]],sandbox:note.mode==="test",
    note:"This credit reduces charges on the original invoice. It does not confirm a refund. Original invoice and payment receipts remain unchanged. See the invoice credit summary for all adjustments."});
}
