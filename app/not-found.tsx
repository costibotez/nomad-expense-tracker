import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Coins, Home, LockKeyhole, Mail, Sparkles, Tag } from "lucide-react";
import { CookiePreferences } from "@/components/cookie-notice";
import { ACCOUNTS } from "@/lib/auth";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Page not found · Nomad Expenses", robots: { index: false } };

const CONTACT = "mailto:contact@nomad-developer.co.uk?subject=Broken%20link%20on%20Nomad%20Expenses";

const NEXT_STEPS = [
  { icon: Tag, title: "Pricing", body: "Pay once, no subscription. Every update included.", href: "/#pricing" },
  { icon: Coins, title: "Features", body: "Every currency, one trip total, from your phone.", href: "/#features" },
  { icon: Sparkles, title: "What’s new", body: "Offline logging, vouchers, deposits and your own home currency.", href: "/#on-the-road" },
  { icon: LockKeyhole, title: "Security and privacy", body: "How your trip stays yours alone.", href: "/security" },
];

export default function NotFound() {
  // A personal copy has no sales pages: the only useful place is the tracker itself.
  if (!ACCOUNTS) {
    return (
      <div className="landing nf-plain">
        <main>
          <p className="eyebrow">404</p>
          <h1>Wrong turn.<br /><span>Even nomads get lost.</span></h1>
          <p className="nf-text">This page may be old, mistyped or moved. Your trip is right where you left it.</p>
          <Link className="landing-button" href={routes.app}>Open the tracker <ArrowRight size={18} /></Link>
        </main>
      </div>
    );
  }

  return (
    <div className="landing">
      <header className="landing-header">
        <Link href="/" className="landing-logo" aria-label="Nomad Expenses home"><Image src="/logo.png" alt="Nomad Expenses" width={131} height={40} className="logo-wordmark" /></Link>
        <div className="landing-header-actions">
          <Link className="landing-signin" href={routes.login}>Sign in</Link>
          <Link className="landing-nav-cta" href={routes.signup}>Get started <ArrowUpRight size={16} /></Link>
        </div>
      </header>
      <main className="nf-main section-wrap">
        <div className="nf-copy">
          <p className="eyebrow"><span className="status-dot" /> 404 · PAGE NOT FOUND</p>
          <h1>Wrong turn.<br /><span>Even nomads get lost.</span></h1>
          <p className="nf-text">This page may be old, mistyped or moved somewhere better. Let’s get you back on the road.</p>
          <div className="hero-actions">
            <Link className="landing-button" href="/"><Home size={17} /> Back to the homepage</Link>
            <Link className="text-link" href="/#pricing">See pricing <ArrowRight size={16} /></Link>
          </div>
        </div>
        <nav className="nf-card" aria-label="Good next steps">
          <p className="nf-card-title">GOOD NEXT STEPS</p>
          {NEXT_STEPS.map((step) => (
            <Link key={step.href} href={step.href} className="nf-step">
              <span className="nf-step-icon"><step.icon size={18} /></span>
              <span className="nf-step-copy"><strong>{step.title}</strong><span>{step.body}</span></span>
              <ArrowRight size={16} className="nf-step-arrow" />
            </Link>
          ))}
        </nav>
      </main>
      <div className="section-wrap nf-note-wrap">
        <p className="nf-note"><Mail size={16} /><span>Followed a link that should work? <a href={CONTACT}>Send it to us</a> and we’ll fix it.</span></p>
      </div>
      <footer className="landing-footer"><Image src="/logo-dark.png" alt="Nomad Expenses" width={105} height={32} className="footer-logo" /><div className="footer-links"><Link href="/legal/privacy">Privacy</Link><Link href="/legal/cookies">Cookies</Link><Link href="/legal/terms">Terms</Link><Link href="/legal/refunds">Refunds</Link><Link href="/security">Security</Link><a href="mailto:contact@nomad-developer.co.uk">Contact</a><CookiePreferences /></div><span>Made by <a href="https://www.nomad-developer.co.uk/">Nomad Developer</a></span></footer>
    </div>
  );
}
