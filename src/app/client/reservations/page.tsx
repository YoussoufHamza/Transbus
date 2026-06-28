import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { formatDate, formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { RESERVATION_STATUS_LABELS } from "@/lib/constants";
import { CalendarDays, MapPin, Ticket, Search, ChevronRight } from "lucide-react";

export const metadata: Metadata = { title: "Mes réservations — Espace client" };

const STATUS_FILTER_OPTIONS = [
  { label: "Toutes", value: "" },
  { label: "Confirmées", value: "CONFIRMED" },
  { label: "En attente", value: "PENDING" },
  { label: "Annulées", value: "CANCELLED" },
  { label: "Utilisées", value: "USED" },
];

interface Props {
  searchParams: { status?: string };
}

export default async function MyReservationsPage({ searchParams }: Props) {
  const session = await requireRole("CLIENT");
  const statusFilter = searchParams.status ?? "";

  const reservations = await db.reservation.findMany({
    where: {
      userId: session.user.id as string,
      ...(statusFilter ? { status: statusFilter as never } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      trip: {
        select: {
          id: true,
          departureTime: true,
          arrivalTime: true,
          status: true,
          route: { select: { origin: true, destination: true } },
          bus: { select: { model: true, brand: true } },
        },
      },
      seat: { select: { seatNumber: true, seatClass: true } },
      ticket: { select: { ticketNumber: true, status: true } },
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">Mes réservations</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {reservations.length} réservation{reservations.length > 1 ? "s" : ""}
          </p>
        </div>
        <Link
          href="/voyages"
          className="flex items-center gap-2 rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 transition-colors"
        >
          <Search className="h-4 w-4" />
          Nouveau voyage
        </Link>
      </div>

      {/* Filtres statut */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTER_OPTIONS.map(({ label, value }) => (
          <Link
            key={value}
            href={value ? `/client/reservations?status=${value}` : "/client/reservations"}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === value
                ? "bg-brand-700 text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:border-brand-300 hover:text-brand-700"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {/* Liste */}
      {reservations.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <Ticket className="mb-4 h-12 w-12 text-gray-200" />
          <h3 className="font-bold text-gray-700">Aucune réservation</h3>
          <p className="mt-1 text-sm text-gray-400">
            {statusFilter
              ? "Aucune réservation avec ce statut."
              : "Commencez par rechercher un voyage !"}
          </p>
          <Link
            href="/voyages"
            className="mt-4 rounded-full bg-brand-700 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-800 transition-colors"
          >
            Rechercher un voyage
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {reservations.map((r) => {
            const statusInfo = RESERVATION_STATUS_LABELS[r.status] ?? { label: r.status, color: "gray" };
            const isPast = new Date(r.trip.departureTime) < new Date();
            const isCancellable =
              ["PENDING", "CONFIRMED"].includes(r.status) &&
              !isPast &&
              !["ONGOING", "COMPLETED", "CANCELLED"].includes(r.trip.status);

            return (
              <Link
                key={r.id}
                href={`/client/reservations/${r.id}`}
                className="card flex items-start justify-between gap-4 p-5 hover:border-brand-200 hover:shadow-sm transition-all group"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50">
                    <MapPin className="h-5 w-5 text-brand-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900 truncate">
                      {r.trip.route.origin}{" "}
                      <span className="text-gray-400">→</span>{" "}
                      {r.trip.route.destination}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        {formatDate(r.trip.departureTime, { dateStyle: "medium", timeStyle: "short" })}
                      </span>
                      <span>Place {r.seat.seatNumber}</span>
                      {r.ticket && (
                        <span className="font-mono text-[10px] text-gray-400">
                          #{r.ticket.ticketNumber}
                        </span>
                      )}
                    </div>
                    {isPast && r.status !== "CANCELLED" && (
                      <p className="mt-1 text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Voyage passé</p>
                    )}
                    {isCancellable && (
                      <p className="mt-1 text-[10px] font-semibold text-orange-500 uppercase tracking-wide">Annulation possible</p>
                    )}
                  </div>
                </div>
                <div className="shrink-0 flex flex-col items-end gap-2">
                  <p className="font-bold text-gray-900">{formatPrice(r.totalPrice)}</p>
                  <Badge color={statusInfo.color as never}>{statusInfo.label}</Badge>
                  <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-brand-600 transition-colors mt-1" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
