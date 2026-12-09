import Link from "next/link";
import { FamilyMark } from "@/components/family-mark";
import { LoginForm } from "@/components/login-form";
import { TripCard } from "@/components/ui";
import { ACCOUNTS } from "@/lib/auth";
import { routes } from "@/lib/routes";

export default function LoginPage() {
  return (
    <main className="hero min-h-dvh bg-hero text-hero-ink">
      <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-5 py-10">
        <TripCard
          label="Nomad Expenses"
          name="Chiang Mai to Almaty"
          mark="$€¥"
          markCaption="Every currency, one total"
          stacked
        />
        <div>
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-1 text-hero-muted">
            {ACCOUNTS ? "Sign in with your email and password." : "Enter your password to continue."}
          </p>
        </div>
        <LoginForm accounts={ACCOUNTS} />
        {ACCOUNTS && (
          <p className="text-center text-sm text-hero-muted">
            No account yet?{" "}
            <Link href={routes.signup} className="font-semibold text-hero-ink underline underline-offset-4">
              Create one
            </Link>
          </p>
        )}
        <FamilyMark className="justify-center text-hero-muted" />
      </div>
    </main>
  );
}
