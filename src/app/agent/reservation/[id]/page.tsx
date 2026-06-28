import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2, ArrowLeft, Printer, Search, MapPin, Clock, Bus, Tag } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { formatDate, formatPrice } from "@/lib/utils";
import { TicketCard } from "@/components/tickets/TicketCard";
import type { TicketData } from "@/components/tickets/TicketCard";

export const metadata: Metadata = { title: "Confirmation réservation — Agent" };

export default async function AgentReservationConfirmPage({ params }: { params: { id: string } }) {
  const session = await requireRole("AGENT");

  const reservation = await db.reservation.findUnique({
    where: { id: params.id },
    select: {
      id: true, status: true, agentId: true,
      passengerName: true, passengerPhone: true, passengerEmail: true,
      totalPrice: true, createdAt: true,
      seat: { select: { seatNumber: true, seatClass: true } },
      ticket: { select: { id: true, ticketNumber: true, status: true, issuedAt: true } },
      trip: {
        select: {
          id: true, departureTime: true, arrivalTime: true, status: true,
          route: { select: { origin: true, destination: true, distance: true, duration: true } },
          bus: { select: { brand: true, model: true, plateNumber: true } },
        },
      },
    },
  });

  if (!reservation) notFound();
  // Seul l'agent qui a créé la réservation peut voir cette page (ou un admin)
  if (reservation.agentId !== (session.user.id as string)) notFound();
  if (!reservation.ticket) notFound();

  const ticketData: TicketData = {
    id: reservation.ticket.id,
    ticketNumber: reservation.ticket.ticketNumber,
    ticketStatus: reservation.ticket.status,
    issuedAt: reservation.ticket.issuedAt,
    reservationId: reservation.id,
    passengerName: reservation.passengerName,
    passengerPhone: reservation.passengerPhone,
    totalPrice: reservation.totalPrice,
    seat: reservation.seat,
    trip: {
      id: reservation.trip.id,
      departureTime: reservation.trip.departureTime,
      arrivalTime: reservation.trip.arrivalTime,
      route: reservation.trip.route,
      bus: reservation.trip.bus,
    },
  };

  return (
    <div className="space-y-6">
      {/* Navigation — masquée à l'impression */}
      <div className="no-print flex items-center justify-between">
        <Link
          href="/agent/voyages"
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux voyages
        </Link>
        <Link
          href="/agent/dashboard"
          className="flex items-center gap-2 text-sm text-amber-600 font-semibold hover:text-amber-700 transition-colors"
        >
          Tableau de bord
        </Link>
      </div>

      {/* Bannière succès */}
      <div className="no-print rounded-xl border border-green-200 bg-green-50 px-5 py-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-6 w-6 shrink-0 text-green-600" />
          <div>
            <p className="font-bold text-green-800">Réservation confirmée !</p>
            <p className="text-sm text-green-600">
              Ticket {reservation.ticket.ticketNumber} émis pour{" "}
              <strong>{reservation.passengerName}</strong> —{" "}
              {reservation.trip.route.origin} → {reservation.trip.route.destination},{" "}
              le {formatDate(reservation.trip.departureTime, { dateStyle: "medium" })}.
            </p>
          </div>
        </div>
      </div>

      {/* Titre */}
      <div className="no-print">
        <h1 className="text-xl font-extrabold text-gray-900">Billet émis</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Imprimez ou remettez ce billet au client.
        </p>
      </div>

      {/* Ticket */}
      <TicketCard ticket={ticketData} />

      {/* Actions rapides */}
      <div className="no-print flex flex-wrap gap-3">
        <Link
          href="/agent/voyages"
          className="flex items-center gap-2 rounded-full bg-amber-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-700 transition-colors"
        >
          <Search className="h-4 w-4" />
          Nouvelle réservation
        </Link>
        <Link
          href="/agent/dashboard"
          className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
        >
          Tableau de bord
        </Link>
      </div>
    </div>
  );
}
