import { requireRole } from "@/lib/auth-helpers";
import Link from "next/link";
import { LayoutDashboard, ScanQrCode, Package, LogOut } from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import { signOut } from "@/auth";

const NAV = [
  { href: "/controleur/dashboard", icon: LayoutDashboard, label: "Tableau de bord" },
  { href: "/controleur/scanner", icon: ScanQrCode, label: "Scanner QR" },
];

export default async function ControleurLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole("CONTROLEUR");

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-60 flex-col bg-emerald-900 text-white shrink-0">
        <div className="flex items-center gap-2 px-5 h-16 border-b border-emerald-800">
          <span className="font-extrabold text-lg tracking-tight">{APP_NAME}</span>
        </div>
        <div className="px-3 py-2">
          <p className="px-3 py-2 text-xs font-bold uppercase tracking-widest text-emerald-400">
            Contrôleur
          </p>
          <nav className="mt-1 space-y-0.5">
            {NAV.map(({ href, icon: Icon, label }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-emerald-100 hover:bg-emerald-800 hover:text-white transition-colors"
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-auto border-t border-emerald-800 p-4">
          <div className="mb-2">
            <p className="text-sm font-semibold text-white truncate">{session.user.name}</p>
            <p className="text-xs text-emerald-400 truncate">{session.user.email}</p>
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/auth/signin" });
            }}
          >
            <button
              type="submit"
              className="flex items-center gap-2 text-xs text-emerald-300 hover:text-white transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Déconnexion
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="lg:hidden flex items-center gap-3 px-4 h-14 bg-emerald-900 text-white">
          <span className="font-extrabold text-base">{APP_NAME}</span>
          <span className="text-xs text-emerald-400">Contrôleur</span>
          <nav className="ml-auto flex gap-2">
            {NAV.map(({ href, icon: Icon }) => (
              <Link key={href} href={href} className="p-2 rounded-lg hover:bg-emerald-800 transition-colors">
                <Icon className="h-5 w-5" />
              </Link>
            ))}
          </nav>
        </header>
        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
