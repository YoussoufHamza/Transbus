import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { formatPrice, formatDate, formatDuration } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { RESERVATION_STATUS_LABELS, TRIP_STATUS_LABELS } from "@/lib/constants";
import {
  TrendingUp, Ticket, Bus, Users, MapPin, CalendarDays,
  BarChart3, ChevronRight, UserCog,
} from "lucide-react";

export const metadata: Metadata = { title: "Dashboard — Admin" };

// ─── Data fetching ────────────────────────────────────────────────────────────

async function getKpiStats() {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    tripStatusGroups,
    ticketCount,
    totalRevenue,
    recentRevAllReservations,
    tripsForFillRate,
    systemCounts,
  ] = await Promise.all([
    db.trip.groupBy({ by: ["status"], _count: { _all: true } }),
    db.ticket.count({ where: { status: { in: ["ISSUED", "VALIDATED"] } } }),
    db.reservation.aggregate({
      where: { status: { in: ["CONFIRMED", "USED"] } },
      _sum: { totalPrice: true },
    }),
    db.reservation.findMany({
      where: { createdAt: { gte: sevenDaysAgo } },
      select: { createdAt: true, totalPrice: true, status: true },
    }),
    db.trip.findMany({
      where: { status: { in: ["COMPLETED", "ONGOING"] } },
      orderBy: { departureTime: "desc" },
      take: 200,
      select: {
        bus: { select: { capacity: true } },
        _count: {
          select: {
            reservations: { where: { status: { in: ["CONFIRMED", "USED"] } } },
          },
        },
      },
    }),
    Promise.all([
      db.user.count({ where: { role: "CLIENT", isActive: true } }),
      db.bus.count({ where: { status: "AVAILABLE" } }),
      db.driverProfile.count({ where: { isAvailable: true } }),
      db.route.count({ where: { isActive: true } }),
      db.bus.count(),
      db.user.count({ where: { role: "DRIVER" } }),
    ]),
  ]);

  const tripsByStatus = Object.fromEntries(
    tripStatusGroups.map((g) => [g.status, g._count._all])
  ) as Record<string, number>;

  const totalTrips = Object.values(tripsByStatus).reduce((a, b) => a + b, 0);

  const avgFillRate =
    tripsForFillRate.length === 0
      ? 0
      : Math.round(
          (tripsForFillRate.reduce(
            (acc, t) => acc + t._count.reservations / Math.max(t.bus.capacity, 1),
            0
          ) /
            tripsForFillRate.length) *
            100
        );

  // Daily data for last 7 days
  const DAY_FR = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
  const dailyData = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const dateStr = date.toDateString();
    const dayItems = recentRevAllReservations.filter(
      (r) => new Date(r.createdAt).toDateString() === dateStr
    );
    const revenue = dayItems
      .filter((r) => ["CONFIRMED", "USED"].includes(r.status))
      .reduce((s, r) => s + r.totalPrice, 0);
    return {
      label: DAY_FR[date.getDay()],
      dayNum: date.getDate(),
      revenue,
      count: dayItems.length,
      confirmed: dayItems.filter((r) => r.status === "CONFIRMED").length,
    };
  });

  return {
    trips: {
      total: totalTrips,
      scheduled: tripsByStatus["SCHEDULED"] ?? 0,
      boarding: tripsByStatus["BOARDING"] ?? 0,
      ongoing: tripsByStatus["ONGOING"] ?? 0,
      completed: tripsByStatus["COMPLETED"] ?? 0,
      cancelled: tripsByStatus["CANCELLED"] ?? 0,
    },
    ticketCount,
    totalRevenue: totalRevenue._sum.totalPrice ?? 0,
    avgFillRate,
    dailyData,
    system: {
      clients: systemCounts[0],
      availableBuses: systemCounts[1],
      availableDrivers: systemCounts[2],
      activeRoutes: systemCounts[3],
      totalBuses: systemCounts[4],
      totalDrivers: systemCounts[5],
    },
  };
}

async function getRecentReservations() {
  return db.reservation.findMany({
    take: 10,
    orderBy: { createdAt: "desc" },
    select: {
      id: true, status: true, passengerName: true, totalPrice: true, createdAt: true,
      seat: { select: { seatNumber: true, seatClass: true } },
      trip: {
        select: {
          departureTime: true,
          route: { select: { origin: true, destination: true } },
        },
      },
    },
  });
}

async function getUpcomingDepartures() {
  const now = new Date();
  return db.trip.findMany({
    where: {
      departureTime: { gte: now },
      status: { in: ["SCHEDULED", "BOARDING"] },
    },
    orderBy: { departureTime: "asc" },
    take: 8,
    select: {
      id: true, departureTime: true, arrivalTime: true, status: true, price: true,
      route: { select: { origin: true, destination: true, duration: true } },
      bus: { select: { capacity: true, model: true, brand: true, plateNumber: true } },
      _count: {
        select: {
          reservations: { where: { status: { in: ["CONFIRMED", "USED"] } } },
        },
      },
    },
  });
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function AdminDashboardPage() {
  await requireRole("ADMIN");

  const [kpi, recentRes, upcomingDeps] = await Promise.all([
    getKpiStats(),
    getRecentReservations(),
    getUpcomingDepartures(),
  ]);

  const totalActive = kpi.trips.scheduled + kpi.trips.boarding + kpi.trips.ongoing;

  return (
    <div className="space-y-8">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
            Tableau de bord
          </h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {new Intl.DateTimeFormat("fr-FR", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(new Date())}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Voyages", href: "/admin/voyages" },
            { label: "Bus", href: "/admin/bus" },
            { label: "Trajets", href: "/admin/trajets" },
            { label: "Chauffeurs", href: "/admin/chauffeurs" },
          ].map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 hover:border-brand-200 hover:text-brand-700 transition-colors"
            >
              {label}
              <ChevronRight className="h-3 w-3" />
            </Link>
          ))}
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={CalendarDays}
          label="Total voyages"
          value={kpi.trips.total.toString()}
          sub={`${totalActive} actif${totalActive > 1 ? "s" : ""} en ce moment`}
          color="blue"
          href="/admin/voyages"
        />
        <KpiCard
          icon={Ticket}
          label="Tickets vendus"
          value={kpi.ticketCount.toLocaleString("fr-FR")}
          sub="Émis et validés"
          color="violet"
        />
        <KpiCard
          icon={TrendingUp}
          label="Chiffre d'affaires"
          value={formatPrice(kpi.totalRevenue)}
          sub="Réservations confirmées"
          color="green"
        />
        <KpiCard
          icon={BarChart3}
          label="Taux de remplissage"
          value={`${kpi.avgFillRate}%`}
          sub="Moy. voyages terminés"
          color={kpi.avgFillRate >= 70 ? "green" : kpi.avgFillRate >= 40 ? "amber" : "red"}
        />
      </div>

      {/* ── Trip Status Breakdown ── */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {(
          [
            { label: "Programmés", value: kpi.trips.scheduled, color: "bg-blue-500", textColor: "text-blue-700", bg: "bg-blue-50" },
            { label: "Embarquement", value: kpi.trips.boarding, color: "bg-yellow-400", textColor: "text-yellow-700", bg: "bg-yellow-50" },
            { label: "En cours", value: kpi.trips.ongoing, color: "bg-green-500", textColor: "text-green-700", bg: "bg-green-50" },
            { label: "Terminés", value: kpi.trips.completed, color: "bg-gray-400", textColor: "text-gray-700", bg: "bg-gray-50" },
            { label: "Annulés", value: kpi.trips.cancelled, color: "bg-red-400", textColor: "text-red-700", bg: "bg-red-50" },
          ] as const
        ).map(({ label, value, color, textColor, bg }) => (
          <div key={label} className={`card p-4 ${bg}`}>
            <div className={`mb-1.5 h-1.5 w-8 rounded-full ${color}`} />
            <p className="text-2xl font-extrabold text-gray-900">{value}</p>
            <p className={`text-xs font-semibold ${textColor}`}>{label}</p>
          </div>
        ))}
      </div>

      {/* ── Charts Row ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Revenue chart */}
        <div className="card p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                7 derniers jours
              </p>
              <h3 className="font-bold text-gray-900">Recettes</h3>
            </div>
            <p className="text-lg font-extrabold text-gray-900">
              {formatPrice(kpi.dailyData.reduce((s, d) => s + d.revenue, 0))}
            </p>
          </div>
          <BarChart
            data={kpi.dailyData.map((d) => ({
              label: d.label,
              value: d.revenue,
              sublabel: formatPrice(d.revenue),
            }))}
            color="bg-brand-500"
            formatValue={(v) => (v === 0 ? "" : `${Math.round(v / 1000)}k`)}
          />
        </div>

        {/* Reservations chart */}
        <div className="card p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                7 derniers jours
              </p>
              <h3 className="font-bold text-gray-900">Réservations</h3>
            </div>
            <p className="text-lg font-extrabold text-gray-900">
              {kpi.dailyData.reduce((s, d) => s + d.count, 0)} total
            </p>
          </div>
          <BarChart
            data={kpi.dailyData.map((d) => ({
              label: d.label,
              value: d.count,
            }))}
            color="bg-accent-500"
            formatValue={(v) => (v === 0 ? "" : v.toString())}
          />
        </div>
      </div>

      {/* ── Trip Status Distribution ── */}
      <div className="card p-6">
        <h3 className="mb-4 font-bold text-gray-900">Distribution des statuts voyages</h3>
        <TripStatusDistribution trips={kpi.trips} />
      </div>

      {/* ── Tables Row ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent reservations */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <h3 className="font-bold text-gray-900">Réservations récentes</h3>
            <span className="text-xs text-gray-400">{recentRes.length} entrées</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {["Passager", "Trajet", "Départ", "Place", "Montant", "Statut"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-bold uppercase tracking-wide text-gray-400">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentRes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                      Aucune réservation.
                    </td>
                  </tr>
                ) : (
                  recentRes.map((r) => {
                    const s = RESERVATION_STATUS_LABELS[r.status];
                    return (
                      <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-2.5 font-semibold text-gray-900 max-w-[120px] truncate">
                          {r.passengerName}
                        </td>
                        <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">
                          {r.trip.route.origin} → {r.trip.route.destination}
                        </td>
                        <td className="px-4 py-2.5 text-gray-500 whitespace-nowrap">
                          {formatDate(r.trip.departureTime, { dateStyle: "short", timeStyle: "short" })}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="font-mono text-gray-700">{r.seat.seatNumber}</span>
                        </td>
                        <td className="px-4 py-2.5 font-bold text-gray-900 whitespace-nowrap">
                          {formatPrice(r.totalPrice)}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge color={s?.color as never ?? "gray"}>{s?.label ?? r.status}</Badge>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming departures */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <h3 className="font-bold text-gray-900">Prochains départs</h3>
            <Link href="/admin/voyages" className="text-xs font-semibold text-brand-700 hover:text-brand-800">
              Voir tout →
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {upcomingDeps.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-gray-400">
                Aucun départ programmé.
              </p>
            ) : (
              upcomingDeps.map((trip) => {
                const dep = new Date(trip.departureTime);
                const occupancy = Math.round(
                  (trip._count.reservations / Math.max(trip.bus.capacity, 1)) * 100
                );
                const urgency =
                  100 - occupancy <= 5
                    ? "text-red-600 bg-red-50"
                    : 100 - occupancy <= 15
                    ? "text-orange-600 bg-orange-50"
                    : "text-green-700 bg-green-50";
                const s = TRIP_STATUS_LABELS[trip.status];
                const durationMins = trip.route.duration ?? null;

                return (
                  <Link
                    key={trip.id}
                    href={`/admin/voyages/${trip.id}/modifier`}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors group"
                  >
                    <div className="shrink-0 text-center w-12">
                      <p className="text-base font-extrabold text-gray-900 tabular-nums leading-none">
                        {new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(dep)}
                      </p>
                      <p className="text-[9px] text-gray-400">
                        {new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short" }).format(dep)}
                      </p>
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">
                        {trip.route.origin} → {trip.route.destination}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-[10px] text-gray-400">
                        <span>{trip.bus.brand} {trip.bus.model}</span>
                        {durationMins && <span>· {formatDuration(durationMins)}</span>}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 rounded-full bg-gray-100">
                          <div
                            className={`h-1.5 rounded-full transition-all ${
                              occupancy >= 90 ? "bg-red-400" : occupancy >= 70 ? "bg-orange-400" : "bg-green-400"
                            }`}
                            style={{ width: `${occupancy}%` }}
                          />
                        </div>
                        <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${urgency}`}>
                          {trip._count.reservations}/{trip.bus.capacity}
                        </span>
                      </div>
                    </div>

                    <Badge color={s?.color as never ?? "gray"}>{s?.label}</Badge>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ── System Health ── */}
      <div className="card p-5">
        <h3 className="mb-4 text-sm font-bold text-gray-700">État du système</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <SystemStat icon={Users} label="Clients actifs" value={kpi.system.clients} href="/admin/clients" />
          <SystemStat
            icon={Bus}
            label={`Bus dispo / ${kpi.system.totalBuses}`}
            value={kpi.system.availableBuses}
            href="/admin/bus"
            alert={kpi.system.availableBuses === 0}
          />
          <SystemStat
            icon={UserCog}
            label={`Chauffeurs dispo / ${kpi.system.totalDrivers}`}
            value={kpi.system.availableDrivers}
            href="/admin/chauffeurs"
            alert={kpi.system.availableDrivers === 0}
          />
          <SystemStat icon={MapPin} label="Trajets actifs" value={kpi.system.activeRoutes} href="/admin/trajets" />
        </div>
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
  href,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  sub: string;
  color: "blue" | "violet" | "green" | "amber" | "red";
  href?: string;
}) {
  const colorMap = {
    blue:   { bg: "bg-blue-50",   text: "text-blue-600",   border: "border-blue-100" },
    violet: { bg: "bg-violet-50", text: "text-violet-600", border: "border-violet-100" },
    green:  { bg: "bg-green-50",  text: "text-green-600",  border: "border-green-100" },
    amber:  { bg: "bg-amber-50",  text: "text-amber-600",  border: "border-amber-100" },
    red:    { bg: "bg-red-50",    text: "text-red-600",    border: "border-red-100" },
  };
  const c = colorMap[color];
  const inner = (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{label}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-gray-900 tabular-nums">{value}</p>
          <p className="mt-1 text-xs text-gray-500">{sub}</p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${c.bg} ${c.border}`}>
          <Icon className={`h-5 w-5 ${c.text}`} />
        </div>
      </div>
    </div>
  );
  return href ? <Link href={href} className="hover:shadow-md transition-shadow rounded-xl block">{inner}</Link> : inner;
}

function BarChart({
  data,
  color,
  formatValue,
}: {
  data: { label: string; value: number; sublabel?: string }[];
  color: string;
  formatValue: (v: number) => string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-1.5" style={{ height: "88px" }}>
      {data.map((d, i) => {
        const pct = max === 0 ? 0 : Math.max((d.value / max) * 72, d.value > 0 ? 6 : 0);
        return (
          <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[9px] font-bold text-gray-500 leading-none h-4 flex items-end">
              {formatValue(d.value)}
            </span>
            <div
              className={`w-full rounded-t-sm transition-all ${color} ${d.value === 0 ? "opacity-20" : "opacity-80"}`}
              style={{ height: `${pct}px`, minHeight: "2px" }}
            />
            <span className="text-[9px] text-gray-400 leading-none">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function TripStatusDistribution({
  trips,
}: {
  trips: {
    total: number;
    scheduled: number;
    boarding: number;
    ongoing: number;
    completed: number;
    cancelled: number;
  };
}) {
  if (trips.total === 0) {
    return <p className="text-sm text-gray-400">Aucun voyage enregistré.</p>;
  }

  const segments = [
    { label: "Programmés", value: trips.scheduled, color: "bg-blue-400" },
    { label: "Embarquement", value: trips.boarding, color: "bg-yellow-400" },
    { label: "En cours", value: trips.ongoing, color: "bg-green-500" },
    { label: "Terminés", value: trips.completed, color: "bg-gray-300" },
    { label: "Annulés", value: trips.cancelled, color: "bg-red-400" },
  ].filter((s) => s.value > 0);

  return (
    <div className="space-y-3">
      {/* Stacked bar */}
      <div className="flex h-5 w-full overflow-hidden rounded-full gap-0.5">
        {segments.map(({ label, value, color }) => (
          <div
            key={label}
            className={`${color} flex items-center justify-center text-[9px] font-bold text-white transition-all`}
            style={{ width: `${(value / trips.total) * 100}%` }}
            title={`${label}: ${value}`}
          >
            {(value / trips.total) * 100 >= 8 ? value : ""}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4">
        {segments.map(({ label, value, color }) => (
          <div key={label} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${color}`} />
            <span className="text-xs text-gray-600">
              <strong className="text-gray-900">{value}</strong> {label}
              <span className="ml-1 text-gray-400">
                ({Math.round((value / trips.total) * 100)}%)
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SystemStat({
  icon: Icon,
  label,
  value,
  href,
  alert = false,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  href: string;
  alert?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-xl border p-3 transition-colors hover:shadow-sm ${
        alert
          ? "border-red-200 bg-red-50"
          : "border-gray-100 bg-gray-50 hover:border-brand-200"
      }`}
    >
      <Icon className={`h-5 w-5 shrink-0 ${alert ? "text-red-500" : "text-gray-400"}`} />
      <div>
        <p className={`text-lg font-extrabold ${alert ? "text-red-600" : "text-gray-900"}`}>
          {value}
        </p>
        <p className="text-[10px] text-gray-500 leading-tight">{label}</p>
      </div>
    </Link>
  );
}
