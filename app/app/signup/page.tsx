import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Check } from "lucide-react";
import { eq } from "drizzle-orm";
import { FamilyMark } from "@/components/family-mark";
import { RememberCheckout, SignupForm } from "@/components/signup-form";
import { ACCOUNTS } from "@/lib/auth";
import { SIGNUP_CODE } from "@/lib/billing";
import { getOffer } from "@/lib/offer";
import { db } from "@/lib/db";
import { purchases } from "@/lib/db/schema";
import { routes } from "@/lib/routes";
import { type CheckoutSession, fetchPaidCheckout, PurchaseError } from "@/lib/stripe";

export const metadata: Metadata = { title: "Create your account · Nomad Expenses" };

const INCLUDED = [
  "Every trip, leg and expense, with no limits",
  "Works offline, with vouchers and your own home currency",
  "Rates for the day of each expense, in more than 160 currencies",
  "Share links, a spreadsheet export and every future update",
];

export default function SignupPage({ searchParams }: PageProps<"/app/signup">) {
  if (!ACCOUNTS) redirect(routes.login);
  return (
    <main className="hero min-h-dvh bg-hero text-hero-ink">
      <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-7 px-5 py-10">
        <Suspense fallback={<div className="skeleton-dark h-80 rounded-3xl" />}>
          <SignupBody searchParams={searchParams} />
        </Suspense>
        <p className="text-center text-sm text-hero-muted">
          Already have an account?{" "}
          <Link href={routes.login} className="font-semibold text-hero-ink underline underline-offset-4">
            Sign in
          </Link>
        </p>
        <FamilyMark className="justify-center text-hero-muted" />
      </div>
    </main>
  );
}

type Checked =
  | { state: "paid"; session: CheckoutSession }
  | { state: "used" | "invalid" }
  | { state: "error"; message: string };

async function checkPurchase(id: string): Promise<Checked> {
  try {
    const session = await fetchPaidCheckout(id);
    if (!session) return { state: "invalid" };
    const [used] = await db.select({ id: purchases.id }).from(purchases).where(eq(purchases.id, session.id));
    return used ? { state: "used" } : { state: "paid", session };
  } catch (error) {
    if (error instanceof PurchaseError) return { state: "error", message: error.message };
    throw error;
  }
}

async function SignupBody({ searchParams }: Pick<PageProps<"/app/signup">, "searchParams">) {
  const raw = (await searchParams).checkout;
  const checkoutId = typeof raw === "string" ? raw : null;

  if (checkoutId) {
    const checked = await checkPurchase(checkoutId);
    if (checked.state === "paid") {
      return (
        <>
          <RememberCheckout id={checkoutId} state="paid" />
          <Heading title="Thank you!" text="Your payment went through. Choose the password for your account." />
          <SignupForm checkout={checkoutId} email={checked.session.customer_details?.email ?? undefined} />
        </>
      );
    }
    if (checked.state === "used") {
      return (
        <>
          <RememberCheckout id={checkoutId} state="used" />
          <Heading title="You already have an account" text="That purchase has opened its account. Sign in with its email and password." />
          <Link href={routes.login} className="press-deep flex min-h-14 items-center justify-center rounded-full bg-brand font-semibold text-brand-ink">
            Sign in
          </Link>
        </>
      );
    }
    return (
      <>
        {checked.state === "invalid" && <RememberCheckout id={checkoutId} state="invalid" />}
        <Heading
          title="We could not confirm that payment"
          text={
            checked.state === "error"
              ? checked.message
              : "If you have paid and see this, write to contact@nomad-developer.co.uk with your receipt and we will set up your account."
          }
        />
        {checked.state === "error" && (
          <Link href={`?checkout=${encodeURIComponent(checkoutId)}`} className="press-deep flex min-h-14 items-center justify-center rounded-full bg-brand font-semibold text-brand-ink">
            Try again
          </Link>
        )}
      </>
    );
  }

  const offer = await getOffer();
  return (
    <>
      <RememberCheckout id={null} state="none" />
      <Heading title="Create your account" text="One payment and the tracker is yours. No subscription and nothing to set up." />
      {offer.buyUrl ? (
        <div className="flex flex-col gap-5">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
            {offer.spots && (
              <p className="mb-3 inline-flex rounded-full bg-brand px-3 py-1 text-xs font-semibold text-brand-ink">
                Founder price · {offer.spots.left} of {offer.spots.total} left
              </p>
            )}
            <p className="flex items-baseline gap-2">
              <span className="tabular text-[40px] leading-none font-semibold tracking-tight">{offer.price}</span>
              {offer.was && (
                <s className="tabular text-lg text-hero-muted" aria-label={`instead of ${offer.was}`}>
                  {offer.was}
                </s>
              )}
              <span className="text-sm text-hero-muted">once, for life</span>
            </p>
            {offer.spots && (
              <p className="mt-2 text-xs text-hero-muted">
                The first {offer.spots.total} accounts pay {offer.price}. After that the price is {offer.was}.
              </p>
            )}
            <ul className="mt-4 flex flex-col gap-2.5 text-sm">
              {INCLUDED.map((line) => (
                <li key={line} className="flex gap-2.5">
                  <Check size={18} className="mt-px shrink-0 text-brand" aria-hidden />
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <a href={offer.buyUrl} className="press-deep flex min-h-14 items-center justify-center rounded-full bg-brand font-semibold text-brand-ink">
            Pay {offer.price} and create account
          </a>
          <p className="text-center text-xs leading-relaxed text-hero-muted">
            Secure payment by Stripe. After paying you come back here and choose your password. Not for you? Ask for a refund within 14 days.
          </p>
        </div>
      ) : (
        !SIGNUP_CODE && <p className="text-hero-muted">New accounts are not open on this server.</p>
      )}
      {SIGNUP_CODE && (
        <details className="group" open={!offer.buyUrl}>
          <summary className="cursor-pointer text-center text-sm text-hero-muted underline underline-offset-4">
            I have an invite code
          </summary>
          <div className="mt-4">
            <SignupForm withCode />
          </div>
        </details>
      )}
    </>
  );
}

function Heading({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-hero-muted">{text}</p>
    </div>
  );
}
