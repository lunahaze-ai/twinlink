"use client";

import { useState } from "react";

const INBOX = "contact@twinlink.tech";

/** Turns the filled-in fields into an email the visitor sends from their own mail app. */
function mailto(form: HTMLFormElement) {
  const answers = new Map<string, string[]>();
  for (const field of Array.from(form.elements)) {
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) continue;
    if (!field.name || field.name === "website") continue;
    const choice = field instanceof HTMLInputElement && (field.type === "checkbox" || field.type === "radio");
    if (choice && !field.checked) continue;
    const label = field.labels?.[0]?.textContent?.replace("(optional)", "").trim();
    const value = choice ? label || field.value : field.value.trim();
    if (!value) continue;
    const key = choice ? "Interested in" : label || field.name;
    answers.set(key, [...(answers.get(key) ?? []), value]);
  }
  const body = [...answers].map(([key, values]) => `${key}: ${values.join(", ")}`).join("\r\n");
  const subject = form.getAttribute("aria-label") || document.title.split(" | ")[0];
  return `mailto:${INBOX}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Nothing is sent by the site itself: a valid form opens a ready-to-send email. */
export function InertForm({ children, ...props }: React.ComponentProps<"form">) {
  const [opened, setOpened] = useState(false);
  return (
    <form
      {...props}
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        if (!form.reportValidity()) return;
        window.location.href = mailto(form);
        setOpened(true);
      }}
    >
      {children}
      {opened && (
        <p role="status" className="mt-3 text-[14px] leading-5 text-iris-600">
          Your email app should open with your request filled in. Send that email to finish. If nothing opened, write to {INBOX}.
        </p>
      )}
    </form>
  );
}
