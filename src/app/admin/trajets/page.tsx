import type { Metadata } from "next";
import Link from "next/link";
import { Plus, MapPin } from "lucide-react";
import { getRoutes } from "@/actions/route.actions";
import { RouteTable } from "@/components/admin/RouteTable";

export const metadata: Metadata = { title: "Gestion des trajets" };

export default async function AdminTrajetPage() {
  const result = await getRoutes();
  const routes = result.data ?? [];

  const activeCount = routes.filter((r) => r.isActive).length;
  const totalTrips = routes.reduce((s, r) => s + r._count.trips, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">Trajets</h1>
          <p className="mt-1 text-sm text-gray-500">
            {activeCount} actif(s) · {routes.length} total · {totalTrips} voyages liés
          </p>
        </div>
        <Link
          href="/admin/trajets/nouveau"
          className="flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 transition-colors self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Nouveau trajet
        </Link>
      </div>

      {/* Stat pills */}
      <div className="flex flex-wrap gap-3">
        {[
          { label: "Total", value: routes.length, color: "bg-gray-100 text-gray-700" },
          { label: "Actifs", value: activeCount, color: "bg-green-100 text-green-700" },
          { label: "Inactifs", value: routes.length - activeCount, color: "bg-gray-100 text-gray-500" },
          { label: "Avec voyages", value: routes.filter((r) => r._count.trips > 0).length, color: "bg-blue-100 text-blue-700" },
        ].map(({ label, value, color }) => (
          <span key={label} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${color}`}>
            <MapPin className="h-3.5 w-3.5" />
            {label} : <strong>{value}</strong>
          </span>
        ))}
      </div>

      {!result.success && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          Erreur lors du chargement des trajets.
        </div>
      )}

      <RouteTable routes={routes} />
    </div>
  );
}
