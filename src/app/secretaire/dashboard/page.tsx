import { requireRole } from "@/lib/auth-helpers";
import { getSecretaireDashboard } from "@/actions/secretaire.actions";
import { formatPrice, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { RESERVATION_STATUS_LABELS, COLIS_STATUS_LABELS } from "@/lib/constants";
import Link from "next/link";
import {
  Ticket, Package, Plus, ArrowRight, Clock, MapPin, Users,
} from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tableau de bord | Secrétariat" };

export default async function SecretaireDashboardPage() {
  const session = await requireRole("SECRETAIRE");
  const result = await getSecretaireDashboard();
  if (!result.success) return <p className="text-red-500">{result.error}</p>;

  const { recentReservations, recentColis, todayTrips } = result.data;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Bonjour, {session.user.name?.split(" ")[0]}
        </h1>
        <p className="mt-0.5 text-sm text-gray-500">Espace secrétariat — Réservations & Colis</p>
      </div>

      {/* Quick actions */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/secretaire/reservations/nouvelle"
          className="card flex items-center gap-4 p-5 hover:border-violet-200 transition-all group"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-violet-700 group-hover:bg-violet-100 transition-colors">
            <Plus className="h-6 w-6" />
          </div>
          <div>
            <p className="font-bold text-gray-900">Nouvelle réservation</p>
            <p className="text-sm text-gray-500">Enregistrer un passager</p>
          </div>
          <ArrowRight className="ml-auto h-5 w-5 text-gray-300 group-hover:text-violet-600 transition-colors" />
        </Link>
        <Link
          href="/secretaire/colis/nouveau"
          className="card flex items-center gap-4 p-5 hover:border-amber-200 transition-all group"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700 group-hover:bg-amber-100 transition-colors">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <p className="font-bold text-gray-900">Enregistrer un colis</p>
            <p className="text-sm text-gray-500">Créer un bon de transport</p>
          </div>
          <ArrowRight className="ml-auto h-5 w-5 text-gray-300 group-hover:text-amber-600 transition-colors" />
        </Link>
      </div>

      {/* Voyages disponibles */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <Clock className="h-4 w-4 text-violet-600" />
            Prochains voyages disponibles
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-bold text-gray-600">
              {todayTrips.length}
            </span>
          </h2>
        </div>
        {todayTrips.length === 0 ? (
          <p className="p-6 text-center text-sm text-gray-400">Aucun voyage disponible.</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {todayTrips.map((trip) => {
              const remaining = trip.bus.capacity - trip._count.reservations;
              return (
                <div key={trip.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">
                      {trip.route.origin} → {trip.route.destination}
                    </p>
                    <p className="text-xs text-gray-500 flex items-center gap-2 mt-0.5">
                      <Clock className="h-3 w-3" />
                      {formatDate(trip.departureTime)}
                      <Users className="h-3 w-3 ml-1" />
                      {remaining} place(s) restante(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-violet-700 text-sm">{formatPrice(trip.price)}</span>
                    <Link
                      href={`/secretaire/reservations/nouvelle?tripId=${trip.id}`}
                      className="rounded-full bg-violet-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-800 transition-colors"
                    >
                      Réserver
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Dernières réservations */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <Ticket className="h-4 w-4 text-violet-600" />
              Mes réservations
            </h2>
            <Link href="/secretaire/reservations" className="text-xs font-semibold text-violet-600 hover:text-violet-800">
              Voir tout →
            </Link>
          </div>
          {recentReservations.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-400">Aucune réservation créée.</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentReservations.slice(0, 6).map((r) => {
                const s = RESERVATION_STATUS_LABELS[r.status];
                return (
                  <div key={r.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{r.passengerName}</p>
                      <p className="text-xs text-gray-500 truncate">
                        {r.trip.route.origin} → {r.trip.route.destination}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <Badge color={s?.color as never ?? "gray"}>{s?.label ?? r.status}</Badge>
                      <p className="mt-1 text-xs text-gray-400">{formatPrice(r.totalPrice)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Derniers colis */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <Package className="h-4 w-4 text-amber-600" />
              Mes colis
            </h2>
            <Link href="/secretaire/colis" className="text-xs font-semibold text-amber-600 hover:text-amber-800">
              Voir tout →
            </Link>
          </div>
          {recentColis.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-400">Aucun colis enregistré.</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentColis.slice(0, 6).map((c) => {
                const s = COLIS_STATUS_LABELS[c.status];
                return (
                  <div key={c.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {c.expediteurNom} → {c.destinataireNom}
                      </p>
                      <p className="text-xs text-gray-500 font-mono">{c.codeTracking}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <Badge color={s?.color as never ?? "gray"}>{s?.label ?? c.status}</Badge>
                      <p className="mt-1 text-xs text-gray-400">{formatPrice(c.prix)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
