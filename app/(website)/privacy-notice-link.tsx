"use client";

import { useId, useRef, useState, type MouseEvent } from "react";

export default function PrivacyNoticeLink({ children }: { children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [isOpen, setIsOpen] = useState(false);

  function openNotice(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const modal = dialog.current;
    if (!modal || typeof modal.showModal !== "function") return;

    event.preventDefault();
    modal.showModal();
    setIsOpen(true);
  }

  return (
    <>
      <a href="/privacy" onClick={openNotice} aria-haspopup="dialog">{children}</a>
      <dialog className="privacy-notice-dialog" ref={dialog} aria-labelledby={heading}
        onClose={() => setIsOpen(false)}>
        <div className="privacy-notice-bar">
          <h2 id={heading}>Privacy &amp; cookies notice</h2>
          <form method="dialog"><button type="submit" autoFocus>Close</button></form>
        </div>
        <a href="/privacy" target="_blank" rel="noopener">Open PDF in a new tab</a>
        {isOpen && <iframe src="/privacy" title="SZ Prime Solutions privacy and cookies PDF" />}
      </dialog>
    </>
  );
}
