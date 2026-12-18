import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { clientAccountsEnabled } from "../settings";
import ProfileForm from "./form";

export default async function ClientProfile() {
  if (!clientAccountsEnabled()) redirect("/account");
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user?.email_confirmed_at) redirect("/account");

  const { data, error } = await client.from("client_account_profiles").select(
    "title,gender,mobile_phone,alternate_phone,address_line_1,address_line_2,city,province,postal_code,date_of_birth,marketing_email",
  ).eq("user_id", user.id).maybeSingle();

  const signupPhone = user.user_metadata?.mobile_phone;
  const initialPhone = typeof signupPhone === "string" && /^\+[1-9][0-9]{6,14}$/.test(signupPhone) ? signupPhone : null;

  return (
    <div className="site-card client-profile">
      <Link href="/account">Back to your account</Link>
      <h1>Your profile</h1>
      <p>Verified email <strong>{user.email}</strong></p>
      <p>These details are optional. We use them to address you, help with bookings and follow your email preferences. Your optional date of birth helps us remember your birthday; it does not opt you into promotional emails.</p>
      <p><Link href="/privacy">Privacy information</Link></p>
      {error
        ? <p role="alert">We couldn’t load your profile. Please try again later.</p>
        : <ProfileForm initial={data ?? { mobile_phone: initialPhone }} />}
    </div>
  );
}
