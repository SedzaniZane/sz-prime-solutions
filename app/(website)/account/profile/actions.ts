"use server";

import { createClient } from "@/utils/supabase/server";
import { clientAccountsEnabled } from "../settings";
import { contactFields, genders, titles, type Profile } from "./fields";

type SaveResult = { error?: string; saved?: boolean } | null;

export async function saveProfile(_previous: SaveResult, form: FormData): Promise<SaveResult> {
  if (!clientAccountsEnabled()) return { error: "Client accounts are currently unavailable." };

  const value = (name: string) => form.get(name)?.toString().trim() || "";
  const title = value("title");
  const gender = value("gender");
  const profile: Profile = {
    title: title || null,
    gender: gender || null,
    birthday_email: form.get("birthday_email") === "on",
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

  const monthInput = value("birthday_month");
  const dayInput = value("birthday_day");
  if (profile.birthday_email) {
    const month = Number(monthInput);
    const day = Number(dayInput);
    const date = new Date(Date.UTC(2000, month - 1, day));
    if (!/^\d{1,2}$/.test(monthInput) || !/^\d{1,2}$/.test(dayInput) ||
      date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      return { error: "Enter a valid birthday month and day to receive birthday wishes." };
    }
    profile.birthday_month = month;
    profile.birthday_day = day;
  } else {
    profile.birthday_month = null;
    profile.birthday_day = null;
  }

  try {
    const client = await createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user?.email_confirmed_at) return { error: "Sign in with a verified email address to save your profile." };

    const { error } = await client.from("client_account_profiles").upsert({
      ...profile,
      user_id: user.id,
    });
    return error ? { error: "We couldn’t save your profile. Please try again." } : { saved: true };
  } catch {
    return { error: "We couldn’t save your profile. Please try again." };
  }
}
