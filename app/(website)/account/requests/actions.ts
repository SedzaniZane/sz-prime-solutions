"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { services } from "../../services/catalog";
import { getVerifiedClient } from "../client-user";

export async function submitQuoteRequest(_previous: string, data: FormData) {
  if (!(await getVerifiedClient())) return "Sign in to submit a quote request.";

  const service = services.find(({ slug }) => slug === data.get("service"));
  const area = String(data.get("area") ?? "").trim();
  const details = String(data.get("details") ?? "").trim();
  const key = data.get("requestKey");
  if (!service || !area || area.length > 80 || !details || details.length > 1000 ||
      typeof key !== "string" || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key)) {
    return "Choose a service, enter your suburb or town, and describe what you need.";
  }

  const client = await createClient();
  const { data: id, error } = await client.rpc("submit_client_quote_request", {
    p_key: key, p_service: service.slug, p_area: area, p_details: details,
  });
  if (error || typeof id !== "string") return "We couldn’t save your request. Try again shortly.";
  revalidatePath("/account/requests");
  redirect(`/account/requests?submitted=${encodeURIComponent(id)}`);
}
