import type { Metadata, Viewport } from "next";
import {
  Atkinson_Hyperlegible_Next,
  Bricolage_Grotesque,
  JetBrains_Mono,
} from "next/font/google";
import { InstallPrompt } from "@/components/features/pwa/InstallPrompt";
import { AppShell } from "@/components/layout/AppShell";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { SerwistClientProvider } from "@/components/providers/SerwistClientProvider";
import { getCurrentUserSummary } from "@/lib/api/session";
import { getSiteUrl } from "@/lib/config/env";
import { SITE_CONFIG } from "@/lib/config/site";
import "./globals.css";

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-bricolage",
  display: "swap",
});

const atkinsonHyperlegibleNext = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-atkinson",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "CampusFix — Campus Issue Tracker",
  description:
    "Report broken fans, lights, and taps on campus in seconds. Track progress on a public board and verify fixes with proof.",
  applicationName: SITE_CONFIG.name,
  openGraph: {
    type: "website",
    siteName: SITE_CONFIG.name,
    title: "CampusFix — Campus Issue Tracker",
    description:
      "Report broken fans, lights, and taps on campus in seconds. Track progress on a public board and verify fixes with proof.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CampusFix — Campus Issue Tracker",
    description:
      "Report broken fans, lights, and taps on campus in seconds. Track progress on a public board and verify fixes with proof.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: SITE_CONFIG.name,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0d5e6d" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1417" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUserSummary();

  return (
    <html
      lang="en"
      className={`${bricolageGrotesque.variable} ${atkinsonHyperlegibleNext.variable} ${jetBrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body>
        <SerwistClientProvider>
          <QueryProvider>
            <AppShell user={user}>{children}</AppShell>
            <InstallPrompt />
          </QueryProvider>
        </SerwistClientProvider>
      </body>
    </html>
  );
}
