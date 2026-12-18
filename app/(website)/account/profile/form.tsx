"use client";

import { useActionState, useState } from "react";
import { saveProfile } from "./actions";
import { contactFields, genders, provinces, titles, todayInSouthAfrica, type Profile } from "./fields";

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
          <label>Date of birth (optional)
            <input name="date_of_birth" type="date" autoComplete="bday" max={todayInSouthAfrica()}
              value={draft.date_of_birth ?? ""} onChange={(event) => change("date_of_birth", event.target.value)} />
            <span className="client-form-hint">So we can remember your birthday. You can leave this blank or remove it later.</span>
          </label>
        </div>
      </fieldset>

      <fieldset disabled={pending}>
        <legend>Contact and service address</legend>
        <div className="client-profile-fields">
          {contactFields.map(({ name, label, type, autoComplete, maxLength }) => (
            <label key={name}>{label}
              {name === "province" ? (
                <select name={name} autoComplete={autoComplete} value={draft[name] ?? ""} onChange={(event) => change(name, event.target.value)}>
                  <option value="">Select a province</option>
                  {draft[name] && !provinces.some((province) => province === draft[name]) && <option value={draft[name]}>Previously saved: {draft[name]} (please update)</option>}
                  {provinces.map((province) => <option key={province}>{province}</option>)}
                </select>
              ) : (
                <input name={name} type={type} autoComplete={autoComplete} maxLength={maxLength}
                  value={draft[name] ?? ""} onChange={(event) => change(name, event.target.value)} />
              )}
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
        <p className="client-form-hint">You can change your promotional email preference at any time.</p>
      </fieldset>

      <button className="site-button" type="submit" disabled={pending}>{pending ? "Saving…" : "Save profile"}</button>
      {result?.error && <p role="alert" className="site-form-error">{result.error}</p>}
    </form>
  );
}
