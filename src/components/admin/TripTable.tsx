"use client";

import { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Pencil, ChevronDown, CalendarDays, AlertTriangle,
  CheckCircle, XCircle, Clock, Play, MapPin, Search, X, Bus,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Pagination, PageSizeSelector } from "@/components/ui/Pagination";
import { TRIP_STATUS_LABELS, TRIP_STATUS_TRANSITIONS } from "@/lib/constants";
import { useToast } from "@/lib/toast";
import { changeTripStatus, type AdminTripWithDetails } from "@/actions/trip.actions";
import { formatDate, formatPrice } from "@/lib/utils";
import type { TripStatus } from "@prisma/client";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const STATUS_BADGE_COLOR: Record<string, "blue" | "yellow" | "green" | "gray" | "red"> = {
  SCHEDULED: "blue",
  BOARDING: "yellow",
  ONGOING: "green",
  COMPLETED: "gray",
  CANCELLED: "red",
};

const STATUS_ICONS: Record<string, React.ElementType> = {
  SCHEDULED: CalendarDays,
  BOARDING: Clock,
  ONGOING: Play,
  COMPLETED: CheckCircle,
  CANCELLED: XCircle,
};

// ─── Status Dropdown ──────────────────────────────────────────────────────────

function StatusDropdown({
  trip,
  onStatusChange,
  pending,
}: {
  trip: AdminTripWithDetails;
  onStatusChange: (id: string, status: TripStatus) => void;
  pending: boolean;
}) {
  const [open, setOpen] = useState(false);
  const config = TRIP_STATUS_LABELS[trip.status];
  const transitions = TRIP_STATUS_TRANSITIONS[trip.status] ?? [];
  const color = STATUS_BADGE_COLOR[trip.status] ?? "gray";

  if (transitions.length === 0) {
    return <Badge color={color}>{config?.label ?? trip.status}</Badge>;
  }

  const dotClass =
    trip.status === "SCHEDULED" ? "bg-blue-500" :
    trip.status === "BOARDING"  ? "bg-yellow-500" :
    trip.status === "ONGOING"   ? "bg-green-500" : "bg-gray-400";

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        disabled={pending}
        className="flex items-center gap-1.5 rounded-full border border-gray-200 px-2.5 py-1 text-xs font-medium hover:bg-gray-50 disabled:opacity-50 transition-colors"
      >
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
        {config?.label ?? trip.status}
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-20 mt-1 w-52 rounded-xl border border-gray-100 bg-white py-1 shadow-lg">
            {transitions.map((nextStatus) => {
              const Icon = STATUS_ICONS[nextStatus] ?? CalendarDays;
              const label = TRIP_STATUS_LABELS[nextStatus]?.label ?? nextStatus;
              const isCancel = nextStatus === "CANCELLED";
              return (
                <button
                  key={nextStatus}
                  onClick={() => { setOpen(false); onStatusChange(trip.id, nextStatus as TripStatus); }}
                  className={`flex w-full items-center gap-2.5 px-3 py-2 text-xs font-medium transition-colors ${
                    isCancel ? "text-red-600 hover:bg-red-50" : "text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  → {label}
                  {isCancel && (
                    <span className="ml-auto text-[10px] text-red-400">Annule réservations</span>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Cancel Confirm ───────────────────────────────────────────────────────────

function CancelConfirm({
  trip, onClose, onConfirm, pending,
}: {
  trip: AdminTripWithDetails; onClose: () => void; onConfirm: () => void; pending: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
          <AlertTriangle className="h-6 w-6 text-red-500" />
        </div>
        <h3 className="mb-1 font-bold text-gray-900">Annuler ce voyage ?</h3>
        <p className="text-sm text-gray-500">
          <strong>{trip.route.origin} → {trip.route.destination}</strong>
          <br />
          Départ : {formatDate(trip.departureTime)}
          <br />
          {trip._count.reservations > 0 ? (
            <span className="mt-1.5 inline-block rounded bg-red-50 px-2 py-0.5 text-red-700 font-medium">
              ⚠ {trip._count.reservations} réservation(s) active(s) seront annulées.
            </span>
          ) : (
            "Aucune réservation active sur ce voyage."
          )}
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Revenir
          </button>
          <button
            onClick={onConfirm}
            disabled={pending}
            className="flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {pending && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            Confirmer l'annulation
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function TripTable({ trips }: { trips: AdminTripWithDetails[] }) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const [cancelTarget, setCancelTarget] = useState<AdminTripWithDetails | null>(null);
  const [pendingChange, setPendingChange] = useState<{ trip: AdminTripWithDetails; status: TripStatus } | null>(null);

  // Search + Pagination
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => { setPage(1); }, [search]);

  const q = search.trim().toLowerCase();
  const filtered = trips.filter((t) =>
    !q || [
      t.route.origin, t.route.destination,
      t.bus.plateNumber, t.bus.brand ?? "", t.bus.model,
      t.driverProfile?.user.name ?? "",
    ].some((s) => s.toLowerCase().includes(q))
  );
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  function handleStatusChange(id: string, status: TripStatus) {
    const trip = trips.find((t) => t.id === id)!;
    if (status === "CANCELLED") {
      setPendingChange({ trip, status });
      setCancelTarget(trip);
      return;
    }
    doStatusChange(id, status);
  }

  function doStatusChange(id: string, status: TripStatus) {
    startTransition(async () => {
      const r = await changeTripStatus(id, status);
      if (r.success) { toast.success(r.message ?? "Statut mis à jour."); router.refresh(); }
      else toast.error(r.error ?? "Erreur.");
    });
  }

  function handleCancelConfirm() {
    if (!pendingChange) return;
    const { trip, status } = pendingChange;
    setCancelTarget(null);
    setPendingChange(null);
    doStatusChange(trip.id, status);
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
            placeholder="Rechercher par ville, matricule bus, chauffeur…"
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
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-100 bg-gray-50">
            <tr>
              {["Trajet", "Bus", "Chauffeur", "Départ", "Arrivée", "Prix", "Places", "Statut", ""].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-400">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-14 text-center">
                  <CalendarDays className="mx-auto mb-3 h-10 w-10 text-gray-200" />
                  <p className="font-semibold text-gray-500">
                    {search ? `Aucun voyage correspondant à "${search}"` : "Aucun voyage trouvé."}
                  </p>
                  {search && (
                    <button onClick={() => setSearch("")} className="mt-2 text-sm font-semibold text-brand-700 hover:underline">
                      Effacer la recherche
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              paged.map((trip) => {
                const remaining = trip._count.totalSeats - trip._count.reservations;
                const pct = trip._count.totalSeats > 0
                  ? Math.round((trip._count.reservations / trip._count.totalSeats) * 100)
                  : 0;
                const dimmed = ["COMPLETED", "CANCELLED"].includes(trip.status);
                return (
                  <tr
                    key={trip.id}
                    className={`group hover:bg-gray-50 transition-colors ${dimmed ? "opacity-60" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 font-semibold text-gray-900">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                        {trip.route.origin}
                      </div>
                      <div className="ml-5 text-xs text-gray-500">→ {trip.route.destination}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-bold text-gray-900">{trip.bus.plateNumber}</div>
                      <div className="text-[10px] text-gray-500">{trip.bus.brand} {trip.bus.model}</div>
                    </td>
                    <td className="px-4 py-3">
                      {trip.driverProfile ? (
                        <div className="text-xs font-medium text-gray-700">{trip.driverProfile.user.name}</div>
                      ) : (
                        <span className="text-xs text-gray-400">Non assigné</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="whitespace-nowrap text-xs font-semibold text-gray-900">
                        {formatDate(trip.departureTime, { dateStyle: "short", timeStyle: "short" })}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {trip.arrivalTime ? (
                        <div className="whitespace-nowrap text-xs text-gray-600">
                          {formatDate(trip.arrivalTime, { dateStyle: "short", timeStyle: "short" })}
                        </div>
                      ) : <span className="text-gray-400 text-xs">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-semibold text-gray-900">{formatPrice(trip.price)}</div>
                      {trip.discountPrice && (
                        <div className="text-[10px] text-green-600">↓ {formatPrice(trip.discountPrice)}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs">
                        <span className="font-bold text-gray-900">{remaining}</span>
                        <span className="text-gray-400">/{trip._count.totalSeats}</span>
                      </div>
                      <div className="mt-1 h-1 w-14 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className={`h-full rounded-full ${pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-orange-400" : "bg-brand-600"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusDropdown trip={trip} onStatusChange={handleStatusChange} pending={isPending} />
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/voyages/${trip.id}/modifier`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-gray-100 hover:text-gray-900 transition-all"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile/tablet cards */}
      <div className="divide-y divide-gray-50 lg:hidden">
        {paged.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <Bus className="mx-auto mb-3 h-10 w-10 text-gray-200" />
            <p className="font-semibold text-gray-500">
              {search ? `Aucun résultat pour "${search}"` : "Aucun voyage trouvé."}
            </p>
          </div>
        ) : (
          paged.map((trip) => {
            const remaining = trip._count.totalSeats - trip._count.reservations;
            const dimmed = ["COMPLETED", "CANCELLED"].includes(trip.status);
            return (
              <div key={trip.id} className={`px-4 py-4 space-y-2.5 ${dimmed ? "opacity-60" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-gray-900">
                      {trip.route.origin} → {trip.route.destination}
                    </div>
                    <div className="mt-0.5 text-xs text-gray-500">
                      {formatDate(trip.departureTime, { dateStyle: "short", timeStyle: "short" })}
                      {" · "}<span className="font-mono">{trip.bus.plateNumber}</span>
                    </div>
                  </div>
                  <StatusDropdown trip={trip} onStatusChange={handleStatusChange} pending={isPending} />
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                  <span>{formatPrice(trip.price)}</span>
                  <span>{remaining}/{trip._count.totalSeats} libres</span>
                  {trip.driverProfile && <span>· {trip.driverProfile.user.name}</span>}
                </div>
                <div className="flex items-center justify-end">
                  <Link
                    href={`/admin/voyages/${trip.id}/modifier`}
                    className="flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Modifier
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>

      <Pagination page={page} total={filtered.length} pageSize={pageSize} onPageChange={setPage} />

      {cancelTarget && pendingChange && (
        <CancelConfirm
          trip={cancelTarget}
          pending={isPending}
          onClose={() => { setCancelTarget(null); setPendingChange(null); }}
          onConfirm={handleCancelConfirm}
        />
      )}
    </div>
  );
}
