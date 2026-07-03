"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { generateTicketNumber } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import type {
  ApiResponse,
  CreateReservationDTO,
  ReservationWithDetails,
} from "@/types";

export async function createReservation(
  dto: CreateReservationDTO
): Promise<ApiResponse<ReservationWithDetails>> {
  try {
    const trip = await db.trip.findUnique({
      where: { id: dto.tripId },
      include: { bus: true, route: true },
    });

    if (!trip) return { success: false, error: "Voyage introuvable." };
    if (!["SCHEDULED", "BOARDING"].includes(trip.status)) {
      return { success: false, error: "Ce voyage n'accepte plus de réservations." };
    }

    const seat = await db.seat.findFirst({
      where: { id: dto.seatId, busId: trip.busId, isActive: true },
    });
    if (!seat) return { success: false, error: "Siège introuvable ou inactif." };

    const existingReservation = await db.reservation.findFirst({
      where: {
        tripId: dto.tripId,
        seatId: dto.seatId,
        status: { in: ["PENDING", "CONFIRMED"] },
      },
    });
    if (existingReservation) {
      return { success: false, error: "Ce siège est déjà réservé pour ce voyage." };
    }

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    const reservation = await db.reservation.create({
      data: {
        tripId: dto.tripId,
        userId: dto.userId,
        seatId: dto.seatId,
        agentId: dto.agentId,
        passengerName: dto.passengerName,
        passengerPhone: dto.passengerPhone,
        passengerEmail: dto.passengerEmail,
        totalPrice: trip.discountPrice ?? trip.price,
        status: "PENDING",
        expiresAt,
      },
      include: {
        trip: {
          include: {
            route: true,
            bus: { include: { seats: true } },
            driverProfile: {
              include: { user: { select: { id: true, name: true, phone: true } } },
            },
            reservations: {
              where: { status: { in: ["PENDING", "CONFIRMED"] } },
              select: { seatId: true, status: true },
            },
          },
        },
        user: { select: { id: true, name: true, email: true, phone: true } },
        seat: true,
        ticket: true,
        payment: true,
      },
    });

    await db.notification.create({
      data: {
        userId: dto.userId,
        type: "BOOKING_CONFIRMATION",
        title: "Réservation créée",
        message: `Votre réservation ${trip.route.origin} → ${trip.route.destination} est en attente de paiement.`,
        metadata: { reservationId: reservation.id },
      },
    });

    return { success: true, data: reservation as ReservationWithDetails, message: "Réservation créée avec succès." };
  } catch (error) {
    console.error("[createReservation]", error);
    return { success: false, error: "Erreur lors de la création de la réservation." };
  }
}

export async function confirmReservation(
  reservationId: string
): Promise<ApiResponse<ReservationWithDetails>> {
  try {
    const reservation = await db.reservation.findUnique({
      where: { id: reservationId },
      include: { trip: { include: { route: true } } },
    });

    if (!reservation) return { success: false, error: "Réservation introuvable." };
    if (reservation.status === "CONFIRMED") {
      return { success: false, error: "Cette réservation est déjà confirmée." };
    }
    if (reservation.status !== "PENDING") {
      return { success: false, error: "Cette réservation ne peut pas être confirmée." };
    }

    const ticketNumber = generateTicketNumber();
    const qrPayload = JSON.stringify({ ticket: ticketNumber, trip: reservation.tripId, seat: reservation.seatId });

    const updated = await db.reservation.update({
      where: { id: reservationId },
      data: {
        status: "CONFIRMED",
        ticket: {
          create: {
            ticketNumber,
            qrCode: qrPayload,
            status: "ISSUED",
          },
        },
      },
      include: {
        trip: {
          include: {
            route: true,
            bus: { include: { seats: true } },
            driverProfile: {
              include: { user: { select: { id: true, name: true, phone: true } } },
            },
            reservations: {
              where: { status: { in: ["PENDING", "CONFIRMED"] } },
              select: { seatId: true, status: true },
            },
          },
        },
        user: { select: { id: true, name: true, email: true, phone: true } },
        seat: true,
        ticket: true,
        payment: true,
      },
    });

    await db.notification.create({
      data: {
        userId: reservation.userId,
        type: "BOOKING_CONFIRMATION",
        title: "Réservation confirmée !",
        message: `Votre ticket #${ticketNumber} est prêt. Bon voyage !`,
        metadata: { ticketNumber, reservationId },
      },
    });

    return {
      success: true,
      data: updated as ReservationWithDetails,
      message: "Réservation confirmée et ticket émis.",
    };
  } catch (error) {
    console.error("[confirmReservation]", error);
    return { success: false, error: "Erreur lors de la confirmation de la réservation." };
  }
}

export async function cancelReservation(
  reservationId: string,
  userId: string
): Promise<ApiResponse<{ id: string }>> {
  try {
    const reservation = await db.reservation.findUnique({
      where: { id: reservationId },
    });

    if (!reservation) return { success: false, error: "Réservation introuvable." };
    if (reservation.userId !== userId) {
      return { success: false, error: "Accès non autorisé." };
    }
    if (!["PENDING", "CONFIRMED"].includes(reservation.status)) {
      return { success: false, error: "Cette réservation ne peut pas être annulée." };
    }

    await db.reservation.update({
      where: { id: reservationId },
      data: {
        status: "CANCELLED",
        ticket: reservation.status === "CONFIRMED"
          ? { update: { status: "CANCELLED", cancelledAt: new Date() } }
          : undefined,
      },
    });

    await db.notification.create({
      data: {
        userId,
        type: "BOOKING_CANCELLATION",
        title: "Réservation annulée",
        message: "Votre réservation a été annulée avec succès.",
        metadata: { reservationId },
      },
    });

    return { success: true, data: { id: reservationId }, message: "Réservation annulée." };
  } catch (error) {
    console.error("[cancelReservation]", error);
    return { success: false, error: "Erreur lors de l'annulation de la réservation." };
  }
}

export async function getUserReservations(
  userId: string
): Promise<ApiResponse<ReservationWithDetails[]>> {
  try {
    const reservations = await db.reservation.findMany({
      where: { userId },
      include: {
        trip: {
          include: {
            route: true,
            bus: { include: { seats: true } },
            driverProfile: {
              include: { user: { select: { id: true, name: true, phone: true } } },
            },
            reservations: {
              where: { status: { in: ["PENDING", "CONFIRMED"] } },
              select: { seatId: true, status: true },
            },
          },
        },
        user: { select: { id: true, name: true, email: true, phone: true } },
        seat: true,
        ticket: true,
        payment: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: reservations as ReservationWithDetails[] };
  } catch (error) {
    console.error("[getUserReservations]", error);
    return { success: false, error: "Erreur lors de la récupération des réservations." };
  }
}

// ─── Client booking (transaction-safe) ───────────────────────────────────────

export type BookingResult = {
  id: string;
  ticketNumber: string;
  passengerName: string;
  totalPrice: number;
  seatNumber: string;
  seatClass: string;
  tripOrigin: string;
  tripDestination: string;
  departureTime: Date;
  arrivalTime: Date | null;
};

function buildQrPayload(ticketNumber: string, tripId: string, seatId: string): string {
  return JSON.stringify({ ticket: ticketNumber, trip: tripId, seat: seatId });
}

export async function bookSeat(
  tripId: string,
  seatId: string
): Promise<ApiResponse<BookingResult>> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Vous devez être connecté pour réserver." };
  }
  const userId = session.user.id as string;

  // Pre-checks outside transaction (fast fail)
  const trip = await db.trip.findUnique({
    where: { id: tripId },
    select: { status: true, busId: true, price: true, discountPrice: true },
  });
  if (!trip) return { success: false, error: "Voyage introuvable." };
  if (!["SCHEDULED", "BOARDING"].includes(trip.status)) {
    return { success: false, error: "Ce voyage n'accepte plus de réservations." };
  }
  const seat = await db.seat.findFirst({
    where: { id: seatId, busId: trip.busId, isActive: true },
  });
  if (!seat) return { success: false, error: "Place introuvable ou inactive." };

  try {
    const result = await db.$transaction(async (tx) => {
      // Double-booking guard inside transaction (race-condition-safe)
      const seatTaken = await tx.reservation.findFirst({
        where: {
          tripId, seatId,
          OR: [
            { status: "CONFIRMED" },
            { status: "PENDING", expiresAt: { gt: new Date() } },
            { status: "PENDING", expiresAt: null },
          ],
        },
      });
      if (seatTaken) throw Object.assign(new Error(), { code: "SEAT_TAKEN" });

      const alreadyBooked = await tx.reservation.findFirst({
        where: {
          tripId, userId,
          OR: [
            { status: "CONFIRMED" },
            { status: "PENDING", expiresAt: { gt: new Date() } },
            { status: "PENDING", expiresAt: null },
          ],
        },
      });
      if (alreadyBooked) throw Object.assign(new Error(), { code: "ALREADY_RESERVED" });

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true, phone: true },
      });
      if (!user) throw Object.assign(new Error(), { code: "USER_NOT_FOUND" });

      const finalPrice = trip.discountPrice ?? trip.price;
      const ticketNumber = generateTicketNumber();
      const qrCode = buildQrPayload(ticketNumber, tripId, seatId);

      const reservation = await tx.reservation.create({
        data: {
          tripId,
          seatId,
          userId,
          status: "CONFIRMED",
          passengerName: user.name,
          passengerPhone: user.phone ?? null,
          passengerEmail: user.email,
          totalPrice: finalPrice,
          ticket: {
            create: { ticketNumber, qrCode, status: "ISSUED" },
          },
        },
        include: {
          seat: { select: { seatNumber: true, seatClass: true } },
          trip: {
            select: {
              departureTime: true,
              arrivalTime: true,
              route: { select: { origin: true, destination: true } },
            },
          },
        },
      });

      return {
        id: reservation.id,
        ticketNumber,
        passengerName: user.name,
        totalPrice: finalPrice,
        seatNumber: reservation.seat.seatNumber,
        seatClass: reservation.seat.seatClass,
        tripOrigin: reservation.trip.route.origin,
        tripDestination: reservation.trip.route.destination,
        departureTime: reservation.trip.departureTime,
        arrivalTime: reservation.trip.arrivalTime,
      };
    });

    revalidatePath(`/voyages/${tripId}`);
    return { success: true, data: result, message: "Réservation confirmée !" };
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "SEAT_TAKEN" || code === "P2002") {
      return { success: false, error: "Cette place vient d'être réservée. Choisissez-en une autre." };
    }
    if (code === "ALREADY_RESERVED") {
      return { success: false, error: "Vous avez déjà une réservation active pour ce voyage." };
    }
    return { success: false, error: "Erreur lors de la réservation. Veuillez réessayer." };
  }
}

// ─── Client checkout with payment method choice ───────────────────────────────

export interface CheckoutInput {
  tripId: string;
  seatId: string;
  passengerName: string;
  passengerPhone: string;
  paymentMethod: "CASH" | "MOBILE_MONEY";
  paymentReference?: string;
}

export type CheckoutResult = {
  reservationId: string;
  paymentMethod: "CASH" | "MOBILE_MONEY";
  totalPrice: number;
  passengerName: string;
  tripOrigin: string;
  tripDestination: string;
  departureTime: Date;
};

export async function checkoutSeat(
  input: CheckoutInput
): Promise<ApiResponse<CheckoutResult>> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Vous devez être connecté pour réserver." };
  }
  const userId = session.user.id as string;

  const trip = await db.trip.findUnique({
    where: { id: input.tripId },
    select: { status: true, busId: true, price: true, discountPrice: true },
  });
  if (!trip) return { success: false, error: "Voyage introuvable." };
  if (!["SCHEDULED", "BOARDING"].includes(trip.status)) {
    return { success: false, error: "Ce voyage n'accepte plus de réservations." };
  }

  const seat = await db.seat.findFirst({
    where: { id: input.seatId, busId: trip.busId, isActive: true },
  });
  if (!seat) return { success: false, error: "Place introuvable ou inactive." };

  try {
    const result = await db.$transaction(async (tx) => {
      const seatTaken = await tx.reservation.findFirst({
        where: {
          tripId: input.tripId, seatId: input.seatId,
          OR: [
            { status: "CONFIRMED" },
            { status: "PENDING", expiresAt: { gt: new Date() } },
            { status: "PENDING", expiresAt: null },
          ],
        },
      });
      if (seatTaken) throw Object.assign(new Error(), { code: "SEAT_TAKEN" });

      const alreadyBooked = await tx.reservation.findFirst({
        where: {
          tripId: input.tripId, userId,
          OR: [
            { status: "CONFIRMED" },
            { status: "PENDING", expiresAt: { gt: new Date() } },
            { status: "PENDING", expiresAt: null },
          ],
        },
      });
      if (alreadyBooked) throw Object.assign(new Error(), { code: "ALREADY_RESERVED" });

      const finalPrice = trip.discountPrice ?? trip.price;

      const reservation = await tx.reservation.create({
        data: {
          tripId: input.tripId,
          seatId: input.seatId,
          userId,
          status: "PENDING",
          passengerName: input.passengerName,
          passengerPhone: input.passengerPhone || null,
          totalPrice: finalPrice,
          expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 heures
          payment: {
            create: {
              amount: finalPrice,
              method: input.paymentMethod,
              status: "PENDING",
              reference: input.paymentReference ?? null,
            },
          },
        },
        include: {
          trip: { select: { route: { select: { origin: true, destination: true } }, departureTime: true } },
        },
      });

      return {
        reservationId: reservation.id,
        paymentMethod: input.paymentMethod,
        totalPrice: finalPrice,
        passengerName: input.passengerName,
        tripOrigin: reservation.trip.route.origin,
        tripDestination: reservation.trip.route.destination,
        departureTime: reservation.trip.departureTime,
      };
    });

    revalidatePath(`/voyages/${input.tripId}`);
    return { success: true, data: result };
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "SEAT_TAKEN" || code === "P2002") {
      return { success: false, error: "Cette place vient d'être réservée. Choisissez-en une autre." };
    }
    if (code === "ALREADY_RESERVED") {
      return { success: false, error: "Vous avez déjà une réservation active pour ce voyage." };
    }
    return { success: false, error: "Erreur lors de la réservation. Veuillez réessayer." };
  }
}

// ─── Secrétaire: confirm pending reservation ──────────────────────────────────

export async function confirmReservationPayment(
  reservationId: string
): Promise<ApiResponse<{ ticketNumber: string }>> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: "Non autorisé." };
  const allowed = ["SECRETAIRE", "AGENT", "ADMIN"];
  if (!allowed.includes(session.user.role as string)) return { success: false, error: "Non autorisé." };

  const reservation = await db.reservation.findUnique({
    where: { id: reservationId },
    select: { status: true, tripId: true, seatId: true, userId: true, payment: true },
  });
  if (!reservation) return { success: false, error: "Réservation introuvable." };
  if (reservation.status !== "PENDING") {
    return { success: false, error: "Cette réservation n'est pas en attente." };
  }

  const ticketNumber = generateTicketNumber();
  const qrCode = buildQrPayload(ticketNumber, reservation.tripId, reservation.seatId);

  await db.$transaction([
    db.reservation.update({
      where: { id: reservationId },
      data: { status: "CONFIRMED", agentId: session.user.id },
    }),
    db.ticket.create({
      data: { reservationId, ticketNumber, qrCode, status: "ISSUED" },
    }),
    ...(reservation.payment
      ? [db.payment.update({
          where: { id: reservation.payment.id },
          data: { status: "COMPLETED", paidAt: new Date() },
        })]
      : []),
  ]);

  revalidatePath("/secretaire/reservations");
  return { success: true, data: { ticketNumber }, message: "Paiement confirmé, ticket émis." };
}

// ─── Get pending reservations (for secrétaire) ────────────────────────────────

export async function getPendingReservations() {
  const session = await auth();
  if (!session?.user?.id) return { success: false as const, error: "Non autorisé." };
  const allowed = ["SECRETAIRE", "AGENT", "ADMIN"];
  if (!allowed.includes(session.user.role as string)) return { success: false as const, error: "Non autorisé." };

  const items = await db.reservation.findMany({
    where: { status: "PENDING", expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true, status: true, passengerName: true, passengerPhone: true,
      totalPrice: true, createdAt: true, expiresAt: true,
      seat: { select: { seatNumber: true, seatClass: true } },
      trip: { select: { departureTime: true, route: { select: { origin: true, destination: true } } } },
      payment: { select: { method: true, reference: true, status: true } },
    },
  });

  return { success: true as const, data: items };
}

export type MyReservationDetail = {
  id: string;
  status: string;
  passengerName: string;
  passengerPhone: string | null;
  passengerEmail: string | null;
  totalPrice: number;
  createdAt: Date;
  expiresAt: Date | null;
  payment: { method: string; reference: string | null; status: string } | null;
  seat: { seatNumber: string; seatClass: string };
  ticket: {
    ticketNumber: string;
    qrCode: string;
    status: string;
    issuedAt: Date;
  } | null;
  trip: {
    id: string;
    departureTime: Date;
    arrivalTime: Date | null;
    price: number;
    discountPrice: number | null;
    status: string;
    notes: string | null;
    route: { origin: string; destination: string; distance: number | null; duration: number | null };
    bus: { brand: string | null; model: string; plateNumber: string; amenities: string[] };
  };
};

export async function getMyReservation(
  reservationId: string
): Promise<ApiResponse<MyReservationDetail>> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: "Non autorisé." };

  try {
    const reservation = await db.reservation.findUnique({
      where: { id: reservationId },
      select: {
        id: true,
        status: true,
        passengerName: true,
        passengerPhone: true,
        passengerEmail: true,
        totalPrice: true,
        createdAt: true,
        expiresAt: true,
        userId: true,
        payment: { select: { method: true, reference: true, status: true } },
        seat: { select: { seatNumber: true, seatClass: true } },
        ticket: { select: { ticketNumber: true, qrCode: true, status: true, issuedAt: true } },
        trip: {
          select: {
            id: true,
            departureTime: true,
            arrivalTime: true,
            price: true,
            discountPrice: true,
            status: true,
            notes: true,
            route: { select: { origin: true, destination: true, distance: true, duration: true } },
            bus: { select: { brand: true, model: true, plateNumber: true, amenities: true } },
          },
        },
      },
    });

    if (!reservation) return { success: false, error: "Réservation introuvable." };
    if (reservation.userId !== (session.user.id as string)) {
      return { success: false, error: "Accès non autorisé." };
    }

    return { success: true, data: reservation as MyReservationDetail };
  } catch {
    return { success: false, error: "Erreur lors de la récupération de la réservation." };
  }
}
