import { NextResponse } from "next/server";
import { z } from "zod";
import { applicationContactSchema, httpsLink } from "@/lib/application-contact";
import { countryName, isCountry } from "@/lib/countries";
import { HOURS } from "@/lib/project-work";
import { createPublicSupabaseClient } from "@/lib/supabase/public";

type Context = { params: Promise<{ slug: string }> };

const line = (max: number) => z.string().trim().max(max).default("");
const application = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(150),
  email: z.string().trim().max(254).pipe(z.email("Enter a valid email address.")),
  phone: applicationContactSchema.shape.phone,
  country: z.string().refine(isCountry, "Choose your country or region."),
  street: z.string().trim().min(3, "Enter your street address.").max(200),
  unit: line(100),
  city: z.string().trim().min(1, "Enter your city.").max(100),
  state: line(100),
  postal: line(20),
  languages: z.string().trim().min(2, "Enter the languages you work in.").max(300),
  hours: z.enum(HOURS, "Choose your daily availability."),
  start: z.union([z.literal(""), z.iso.date("Enter a valid date.")]).default(""),
  experience: z.string().trim().min(10, "Tell us a little about your experience.").max(4000),
  profile: httpsLink.default(""),
  resume: httpsLink.default(""),
  confirm: z.literal("yes", "Confirm the statement to continue."),
  website: z.string().optional(),
});

const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Whether the role accepts applications; null when that could not be checked. */
export async function GET(_request: Request, { params }: Context) {
  try {
    const { data, error } = await createPublicSupabaseClient().rpc("project_work_open", { p_slug: (await params).slug });
    return reply({ open: error ? null : data === true });
  } catch {
    return reply({ open: null });
  }
}

export async function POST(request: Request, { params }: Context) {
  const unavailable = () => reply({ message: "Applications are temporarily unavailable. Please try again later." }, 503);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ message: "Check your application details." }, 415);
  const parsed = application.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const errors = Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0] ?? ""), issue.message]));
    return reply({ message: "Some details need your attention.", errors }, 400);
  }
  if (parsed.data.website) return reply({ ok: true });
  try {
    const input = parsed.data;
    const address = [input.street, input.unit, [input.city, input.state, input.postal].filter(Boolean).join(", "), countryName(input.country)].filter(Boolean).join("\n");
    const details = [`Languages: ${input.languages}`, `Daily availability: ${input.hours}`, `Earliest start: ${input.start || "Not given"}`, "", input.experience].join("\n");
    const { error } = await createPublicSupabaseClient().rpc("submit_project_application", {
      p_slug: (await params).slug, p_name: input.name, p_email: input.email, p_phone: input.phone, p_address: address, p_country: input.country,
      p_social_url: input.profile, p_resume_url: input.resume, p_details: details,
    });
    if (error?.message.includes("not open")) return reply({ message: "This role is no longer accepting applications." }, 409);
    if (error?.message.includes("Please wait")) return reply({ message: "Please wait before submitting more applications." }, 429);
    return error ? unavailable() : reply({ ok: true });
  } catch {
    return unavailable();
  }
}
