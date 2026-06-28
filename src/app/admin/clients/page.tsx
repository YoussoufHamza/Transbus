import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Users, UserCheck, UserX } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Clients | Admin" };

export default async function AdminClientsPage({
  searchParams,
}: {
  searchParams: { page?: string; active?: string };
}) {
  await requireRole("ADMIN");

  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const perPage = 25;
  const activeFilter = searchParams.active;
  const isActiveFilter =
    activeFilter === "true" ? true : activeFilter === "false" ? false : undefined;

  const where =
    isActiveFilter !== undefined
      ? { role: "CLIENT" as const, isActive: isActiveFilter }
      : { role: "CLIENT" as const };

  const [clients, total, totalActive, totalInactive] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true, name: true, email: true, phone: true,
        isActive: true, createdAt: true,
        clientProfile: { select: { loyaltyPoints: true, totalTrips: true } },
        _count: { select: { reservations: true } },
      },
    }),
    db.user.count({ where }),
    db.user.count({ where: { role: "CLIENT", isActive: true } }),
    db.user.count({ where: { role: "CLIENT", isActive: false } }),
  ]);

  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Clients</h1>
        <p className="mt-1 text-sm text-gray-500">{total} client(s) trouvé(s)</p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total clients", value: totalActive + totalInactive, icon: Users, color: "bg-blue-50 text-blue-700" },
          { label: "Actifs",        value: totalActive,                 icon: UserCheck, color: "bg-green-50 text-green-700" },
          { label: "Désactivés",    value: totalInactive,               icon: UserX, color: "bg-red-50 text-red-700" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-5 flex items-center gap-4">
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-gray-400">{label}</p>
              <p className="text-2xl font-extrabold text-gray-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: `Tous (${totalActive + totalInactive})`, href: "/admin/clients" },
          { label: `Actifs (${totalActive})`, href: "/admin/clients?active=true" },
          { label: `Désactivés (${totalInactive})`, href: "/admin/clients?active=false" },
        ].map(({ label, href }) => {
          const isCurrent = href === `/admin/clients?active=${activeFilter}` || (href === "/admin/clients" && activeFilter === undefined);
          return (
            <a
              key={href}
              href={href}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                isCurrent ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {label}
            </a>
          );
        })}
      </div>

      {/* Table desktop */}
      <div className="card overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                {["Client", "Téléphone", "Réservations", "Points fidélité", "Voyages", "Statut", "Inscrit le"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {clients.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <p className="font-semibold text-gray-900">{c.name}</p>
                    <p className="text-xs text-gray-400">{c.email}</p>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{c.phone ?? "—"}</td>
                  <td className="px-5 py-3 font-bold text-gray-900">{c._count.reservations}</td>
                  <td className="px-5 py-3 text-gray-600">{c.clientProfile?.loyaltyPoints ?? 0} pts</td>
                  <td className="px-5 py-3 text-gray-600">{c.clientProfile?.totalTrips ?? 0}</td>
                  <td className="px-5 py-3">
                    {c.isActive ? (
                      <Badge color="green">Actif</Badge>
                    ) : (
                      <Badge color="red">Désactivé</Badge>
                    )}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-xs text-gray-400">{formatDate(c.createdAt)}</td>
                </tr>
              ))}
              {clients.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center text-sm text-gray-400">Aucun client trouvé.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Cards mobile */}
        <div className="divide-y divide-gray-100 md:hidden">
          {clients.map((c) => (
            <div key={c.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-gray-900">{c.name}</p>
                  <p className="text-xs text-gray-500">{c.email}</p>
                </div>
                {c.isActive ? <Badge color="green">Actif</Badge> : <Badge color="red">Désactivé</Badge>}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                <span>{c._count.reservations} réservation(s)</span>
                <span>{c.clientProfile?.loyaltyPoints ?? 0} pts fidélité</span>
                <span>Inscrit le {formatDate(c.createdAt)}</span>
              </div>
            </div>
          ))}
          {clients.length === 0 && (
            <p className="px-4 py-16 text-center text-sm text-gray-400">Aucun client trouvé.</p>
          )}
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>Page {page} sur {totalPages}</span>
          <div className="flex gap-2">
            {page > 1 && (
              <a
                href={`/admin/clients?${activeFilter ? `active=${activeFilter}&` : ""}page=${page - 1}`}
                className="rounded-full border border-gray-200 px-4 py-1.5 font-semibold hover:bg-gray-50"
              >
                ← Précédent
              </a>
            )}
            {page < totalPages && (
              <a
                href={`/admin/clients?${activeFilter ? `active=${activeFilter}&` : ""}page=${page + 1}`}
                className="rounded-full bg-gray-900 px-4 py-1.5 font-semibold text-white hover:bg-gray-800"
              >
                Suivant →
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
