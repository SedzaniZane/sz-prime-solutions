"use client";

import { useActionState, useState } from "react";
import { saveProfile } from "./actions";
import { contactFields, genders, titles, type Profile } from "./fields";

const months = Array.from({ length: 12 }, (_, index) => {
  const formatter = new Intl.DateTimeFormat("en-ZA", { month: "long", timeZone: "UTC" });
  return formatter.format(new Date(Date.UTC(2000, index, 1)));
});

export default function ProfileForm({ initial }: { initial: Profile }) {
  const [draft, setDraft] = useState(initial);
  const [result, action, pending] = useActionState(saveProfile, null);

  function change<K extends keyof Profile>(key: K, value: Profile[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  return (
    <form action={action} className="site-form client-profile-form">
      <fieldset disabled={pending}>
        <legend>Profile</legend>
        <div className="client-profile-fields">
          <label>Title
            <select name="title" value={draft.title ?? ""} onChange={(event) => change("title", event.target.value)}>
              <option value="">Select a title</option>
              {titles.map((title) => <option key={title}>{title}</option>)}
            </select>
          </label>
          <label>Gender
            <select name="gender" value={draft.gender ?? ""} onChange={(event) => change("gender", event.target.value)}>
              <option value="">Select an option</option>
              {genders.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset disabled={pending}>
        <legend>Contact and service address</legend>
        <div className="client-profile-fields">
          {contactFields.map(({ name, label, type, autoComplete, maxLength }) => (
            <label key={name}>{label}
              <input name={name} type={type} autoComplete={autoComplete} maxLength={maxLength}
                value={draft[name] ?? ""} onChange={(event) => change(name, event.target.value)} />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset disabled={pending}>
        <legend>Email preferences</legend>
        <label className="client-profile-check">
          <input name="marketing_email" type="checkbox" checked={!!draft.marketing_email}
            onChange={(event) => change("marketing_email", event.target.checked)} />
          Email me SZ Promos and offers about SZ Prime Solutions services.
        </label>
        <label className="client-profile-check">
          <input name="birthday_email" type="checkbox" checked={!!draft.birthday_email}
            onChange={(event) => change("birthday_email", event.target.checked)} />
          Email me a birthday greeting from SZ Prime Solutions.
        </label>
        <p className="client-form-hint">Birthday greetings are planned. You can change your choices here at any time.</p>
        {draft.birthday_email && (
          <div className="client-profile-fields">
            <label>Birth month
              <select name="birthday_month" autoComplete="bday-month" required value={draft.birthday_month ?? ""}
                onChange={(event) => change("birthday_month", Number(event.target.value) || null)}>
                <option value="">Select a month</option>
                {months.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
              </select>
            </label>
            <label>Birth day
              <input name="birthday_day" type="number" min={1} max={31} autoComplete="bday-day" required
                value={draft.birthday_day ?? ""} onChange={(event) => change("birthday_day", Number(event.target.value) || null)} />
            </label>
          </div>
        )}
      </fieldset>

      <button className="site-button" type="submit" disabled={pending}>{pending ? "Saving…" : "Save profile"}</button>
      {result?.error && <p role="alert" className="site-form-error">{result.error}</p>}
      {result?.saved && <p role="status">Your profile and preferences were saved.</p>}
    </form>
  );
}
