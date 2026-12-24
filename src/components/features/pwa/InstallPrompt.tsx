"use client";

import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "campusfix-install-dismissed";

/**
 * Subtle, dismissible install prompt for supporting mobile/desktop browsers.
 * Never interrupts reporting flows and hides once installed or dismissed.
 */
export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      const alreadyDismissed =
        window.sessionStorage.getItem(DISMISS_KEY) === "1";
      const isStandalone = window.matchMedia(
        "(display-mode: standalone)"
      ).matches;
      if (alreadyDismissed || isStandalone) {
        return;
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDismissed(false);
    } catch {
      return;
    }

    function handleBeforeInstall(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    }

    function handleInstalled() {
      setDeferredPrompt(null);
      setDismissed(true);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  if (dismissed || !deferredPrompt) {
    return null;
  }

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    try {
      await deferredPrompt.userChoice;
    } finally {
      setDeferredPrompt(null);
      setDismissed(true);
    }
  }

  function handleDismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage errors.
    }
  }

  return (
    <div
      role="region"
      aria-label="Install CampusFix app"
      className="fixed inset-x-4 bottom-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom)+0.75rem)] z-20 mx-auto flex max-w-md items-center justify-between gap-3 rounded-[var(--radius-lg)] bg-[var(--surface)] p-3 shadow-[var(--shadow-md)] ring-1 ring-[var(--border)] md:bottom-6 md:end-6 md:start-auto md:mx-0"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="text-[var(--text-sm)] font-bold text-[var(--text)]">
          Install CampusFix
        </p>
        <p className="text-[var(--text-xs)] text-[var(--text-muted)]">
          Faster loading on weak campus Wi-Fi.
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button size="sm" onClick={() => void handleInstall()}>
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Install</span>
        </Button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-[var(--radius-md)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
