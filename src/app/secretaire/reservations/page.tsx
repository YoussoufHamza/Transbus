import { requireRole } from "@/lib/auth-helpers";
import { getMyReservations } from "@/actions/secretaire.actions";
import { formatPrice, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { RESERVATION_STATUS_LABELS } from "@/lib/constants";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Réservations | Secrétariat" };

export default async function SecretaireReservationsPage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  await requireRole("SECRETAIRE");
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const result = await getMyReservations(page, 20);
  if (!result.success) return <p className="text-red-500">{result.error}</p>;

  const { items, total, perPage } = result.data;
  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">Mes réservations</h1>
          <p className="text-sm text-gray-500">{total} réservation(s) au total</p>
        </div>
        <Link href="/secretaire/reservations/nouvelle" className="btn-primary text-sm px-4 py-2">
          <Plus className="h-4 w-4" />
          Nouvelle
        </Link>
      </div>

      <div className="card overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                {["Passager", "Trajet", "Départ", "Siège", "Ticket", "Montant", "Statut"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items.map((r) => {
                const s = RESERVATION_STATUS_LABELS[r.status];
                return (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-gray-900">{r.passengerName}</p>
                      {r.passengerPhone && <p className="text-xs text-gray-400">{r.passengerPhone}</p>}
                    </td>
                    <td className="px-5 py-3 text-gray-700">
                      {r.trip.route.origin} → {r.trip.route.destination}
                    </td>
                    <td className="px-5 py-3 text-xs text-gray-600 whitespace-nowrap">
                      {formatDate(r.trip.departureTime)}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs font-bold text-gray-700">
                      {r.seat.seatNumber}
                      {r.seat.seatClass !== "STANDARD" && (
                        <span className="ml-1 text-gray-400">{r.seat.seatClass}</span>
                      )}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-gray-500">
                      {r.ticket?.ticketNumber ?? "—"}
                    </td>
                    <td className="px-5 py-3 font-semibold text-gray-900">{formatPrice(r.totalPrice)}</td>
                    <td className="px-5 py-3">
                      <Badge color={s?.color as never ?? "gray"}>{s?.label ?? r.status}</Badge>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center text-sm text-gray-400">
                    Aucune réservation.{" "}
                    <Link href="/secretaire/reservations/nouvelle" className="text-violet-600 underline">
                      Créer une réservation
                    </Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="divide-y divide-gray-100 md:hidden">
          {items.map((r) => {
            const s = RESERVATION_STATUS_LABELS[r.status];
            return (
              <div key={r.id} className="p-4 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-gray-900">{r.passengerName}</p>
                    <p className="text-xs text-gray-500">{r.trip.route.origin} → {r.trip.route.destination}</p>
                  </div>
                  <Badge color={s?.color as never ?? "gray"}>{s?.label ?? r.status}</Badge>
                </div>
                <p className="text-xs text-gray-500">{formatPrice(r.totalPrice)} · Siège {r.seat.seatNumber}</p>
              </div>
            );
          })}
          {items.length === 0 && (
            <p className="p-6 text-center text-sm text-gray-400">Aucune réservation.</p>
          )}
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>Page {page} sur {totalPages}</span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={`?page=${page - 1}`} className="rounded-full border border-gray-200 px-4 py-1.5 font-semibold hover:bg-gray-50">
                ← Précédent
              </Link>
            )}
            {page < totalPages && (
              <Link href={`?page=${page + 1}`} className="rounded-full bg-violet-700 px-4 py-1.5 font-semibold text-white hover:bg-violet-800">
                Suivant →
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
