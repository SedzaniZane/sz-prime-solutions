"use client";

import { useFormStatus } from "react-dom";

export default function NoteSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} aria-disabled={pending} aria-live="polite">
      {pending ? "Adding note..." : "Add note"}
    </button>
  );
}
