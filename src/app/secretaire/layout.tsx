import { requireRole } from "@/lib/auth-helpers";
import { signOut } from "@/auth";
import Link from "next/link";
import {
  LayoutDashboard, Ticket, Package, LogOut, Menu, Clock,
} from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "Secrétariat", template: `%s | Secrétariat` } };

const NAV = [
  { href: "/secretaire/dashboard", icon: LayoutDashboard, label: "Tableau de bord" },
  { href: "/secretaire/reservations/en-attente", icon: Clock, label: "À confirmer", highlight: true },
  { href: "/secretaire/reservations", icon: Ticket, label: "Réservations" },
  { href: "/secretaire/colis", icon: Package, label: "Colis" },
];

export default async function SecretaireLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole("SECRETAIRE");

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col bg-violet-900 lg:flex">
        <div className="flex h-16 items-center gap-2 px-5 border-b border-violet-800">
          <span className="text-sm font-extrabold text-white">{APP_NAME}</span>
          <span className="rounded-full bg-violet-700 px-2 py-0.5 text-[10px] font-bold text-violet-200 uppercase tracking-wide">Secrétariat</span>
        </div>
        <div className="flex-1 overflow-y-auto py-4 px-3">
          <nav className="space-y-1">
            {NAV.map(({ href, icon: Icon, label, highlight }) => (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  highlight
                    ? "bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 hover:text-white"
                    : "text-violet-200 hover:bg-violet-800 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
                {highlight && (
                  <span className="ml-auto flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-extrabold text-amber-900">
                    !
                  </span>
                )}
              </Link>
            ))}
          </nav>
        </div>
        <div className="border-t border-violet-800 p-4">
          <p className="text-xs font-semibold text-white truncate">{session.user.name}</p>
          <p className="text-xs text-violet-400 truncate">{session.user.email}</p>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/auth/signin" });
            }}
          >
            <button
              type="submit"
              className="mt-3 flex items-center gap-2 text-xs text-violet-400 hover:text-white transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Déconnexion
            </button>
          </form>
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile header */}
        <div className="flex h-14 items-center justify-between border-b border-gray-200 bg-white px-4 lg:hidden">
          <span className="font-bold text-gray-900">{APP_NAME} — Secrétariat</span>
          <button className="rounded-lg p-2 hover:bg-gray-100">
            <Menu className="h-5 w-5 text-gray-600" />
          </button>
        </div>
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
