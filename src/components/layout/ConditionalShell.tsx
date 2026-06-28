"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

// Ces préfixes reçoivent leur propre chrome (sidebar admin, etc.)
const HIDE_SHELL = ["/admin", "/client", "/agent", "/driver", "/auth", "/secretaire", "/controleur"];

export function ConditionalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showShell = !HIDE_SHELL.some((p) => pathname.startsWith(p));

  if (!showShell) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
