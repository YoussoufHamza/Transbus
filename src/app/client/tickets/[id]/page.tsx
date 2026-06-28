import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, CalendarCheck } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { TicketCard } from "@/components/tickets/TicketCard";
import type { TicketData } from "@/components/tickets/TicketCard";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  return { title: `Ticket — Espace client` };
}

export default async function ClientTicketPage({ params }: { params: { id: string } }) {
  const session = await requireRole("CLIENT");

  const reservation = await db.reservation.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      userId: true,
      status: true,
      passengerName: true,
      passengerPhone: true,
      totalPrice: true,
      ticket: {
        select: {
          id: true,
          ticketNumber: true,
          qrCode: true,
          status: true,
          issuedAt: true,
        },
      },
      seat: { select: { seatNumber: true, seatClass: true } },
      trip: {
        select: {
          id: true,
          departureTime: true,
          arrivalTime: true,
          route: {
            select: { origin: true, destination: true, distance: true, duration: true },
          },
          bus: {
            select: { brand: true, model: true, plateNumber: true },
          },
        },
      },
    },
  });

  if (!reservation) notFound();
  if (reservation.userId !== (session.user.id as string)) notFound();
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
          href={`/client/reservations/${reservation.id}`}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Détails de la réservation
        </Link>
        <Link
          href="/client/tickets"
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors"
        >
          <CalendarCheck className="h-4 w-4" />
          Tous mes tickets
        </Link>
      </div>

      {/* Titre */}
      <div className="no-print">
        <h1 className="text-xl font-extrabold text-gray-900">Votre billet électronique</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Présentez ce billet (imprimé ou sur votre téléphone) lors de l'embarquement.
        </p>
      </div>

      {/* Ticket avec QR Code */}
      <TicketCard ticket={ticketData} />
    </div>
  );
}
