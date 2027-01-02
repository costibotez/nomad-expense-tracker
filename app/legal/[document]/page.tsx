import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LegalLayout } from "@/components/legal-layout";

const titles = { privacy: "Privacy Policy", cookies: "Cookie Policy", terms: "Terms of Use", refunds: "Refund Policy", license: "Software Licence" } as const;
type Document = keyof typeof titles;

export function generateStaticParams() { return Object.keys(titles).map((document) => ({ document })); }
export async function generateMetadata({ params }: PageProps<"/legal/[document]">): Promise<Metadata> {
  const { document } = await params;
  return { title: `${titles[document as Document] ?? "Legal"} · Nomad Expenses` };
}

export default async function LegalPage({ params }: PageProps<"/legal/[document]">) {
  const { document } = await params;
  if (!Object.hasOwn(titles, document)) notFound();
  const content: Record<Document, React.ReactNode> = {
    privacy: <>
      <h2>The short version</h2><p>Nomad Expenses comes two ways. The hosted service at expenses.nomadwealth.app is run by Nomad Developer: you pay once, sign in with your email and we store your trip for you. The free self-hosted version runs on hosting and a database that you set up, and we never see its data. This policy covers this website and the hosted service. Someone who runs their own copy is responsible for its privacy information.</p>
      <h2>Who to contact</h2><p>Nomad Expenses is a project by Nomad Developer. For privacy questions or requests, contact <a href="mailto:contact@nomad-developer.co.uk">contact@nomad-developer.co.uk</a>.</p>
      <h2>What the hosted service stores</h2><p>Your email address, a scrambled form of your password (we never store the password itself) and what you enter: your name, trip legs, expense amounts, dates, currencies, categories and notes. Each account can only ever read its own trip. A share link shows the totals of your trip to anyone who has the link, never single expenses or notes, and you can switch it off on the Trip screen.</p>
      <h2>Payments</h2><p>Payments are handled by Stripe. We never see or store your card details. Stripe tells us that the payment went through, the email you gave it, the amount and the currency, and we keep that record to link the purchase to your account and to handle refunds.</p>
      <h2>Contact and technical data</h2><p>When you contact us, we receive what you choose to send, including your email address, and use it to reply. Our host processes technical request information such as IP address and browser details to run and secure the site.</p>
      <h2>Providers</h2><p>The hosted service runs on Vercel (hosting) and Neon (Postgres database), and takes payments through Stripe. They process data for us under their own terms. Exchange rates are looked up from the server; those requests contain a currency and a date, never your notes or amounts. The public pages of the hosted site count visits with Vercel Web Analytics, which sets no cookies. It does not run inside the app, on share links or in self-hosted copies. There are no advertising trackers. See the <Link href="/legal/cookies">Cookie Policy</Link>.</p>
      <h2>Purpose, retention and rights</h2><p>We use your data only to run your account, keep it secure, process your purchase and answer you. Your trip stays until you ask us to delete your account, and then we delete it with everything in it. Payment records are kept as long as tax law requires. Where data protection law applies, you may have rights to access, correct, delete, restrict or obtain a copy of your personal data, and to complain to your supervisory authority. The spreadsheet export on the Trip screen gives you a copy of every expense at any time.</p>
      <h2>Changes</h2><p>We will update this page when our practices change.</p>
    </>,
    cookies: <>
      <h2>What this site uses</h2><p>Cookies and local storage are small pieces of information stored on your device. The supplied software uses the following essential storage:</p><ul><li><strong>nomad_session</strong>: an HTTP-only cookie set when you sign in, saying which account you are signed in to. It expires after one year or when you sign out.</li><li><strong>nomad-checkout</strong>: local storage set after you pay, holding the Stripe checkout reference until your account is created, so closing the tab does not lose your purchase. It is removed once the account exists.</li><li><strong>nomad-cookie-notice-v1</strong>: local storage used to remember that you dismissed the cookie notice. It stays until you clear it from your browser.</li></ul>
      <h2>Analytics and advertising</h2><p>No analytics or advertising cookies are used. The public pages of the hosted site count visits with Vercel Web Analytics, which sets no cookies. It does not run inside the app, on share links or in self-hosted copies. The notice is informational; it does not grant consent to optional tracking. If an operator adds optional technologies, they must update this policy and provide an appropriate choice before those technologies run.</p>
      <h2>Manage storage</h2><p>You can clear cookies and site data in your browser settings. Clearing the session cookie signs you out; clearing local storage will show the notice again. You can also reopen it using Cookie preferences in the footer.</p><p>Questions? Email <a href="mailto:contact@nomad-developer.co.uk">contact@nomad-developer.co.uk</a>.</p>
    </>,
    terms: <>
      <h2>About the service</h2><p>Nomad Expenses is a tool for recording and reviewing travel spending, provided by Nomad Developer. You can use it as a hosted service at expenses.nomadwealth.app or run your own free copy.</p>
      <h2>Your account</h2><p>A hosted account costs a one-time payment, shown on the site before you pay. There is no subscription and no renewal. One payment opens one account. Keep your password private: anyone who has it can use your account. Anyone with one of your active share links can see the trip totals it shows.</p>
      <h2>How long it lasts</h2><p>Your payment covers the hosted service for as long as we run it, including every update. If we ever have to close it, we will tell you by email at least 90 days ahead, so you can export your expenses or move to your own free copy.</p>
      <h2>Fair use</h2><p>Do not try to reach other people&apos;s data, overload the service or use it for anything unlawful. We may close an account that does, and refund it where the law requires.</p>
      <h2>Self-hosted copies</h2><p>If you deploy the tracker yourself, you are responsible for your hosting and database accounts, their costs and terms, your password, backups, updates and the data you enter.</p>
      <h2>Accuracy and availability</h2><p>Exchange rates and totals are there to help with record keeping and may be unavailable or inaccurate. Check important figures yourself. The tracker does not give financial, tax or accounting advice.</p>
      <h2>Contact</h2><p>For questions, email <a href="mailto:contact@nomad-developer.co.uk">contact@nomad-developer.co.uk</a>. Nothing here removes rights that cannot be excluded under applicable law.</p>
    </>,
    refunds: <><h2>14 day money back</h2><p>If Nomad Expenses is not for you, email <a href="mailto:contact@nomad-developer.co.uk">contact@nomad-developer.co.uk</a> within 14 days of paying, from the email you paid with or with your Stripe receipt, and we will refund the full amount. No questions asked. The refund goes back to the card you paid with; Stripe usually shows it within 5 to 10 days. Your account is closed and its data deleted when the refund is made, so export your expenses first if you want to keep them.</p><h2>After 14 days</h2><p>We may still help with a refund where something went wrong on our side, and we always honour the rights you have under consumer law.</p><h2>Self-hosted copies</h2><p>The self-hosted version is free. Your hosting and database providers may charge for their services under their own terms; please contact them about those charges.</p></>,
    license: <><h2>Using the software</h2><p>The Nomad Expenses source code is available to view on <a href="https://github.com/costibotez/nomad-expense-tracker">GitHub</a>. Check the repository for a licence before copying, modifying or redistributing the code. Public access to source code does not by itself grant a licence.</p><p>Questions about permission to use the software? Email <a href="mailto:contact@nomad-developer.co.uk">contact@nomad-developer.co.uk</a>.</p></>,
  };
  return <LegalLayout title={titles[document as Document]}>{content[document as Document]}</LegalLayout>;
}
