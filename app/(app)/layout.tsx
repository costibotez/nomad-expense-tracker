import { Suspense } from "react";
import { DemoBanner } from "@/components/demo-banner";
import { Nav } from "@/components/nav";
import { OfflineSync } from "@/components/offline-sync";
import { DEMO_MODE } from "@/lib/demo";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {DEMO_MODE && (
        <Suspense>
          <DemoBanner />
        </Suspense>
      )}
      <main className="mx-auto w-full max-w-md px-4 pb-[calc(env(safe-area-inset-bottom)+112px)]">
        {children}
      </main>
      <Suspense>
        <Nav />
      </Suspense>
      {/* The live demo saves nothing, so it has nothing to keep offline either. */}
      {!DEMO_MODE && <OfflineSync serviceWorker={process.env.NODE_ENV === "production"} />}
    </>
  );
}
