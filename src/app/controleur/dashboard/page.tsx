import { requireRole } from "@/lib/auth-helpers";
import { getTodayValidations } from "@/actions/controleur.actions";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { ScanQrCode, Ticket, Package, ArrowRight, CheckCircle } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tableau de bord | Contrôleur" };

export default async function ControleurDashboardPage() {
  const session = await requireRole("CONTROLEUR");
  const result = await getTodayValidations();
  if (!result.success) return <p className="text-red-500">{result.error}</p>;

  const { tickets, colis } = result.data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Bonjour, {session.user.name?.split(" ")[0]}
        </h1>
        <p className="mt-0.5 text-sm text-gray-500">Espace contrôle — Validation des billets et colis</p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <p className="text-sm font-semibold text-gray-500">Billets validés aujourd'hui</p>
          <p className="text-4xl font-extrabold text-emerald-700 mt-1">{tickets.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-semibold text-gray-500">Colis scannés aujourd'hui</p>
          <p className="text-4xl font-extrabold text-amber-700 mt-1">{colis.length}</p>
        </div>
      </div>

      {/* Scanner CTA */}
      <Link
        href="/controleur/scanner"
        className="flex items-center gap-4 rounded-2xl bg-emerald-700 p-6 text-white hover:bg-emerald-800 transition-colors group"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-600 group-hover:bg-emerald-700 transition-colors shrink-0">
          <ScanQrCode className="h-7 w-7" />
        </div>
        <div className="flex-1">
          <p className="text-lg font-extrabold">Scanner un QR code</p>
          <p className="text-sm text-emerald-200">Valider un billet passager ou suivre un colis</p>
        </div>
        <ArrowRight className="h-6 w-6 text-emerald-300 shrink-0" />
      </Link>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Derniers billets */}
        <div className="card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
            <Ticket className="h-4 w-4 text-emerald-600" />
            <h2 className="font-bold text-gray-900">Billets validés aujourd'hui</h2>
          </div>
          {tickets.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-400">Aucun billet validé aujourd'hui.</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {tickets.map((t, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3">
                  <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{t.reservation.passengerName}</p>
                    <p className="text-xs text-gray-500 truncate">
                      {t.reservation.trip.route.origin} → {t.reservation.trip.route.destination}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs text-gray-500">{t.ticketNumber}</p>
                    {t.validatedAt && (
                      <p className="text-xs text-gray-400">
                        {new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(t.validatedAt))}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Derniers colis */}
        <div className="card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
            <Package className="h-4 w-4 text-amber-600" />
            <h2 className="font-bold text-gray-900">Colis scannés aujourd'hui</h2>
          </div>
          {colis.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-400">Aucun colis scanné aujourd'hui.</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {colis.map((c, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3">
                  <Package className="h-4 w-4 text-amber-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{c.expediteurNom} → {c.destinataireNom}</p>
                    <p className="text-xs text-gray-500 truncate">
                      {c.trip.route.origin} → {c.trip.route.destination}
                    </p>
                  </div>
                  <p className="font-mono text-xs text-gray-500 shrink-0">{c.codeTracking}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
