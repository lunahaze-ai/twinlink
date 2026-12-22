import Link from "next/link";
import { Fragment } from "react";
import localFont from "next/font/local";
import { BrandLogo } from "@/components/marketing/brand-logo";
import "@/components/marketing/public-surfaces.css";
import "@/components/marketing/brand.css";

/** The same typeface as the public site. */
const jakarta = localFont({ src: "../../../public/hc/fonts/jakarta-latin.woff2", weight: "200 800", display: "swap", variable: "--font-reference-body" });

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${jakarta.variable} public-auth`}>
      <header className="public-auth-header">
        <Link href="/" aria-label="Twinlink home"><BrandLogo height={34} priority /></Link>
      </header>
      <main className="public-auth-grid">
        <section className="public-auth-intro" aria-label="Twinlink talent portal">
          <p>Global talent. Greater possibilities.</p>
          <h1>Connecting exceptional talent with global opportunities.</h1>
          <p>Twinlink bridges world-class engineering talent with forward-thinking companies, creating meaningful careers and stronger global industries.</p>
        </section>
        <div className="public-auth-card"><Fragment key="auth-route">{children}</Fragment></div>
      </main>
    </div>
  );
}
