"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
export async function issueCredit(invoiceId:string,form:FormData) {
  let noteId:string;
  try {
    if(form.get("confirmed")!=="yes") throw new Error("Confirm the price adjustment before issuing a credit note.");
    const client=await createClient();const {data:admin,error:access}=await client.rpc("is_admin_staff");
    if(access || admin!==true) throw new Error("Admin access required.");
    const amount=String(form.get("amount")??"");
    if(!/^\d+(\.\d{1,2})?$/.test(amount)) throw new Error("Enter a positive rand amount with at most two decimal places.");
    const {data,error}=await client.rpc("issue_invoice_credit_note",{p_invoice_id:invoiceId,p_amount:amount,
      p_reference:String(form.get("reference")??""),p_reason:String(form.get("reason")??"")});
    if(error || !data) throw new Error(error?.message??"Unable to issue credit note.");
    noteId=data;
  }catch(error){redirect(`/ops/invoices/${encodeURIComponent(invoiceId)}/credits?error=${encodeURIComponent(error instanceof Error?error.message:"Unable to issue credit note.")}`);}
  revalidatePath(`/ops/invoices/${invoiceId}`);revalidatePath(`/ops/invoices/${invoiceId}/credits`);
  redirect(`/ops/credit-notes/${noteId}`);
}
