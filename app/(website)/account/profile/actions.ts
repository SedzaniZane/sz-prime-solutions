"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { clientAccountsEnabled } from "../settings";
import { contactFields, genders, provinces, titles, todayInSouthAfrica, type Profile } from "./fields";

type SaveResult = { error?: string } | null;

export async function saveProfile(_previous: SaveResult, form: FormData): Promise<SaveResult> {
  if (!clientAccountsEnabled()) return { error: "Client accounts are currently unavailable." };

  const value = (name: string) => form.get(name)?.toString().trim() || "";
  const title = value("title");
  const gender = value("gender");
  const profile: Profile = {
    title: title || null,
    gender: gender || null,
    marketing_email: form.get("marketing_email") === "on",
  };

  if ((title && !titles.includes(title)) || (gender && !genders.some((option) => option.value === gender))) {
    return { error: "Choose a title and gender from the options shown, or leave them blank." };
  }

  for (const { name, label, type, maxLength } of contactFields) {
    const input = value(name);
    const cleaned = type === "tel" ? input.replace(/[\s()-]/g, "") : input;
    if (input.length > maxLength || (type === "tel" && cleaned && !/^\+?\d{7,15}$/.test(cleaned))) {
      return { error: `Check the value for ${label.toLowerCase()}.` };
    }
    profile[name] = cleaned || null;
  }
  if (profile.alternate_phone && !profile.mobile_phone) {
    return { error: "Enter your main cell phone number before adding an alternate." };
  }

  if (profile.province && !provinces.some((province) => province === profile.province)) {
    return { error: "Choose one of the nine South African provinces or leave the field blank." };
  }
  const dob = value("date_of_birth");
  if (dob) {
    const date = new Date(dob + "T00:00:00Z");
    const today = todayInSouthAfrica();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== dob || dob > today || dob.startsWith("0000")) {
      return { error: "Enter a valid date of birth that is not in the future." };
    }
  }
  profile.date_of_birth = dob || null;

  try {
    const client = await createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user?.email_confirmed_at) return { error: "Sign in with a verified email address to save your profile." };

    const { error } = await client.from("client_account_profiles").upsert({
      ...profile,
      user_id: user.id,
    });
    if (error) return { error: "We couldn’t save your profile. Please try again." };
  } catch {
    return { error: "We couldn’t save your profile. Please try again." };
  }
  redirect("/account?notice=profile-saved");
}
