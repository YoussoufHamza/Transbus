"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Bus, LayoutDashboard, MapPin, CalendarDays, Users, Ticket,
  LogOut, ChevronRight, UserCog, Settings, BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/constants";

const NAV = [
  {
    section: "Principal",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { label: "Statistiques", href: "/admin/statistiques", icon: BarChart3 },
    ],
  },
  {
    section: "Gestion",
    items: [
      { label: "Voyages", href: "/admin/voyages", icon: CalendarDays },
      { label: "Trajets", href: "/admin/trajets", icon: MapPin },
      { label: "Bus", href: "/admin/bus", icon: Bus },
      { label: "Réservations", href: "/admin/reservations", icon: Ticket },
    ],
  },
  {
    section: "Utilisateurs",
    items: [
      { label: "Clients", href: "/admin/clients", icon: Users },
      { label: "Chauffeurs", href: "/admin/chauffeurs", icon: UserCog },
    ],
  },
  {
    section: "Système",
    items: [
      { label: "Paramètres", href: "/admin/parametres", icon: Settings },
    ],
  },
];

interface SidebarProps {
  user: { name?: string | null; email?: string | null };
}

export function AdminSidebar({ user }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-gray-200 bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-gray-100 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700">
          <Bus className="h-4 w-4 text-white" />
        </div>
        <div>
          <div className="text-xs font-bold text-gray-900 leading-none">{APP_NAME}</div>
          <div className="text-[10px] text-red-600 font-semibold mt-0.5 uppercase tracking-wide">
            Admin
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4">
        {NAV.map(({ section, items }) => (
          <div key={section} className="mb-5 px-3">
            <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-widest text-gray-400">
              {section}
            </p>
            <ul className="space-y-0.5">
              {items.map(({ label, href, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(href + "/");
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-brand-50 text-brand-700"
                          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      )}
                    >
                      <Icon className={cn("h-4 w-4 shrink-0", active ? "text-brand-600" : "text-gray-400")} />
                      {label}
                      {active && <ChevronRight className="ml-auto h-3.5 w-3.5 text-brand-400" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User info + Logout */}
      <div className="border-t border-gray-100 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-lg p-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-700 text-sm font-bold shrink-0">
            {user.name?.charAt(0)?.toUpperCase() ?? "A"}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors font-medium"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Déconnexion
        </button>
      </div>
    </aside>
  );
}
