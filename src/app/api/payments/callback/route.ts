import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { retrieveFedaPayTransaction } from "@/lib/fedapay";
import { generateTicketNumber } from "@/lib/utils";

// FedaPay redirects the browser here after payment (GET)
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const reservationId = searchParams.get("reservation_id");

  if (!reservationId) {
    return NextResponse.redirect(new URL("/voyages?payment=error", req.url));
  }

  const reservation = await db.reservation.findUnique({
    where: { id: reservationId },
    select: {
      id: true,
      status: true,
      tripId: true,
      seatId: true,
      payment: { select: { id: true, reference: true, status: true } },
    },
  });

  if (!reservation) {
    return NextResponse.redirect(new URL("/voyages?payment=error", req.url));
  }

  // Already confirmed (e.g. webhook arrived first)
  if (reservation.status === "CONFIRMED") {
    return NextResponse.redirect(new URL(`/reservation/${reservationId}`, req.url));
  }

  // Try to verify via FedaPay API
  const fedapayId = reservation.payment?.reference
    ? parseInt(reservation.payment.reference, 10)
    : null;

  if (fedapayId && !isNaN(fedapayId)) {
    try {
      const transaction = await retrieveFedaPayTransaction(fedapayId);

      if (transaction.status === "approved") {
        await confirmAndIssueTicket(reservationId, reservation.payment!.id, reservation.tripId, reservation.seatId);
        return NextResponse.redirect(new URL(`/reservation/${reservationId}`, req.url));
      }

      if (transaction.status === "declined" || transaction.status === "cancelled") {
        await db.$transaction([
          db.reservation.update({ where: { id: reservationId }, data: { status: "CANCELLED" } }),
          db.payment.update({ where: { id: reservation.payment!.id }, data: { status: "FAILED" } }),
        ]);
        return NextResponse.redirect(
          new URL(`/reservation/${reservationId}`, req.url)
        );
      }
    } catch (err) {
      console.error("[FedaPay callback verify]", err);
    }
  }

  // Pending or unknown — show the reservation page (PENDING state)
  return NextResponse.redirect(new URL(`/reservation/${reservationId}`, req.url));
}

async function confirmAndIssueTicket(
  reservationId: string,
  paymentId: string,
  tripId: string,
  seatId: string
) {
  const ticketNumber = generateTicketNumber();
  const qrPayload = JSON.stringify({ ticket: ticketNumber, trip: tripId, seat: seatId });

  await db.$transaction(async (tx) => {
    // Only confirm if still PENDING — prevents double-ticket when webhook and callback race
    const updated = await tx.reservation.updateMany({
      where: { id: reservationId, status: "PENDING" },
      data: { status: "CONFIRMED" },
    });
    if (updated.count === 0) return; // webhook already handled it

    const existingTicket = await tx.ticket.findUnique({ where: { reservationId } });
    if (existingTicket) return;

    await tx.ticket.create({
      data: { reservationId, ticketNumber, qrCode: qrPayload, status: "ISSUED" },
    });
    await tx.payment.update({
      where: { id: paymentId },
      data: { status: "COMPLETED", paidAt: new Date() },
    });
  });
}
