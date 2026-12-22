"use client";

import { HOURS } from "@/lib/project-work";
import Link from "next/link";
import { useEffect, useState } from "react";
import { COUNTRIES } from "@/lib/countries";

const INPUT = "w-full rounded-[6px] border bg-white px-3 py-2.5 text-[16px] font-normal leading-6 text-grey-750 outline-none placeholder:text-grey-500 focus:!border-iris-600 focus:ring-1 focus:ring-iris-600";
const MESSAGES: Record<string, string> = {
  name: "Enter your full name.", email: "Enter a valid email address.", phone: "Enter your phone number, including country code.",
  country: "Choose your country or region.", street: "Enter your street address.", city: "Enter your city.",
  languages: "Enter the languages you work in.", hours: "Choose your daily availability.", experience: "Tell us a little about your experience.",
  profile: "Enter a full link starting with https://", resume: "Enter a full link starting with https://", confirm: "Confirm the statement to continue.",
};

type FieldProps = { name: string; label: string; error?: string; hint?: string; className?: string; children?: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>;

/** One labelled field with its hint and error; children replace the default text input. */
function Field({ name, label, error, hint, className = "", children, ...input }: FieldProps) {
  const described = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ") || undefined;
  const shared = { id: name, name, "aria-invalid": Boolean(error), "aria-describedby": described, className: `${INPUT} ${error ? "!border-[#b42318]" : "!border-grey-300"}` };
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={name} className="text-[14px] font-medium leading-5 text-grey-750">{label}{input.required && <span aria-hidden="true" className="text-[#b42318]"> *</span>}</label>
      {hint && <p id={`${name}-hint`} className="text-[14px] leading-5 text-grey-500">{hint}</p>}
      {name === "country" ? <select {...shared} required defaultValue="" autoComplete="country">{children}</select>
        : name === "experience" ? <textarea {...shared} required minLength={10} maxLength={4000} rows={5} />
        : <input {...shared} {...input} />}
      {error && <p id={`${name}-error`} className="text-[14px] leading-5 text-[#b42318]">{error}</p>}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-5 border-t !border-grey-250 pt-6 sm:grid-cols-6">
      <legend className="sr-only">{title}</legend>
      <h3 aria-hidden="true" className="text-[18px] font-medium leading-6 tracking-tight text-grey-750 sm:col-span-6">{title}</h3>
      {children}
    </fieldset>
  );
}

/** The online form while the role is published; otherwise the email instructions passed as children. */
export function ProjectApplication({ slug, question, children }: { slug: string; question: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const url = `/api/project-work/${slug}`;
  useEffect(() => { fetch(url).then((response) => response.json()).then((role) => setOpen(role.open)).catch(() => {}); }, [url]);

  // On a developer's machine the form can be seen before the role is published.
  const preview = !open && process.env.NODE_ENV === "development";
  if (!open && !preview) return <>{children}</>;

  function show(form: HTMLFormElement, found: Record<string, string>) {
    setErrors(found);
    const first = [...form.elements].find((element) => found[(element as HTMLInputElement).name]);
    (first as HTMLElement | undefined)?.focus();
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = [...form.elements].filter((element): element is HTMLInputElement => "validity" in element && Boolean((element as HTMLInputElement).name));
    const found = Object.fromEntries(fields.filter((field) => !field.validity.valid).map((field) => [field.name, MESSAGES[field.name] ?? "Check this answer."]));
    setProblem("");
    if (Object.keys(found).length) return show(form, found);
    setErrors({});
    if (preview) return setProblem("This is a preview. Nothing was sent, because this role is not published yet.");
    setSending(true);
    try {
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      if (response.ok) setSent(true);
      else {
        const answer = await response.json();
        setProblem(answer.message);
        show(form, answer.errors ?? {});
      }
    } catch {
      setProblem("Your application was not sent. Check your connection and try again.");
    }
    setSending(false);
  }

  const clear = (event: React.FormEvent) => {
    const { name } = event.target as HTMLInputElement;
    if (errors[name]) setErrors((current) => ({ ...current, [name]: "" }));
  };

  return (
    <>
      {preview && <p className="rounded-[6px] bg-iris-50 px-4 py-3 text-[14px] leading-5 text-iris-600">Local preview. Visitors see the email instructions until this role is published.</p>}
      {sent ? (
        <div role="status" className="flex flex-col gap-2 rounded-[12px] bg-grey-200 p-6">
          <h2 className="text-[18px] font-medium leading-6 tracking-tight text-grey-750">Application received</h2>
          <p className="text-[16px] leading-6 text-grey-600">Thank you for applying. We will reply by email.</p>
        </div>
      ) : (
        <form onSubmit={submit} onChange={clear} noValidate className="flex flex-col gap-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-[24px] font-medium leading-7 tracking-tight text-grey-750">Apply for this job</h2>
            <p className="text-[14px] leading-5 text-grey-600"><span aria-hidden="true" className="text-[#b42318]">*</span> Required</p>
          </div>
          <Group title="Personal information">
            <Field name="name" label="Full name" error={errors.name} required minLength={2} maxLength={150} autoComplete="name" className="sm:col-span-6" />
            <Field name="email" label="Email" error={errors.email} type="email" required maxLength={254} autoComplete="email" placeholder="name@example.com" className="sm:col-span-3" />
            <Field name="phone" label="Phone" error={errors.phone} type="tel" required minLength={7} maxLength={40} pattern="[+0-9\(\).\s\-]+" autoComplete="tel" placeholder="+65 0000 0000" className="sm:col-span-3" />
          </Group>
          <Group title="Mailing address">
            <Field name="country" label="Country or region" error={errors.country} required className="sm:col-span-6">
              <option value="" disabled>Select</option>
              {COUNTRIES.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
            </Field>
            <Field name="street" label="Street address" error={errors.street} required minLength={3} maxLength={200} autoComplete="address-line1" className="sm:col-span-6" />
            <Field name="unit" label="Apartment, suite or unit" error={errors.unit} maxLength={100} autoComplete="address-line2" className="sm:col-span-6" />
            <Field name="city" label="City" error={errors.city} required maxLength={100} autoComplete="address-level2" className="sm:col-span-2" />
            <Field name="state" label="State or province" error={errors.state} maxLength={100} autoComplete="address-level1" className="sm:col-span-2" />
            <Field name="postal" label="Postal code" error={errors.postal} maxLength={20} autoComplete="postal-code" className="sm:col-span-2" />
          </Group>
          <Group title="Background and availability">
            <Field name="languages" label="Languages you work in" error={errors.languages} required minLength={2} maxLength={300} placeholder="English, Mandarin" className="sm:col-span-6" />
            <div role="radiogroup" aria-labelledby="hours-label" aria-describedby={errors.hours ? "hours-error" : undefined} className="flex flex-col gap-2 sm:col-span-6">
              <p id="hours-label" className="text-[14px] font-medium leading-5 text-grey-750">Daily availability<span aria-hidden="true" className="text-[#b42318]"> *</span></p>
              <div className="flex flex-wrap gap-2">
                {HOURS.map((option) => (
                  <label key={option} className="cursor-pointer rounded-[6px] border !border-grey-300 px-4 py-2 text-[14px] leading-5 text-grey-600 transition-colors hover:bg-grey-200 has-checked:!border-iris-600 has-checked:bg-iris-50 has-checked:text-iris-600 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-iris-600">
                    <input type="radio" name="hours" value={option} required className="sr-only" />{option}
                  </label>
                ))}
              </div>
              {errors.hours && <p id="hours-error" className="text-[14px] leading-5 text-[#b42318]">{errors.hours}</p>}
            </div>
            <Field name="start" label="Earliest start date" error={errors.start} type="date" className="sm:col-span-3" />
            <Field name="experience" label="Relevant experience" hint={`${question} A few sentences are enough.`} error={errors.experience} required className="sm:col-span-6" />
            <Field name="profile" label="LinkedIn or website" error={errors.profile} type="url" pattern="https://.+" maxLength={2048} placeholder="https://" className="sm:col-span-3" />
            <Field name="resume" label="Resume link" error={errors.resume} type="url" pattern="https://.+" maxLength={2048} placeholder="https://" className="sm:col-span-3" />
          </Group>
          <div className="flex flex-col gap-4 border-t !border-grey-250 pt-6">
            <label className="flex items-start gap-3 text-[14px] leading-5 text-grey-600">
              <input type="checkbox" name="confirm" value="yes" required aria-describedby={errors.confirm ? "confirm-error" : undefined} className="mt-0.5 size-4 shrink-0 accent-iris-600" />
              <span>I am applying as an individual, and the information above is accurate.<span aria-hidden="true" className="text-[#b42318]"> *</span></span>
            </label>
            {errors.confirm && <p id="confirm-error" className="text-[14px] leading-5 text-[#b42318]">{errors.confirm}</p>}
            <p className="text-[14px] leading-5 text-grey-600">Please do not include identity documents, bank details or passwords. We use your details only to review your application. See our <Link href="/privacy-policy" className="text-iris-600 underline underline-offset-2">Privacy Policy</Link>.</p>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            {problem && <p role="alert" className="text-[14px] leading-5 text-[#b42318]">{problem}</p>}
            <button type="submit" disabled={sending} className="w-full rounded-[6px] bg-iris-600 px-5 py-3 text-[14px] font-medium leading-5 text-white transition-colors hover:bg-iris-700 disabled:opacity-60 sm:w-fit">{sending ? "Sending…" : "Submit application"}</button>
          </div>
        </form>
      )}
    </>
  );
}
