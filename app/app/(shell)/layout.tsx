import { Suspense } from "react";
import { Nav } from "@/components/nav";
import { OfflineSync } from "@/components/offline-sync";
import { RouteTransition } from "@/components/route-transition";
import { Sidebar } from "@/components/sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Desktop: fixed sidebar and a wide two-column page. Phones keep the single column and the pill. */}
      <div className="lg:pl-64">
        <main
          id="app-main"
          className="mx-auto w-full max-w-md px-4 pb-[calc(env(safe-area-inset-bottom)+112px)] lg:max-w-6xl lg:px-10 lg:pt-8 lg:pb-12"
        >
          {children}
        </main>
      </div>
      <Suspense>
        <Sidebar />
        <Nav />
        <RouteTransition />
      </Suspense>
      <OfflineSync serviceWorker={process.env.NODE_ENV === "production"} />
    </>
  );
}
