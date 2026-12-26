"use client";
import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export default function PwaRegister() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const syncMobileViewport = () => {
      const touch = navigator.maxTouchPoints > 0;
      const mobileAgent = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
      const compactScreen = Math.min(window.screen.width, window.screen.height) <= 900;
      const mobileLayout = touch && (mobileAgent || coarsePointer || compactScreen);
      document.documentElement.toggleAttribute("data-mobile-device", mobileLayout);
      const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
      if (viewport && viewport.content !== "width=device-width, initial-scale=1, viewport-fit=cover") {
        viewport.content = "width=device-width, initial-scale=1, viewport-fit=cover";
      }
    };
    syncMobileViewport();
    window.addEventListener("resize", syncMobileViewport);
    window.addEventListener("orientationchange", syncMobileViewport);

    let registration: ServiceWorkerRegistration | undefined;
    const registerWorker = async () => {
      if (!("serviceWorker" in navigator)) return;
      try {
        registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        if (registration.waiting && navigator.serviceWorker.controller) {
          registration.waiting.postMessage({ type: "SKIP_WAITING" });
        }
        registration.update().catch(() => undefined);
      } catch {
        // The site remains fully usable when service workers are unavailable.
      }
    };
    if (document.readyState === "complete") void registerWorker();
    else window.addEventListener("load", registerWorker, { once: true });

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      setHidden(true);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") registration?.update().catch(() => undefined);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("load", () => void registerWorker());
      window.removeEventListener("resize", syncMobileViewport);
      window.removeEventListener("orientationchange", syncMobileViewport);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  async function install() {
    if (!installEvent) return;
    try {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === "accepted") setHidden(true);
    } finally {
      setInstallEvent(null);
    }
  }

  if (!installEvent || hidden) return null;
  return <aside className="pwa-install-prompt" aria-label="Install SOCIALX">
    <div><strong>Take SOCIALX with you</strong><span>Install for a focused, full-screen experience.</span></div>
    <button onClick={() => void install()}><Download size={15}/> Install</button>
    <button className="pwa-dismiss" onClick={() => setHidden(true)} aria-label="Dismiss install prompt"><X size={15}/></button>
  </aside>;
}
