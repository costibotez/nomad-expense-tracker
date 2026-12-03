import { Suspense } from "react";
import { BotIdClient } from "botid/client";
import { DemoAgent } from "@/components/demo-agent";
import { DemoBanner } from "@/components/demo-banner";
import { Nav } from "@/components/nav";
import { RouteTransition } from "@/components/route-transition";
import { Sidebar } from "@/components/sidebar";
import { DEMO_AGENT, DEMO_MODE } from "@/lib/demo";
import { DEMO_AGENT_PROTECTED_ROUTES } from "@/lib/demo-agent/pages";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Desktop: fixed sidebar and a wide two-column page. Phones keep the single column and the pill. */}
      <div className="lg:pl-64">
        {DEMO_MODE && (
          <Suspense>
            <DemoBanner />
          </Suspense>
        )}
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
      {/* AI demo guide (lib/demo-agent): the live demo only, never a personal install. */}
      {DEMO_AGENT && (
        <>
          {/* Tags the guide's requests with a BotID challenge token. */}
          <BotIdClient protect={DEMO_AGENT_PROTECTED_ROUTES} />
          <Suspense>
            <DemoAgent />
          </Suspense>
        </>
      )}
    </>
  );
}
