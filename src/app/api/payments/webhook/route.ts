import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateTicketNumber } from "@/lib/utils";

// FedaPay sends POST webhooks for transaction status changes
export async function POST(req: NextRequest) {
  let body: {
    name?: string;
    data?: { object?: { id?: number; status?: string } };
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const eventName = body?.name;
  const transaction = body?.data?.object;

  if (!transaction?.id) {
    return NextResponse.json({ received: true });
  }

  const fedapayId = transaction.id.toString();

  // Find payment by FedaPay transaction reference
  const payment = await db.payment.findFirst({
    where: { reference: fedapayId },
    select: {
      id: true,
      status: true,
      reservation: {
        select: {
          id: true,
          status: true,
          tripId: true,
          seatId: true,
        },
      },
    },
  });

  if (!payment || !payment.reservation) {
    return NextResponse.json({ received: true });
  }

  const { reservation } = payment;

  if (eventName === "transaction.approved" && reservation.status === "PENDING") {
    const ticketNumber = generateTicketNumber();
    const qrPayload = Buffer.from(
      JSON.stringify({ ticket: ticketNumber, trip: reservation.tripId, seat: reservation.seatId })
    ).toString("base64url");

    await db.$transaction([
      db.reservation.update({
        where: { id: reservation.id },
        data: { status: "CONFIRMED" },
      }),
      db.ticket.create({
        data: {
          reservationId: reservation.id,
          ticketNumber,
          qrCode: qrPayload,
          status: "ISSUED",
        },
      }),
      db.payment.update({
        where: { id: payment.id },
        data: { status: "COMPLETED", paidAt: new Date() },
      }),
    ]);

    console.log(`[FedaPay webhook] Reservation ${reservation.id} confirmed, ticket: ${ticketNumber}`);
  }

  if (
    (eventName === "transaction.declined" || eventName === "transaction.cancelled") &&
    reservation.status === "PENDING"
  ) {
    await db.$transaction([
      db.reservation.update({
        where: { id: reservation.id },
        data: { status: "CANCELLED" },
      }),
      db.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      }),
    ]);

    console.log(`[FedaPay webhook] Reservation ${reservation.id} ${eventName}`);
  }

  return NextResponse.json({ received: true });
}
