import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, CloudOff, Coins, Globe2, HandCoins, LockKeyhole, Map, Plus, ReceiptText, Ticket } from "lucide-react";
import { CookieNotice, CookiePreferences } from "@/components/cookie-notice";
import { TypedCurrency } from "@/components/typed-currency";
import { TripCard } from "@/components/ui";
import { ACCOUNTS } from "@/lib/auth";
import { PRICE_NOTES } from "@/lib/billing";
import { getOffer } from "@/lib/offer";
import { FAMILY_URL } from "@/lib/brand";
import { routes } from "@/lib/routes";
import dashboard from "@/docs/screenshots/dashboard.png";
import add from "@/docs/screenshots/add.png";
import trip from "@/docs/screenshots/trip.png";

const features = [
  { icon: Plus, number: "01", title: "Add it and get back out there.", text: "Log what you spent in the currency you paid. The date picks the right trip leg, and the app converts it to your home currency at that day’s rate.", image: add, alt: "The add expense screen with amount, currency and categories" },
  { icon: ReceiptText, number: "02", title: "See the whole journey clearly.", text: "From a morning coffee to a flight across the world, see your spending by country, category, month or trip leg.", image: dashboard, alt: "The overview screen showing the trip card and spending totals" },
  { icon: Map, number: "03", title: "Make room for a change of plans.", text: "Build your itinerary one leg at a time. Update dates and destinations as you go, and keep the story of your trip together.", image: trip, alt: "The trip screen showing itinerary legs" },
];

/** The hosted service sells accounts; a self-hosted copy just opens its own tracker. */
const START = ACCOUNTS ? routes.signup : routes.app;

const INCLUDED = [
  "Every trip, leg and expense, with no limits",
  "Works offline, with vouchers, deposits and your own home currency",
  "Rates for the day of each expense, in more than 160 currencies",
  "Share links, a spreadsheet export and every future update",
];

export default async function HomePage() {
  const offer = await getOffer();
  const selling = ACCOUNTS && offer.buyUrl !== null;
  const START_LABEL = ACCOUNTS ? `Create account · ${offer.price}` : "Open the tracker";
  return (
    <div className="landing">
      <header className="landing-header">
        <Link href="/" className="landing-logo" aria-label="Nomad Expenses home"><Image src="/logo.png" alt="Nomad Expenses" width={131} height={40} className="logo-wordmark" priority /></Link>
        <nav aria-label="Main navigation" className="landing-nav"><a href="#how-it-works">How it works</a><a href="#features">Features</a><a href="#on-the-road">What’s new</a>{selling && <a href="#pricing">Pricing</a>}<a href="#faq">FAQ</a></nav>
        <div className="landing-header-actions">
          <Link className="landing-signin" href={routes.login}>Sign in</Link>
          <Link className="landing-nav-cta" href={START}>{ACCOUNTS ? "Get started" : "Open"} <ArrowUpRight size={16} /></Link>
        </div>
      </header>
      <main>
        <section className="landing-hero">
          <div className="hero-copy">
            <p className="eyebrow"><span className="status-dot" /> {ACCOUNTS ? (offer.spots ? `FOUNDER PRICE · ${offer.spots.left} OF ${offer.spots.total} SPOTS LEFT` : "PAY ONCE · NO SUBSCRIPTION") : "MADE FOR LIFE ON THE MOVE"}</p>
            <h1>More memories.<br /><span>Less money math.</span></h1>
            <p className="hero-description">An expense tracker for trips across countries and currencies. Know what the whole adventure costs, from your phone. No app store and no subscription: you pay for it once.</p>
            <div className="hero-actions"><Link className="landing-button" href={START}>{START_LABEL} <ArrowRight size={18} /></Link><Link className="text-link" href={routes.login}>I already have an account <ArrowRight size={16} /></Link></div>
            <p className="hero-note"><Check size={15} /> {ACCOUNTS ? <>{offer.spots ? <>{offer.price} once for the first {offer.spots.total} accounts</> : <>One payment, every update</>} <span>·</span> 14 day money back</> : <>Your trip, your data</>}</p>
          </div>
          <div className="hero-visual" aria-label="Nomad Expenses app preview">
            <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
            <div className="hero-card"><TripCard label="Whole trip" name="Chiang Mai to Almaty" mark="$€¥" markCaption="Every currency, one total" stacked /></div>
            <div className="hero-phone"><Image src={dashboard} alt="Nomad Expenses overview with trip totals" priority sizes="(max-width: 700px) 180px, 230px" /></div>
            <div className="floating-label"><Globe2 size={18} /><span>All your currencies<br /><strong>One clear picture</strong></span></div>
          </div>
          <div className="hero-bottom"><span>EXPLORE MORE</span><ArrowDown size={15} /><span className="hero-bottom-right">A LITTLE MORE CLARITY, WHEREVER YOU GO ↗</span></div>
        </section>
        <section id="how-it-works" className="intro-section section-wrap">
          <p className="eyebrow">THE BIG PICTURE</p>
          <div className="intro-grid"><h2>A long trip is full of numbers.<br /><span>It shouldn’t feel like homework.</span></h2><p>Different currencies, changing plans, little purchases that add up. Nomad Expenses brings it all together so you can spend less time calculating and more time experiencing.</p></div>
          <div className="problem-grid"><div><span>01 / THE SPENDING</span><h3>A little here.<br />A little there.</h3><p>Expenses happen everywhere. Capture them while they’re fresh.</p></div><div><span>02 / THE CURRENCIES</span><h3>Baht today.<br />Yen tomorrow.</h3><p>Keep the original amount and see it all in the currency you think in.</p></div><div><span>03 / THE QUESTION</span><h3>What did it<br />all add up to?</h3><p>Get an honest view of the whole trip, at a glance.</p></div></div>
        </section>
        <section id="features" className="features-section">
          <div className="section-wrap"><div className="features-heading"><div><p className="eyebrow">A BETTER WAY TO KEEP TRACK</p><h2>One trip. One place.<br /><span>All the details.</span></h2></div><p>Everything you need to understand your spending, without slowing down the journey.</p></div>
            {features.map(({ icon: Icon, number, title, text, image, alt }, index) => <article className={`feature-row ${index % 2 ? "feature-reverse" : ""}`} key={number}><div className="feature-copy"><span className="feature-icon"><Icon size={22} /></span><p className="eyebrow">{number} / {index === 0 ? "QUICK ENTRY" : index === 1 ? "THE OVERVIEW" : "YOUR ITINERARY"}</p><h3>{title}</h3><p>{text}</p><Link href={START} className="feature-link">{ACCOUNTS ? "Start your trip" : "Open the tracker"} <ArrowUpRight size={16} /></Link></div><div className="feature-image"><div className="feature-image-label">NOMAD EXPENSES <span>✳</span></div><Image src={image} alt={alt} sizes="(max-width: 700px) 190px, 250px" /></div></article>)}
          </div>
        </section>
        <section id="on-the-road" className="road-section section-wrap">
          <div className="features-heading"><div><p className="eyebrow"><span className="new-pill">NEW</span> ON THE ROAD</p><h2>Built for the parts of a trip{" "}<br /><span>that don’t go to plan.</span></h2></div><p>No signal at the border, a flight cancelled and refunded as a voucher, a deposit left with a guesthouse, a home that isn’t in the eurozone. It all still adds up.</p></div>
          <div className="road-grid">
            <article className="road-card">
              <div className="road-visual" aria-hidden>
                <div className="mock-phone">
                  <div className="mock-status"><span><CloudOff size={13} /> Offline</span><span>2 waiting</span></div>
                  <p className="mock-label">Waiting to sync</p>
                  <div className="mock-row"><span>Street food</span><strong>120 THB</strong></div>
                  <div className="mock-row"><span>Tuk tuk to the station</span><strong>80 THB</strong></div>
                  <div className="mock-button">Save on this phone</div>
                </div>
              </div>
              <div className="road-copy"><span className="feature-icon"><CloudOff size={20} /></span><h3>No signal?<br />Log it anyway.</h3><p>Night buses, ferries and mountain passes. Expenses you add offline wait safely on your phone and sync on their own once you’re back online, never twice.</p></div>
            </article>
            <article className="road-card">
              <div className="road-visual" aria-hidden>
                <div className="mock-ticket">
                  <div className="mock-ticket-top"><div><p className="mock-label">VOUCHER</p><strong>AirAsia</strong></div><div className="mock-ticket-amount"><strong>60 EUR</strong><span>left of 150 EUR</span></div></div>
                  <div className="mock-perforation" />
                  <div className="mock-ticket-bottom"><div className="mock-bar"><span style={{ width: "60%" }} /></div><div className="mock-ticket-meta"><span>Expires in 27 days</span><span>Issued 9 Dec</span></div></div>
                </div>
              </div>
              <div className="road-copy"><span className="feature-icon"><Ticket size={20} /></span><h3>Refunded as a voucher?<br />Count it.</h3><p>Add the voucher and your totals go down by what you got back. Book with it later and the balance goes down, so nothing is counted twice. Expiry dates are flagged.</p></div>
            </article>
            <article className="road-card">
              <div className="road-visual" aria-hidden>
                <div className="mock-phone">
                  <div className="mock-status"><span><HandCoins size={13} /> Deposits</span><span>2 held</span></div>
                  <p className="mock-label">To get back</p>
                  <div className="mock-row"><span>Guesthouse</span><strong>3,000 THB</strong></div>
                  <div className="mock-row"><span>Motorbike rental</span><strong>2,000 THB</strong></div>
                  <div className="mock-button">Got it back</div>
                </div>
              </div>
              <div className="road-copy"><span className="feature-icon"><HandCoins size={20} /></span><h3>Left a deposit?<br />Get it back.</h3><p>Track what you left for a room or a motorbike and the day it is due back. Tap once at check out and it leaves your totals. If they keep part of it, only that part counts as spending.</p></div>
            </article>
            <article className="road-card">
              <div className="road-visual road-visual-dark" aria-hidden>
                <TypedCurrency className="mock-typed" />
              </div>
              <div className="road-copy"><span className="feature-icon"><Coins size={20} /></span><h3>Your currency,<br />not ours.</h3><p>Pick pounds, dollars, yen, euro or any other home currency. Every total, chart and share link uses it. Change it later and every expense is converted at the rate of its own day.</p></div>
            </article>
          </div>
        </section>
        <section className="privacy-section section-wrap"><div className="privacy-icon"><LockKeyhole size={25} /></div><div><p className="eyebrow">YOURS TO KEEP</p><h2>Your trip is personal.<br /><span>Your data should be too.</span></h2><p>Your account is yours alone, behind your own password. No analytics inside the app, no advertising trackers and nothing sold on. Share a read-only overview only when you choose to.</p></div><Link href="/security" className="privacy-arrow" aria-label="How we keep your data safe"><ArrowUpRight size={26} /></Link></section>
        {selling && (
          <section id="pricing" className="pricing-section section-wrap">
            <div><p className="eyebrow">ONE PRICE · PAY ONCE</p><h2>No subscription.<br /><span>No renewal. Ever.</span></h2><p>Many travel apps charge every month or every year. This one is paid once and stays yours, with every update included.</p></div>
            <div className="price-card">
              {offer.spots && (
                <div className="price-spots">
                  <p><strong>Founder price</strong><span>{offer.spots.left} of {offer.spots.total} spots left</span></p>
                  <div className="price-meter" role="progressbar" aria-label="Founder spots taken" aria-valuemin={0} aria-valuemax={offer.spots.total} aria-valuenow={offer.spots.total - offer.spots.left}><span style={{ width: `${((offer.spots.total - offer.spots.left) / offer.spots.total) * 100}%` }} /></div>
                </div>
              )}
              <p className="price-amount"><strong>{offer.price}</strong><span>once, for life</span></p>
              {offer.spots && <p className="price-after">Founder price for the first {offer.spots.total} accounts. {offer.fullPrice} after that.</p>}
              {PRICE_NOTES.length > 0 && <p className="price-after">{PRICE_NOTES.join(". ")}.</p>}
              <ul>{INCLUDED.map((line) => <li key={line}><Check size={16} />{line}</li>)}</ul>
              <Link className="landing-button price-button" href={START}>{START_LABEL} <ArrowRight size={18} /></Link>
              <p className="price-note">Secure payment by Stripe · 14 day money back</p>
            </div>
          </section>
        )}
        <section id="faq" className="faq-section section-wrap"><div><p className="eyebrow">GOOD TO KNOW</p><h2>A few things<br /><span>you might ask.</span></h2></div><div className="faq-list"><details><summary>How does currency conversion work?<span>+</span></summary><p>You choose a home currency, such as pounds, dollars, yen or euro. The app looks up the exchange rate for the date of each expense and saves it, so past totals stay consistent. You can also enter a rate manually.</p></details><details><summary>Does it work without signal?<span>+</span></summary><p>Yes. Once you have opened it online, the app opens offline too. Expenses you add without a connection are kept on your phone and synced as soon as you are back online.</p></details><details><summary>What if a refund comes as a voucher?<span>+</span></summary><p>Add it under Trip, then Vouchers. It lowers your totals as money back. When you book with it, choose the voucher on the booking and its balance goes down.</p></details><details><summary>How do deposits work?<span>+</span></summary><p>Add one under Trip, then Deposits, with who holds it and the day you should get it back. It counts as spending until you mark it as returned. If you get back less, the part they kept stays in your totals.</p></details><details><summary>Can I share my trip?<span>+</span></summary><p>Yes. Create a read-only link from the Trip screen to share totals and charts without sharing individual expenses or notes.</p></details><details><summary>Can I use it on my phone?<span>+</span></summary><p>Yes. It is designed for mobile and can be added to your home screen for a full-screen experience.</p></details><details><summary>What does it cost?<span>+</span></summary><p>{ACCOUNTS ? <>{offer.fullPrice ? <>{offer.price} once while founder spots last, then {offer.fullPrice}.</> : <>{offer.price}, once.</>} No subscription and no renewals, and every update is included. If it is not for you, ask for your money back within 14 days.</> : <>This copy is self-hosted and free.</>}</p></details></div></section>
        <section className="final-cta"><p className="eyebrow">READY WHEN YOU ARE</p><h2>Go somewhere.<br /><span>We’ll keep count.</span></h2><p>{ACCOUNTS ? `${offer.price} once${offer.spots ? `, for the first ${offer.spots.total} accounts` : ""}. Less than a coffee and a snack in most airports.` : "Take it wherever you go."}</p><Link className="landing-button landing-button-light" href={START}>{START_LABEL} <ArrowRight size={18} /></Link></section>
      </main>
      <footer className="landing-footer"><Image src="/logo-dark.png" alt="Nomad Expenses" width={105} height={32} className="footer-logo" /><span>Made by <a href="https://www.nomad-developer.co.uk/">Nomad Developer</a> · Part of <a href={FAMILY_URL}>NomadWealth</a></span><div className="footer-links"><Link href="/legal/privacy">Privacy</Link><Link href="/legal/cookies">Cookies</Link><Link href="/legal/terms">Terms</Link><Link href="/legal/refunds">Refunds</Link><Link href="/legal/license">Licence</Link><Link href="/security">Security</Link><a href="mailto:contact@nomad-developer.co.uk">Contact</a><CookiePreferences /><a className="footer-github" href="https://github.com/costibotez/nomad-expense-tracker" aria-label="Nomad Expenses on GitHub"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 .297a12 12 0 0 0-3.794 23.386c.6.111.82-.26.82-.577v-2.234c-3.338.726-4.042-1.416-4.042-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.729.083-.729 1.205.085 1.839 1.237 1.839 1.237 1.07 1.835 2.807 1.305 3.492.998.108-.776.418-1.305.762-1.605-2.665-.304-5.467-1.334-5.467-5.931 0-1.31.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.323 3.301 1.23a11.5 11.5 0 0 1 6.006 0c2.291-1.553 3.297-1.23 3.297-1.23.653 1.653.242 2.874.119 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.625-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .32.216.694.825.576A12.001 12.001 0 0 0 12 .297Z" /></svg></a><a href="#">Back to top ↑</a></div></footer>
      <CookieNotice />
    </div>
  );
}
