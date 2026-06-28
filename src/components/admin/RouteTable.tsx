"use client";

import { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Power, Trash2, AlertTriangle, MapPin, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Pagination, PageSizeSelector } from "@/components/ui/Pagination";
import { useToast } from "@/lib/toast";
import { toggleRouteActive, deleteOrDeactivateRoute } from "@/actions/route.actions";
import { formatDuration } from "@/lib/utils";
import type { Route } from "@prisma/client";

type RouteWithCount = Route & { _count: { trips: number } };

// ─── Confirm Dialog ───────────────────────────────────────────────────────────

function ConfirmDialog({
  route, onClose, onConfirm, pending,
}: {
  route: RouteWithCount; onClose: () => void; onConfirm: () => void; pending: boolean;
}) {
  const hasTrips = route._count.trips > 0;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
          <AlertTriangle className="h-6 w-6 text-red-600" />
        </div>
        <h3 className="mb-1 text-base font-bold text-gray-900">
          {hasTrips ? "Désactiver ce trajet ?" : "Supprimer ce trajet ?"}
        </h3>
        <p className="text-sm text-gray-500">
          {hasTrips ? (
            <>Ce trajet est lié à <strong>{route._count.trips} voyage(s)</strong>. Il sera désactivé mais pas supprimé.</>
          ) : (
            <>Le trajet <strong>{route.origin} → {route.destination}</strong> sera supprimé définitivement.</>
          )}
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            disabled={pending}
            className="flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {pending && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            {hasTrips ? "Désactiver" : "Supprimer"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function RouteTable({ routes }: { routes: RouteWithCount[] }) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const [toDelete, setToDelete] = useState<RouteWithCount | null>(null);

  // Search + Pagination
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => { setPage(1); }, [search]);

  const q = search.trim().toLowerCase();
  const filtered = routes.filter((r) =>
    !q ||
    r.origin.toLowerCase().includes(q) ||
    r.destination.toLowerCase().includes(q)
  );
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  function handleToggle(id: string) {
    startTransition(async () => {
      const res = await toggleRouteActive(id);
      if (res.success) { toast.success(res.message ?? "Statut mis à jour."); router.refresh(); }
      else toast.error(res.error ?? "Erreur.");
    });
  }

  function handleDeleteConfirm() {
    if (!toDelete) return;
    const id = toDelete.id;
    setToDelete(null);
    startTransition(async () => {
      const res = await deleteOrDeactivateRoute(id);
      if (res.success) { toast.success(res.message ?? "Action effectuée."); router.refresh(); }
      else toast.error(res.error ?? "Erreur.");
    });
  }

  return (
    <div className="card overflow-hidden">
      {/* Search bar */}
      <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par ville de départ ou d'arrivée…"
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-8 text-sm placeholder:text-gray-400 focus:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-100 transition-colors"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <PageSizeSelector value={pageSize} onChange={(s) => { setPageSize(s); setPage(1); }} />
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-100 bg-gray-50">
            <tr>
              {["Départ", "Arrivée", "Distance", "Durée", "Voyages", "Statut", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-400">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-14 text-center">
                  <MapPin className="mx-auto mb-3 h-10 w-10 text-gray-200" />
                  <p className="font-semibold text-gray-500">
                    {search ? `Aucun trajet pour "${search}"` : "Aucun trajet enregistré."}
                  </p>
                  {!search && (
                    <Link href="/admin/trajets/nouveau" className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">
                      + Ajouter un trajet
                    </Link>
                  )}
                </td>
              </tr>
            ) : (
              paged.map((route) => (
                <tr
                  key={route.id}
                  className={`group hover:bg-gray-50 transition-colors ${!route.isActive ? "opacity-60" : ""}`}
                >
                  <td className="px-4 py-3 font-semibold text-gray-900">{route.origin}</td>
                  <td className="px-4 py-3 text-gray-700">{route.destination}</td>
                  <td className="px-4 py-3 text-gray-500">{route.distance ? `${route.distance} km` : "—"}</td>
                  <td className="px-4 py-3 text-gray-500">{route.duration ? formatDuration(route.duration) : "—"}</td>
                  <td className="px-4 py-3">
                    {route._count.trips > 0
                      ? <Badge color="blue">{route._count.trips}</Badge>
                      : <span className="text-gray-400 text-xs">—</span>
                    }
                  </td>
                  <td className="px-4 py-3">
                    <Badge color={route.isActive ? "green" : "gray"}>
                      {route.isActive ? "Actif" : "Inactif"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link
                        href={`/admin/trajets/${route.id}/modifier`}
                        title="Modifier"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        onClick={() => handleToggle(route.id)}
                        disabled={isPending}
                        title={route.isActive ? "Désactiver" : "Activer"}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50 transition-colors"
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setToDelete(route)}
                        disabled={isPending}
                        title="Supprimer"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="divide-y divide-gray-50 sm:hidden">
        {paged.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <MapPin className="mx-auto mb-3 h-10 w-10 text-gray-200" />
            <p className="font-semibold text-gray-500">
              {search ? `Aucun trajet pour "${search}"` : "Aucun trajet enregistré."}
            </p>
          </div>
        ) : (
          paged.map((route) => (
            <div key={route.id} className={`px-4 py-4 space-y-2 ${!route.isActive ? "opacity-60" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-gray-900">{route.origin} → {route.destination}</div>
                  <div className="mt-0.5 text-xs text-gray-500">
                    {[
                      route.distance ? `${route.distance} km` : null,
                      route.duration ? formatDuration(route.duration) : null,
                    ].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <Badge color={route.isActive ? "green" : "gray"}>
                  {route.isActive ? "Actif" : "Inactif"}
                </Badge>
              </div>
              {route._count.trips > 0 && (
                <p className="text-xs text-gray-400">{route._count.trips} voyage(s) lié(s)</p>
              )}
              <div className="flex justify-end gap-1">
                <Link
                  href={`/admin/trajets/${route.id}/modifier`}
                  className="flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Modifier
                </Link>
                <button
                  onClick={() => handleToggle(route.id)}
                  disabled={isPending}
                  className="flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
                >
                  <Power className="h-3.5 w-3.5" />
                  {route.isActive ? "Désact." : "Activer"}
                </button>
                <button
                  onClick={() => setToDelete(route)}
                  disabled={isPending}
                  className="flex h-9 items-center gap-1.5 rounded-lg border border-red-100 px-3 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <Pagination page={page} total={filtered.length} pageSize={pageSize} onPageChange={setPage} />

      {toDelete && (
        <ConfirmDialog
          route={toDelete}
          pending={isPending}
          onClose={() => setToDelete(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
    </div>
  );
}
