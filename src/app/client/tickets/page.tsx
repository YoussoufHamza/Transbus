import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { formatDate, formatPrice } from "@/lib/utils";
import { Ticket, MapPin, CalendarDays, CheckCircle2, XCircle, QrCode, ChevronRight } from "lucide-react";

export const metadata: Metadata = { title: "Mes tickets — Espace client" };

const TICKET_BADGES: Record<string, { label: string; className: string; Icon: React.ElementType }> = {
  ISSUED:    { label: "Valide",     className: "bg-green-100 text-green-700 border-green-200", Icon: CheckCircle2 },
  VALIDATED: { label: "Validé",    className: "bg-blue-100 text-blue-700 border-blue-200",   Icon: CheckCircle2 },
  CANCELLED: { label: "Annulé",    className: "bg-red-100 text-red-700 border-red-200",       Icon: XCircle },
  REFUNDED:  { label: "Remboursé", className: "bg-gray-100 text-gray-600 border-gray-200",   Icon: XCircle },
};

export default async function MyTicketsPage() {
  const session = await requireRole("CLIENT");

  const reservations = await db.reservation.findMany({
    where: {
      userId: session.user.id as string,
      ticket: { isNot: null },
    },
    orderBy: { createdAt: "desc" },
    include: {
      ticket: {
        select: { id: true, ticketNumber: true, status: true, issuedAt: true },
      },
      trip: {
        select: {
          departureTime: true,
          route: { select: { origin: true, destination: true } },
        },
      },
      seat: { select: { seatNumber: true, seatClass: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-gray-900">Mes tickets</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          {reservations.length} ticket{reservations.length > 1 ? "s" : ""} émis
        </p>
      </div>

      {reservations.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <Ticket className="mb-4 h-12 w-12 text-gray-200" />
          <h3 className="font-bold text-gray-700">Aucun ticket</h3>
          <p className="mt-1 text-sm text-gray-400">
            Vos tickets apparaîtront ici après confirmation d'une réservation.
          </p>
          <Link
            href="/voyages"
            className="mt-4 rounded-full bg-brand-700 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-800 transition-colors"
          >
            Réserver un voyage
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {reservations.map((r) => {
            if (!r.ticket) return null;
            const badge = TICKET_BADGES[r.ticket.status] ?? TICKET_BADGES.ISSUED;
            const BadgeIcon = badge.Icon;
            const isPast = new Date(r.trip.departureTime) < new Date();

            return (
              <Link
                key={r.ticket.id}
                href={`/client/tickets/${r.id}`}
                className="card flex items-center gap-4 p-5 hover:border-brand-200 hover:shadow-sm transition-all group"
              >
                {/* QR icon */}
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-50 border border-gray-100">
                  <QrCode className="h-6 w-6 text-gray-400" />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900">
                    {r.trip.route.origin} → {r.trip.route.destination}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" />
                      {formatDate(r.trip.departureTime, { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      Place {r.seat.seatNumber}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-gray-400">
                    {r.ticket.ticketNumber}
                  </p>
                </div>

                <div className="shrink-0 flex flex-col items-end gap-2">
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold ${badge.className}`}>
                    <BadgeIcon className="h-3 w-3" />
                    {badge.label}
                  </span>
                  {isPast && (
                    <span className="text-[10px] text-gray-400">Voyage passé</span>
                  )}
                  <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-brand-600 transition-colors" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
