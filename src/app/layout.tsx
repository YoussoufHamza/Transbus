import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ConditionalShell } from "@/components/layout/ConditionalShell";
import { SessionProvider } from "@/components/providers/SessionProvider";
import { ToastProvider } from "@/lib/toast";
import { auth } from "@/auth";
import { APP_NAME, APP_DESCRIPTION } from "@/lib/constants";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: APP_DESCRIPTION,
  keywords: ["bus", "ticket", "réservation", "Algérie", "transport", "voyage"],
  authors: [{ name: APP_NAME }],
  openGraph: {
    type: "website",
    locale: "fr_DZ",
    siteName: APP_NAME,
    title: APP_NAME,
    description: APP_DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#1d4ed8",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <html lang="fr" className={inter.variable}>
      <body>
        <SessionProvider session={session}>
          <ToastProvider>
            <ConditionalShell>{children}</ConditionalShell>
          </ToastProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
