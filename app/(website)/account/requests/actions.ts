"use server";

import { createClient } from "@/utils/supabase/server";
import { services } from "../../services/catalog";
import { getVerifiedClient } from "../client-user";

type RequestResult = { error?: string; submitted?: string } | null;

export async function submitQuoteRequest(_previous: RequestResult, data: FormData): Promise<RequestResult> {
  if (!(await getVerifiedClient())) return { error: "Sign in to submit a quote request." };

  const service = services.find(({ slug }) => slug === data.get("service"));
  const area = String(data.get("area") ?? "").trim();
  const details = String(data.get("details") ?? "").trim();
  const key = data.get("requestKey");
  if (!service || !area || area.length > 80 || !details || details.length > 1000 ||
      typeof key !== "string" || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key)) {
    return { error: "Choose a service, enter your suburb or town, and describe what you need." };
  }

  const client = await createClient();
  const { data: id, error } = await client.rpc("submit_client_quote_request", {
    p_key: key, p_service: service.slug, p_area: area, p_details: details,
  });
  if (error || typeof id !== "string") return { error: "We couldn’t save your request. Try again shortly." };
  return { submitted: id };
}
