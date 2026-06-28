"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import {
  Bus, Menu, X, Phone, User, LogOut, LayoutDashboard, ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { NAV_LINKS, APP_NAME, CONTACT } from "@/lib/constants";
import { cn } from "@/lib/utils";

const ROLE_DASHBOARDS: Record<string, string> = {
  ADMIN: "/admin/dashboard",
  CLIENT: "/client/dashboard",
  AGENT: "/agent/dashboard",
  DRIVER: "/driver/dashboard",
};

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrateur",
  CLIENT: "Client",
  AGENT: "Agent",
  DRIVER: "Chauffeur",
};

function UserMenu() {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  if (!session?.user) {
    return (
      <div className="flex items-center gap-3">
        <Link
          href="/auth/signin"
          className="text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Connexion
        </Link>
        <Button size="sm" asChild>
          <Link href="/voyages">Réserver</Link>
        </Button>
      </div>
    );
  }

  const dashUrl = ROLE_DASHBOARDS[session.user.role] ?? "/";
  const roleLabel = ROLE_LABELS[session.user.role] ?? session.user.role;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        aria-expanded={open}
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-brand-700">
          <User className="h-3.5 w-3.5" />
        </div>
        <span className="hidden sm:block max-w-[120px] truncate">{session.user.name}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-20 mt-2 w-56 rounded-2xl border border-gray-100 bg-white py-2 shadow-xl">
            <div className="border-b border-gray-100 px-4 pb-3 pt-1">
              <p className="text-sm font-semibold text-gray-900 truncate">{session.user.name}</p>
              <p className="text-xs text-gray-500 truncate">{session.user.email}</p>
              <span className="mt-1 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                {roleLabel}
              </span>
            </div>
            <Link
              href={dashUrl}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <LayoutDashboard className="h-4 w-4 text-gray-400" />
              Mon espace
            </Link>
            <button
              onClick={async () => {
                setOpen(false);
                await signOut({ callbackUrl: "/" });
              }}
              className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Déconnexion
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/95 backdrop-blur-sm">
      {/* Top bar */}
      <div className="bg-brand-700 py-1.5 text-center text-xs text-white/90">
        <span className="flex items-center justify-center gap-1.5">
          <Phone className="h-3 w-3" />
          Réservations & infos :{" "}
          <a href={`tel:${CONTACT.phone}`} className="font-semibold hover:text-white">
            {CONTACT.phone}
          </a>
          <span className="mx-2 opacity-50">|</span>
          {CONTACT.hours}
        </span>
      </div>

      {/* Main nav */}
      <nav className="container-app flex h-16 items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 transition-colors group-hover:bg-brand-800">
            <Bus className="h-5 w-5 text-white" />
          </div>
          <div className="hidden sm:block">
            <div className="text-sm font-bold leading-none text-gray-900">{APP_NAME}</div>
            <div className="text-[10px] text-gray-500 leading-none mt-0.5">Transport Voyageurs</div>
          </div>
        </Link>

        {/* Desktop links */}
        <ul className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        {/* Desktop user menu */}
        <div className="hidden lg:block">
          <UserMenu />
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="lg:hidden rounded-lg p-2 text-gray-600 hover:bg-gray-50"
          aria-label="Menu"
        >
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile drawer */}
      <div
        className={cn(
          "lg:hidden border-t border-gray-100 bg-white overflow-hidden transition-all duration-300",
          isOpen ? "max-h-screen" : "max-h-0"
        )}
      >
        <div className="container-app py-4 space-y-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsOpen(false)}
              className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-4 border-t border-gray-100 mt-2">
            {session?.user ? (
              <div className="space-y-1">
                <Link
                  href={ROLE_DASHBOARDS[session.user.role] ?? "/"}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Mon espace ({ROLE_LABELS[session.user.role]})
                </Link>
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Déconnexion
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  href="/auth/signin"
                  onClick={() => setIsOpen(false)}
                  className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 text-center"
                >
                  Connexion
                </Link>
                <Button className="w-full" asChild>
                  <Link href="/voyages" onClick={() => setIsOpen(false)}>
                    Réserver maintenant
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
