import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { formatPrice, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Réservations | Admin" };

const STATUSES = ["PENDING", "CONFIRMED", "CANCELLED", "USED", "EXPIRED"] as const;

const STATUS_LABEL: Record<string, { label: string; color: "yellow" | "green" | "red" | "blue" | "gray" }> = {
  PENDING:   { label: "En attente",  color: "yellow" },
  CONFIRMED: { label: "Confirmée",   color: "green"  },
  CANCELLED: { label: "Annulée",     color: "red"    },
  USED:      { label: "Utilisée",    color: "blue"   },
  EXPIRED:   { label: "Expirée",     color: "gray"   },
};

export default async function AdminReservationsPage({
  searchParams,
}: {
  searchParams: { status?: string; page?: string };
}) {
  await requireRole("ADMIN");

  const status = STATUSES.includes(searchParams.status as (typeof STATUSES)[number])
    ? (searchParams.status as (typeof STATUSES)[number])
    : undefined;
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const perPage = 25;

  const where = status ? { status } : {};

  const [reservations, total, counts] = await Promise.all([
    db.reservation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true, status: true, passengerName: true, passengerPhone: true,
        totalPrice: true, createdAt: true,
        seat: { select: { seatNumber: true, seatClass: true } },
        trip: {
          select: {
            departureTime: true,
            route: { select: { origin: true, destination: true } },
          },
        },
        ticket: { select: { ticketNumber: true } },
      },
    }),
    db.reservation.count({ where }),
    Promise.all(
      STATUSES.map(async (s) => ({ status: s, count: await db.reservation.count({ where: { status: s } }) }))
    ),
  ]);

  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Toutes les réservations</h1>
        <p className="mt-1 text-sm text-gray-500">{total} réservation(s) au total</p>
      </div>

      {/* Filtres statut */}
      <div className="flex flex-wrap gap-2">
        <a
          href="/admin/reservations"
          className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
            !status ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Tous ({counts.reduce((s, c) => s + c.count, 0)})
        </a>
        {counts.map(({ status: s, count }) => (
          <a
            key={s}
            href={`/admin/reservations?status=${s}`}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              status === s ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {STATUS_LABEL[s].label} ({count})
          </a>
        ))}
      </div>

      {/* Table desktop */}
      <div className="card overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                {["Passager", "Trajet", "Départ", "Siège", "Montant", "Ticket", "Statut", "Date résa"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {reservations.map((r) => {
                const cfg = STATUS_LABEL[r.status];
                return (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-gray-900">{r.passengerName}</p>
                      {r.passengerPhone && <p className="text-xs text-gray-400">{r.passengerPhone}</p>}
                    </td>
                    <td className="px-5 py-3 text-gray-700">
                      {r.trip.route.origin} → {r.trip.route.destination}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-gray-600">
                      {formatDate(r.trip.departureTime)}
                    </td>
                    <td className="px-5 py-3">
                      <span className="font-mono text-xs font-bold text-gray-700">{r.seat.seatNumber}</span>
                      {r.seat.seatClass !== "STANDARD" && (
                        <span className="ml-1 text-xs text-gray-400">{r.seat.seatClass}</span>
                      )}
                    </td>
                    <td className="px-5 py-3 font-semibold text-gray-900">{formatPrice(r.totalPrice)}</td>
                    <td className="px-5 py-3 font-mono text-xs text-gray-500">
                      {r.ticket?.ticketNumber ?? "—"}
                    </td>
                    <td className="px-5 py-3">
                      <Badge color={cfg.color}>{cfg.label}</Badge>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-xs text-gray-400">
                      {formatDate(r.createdAt)}
                    </td>
                  </tr>
                );
              })}
              {reservations.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-16 text-center text-sm text-gray-400">
                    Aucune réservation{status ? ` avec le statut "${STATUS_LABEL[status]?.label}"` : ""}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Cards mobile */}
        <div className="divide-y divide-gray-100 md:hidden">
          {reservations.map((r) => {
            const cfg = STATUS_LABEL[r.status];
            return (
              <div key={r.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-gray-900">{r.passengerName}</p>
                    <p className="text-xs text-gray-500">{r.trip.route.origin} → {r.trip.route.destination}</p>
                  </div>
                  <Badge color={cfg.color}>{cfg.label}</Badge>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                  <span>Siège {r.seat.seatNumber}</span>
                  <span>{formatPrice(r.totalPrice)}</span>
                  <span>{formatDate(r.trip.departureTime)}</span>
                </div>
              </div>
            );
          })}
          {reservations.length === 0 && (
            <p className="px-4 py-16 text-center text-sm text-gray-400">Aucune réservation.</p>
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
                href={`/admin/reservations?${status ? `status=${status}&` : ""}page=${page - 1}`}
                className="rounded-full border border-gray-200 px-4 py-1.5 font-semibold hover:bg-gray-50"
              >
                ← Précédent
              </a>
            )}
            {page < totalPages && (
              <a
                href={`/admin/reservations?${status ? `status=${status}&` : ""}page=${page + 1}`}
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
