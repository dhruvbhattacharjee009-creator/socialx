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
    // Keep narrow Android phones in the mobile layout if the browser reports a desktop viewport.
    const syncMobileViewport = () => {
      const isNarrowTouchDevice = window.screen.width <= 650 && navigator.maxTouchPoints > 0;
      document.documentElement.toggleAttribute("data-mobile-device", isNarrowTouchDevice);
      const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
      if (viewport) viewport.content = "width=device-width, initial-scale=1, viewport-fit=cover";
    };
    syncMobileViewport();
    window.addEventListener("resize", syncMobileViewport);
    window.addEventListener("orientationchange", syncMobileViewport);
    const registerWorker = () => {
      if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    };
    if (document.readyState === "complete") registerWorker();
    else window.addEventListener("load", registerWorker, { once: true });
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      setHidden(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("load", registerWorker);
      window.removeEventListener("resize", syncMobileViewport);
      window.removeEventListener("orientationchange", syncMobileViewport); 
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") setHidden(true);
    setInstallEvent(null);
  }

  if (!installEvent || hidden) return null;
  return <aside className="pwa-install-prompt" aria-label="Install SOCIALX">
    <div><strong>Take SOCIALX with you</strong><span>Install the app for a focused, full-screen experience.</span></div>
    <button onClick={install}><Download size={15}/> Install</button>
    <button className="pwa-dismiss" onClick={() => setHidden(true)} aria-label="Dismiss install prompt"><X size={15}/></button>
  </aside>;
}
