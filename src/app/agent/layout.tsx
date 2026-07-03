import { requireRole } from "@/lib/auth-helpers";
import { signOut } from "@/auth";
import Link from "next/link";
import { Bus, LayoutDashboard, Search, ScanLine, UserPlus, LogOut } from "lucide-react";
import { APP_NAME } from "@/lib/constants";

const AGENT_NAV = [
  { label: "Tableau de bord", href: "/agent/dashboard", icon: LayoutDashboard },
  { label: "Nouveau voyage", href: "/agent/voyages", icon: Search },
  { label: "Vérifier ticket", href: "/agent/verifier", icon: ScanLine },
  { label: "Créer client", href: "/agent/clients/nouveau", icon: UserPlus },
];

export default async function AgentLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole("AGENT");

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
        <div className="container-app flex h-14 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-600">
              <Bus className="h-4 w-4 text-white" />
            </div>
            <span className="hidden text-sm font-bold text-gray-900 sm:block">
              {APP_NAME}{" "}
              <span className="text-amber-600">· Agent</span>
            </span>
          </Link>

          <nav className="flex items-center gap-0.5">
            {AGENT_NAV.map(({ label, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-gray-600 hover:bg-amber-50 hover:text-amber-700 transition-colors"
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:block">{label}</span>
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden max-w-[120px] truncate text-xs font-medium text-gray-500 sm:block">
              {session.user.name}
            </span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/auth/signin" });
              }}
            >
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="container-app py-8">{children}</main>
    </div>
  );
}
