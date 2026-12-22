import Link from "next/link";
import { href } from "./links";
import { FOOTER_COLUMNS } from "./nav-content";
import { Logo } from "./ui";

const LEGAL = [["Privacy Policy", "/privacy-policy"], ["Terms of Service", "/terms-of-use"], ["CGV", "/cgv"], ["CGU", "/cgu"], ["DPA", "/dpa"], ["Cookie Policy", "/cookie-policy"], ["Cookie Preferences", "/cookie-preferences"]];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t !border-grey-250 bg-grey-200">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-14">
        <div className="flex flex-col justify-between gap-12 lg:flex-row lg:gap-8">
          <div className="flex max-w-xs flex-col gap-5">
            <Link href="/" aria-label="Twinlink, back to homepage" className="flex w-fit items-center transition-colors hover:text-iris-600"><Logo /></Link>
          </div>
          <nav aria-label="Footer navigation" className="columns-2 gap-x-10 sm:grid sm:grid-cols-3 sm:gap-y-10 lg:grid-cols-5">
            {FOOTER_COLUMNS.map(column => (
              <div key={column.title} className="mb-10 flex break-inside-avoid flex-col gap-4 last:mb-0 sm:mb-0">
                <p className="text-[14px] font-bold leading-[21px] text-grey-500">{column.title}</p>
                <ul className="-my-1.5 flex flex-col">
                  {column.links.map(link => (
                    <li key={link.label}>
                      <a href={href(link.to)} {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="inline-block py-1.5 text-[14px] leading-5 text-grey-600 transition-colors hover:text-grey-750">{link.label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="h-px bg-grey-250" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="t12 text-grey-500">© 2026 Twinlink. Founded in Singapore, built around the world.</p>
          <nav aria-label="Legal navigation">
            <ul className="-my-1.5 flex flex-wrap items-center gap-x-5">
              {LEGAL.map(([label, to]) => <li key={label}><a href={href(to)} className="t12 inline-block py-1.5 text-grey-500 transition-colors hover:text-grey-750">{label}</a></li>)}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
