import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { formatDate, formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { RESERVATION_STATUS_LABELS, TRIP_STATUS_LABELS } from "@/lib/constants";
import {
  Search, ScanLine, TicketCheck, TrendingUp, Clock, MapPin, Users, Plus,
} from "lucide-react";

export const metadata: Metadata = { title: "Tableau de bord Agent" };

export default async function AgentDashboardPage() {
  const session = await requireRole("AGENT");
  const agentId = session.user.id as string;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  // Réservations effectuées par l'agent aujourd'hui
  const [todayReservations, totalStats, todayTrips] = await Promise.all([
    db.reservation.findMany({
      where: {
        agentId,
        createdAt: { gte: todayStart, lte: todayEnd },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true, status: true, passengerName: true, totalPrice: true, createdAt: true,
        seat: { select: { seatNumber: true } },
        ticket: { select: { ticketNumber: true } },
        trip: {
          select: {
            departureTime: true,
            route: { select: { origin: true, destination: true } },
          },
        },
      },
    }),
    db.reservation.aggregate({
      where: { agentId, status: "CONFIRMED" },
      _count: true,
      _sum: { totalPrice: true },
    }),
    db.trip.findMany({
      where: {
        departureTime: { gte: todayStart, lte: todayEnd },
        status: { in: ["SCHEDULED", "BOARDING", "ONGOING"] },
      },
      take: 5,
      orderBy: { departureTime: "asc" },
      select: {
        id: true, status: true, departureTime: true,
        route: { select: { origin: true, destination: true } },
        bus: { select: { capacity: true } },
        _count: { select: { reservations: { where: { status: { in: ["CONFIRMED", "USED"] } } } } },
      },
    }),
  ]);

  const todayRevenue = todayReservations.reduce((acc, r) => acc + r.totalPrice, 0);
  const todayCount = todayReservations.length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            Bonjour, {session.user.name?.split(" ")[0]}
          </h1>
          <p className="mt-0.5 text-sm text-gray-500">Espace agent — {formatDate(new Date(), { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <Link
          href="/agent/voyages"
          className="flex items-center gap-2 rounded-full bg-amber-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nouvelle réservation
        </Link>
      </div>

      {/* Statistiques du jour */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          icon={TicketCheck}
          label="Réservations aujourd'hui"
          value={todayCount.toString()}
          color="amber"
        />
        <StatCard
          icon={TrendingUp}
          label="Recette du jour"
          value={formatPrice(todayRevenue)}
          color="green"
        />
        <StatCard
          icon={TicketCheck}
          label="Total confirmées"
          value={totalStats._count.toString()}
          color="blue"
        />
        <StatCard
          icon={TrendingUp}
          label="Chiffre total"
          value={formatPrice(totalStats._sum.totalPrice ?? 0)}
          color="purple"
        />
      </div>

      {/* Actions rapides */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/agent/voyages"
          className="flex items-center gap-4 rounded-xl border border-amber-100 bg-amber-50 px-5 py-4 hover:border-amber-200 hover:bg-amber-100 transition-colors"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100">
            <Search className="h-5 w-5 text-amber-700" />
          </div>
          <div>
            <p className="font-bold text-gray-900">Rechercher un voyage</p>
            <p className="text-xs text-gray-500">Trouver et réserver une place pour un client</p>
          </div>
        </Link>
        <Link
          href="/agent/verifier"
          className="flex items-center gap-4 rounded-xl border border-blue-100 bg-blue-50 px-5 py-4 hover:border-blue-200 hover:bg-blue-100 transition-colors"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100">
            <ScanLine className="h-5 w-5 text-blue-700" />
          </div>
          <div>
            <p className="font-bold text-gray-900">Vérifier un ticket</p>
            <p className="text-xs text-gray-500">Contrôler un ticket par numéro ou QR code</p>
          </div>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Voyages du jour */}
        <section>
          <h2 className="mb-3 text-base font-bold text-gray-900">Voyages du jour</h2>
          {todayTrips.length === 0 ? (
            <div className="card flex items-center justify-center py-10 text-center">
              <div>
                <Clock className="mx-auto mb-2 h-8 w-8 text-gray-200" />
                <p className="text-sm text-gray-400">Aucun voyage programmé aujourd'hui.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {todayTrips.map((trip) => {
                const s = TRIP_STATUS_LABELS[trip.status];
                const occupancy = Math.round(
                  (trip._count.reservations / trip.bus.capacity) * 100
                );
                return (
                  <Link
                    key={trip.id}
                    href={`/agent/voyages/${trip.id}`}
                    className="card flex items-center gap-4 p-4 hover:border-amber-200 hover:shadow-sm transition-all"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="flex items-center gap-1.5 font-bold text-gray-900 text-sm">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                        {trip.route.origin} → {trip.route.destination}
                      </p>
                      <p className="mt-0.5 flex items-center gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(trip.departureTime, { timeStyle: "short" })}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {trip._count.reservations}/{trip.bus.capacity}
                          <span className={`ml-1 text-[10px] font-bold ${occupancy >= 90 ? "text-red-500" : occupancy >= 70 ? "text-orange-500" : "text-green-600"}`}>
                            ({occupancy}%)
                          </span>
                        </span>
                      </p>
                    </div>
                    <Badge color={s?.color as never ?? "gray"}>{s?.label ?? trip.status}</Badge>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Réservations d'aujourd'hui */}
        <section>
          <h2 className="mb-3 text-base font-bold text-gray-900">
            Mes réservations du jour
            {todayCount > 0 && (
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">
                {todayCount}
              </span>
            )}
          </h2>

          {todayReservations.length === 0 ? (
            <div className="card flex flex-col items-center justify-center py-10 text-center">
              <TicketCheck className="mb-2 h-8 w-8 text-gray-200" />
              <p className="text-sm text-gray-400">Aucune réservation effectuée aujourd'hui.</p>
              <Link href="/agent/voyages" className="mt-3 text-xs font-semibold text-amber-600 hover:underline">
                Créer une réservation →
              </Link>
            </div>
          ) : (
            <div className="card overflow-hidden divide-y divide-gray-50">
              {todayReservations.slice(0, 10).map((r) => {
                const s = RESERVATION_STATUS_LABELS[r.status];
                return (
                  <div key={r.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{r.passengerName}</p>
                      <p className="text-xs text-gray-500 truncate">
                        {r.trip.route.origin} → {r.trip.route.destination}
                        {" · "}
                        Place {r.seat.seatNumber}
                        {" · "}
                        {formatDate(r.trip.departureTime, { timeStyle: "short" })}
                      </p>
                      {r.ticket && (
                        <p className="font-mono text-[10px] text-gray-400">{r.ticket.ticketNumber}</p>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-gray-900">{formatPrice(r.totalPrice)}</p>
                      <Badge color={s?.color as never ?? "gray"}>{s?.label ?? r.status}</Badge>
                    </div>
                  </div>
                );
              })}
              {todayCount > 10 && (
                <div className="px-4 py-3 text-center text-xs text-gray-400">
                  + {todayCount - 10} autres réservations aujourd'hui
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

// ─── Sub-component ────────────────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  color: "amber" | "green" | "blue" | "purple";
}) {
  const colors = {
    amber: "bg-amber-50 text-amber-700",
    green: "bg-green-50 text-green-700",
    blue: "bg-blue-50 text-blue-700",
    purple: "bg-purple-50 text-purple-700",
  };
  return (
    <div className="card p-4">
      <div className={`mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg ${colors[color]}`}>
        <Icon className="h-4 w-4" />
      </div>
      <p className="text-xl font-extrabold text-gray-900 tabular-nums">{value}</p>
      <p className="mt-0.5 text-xs text-gray-500">{label}</p>
    </div>
  );
}
