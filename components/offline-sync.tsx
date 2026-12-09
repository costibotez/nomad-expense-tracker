"use client";

import { CloudOff, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { getQueue, getServerQueue, subscribeQueue, syncQueue } from "@/lib/offline-queue";
import { routes } from "@/lib/routes";

function subscribeOnline(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/** False when the phone knows it has no network. True on the server and while unsure. */
export function useOnline() {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
}

export function useQueue() {
  return useSyncExternalStore(subscribeQueue, getQueue, getServerQueue);
}

const RETRY_MS = 30_000;

/**
 * Keeps the app usable without a connection: installs the service worker that
 * serves saved screens offline, sends expenses logged offline once the network
 * is back and shows a small status pill above the navigation while any wait.
 */
export function OfflineSync({ serviceWorker }: { serviceWorker: boolean }) {
  const router = useRouter();
  const online = useOnline();
  const { items, syncing, signedOut } = useQueue();
  const waiting = items.filter((item) => !item.error).length;
  const refused = items.length - waiting;

  useEffect(() => {
    if (!serviceWorker || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then(async () => {
        const ready = await navigator.serviceWorker.ready;
        // Keep the Add screen ready for the next time there is no network.
        ready.active?.postMessage({ type: "warm", urls: [routes.app] });
      })
      .catch(() => {
        // Without a service worker the app still works online.
      });
  }, [serviceWorker]);

  useEffect(() => {
    if (!online || waiting === 0 || signedOut) return;
    let cancelled = false;
    const sync = () =>
      syncQueue().then((saved) => {
        if (saved > 0 && !cancelled) router.refresh();
      });
    sync();
    const timer = window.setInterval(sync, RETRY_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [online, waiting, signedOut, router]);

  if (online && items.length === 0) return null;

  let message: string;
  if (signedOut) message = "Sign in again to sync";
  else if (waiting > 0) {
    const count = `${waiting} ${waiting === 1 ? "expense" : "expenses"}`;
    message = !online ? `Offline. ${count} saved on this phone` : syncing ? `Syncing ${count}` : `${count} waiting to sync`;
  } else if (refused > 0) message = `${refused} not synced. Tap to review`;
  else message = "Offline. New expenses are kept on this phone";

  const href = signedOut ? routes.login : routes.app;
  const Icon = online ? RefreshCw : CloudOff;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-10 flex justify-center px-4">
      <Link
        href={href}
        role="status"
        className="pointer-events-auto flex min-h-11 items-center gap-2 rounded-full bg-pill px-4 text-sm font-medium text-white shadow-[0_12px_32px_-10px_rgba(0,0,0,0.55)]"
        style={{ border: "1px solid var(--pill-line)" }}
      >
        <Icon size={16} className={online && syncing ? "animate-spin" : undefined} aria-hidden />
        {message}
      </Link>
    </div>
  );
}
