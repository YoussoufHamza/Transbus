import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { db } from "@/lib/db";
import { generateTicketNumber } from "@/lib/utils";

// FedaPay sends POST webhooks for transaction status changes
export async function POST(req: NextRequest) {
  const webhookSecret = process.env.FEDAPAY_WEBHOOK_SECRET;

  // Verify FedaPay webhook signature if secret is configured
  if (webhookSecret) {
    const signature = req.headers.get("x-fedapay-signature") ?? "";
    const rawBody = await req.text();
    const expected = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
    try {
      const sigBuffer = Buffer.from(signature.length > 0 ? signature : " ");
      const expBuffer = Buffer.from(expected);
      if (sigBuffer.length !== expBuffer.length || !timingSafeEqual(sigBuffer, expBuffer)) {
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    let body: { name?: string; data?: { object?: { id?: number; status?: string } } };
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
    return handleWebhook(body);
  }

  let body: {
    name?: string;
    data?: { object?: { id?: number; status?: string } };
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  return handleWebhook(body);
}

async function handleWebhook(body: {
  name?: string;
  data?: { object?: { id?: number; status?: string } };
}) {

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
    const qrPayload = JSON.stringify({ ticket: ticketNumber, trip: reservation.tripId, seat: reservation.seatId });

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
