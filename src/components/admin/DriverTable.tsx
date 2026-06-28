"use client";

import { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Pencil, UserX, AlertTriangle, ToggleLeft, ToggleRight, Users, Search, X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Pagination, PageSizeSelector } from "@/components/ui/Pagination";
import { useToast } from "@/lib/toast";
import {
  toggleDriverAvailability,
  deactivateDriver,
  type DriverWithDetails,
} from "@/actions/driver.actions";
import { formatDate } from "@/lib/utils";

// ─── Deactivate Confirm ───────────────────────────────────────────────────────

function DeactivateConfirm({
  driver, onClose, onConfirm, pending,
}: {
  driver: DriverWithDetails; onClose: () => void; onConfirm: () => void; pending: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
          <AlertTriangle className="h-6 w-6 text-red-500" />
        </div>
        <h3 className="mb-1 font-bold text-gray-900">Désactiver ce chauffeur ?</h3>
        <p className="text-sm text-gray-500">
          <strong>{driver.user.name}</strong> ne pourra plus se connecter ni être affecté à des
          voyages. Cette action ne supprime pas le compte.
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
            Désactiver
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function DriverTable({ drivers }: { drivers: DriverWithDetails[] }) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const [toDeactivate, setToDeactivate] = useState<DriverWithDetails | null>(null);

  // Search + Pagination
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => { setPage(1); }, [search]);

  const q = search.trim().toLowerCase();
  const filtered = drivers.filter((d) =>
    !q ||
    d.user.name.toLowerCase().includes(q) ||
    d.user.email.toLowerCase().includes(q) ||
    d.licenseNumber.toLowerCase().includes(q) ||
    (d.user.phone ?? "").toLowerCase().includes(q)
  );
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  function handleToggle(id: string) {
    startTransition(async () => {
      const r = await toggleDriverAvailability(id);
      if (r.success) { toast.success(r.message ?? "Disponibilité mise à jour."); router.refresh(); }
      else toast.error(r.error ?? "Erreur.");
    });
  }

  function handleDeactivateConfirm() {
    if (!toDeactivate) return;
    const id = toDeactivate.id;
    setToDeactivate(null);
    startTransition(async () => {
      const r = await deactivateDriver(id);
      if (r.success) { toast.success(r.message ?? "Chauffeur désactivé."); router.refresh(); }
      else toast.error(r.error ?? "Erreur.");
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
            placeholder="Rechercher par nom, email, numéro de permis…"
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
              {["Chauffeur", "Permis", "Expérience", "Prochain voyage", "Voyages", "Disponibilité", "Actions"].map((h) => (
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
                  <Users className="mx-auto mb-3 h-10 w-10 text-gray-200" />
                  <p className="font-semibold text-gray-500">
                    {search ? `Aucun chauffeur pour "${search}"` : "Aucun chauffeur enregistré."}
                  </p>
                  {!search && (
                    <Link href="/admin/chauffeurs/nouveau" className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">
                      + Ajouter un chauffeur
                    </Link>
                  )}
                </td>
              </tr>
            ) : (
              paged.map((driver) => {
                const inactive = !driver.user.isActive;
                return (
                  <tr
                    key={driver.id}
                    className={`group hover:bg-gray-50 transition-colors ${inactive ? "opacity-50" : ""}`}
                  >
                    {/* Chauffeur */}
                    <td className="px-4 py-3">
                      <div className="font-semibold text-gray-900">{driver.user.name}</div>
                      <div className="text-xs text-gray-500">{driver.user.email}</div>
                      {driver.user.phone && <div className="text-xs text-gray-400">{driver.user.phone}</div>}
                      {inactive && <Badge color="red" className="mt-0.5 text-[10px]">Désactivé</Badge>}
                    </td>

                    {/* Permis */}
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-gray-700">{driver.licenseNumber}</span>
                      {driver.licenseExpiry && (
                        <div className="text-[10px] text-gray-400">
                          Exp. {formatDate(driver.licenseExpiry)}
                        </div>
                      )}
                    </td>

                    {/* Expérience */}
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {driver.experience ? `${driver.experience} ans` : "—"}
                    </td>

                    {/* Prochain voyage */}
                    <td className="px-4 py-3">
                      {driver.nextTrip ? (
                        <div>
                          <div className="text-xs font-medium text-gray-800">
                            {driver.nextTrip.route.origin} → {driver.nextTrip.route.destination}
                          </div>
                          <div className="text-[10px] text-gray-500">
                            {formatDate(driver.nextTrip.departureTime)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
                    </td>

                    {/* Total voyages */}
                    <td className="px-4 py-3 text-center font-bold text-gray-700">
                      {driver._count.trips}
                    </td>

                    {/* Disponibilité */}
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleToggle(driver.id)}
                        disabled={isPending || inactive}
                        title={driver.isAvailable ? "Marquer indisponible" : "Marquer disponible"}
                        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                          driver.isAvailable
                            ? "bg-green-50 text-green-700 hover:bg-green-100"
                            : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                        }`}
                      >
                        {driver.isAvailable
                          ? <ToggleRight className="h-3.5 w-3.5" />
                          : <ToggleLeft className="h-3.5 w-3.5" />
                        }
                        {driver.isAvailable ? "Disponible" : "Indisponible"}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link
                          href={`/admin/chauffeurs/${driver.id}/modifier`}
                          title="Modifier"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Link>
                        {!inactive && (
                          <button
                            onClick={() => setToDeactivate(driver)}
                            disabled={isPending}
                            title="Désactiver"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 transition-colors"
                          >
                            <UserX className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="divide-y divide-gray-50 sm:hidden">
        {paged.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <Users className="mx-auto mb-3 h-10 w-10 text-gray-200" />
            <p className="font-semibold text-gray-500">
              {search ? `Aucun chauffeur pour "${search}"` : "Aucun chauffeur enregistré."}
            </p>
          </div>
        ) : (
          paged.map((driver) => {
            const inactive = !driver.user.isActive;
            return (
              <div key={driver.id} className={`px-4 py-4 space-y-2.5 ${inactive ? "opacity-50" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-gray-900">{driver.user.name}</div>
                    <div className="text-xs text-gray-500">{driver.user.email}</div>
                    {driver.user.phone && <div className="text-xs text-gray-400">{driver.user.phone}</div>}
                  </div>
                  <button
                    onClick={() => handleToggle(driver.id)}
                    disabled={isPending || inactive}
                    className={`shrink-0 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                      driver.isAvailable
                        ? "bg-green-50 text-green-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {driver.isAvailable
                      ? <ToggleRight className="h-3.5 w-3.5" />
                      : <ToggleLeft className="h-3.5 w-3.5" />
                    }
                    {driver.isAvailable ? "Disponible" : "Indispo."}
                  </button>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                  <span className="font-mono">{driver.licenseNumber}</span>
                  {driver.experience && <span>{driver.experience} ans exp.</span>}
                  <span>{driver._count.trips} voyage(s)</span>
                </div>
                {driver.nextTrip && (
                  <div className="text-xs text-gray-600">
                    ▶ {driver.nextTrip.route.origin} → {driver.nextTrip.route.destination}
                    <span className="ml-1.5 text-gray-400">
                      {formatDate(driver.nextTrip.departureTime)}
                    </span>
                  </div>
                )}
                <div className="flex justify-end gap-1">
                  <Link
                    href={`/admin/chauffeurs/${driver.id}/modifier`}
                    className="flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Modifier
                  </Link>
                  {!inactive && (
                    <button
                      onClick={() => setToDeactivate(driver)}
                      disabled={isPending}
                      className="flex h-9 items-center gap-1.5 rounded-lg border border-red-100 px-3 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
                    >
                      <UserX className="h-3.5 w-3.5" />
                      Désactiver
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <Pagination page={page} total={filtered.length} pageSize={pageSize} onPageChange={setPage} />

      {toDeactivate && (
        <DeactivateConfirm
          driver={toDeactivate}
          pending={isPending}
          onClose={() => setToDeactivate(null)}
          onConfirm={handleDeactivateConfirm}
        />
      )}
    </div>
  );
}
