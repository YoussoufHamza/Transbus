import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { formatDate, formatPrice } from "@/lib/utils";
import { Ticket, CalendarDays, MapPin, Search, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { RESERVATION_STATUS_LABELS } from "@/lib/constants";

export const metadata: Metadata = { title: "Mon espace client" };

export default async function ClientDashboardPage() {
  const session = await requireRole("CLIENT");

  const reservations = await db.reservation.findMany({
    where: { userId: session.user.id },
    take: 5,
    orderBy: { createdAt: "desc" },
    include: {
      trip: { include: { route: true } },
      seat: { select: { seatNumber: true } },
      ticket: { select: { ticketNumber: true, status: true } },
    },
  });

  const upcomingCount = reservations.filter(
    (r) => r.status === "CONFIRMED" && new Date(r.trip.departureTime) > new Date()
  ).length;

  const profile = await db.clientProfile.findUnique({
    where: { userId: session.user.id },
    select: { loyaltyPoints: true, totalTrips: true },
  });

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div className="rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 p-6 text-white">
        <h1 className="text-xl font-extrabold">
          Bonjour, {session.user.name?.split(" ")[0]} 👋
        </h1>
        <p className="mt-1 text-sm text-white/70">
          Bienvenue dans votre espace client.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Voyages effectués", value: profile?.totalTrips ?? 0 },
            { label: "Réservations actives", value: upcomingCount },
            { label: "Points de fidélité", value: profile?.loyaltyPoints ?? 0 },
            { label: "Réservations totales", value: reservations.length },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-xl bg-white/10 p-3 text-center">
              <div className="text-xl font-bold">{value}</div>
              <div className="text-[10px] text-white/60 mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA recherche */}
      <div className="card p-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50">
            <Search className="h-5 w-5 text-brand-600" />
          </div>
          <div>
            <p className="font-semibold text-gray-900">Réserver un voyage</p>
            <p className="text-xs text-gray-500">Trouvez votre prochain trajet</p>
          </div>
        </div>
        <Link
          href="/voyages"
          className="flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 transition-colors"
        >
          Rechercher
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Dernières réservations */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="font-bold text-gray-900">Mes dernières réservations</h2>
          <Link href="/client/reservations" className="text-xs font-semibold text-brand-700">
            Voir tout
          </Link>
        </div>
        {reservations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Ticket className="mb-3 h-10 w-10 text-gray-200" />
            <p className="font-medium text-gray-500">Aucune réservation</p>
            <p className="mt-1 text-sm text-gray-400">
              Commencez par rechercher un voyage !
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {reservations.map((r) => {
              const statusInfo = RESERVATION_STATUS_LABELS[r.status];
              return (
                <div key={r.id} className="px-6 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-50 shrink-0">
                        <MapPin className="h-4 w-4 text-gray-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {r.trip.route.origin} → {r.trip.route.destination}
                        </p>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                          <CalendarDays className="h-3 w-3 shrink-0" />
                          {formatDate(r.trip.departureTime)}
                          <span>· Siège {r.seat.seatNumber}</span>
                        </div>
                        {r.ticket && (
                          <p className="mt-0.5 text-[10px] font-mono text-gray-400">
                            #{r.ticket.ticketNumber}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-gray-900">{formatPrice(r.totalPrice)}</p>
                      <Badge
                        color={statusInfo?.color as "green" | "yellow" | "red" | "gray" ?? "gray"}
                        className="mt-1"
                      >
                        {statusInfo?.label ?? r.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
