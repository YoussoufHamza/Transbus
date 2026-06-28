import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { TrendingUp, Ticket, Bus, Users } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Statistiques | Admin" };

export default async function StatistiquesPage() {
  await requireRole("ADMIN");

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

  const [
    totalRevenue,
    monthRevenue,
    lastMonthRevenue,
    resByStatus,
    routeStats,
    busStats,
    clientCount,
    dailyRes,
  ] = await Promise.all([
    // Chiffre d'affaires total
    db.reservation.aggregate({
      where: { status: { in: ["CONFIRMED", "USED"] } },
      _sum: { totalPrice: true },
    }),
    // Mois en cours
    db.reservation.aggregate({
      where: { status: { in: ["CONFIRMED", "USED"] }, createdAt: { gte: startOfMonth } },
      _sum: { totalPrice: true },
      _count: { _all: true },
    }),
    // Mois dernier
    db.reservation.aggregate({
      where: { status: { in: ["CONFIRMED", "USED"] }, createdAt: { gte: startOfLastMonth, lte: endOfLastMonth } },
      _sum: { totalPrice: true },
      _count: { _all: true },
    }),
    // Répartition par statut
    db.reservation.groupBy({ by: ["status"], _count: { _all: true } }),
    // Top trajets
    db.trip.findMany({
      where: { status: { in: ["COMPLETED", "ONGOING"] } },
      select: {
        route: { select: { origin: true, destination: true } },
        _count: { select: { reservations: { where: { status: { in: ["CONFIRMED", "USED"] } } } } },
        reservations: {
          where: { status: { in: ["CONFIRMED", "USED"] } },
          select: { totalPrice: true },
        },
      },
      take: 50,
    }),
    // Stats bus
    db.bus.findMany({
      select: {
        plateNumber: true, brand: true, model: true, capacity: true,
        _count: { select: { trips: { where: { status: "COMPLETED" } } } },
      },
      orderBy: { trips: { _count: "desc" } },
      take: 10,
    }),
    // Nombre de clients
    db.user.count({ where: { role: "CLIENT", isActive: true } }),
    // Réservations 30 derniers jours
    db.reservation.findMany({
      where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
      select: { createdAt: true, totalPrice: true, status: true },
    }),
  ]);

  // Top routes par revenus
  const routeMap = new Map<string, { label: string; count: number; revenue: number }>();
  for (const trip of routeStats) {
    const key = `${trip.route.origin} → ${trip.route.destination}`;
    const rev = trip.reservations.reduce((s, r) => s + r.totalPrice, 0);
    const existing = routeMap.get(key);
    if (existing) {
      existing.count += trip._count.reservations;
      existing.revenue += rev;
    } else {
      routeMap.set(key, { label: key, count: trip._count.reservations, revenue: rev });
    }
  }
  const topRoutes = Array.from(routeMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 8);

  // Données 30 jours
  const days30: { label: string; count: number; revenue: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const label = `${d.getDate()}/${d.getMonth() + 1}`;
    const dayStr = d.toDateString();
    const dayItems = dailyRes.filter((r) => new Date(r.createdAt).toDateString() === dayStr);
    const count = dayItems.length;
    const revenue = dayItems.filter((r) => ["CONFIRMED", "USED"].includes(r.status)).reduce((s, r) => s + r.totalPrice, 0);
    days30.push({ label, count, revenue });
  }

  const maxCount = Math.max(...days30.map((d) => d.count), 1);
  const revenueGrowth = lastMonthRevenue._sum.totalPrice
    ? (((monthRevenue._sum.totalPrice ?? 0) - (lastMonthRevenue._sum.totalPrice ?? 0)) / (lastMonthRevenue._sum.totalPrice ?? 1)) * 100
    : 0;

  const STATUS_LABELS: Record<string, { label: string; color: "blue" | "green" | "gray" | "red" | "yellow" }> = {
    PENDING:   { label: "En attente",  color: "yellow" },
    CONFIRMED: { label: "Confirmées",  color: "green" },
    CANCELLED: { label: "Annulées",    color: "red" },
    USED:      { label: "Utilisées",   color: "blue" },
    EXPIRED:   { label: "Expirées",    color: "gray" },
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Statistiques</h1>
        <p className="mt-1 text-sm text-gray-500">Analyse des performances de la plateforme</p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "CA total", value: formatPrice(totalRevenue._sum.totalPrice ?? 0), icon: TrendingUp, sub: "Toutes réservations payées", color: "bg-brand-50 text-brand-700" },
          { label: "CA ce mois", value: formatPrice(monthRevenue._sum.totalPrice ?? 0), icon: TrendingUp, sub: `${revenueGrowth >= 0 ? "+" : ""}${revenueGrowth.toFixed(1)}% vs mois dernier`, color: "bg-green-50 text-green-700" },
          { label: "Réservations ce mois", value: monthRevenue._count._all, icon: Ticket, sub: `vs ${lastMonthRevenue._count._all} le mois dernier`, color: "bg-blue-50 text-blue-700" },
          { label: "Clients actifs", value: clientCount, icon: Users, sub: "Comptes clients actifs", color: "bg-purple-50 text-purple-700" },
        ].map(({ label, value, icon: Icon, sub, color }) => (
          <div key={label} className="card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-gray-400">{label}</p>
                <p className="mt-1.5 text-3xl font-extrabold text-gray-900">{value}</p>
                <p className="mt-1 text-xs text-gray-500">{sub}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Graphique réservations 30 jours */}
      <div className="card p-6">
        <h2 className="mb-1 text-sm font-bold uppercase tracking-wide text-gray-400">Réservations — 30 derniers jours</h2>
        <p className="mb-5 text-xl font-extrabold text-gray-900">
          {days30.reduce((s, d) => s + d.count, 0)} réservations
        </p>
        <div className="flex items-end gap-0.5 h-32">
          {days30.map((d, i) => (
            <div key={i} className="group flex flex-1 flex-col items-center">
              <div
                className="w-full rounded-t-sm bg-brand-200 hover:bg-brand-500 transition-colors cursor-default"
                style={{ height: `${Math.max((d.count / maxCount) * 100, d.count > 0 ? 4 : 0)}%` }}
                title={`${d.label} : ${d.count} réservation(s)`}
              />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-gray-400">
          <span>{days30[0]?.label}</span>
          <span>{days30[14]?.label}</span>
          <span>{days30[29]?.label}</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Répartition par statut */}
        <div className="card p-6">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-gray-400">Répartition des réservations</h2>
          <div className="space-y-3">
            {resByStatus.map(({ status, _count }) => {
              const cfg = STATUS_LABELS[status];
              const total = resByStatus.reduce((s, r) => s + r._count._all, 0);
              const pct = total > 0 ? Math.round((_count._all / total) * 100) : 0;
              return (
                <div key={status} className="flex items-center gap-3">
                  <Badge color={cfg?.color ?? "gray"}>{cfg?.label ?? status}</Badge>
                  <div className="flex-1 h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-brand-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-14 text-right text-sm font-bold text-gray-700">
                    {_count._all} <span className="font-normal text-gray-400">({pct}%)</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top trajets */}
        <div className="card p-6">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-gray-400">Top trajets par revenus</h2>
          <div className="space-y-3">
            {topRoutes.slice(0, 6).map((r, i) => (
              <div key={r.label} className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-500">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-800">{r.label}</p>
                  <p className="text-xs text-gray-400">{r.count} passager(s)</p>
                </div>
                <span className="shrink-0 text-sm font-bold text-brand-700">{formatPrice(r.revenue)}</span>
              </div>
            ))}
            {topRoutes.length === 0 && (
              <p className="py-6 text-center text-sm text-gray-400">Aucune donnée disponible.</p>
            )}
          </div>
        </div>
      </div>

      {/* Bus les plus utilisés */}
      <div className="card overflow-hidden">
        <div className="border-b border-gray-100 px-6 py-4 flex items-center gap-2">
          <Bus className="h-4 w-4 text-gray-400" />
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">Utilisation des bus</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                {["Matricule", "Marque / Modèle", "Capacité", "Voyages terminés"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {busStats.map((bus) => (
                <tr key={bus.plateNumber} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-mono text-sm font-bold text-gray-900">{bus.plateNumber}</td>
                  <td className="px-5 py-3 text-gray-700">{bus.brand} {bus.model}</td>
                  <td className="px-5 py-3 text-gray-500">{bus.capacity} places</td>
                  <td className="px-5 py-3">
                    <span className="font-bold text-gray-900">{bus._count.trips}</span>
                    <span className="ml-1 text-gray-400 text-xs">voyage(s)</span>
                  </td>
                </tr>
              ))}
              {busStats.length === 0 && (
                <tr><td colSpan={4} className="px-5 py-10 text-center text-sm text-gray-400">Aucune donnée.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
