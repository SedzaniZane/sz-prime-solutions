import { notFound } from "next/navigation";
import type { createClient } from "@/utils/supabase/server";
type Client=Awaited<ReturnType<typeof createClient>>;
export type InvoiceCredit={id:string;credit_note_number:string;amount:number|string;reason:string;request_reference:string;issued_at:string};
export async function loadInvoiceCredits(client:Client,invoiceId:string) {
  const credits:InvoiceCredit[]=[];
  for(let offset=0;;offset+=500) {
    const {data,error}=await client.from("invoice_credit_notes").select("id,credit_note_number,amount,reason,request_reference,issued_at")
      .eq("invoice_id",invoiceId).order("issued_at").order("id").range(offset,offset+499);
    if(error) throw new Error("Unable to verify invoice credits. Payment collection is unavailable.");
    credits.push(...(data??[]));if(!data || data.length<500) break;
  }
  return {credits,creditedCents:credits.reduce((sum,c)=>sum+Math.round(Number(c.amount)*100),0),creditHold:credits.length>0};
}
export async function loadCreditNote(client:Client,id:string) {
  const {data:note,error}=await client.from("invoice_credit_notes").select("*").eq("id",id).single();
  if(error || !note) notFound();
  return {note,invoice:note.invoice_snapshot};
}
