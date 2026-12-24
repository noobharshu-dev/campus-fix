"use client";

import { SerwistProvider } from "@serwist/turbopack/react";
import type { ReactNode } from "react";

/**
 * Registers the Serwist service worker in production so the app shell loads fast
 * on weak campus Wi-Fi and supports offline fallback.
 */
export function SerwistClientProvider({ children }: { children: ReactNode }) {
  return (
    <SerwistProvider
      swUrl="/serwist/sw.js"
      options={{ scope: "/" }}
      disable={process.env.NODE_ENV === "development"}
      cacheOnNavigation={true}
      reloadOnOnline={false}
    >
      {children}
    </SerwistProvider>
  );
}
