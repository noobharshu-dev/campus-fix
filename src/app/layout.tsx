import type { Metadata, Viewport } from "next";
import {
  Atkinson_Hyperlegible_Next,
  Bricolage_Grotesque,
  JetBrains_Mono,
} from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { getCurrentUserSummary } from "@/lib/api/session";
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
  title: "CampusFix — Campus Issue Tracker",
  description:
    "Report broken fans, lights, and taps on campus in seconds. Track progress on a public board and verify fixes with proof.",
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
        <QueryProvider>
          <AppShell user={user}>{children}</AppShell>
        </QueryProvider>
      </body>
    </html>
  );
}
