"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";

export async function recordAdjustment(paymentId: string, form: FormData) {
  const path = `/ops/payments/${encodeURIComponent(paymentId)}/adjustments`;
  try {
    if (form.get("confirmed") !== "yes") throw new Error("Confirm that you reviewed the supporting evidence.");
    const supabase = await createClient();
    const { data: admin, error: accessError } = await supabase.rpc("is_admin_staff");
    if (accessError || admin !== true) throw new Error("Admin access required.");
    const caseId = String(form.get("case_id") ?? "");
    let error;
    if (caseId) {
      // Do not accept a case from another receipt through a forged form.
      const { data: existing, error: caseError } = await supabase.from("payment_adjustment_cases").select("id")
        .eq("id",caseId).eq("payment_id",paymentId).single();
      if (caseError || !existing) throw new Error("Case does not belong to this receipt.");
      ({ error } = await supabase.rpc("record_payment_adjustment_event", { p_case_id:caseId,
        p_status:String(form.get("status") ?? ""), p_evidence_reference:String(form.get("evidence") ?? ""), p_note:String(form.get("note") ?? "") }));
    } else {
      const amount = String(form.get("amount") ?? "");
      if (!/^\d+(\.\d{1,2})?$/.test(amount)) throw new Error("Enter a positive rand amount with at most two decimal places.");
      ({ error } = await supabase.rpc("open_payment_adjustment", { p_payment_id:paymentId, p_kind:String(form.get("kind") ?? ""),
        p_amount:amount, p_case_reference:String(form.get("reference") ?? ""), p_reason:String(form.get("reason") ?? "") }));
    }
    if (error) throw new Error(error.message);
  } catch (error) {
    redirect(`${path}?error=${encodeURIComponent(error instanceof Error ? error.message : "Unable to record adjustment.")}`);
  }
  revalidatePath(path);
  revalidatePath("/ops/reconciliation");
  redirect(`${path}?saved=yes`);
}
