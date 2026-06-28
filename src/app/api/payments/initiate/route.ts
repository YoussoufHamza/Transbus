import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { createFedaPayTransaction } from "@/lib/fedapay";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  let body: { reservationId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const { reservationId } = body;
  if (!reservationId) {
    return NextResponse.json({ error: "reservationId manquant." }, { status: 400 });
  }

  // Load reservation to build FedaPay transaction
  const reservation = await db.reservation.findUnique({
    where: { id: reservationId, userId: session.user.id },
    select: {
      id: true,
      totalPrice: true,
      passengerName: true,
      passengerPhone: true,
      passengerEmail: true,
      status: true,
      payment: { select: { id: true, method: true } },
      trip: {
        select: {
          id: true,
          route: { select: { origin: true, destination: true } },
        },
      },
    },
  });

  if (!reservation) {
    return NextResponse.json({ error: "Réservation introuvable." }, { status: 404 });
  }
  if (reservation.status !== "PENDING") {
    return NextResponse.json({ error: "Réservation déjà confirmée ou expirée." }, { status: 400 });
  }
  if (reservation.payment?.method !== "MOBILE_MONEY") {
    return NextResponse.json({ error: "Cette réservation n'est pas en paiement Mobile Money." }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const callbackUrl = `${appUrl}/api/payments/callback?reservation_id=${reservationId}`;

  try {
    const { transaction, checkoutUrl } = await createFedaPayTransaction({
      amount: reservation.totalPrice,
      description: `Billet TransBus — ${reservation.trip.route.origin} → ${reservation.trip.route.destination}`,
      callbackUrl,
      customer: {
        firstname: reservation.passengerName,
        lastname: "",
        email: reservation.passengerEmail ?? undefined,
        phone: reservation.passengerPhone ?? undefined,
      },
    });

    // Store FedaPay transaction ID in payment.reference
    await db.payment.update({
      where: { reservationId },
      data: { reference: transaction.id.toString() },
    });

    return NextResponse.json({ checkoutUrl });
  } catch (err) {
    console.error("[FedaPay initiate]", err);
    return NextResponse.json(
      { error: "Erreur lors de l'initialisation du paiement." },
      { status: 500 }
    );
  }
}
