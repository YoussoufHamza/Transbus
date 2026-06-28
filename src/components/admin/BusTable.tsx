"use client";

import { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Pencil, Trash2, AlertTriangle, ChevronDown, Wrench,
  CheckCircle, XCircle, Bus, Search, X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Pagination, PageSizeSelector } from "@/components/ui/Pagination";
import { BUS_STATUS_LABELS } from "@/lib/constants";
import { useToast } from "@/lib/toast";
import {
  changeBusStatus,
  deleteOrDeactivateBus,
  type BusWithDetails,
} from "@/actions/bus.actions";
import type { BusStatus } from "@prisma/client";

// ─── Status Dropdown ──────────────────────────────────────────────────────────

const STATUS_OPTIONS: Array<{ value: BusStatus; label: string; icon: React.ElementType }> = [
  { value: "AVAILABLE",   label: "Disponible",  icon: CheckCircle },
  { value: "MAINTENANCE", label: "Maintenance", icon: Wrench },
  { value: "UNAVAILABLE", label: "Indisponible", icon: XCircle },
];

function StatusDropdown({
  bus,
  onStatusChange,
  pending,
}: {
  bus: BusWithDetails;
  onStatusChange: (id: string, status: BusStatus) => void;
  pending: boolean;
}) {
  const [open, setOpen] = useState(false);
  const config = BUS_STATUS_LABELS[bus.status];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        disabled={pending}
        className="flex items-center gap-1.5 rounded-full border border-gray-200 px-2.5 py-1 text-xs font-medium hover:bg-gray-50 disabled:opacity-50 transition-colors"
      >
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${
          bus.status === "AVAILABLE" ? "bg-green-500" :
          bus.status === "MAINTENANCE" ? "bg-yellow-500" : "bg-red-500"
        }`} />
        {config?.label ?? bus.status}
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-20 mt-1 w-44 rounded-xl border border-gray-100 bg-white py-1 shadow-lg">
            {STATUS_OPTIONS.filter((o) => o.value !== bus.status).map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                onClick={() => { setOpen(false); onStatusChange(bus.id, value); }}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Icon className="h-3.5 w-3.5 text-gray-400" />
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Delete Confirm ───────────────────────────────────────────────────────────

function DeleteConfirm({
  bus, onClose, onConfirm, pending,
}: {
  bus: BusWithDetails; onClose: () => void; onConfirm: () => void; pending: boolean;
}) {
  const hasTrips = bus._count.trips > 0;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-orange-50">
          <AlertTriangle className="h-6 w-6 text-orange-500" />
        </div>
        <h3 className="mb-1 font-bold text-gray-900">
          {hasTrips ? "Désactiver ce bus ?" : "Supprimer ce bus ?"}
        </h3>
        <p className="text-sm text-gray-500">
          <strong className="font-mono">{bus.plateNumber}</strong>{" "}
          {bus.brand ? `— ${bus.brand} ` : ""}{bus.model}
          <br />
          {hasTrips
            ? <span>Ce bus est affecté à <strong>{bus._count.trips} voyage(s)</strong>. Il sera mis en statut Indisponible.</span>
            : <span>Ce bus et ses <strong>{bus._count.seats} places</strong> seront supprimés définitivement.</span>
          }
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button onClick={onClose} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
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

export function BusTable({ buses }: { buses: BusWithDetails[] }) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const [toDelete, setToDelete] = useState<BusWithDetails | null>(null);

  // Search + Pagination
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => { setPage(1); }, [search]);

  const q = search.trim().toLowerCase();
  const filtered = buses.filter((b) =>
    !q ||
    b.plateNumber.toLowerCase().includes(q) ||
    b.model.toLowerCase().includes(q) ||
    (b.brand ?? "").toLowerCase().includes(q)
  );
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  function handleStatusChange(id: string, status: BusStatus) {
    startTransition(async () => {
      const r = await changeBusStatus(id, status);
      if (r.success) { toast.success(r.message ?? "Statut mis à jour."); router.refresh(); }
      else toast.error(r.error ?? "Erreur.");
    });
  }

  function handleDeleteConfirm() {
    if (!toDelete) return;
    const id = toDelete.id;
    setToDelete(null);
    startTransition(async () => {
      const r = await deleteOrDeactivateBus(id);
      if (r.success) { toast.success(r.message ?? "Effectué."); router.refresh(); }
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
            placeholder="Rechercher par matricule, modèle, marque…"
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-8 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-100 transition-colors"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
            >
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
              {["Matricule", "Marque / Modèle", "Année", "Capacité", "Voyages", "Statut", "Actions"].map((h) => (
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
                  <Bus className="mx-auto mb-3 h-10 w-10 text-gray-200" />
                  <p className="font-semibold text-gray-500">
                    {search ? `Aucun bus pour "${search}"` : "Aucun bus enregistré."}
                  </p>
                  {!search && (
                    <Link href="/admin/bus/nouveau" className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">
                      + Ajouter un bus
                    </Link>
                  )}
                </td>
              </tr>
            ) : (
              paged.map((bus) => (
                <tr key={bus.id} className={`group hover:bg-gray-50 transition-colors ${bus.status === "UNAVAILABLE" ? "opacity-60" : ""}`}>
                  <td className="px-4 py-3.5">
                    <span className="font-mono text-sm font-bold text-gray-900">{bus.plateNumber}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-gray-900">{bus.brand ?? "—"}</div>
                    <div className="text-xs text-gray-500">{bus.model}</div>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-gray-500">{bus.year ?? "—"}</td>
                  <td className="px-4 py-3.5">
                    <span className="font-bold text-gray-900">{bus._count.seats}</span>
                    <span className="text-xs text-gray-400"> / {bus.capacity}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    {bus._count.trips > 0
                      ? <Badge color="blue">{bus._count.trips}</Badge>
                      : <span className="text-gray-400 text-xs">—</span>
                    }
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusDropdown bus={bus} onStatusChange={handleStatusChange} pending={isPending} />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link
                        href={`/admin/bus/${bus.id}/modifier`}
                        title="Modifier"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        onClick={() => setToDelete(bus)}
                        disabled={isPending}
                        title="Supprimer / Désactiver"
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
            <Bus className="mx-auto mb-3 h-10 w-10 text-gray-200" />
            <p className="font-semibold text-gray-500">
              {search ? `Aucun bus pour "${search}"` : "Aucun bus enregistré."}
            </p>
          </div>
        ) : (
          paged.map((bus) => (
            <div key={bus.id} className={`px-4 py-4 space-y-3 ${bus.status === "UNAVAILABLE" ? "opacity-60" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-sm font-bold text-gray-900">{bus.plateNumber}</span>
                  <p className="mt-0.5 text-sm text-gray-600">
                    {bus.brand ? `${bus.brand} ` : ""}{bus.model}
                    {bus.year ? ` · ${bus.year}` : ""}
                  </p>
                  <p className="text-xs text-gray-400">{bus._count.seats}/{bus.capacity} places</p>
                </div>
                <StatusDropdown bus={bus} onStatusChange={handleStatusChange} pending={isPending} />
              </div>
              <div className="flex items-center gap-2">
                {bus._count.trips > 0 && <Badge color="blue">{bus._count.trips} voyage(s)</Badge>}
                <div className="ml-auto flex gap-1">
                  <Link
                    href={`/admin/bus/${bus.id}/modifier`}
                    className="flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Modifier
                  </Link>
                  <button
                    onClick={() => setToDelete(bus)}
                    disabled={isPending}
                    className="flex h-9 items-center gap-1.5 rounded-lg border border-red-100 px-3 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Pagination page={page} total={filtered.length} pageSize={pageSize} onPageChange={setPage} />

      {toDelete && (
        <DeleteConfirm
          bus={toDelete}
          pending={isPending}
          onClose={() => setToDelete(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
    </div>
  );
}
