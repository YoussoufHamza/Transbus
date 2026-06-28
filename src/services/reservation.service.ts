import { db } from "@/lib/db";
import { generateTicketNumber } from "@/lib/utils";
import type {
  ReservationWithDetails,
  CreateReservationDTO,
  CreatePaymentDTO,
} from "@/types";

export const reservationService = {
  async findByUser(userId: string): Promise<ReservationWithDetails[]> {
    return db.reservation.findMany({
      where: { userId },
      include: {
        trip: {
          include: {
            route: true,
            bus: { include: { seats: true } },
            driverProfile: { include: { user: { select: { id: true, name: true, phone: true } } } },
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
    }) as Promise<ReservationWithDetails[]>;
  },

  async findById(id: string): Promise<ReservationWithDetails | null> {
    return db.reservation.findUnique({
      where: { id },
      include: {
        trip: {
          include: {
            route: true,
            bus: { include: { seats: true } },
            driverProfile: { include: { user: { select: { id: true, name: true, phone: true } } } },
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
    }) as Promise<ReservationWithDetails | null>;
  },

  async create(dto: CreateReservationDTO): Promise<ReservationWithDetails> {
    const trip = await db.trip.findUniqueOrThrow({ where: { id: dto.tripId } });

    const existing = await db.reservation.findFirst({
      where: { tripId: dto.tripId, seatId: dto.seatId, status: { in: ["PENDING", "CONFIRMED"] } },
    });
    if (existing) throw new Error("Ce siège est déjà réservé pour ce voyage.");

    return db.reservation.create({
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
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
      include: {
        trip: {
          include: {
            route: true,
            bus: { include: { seats: true } },
            driverProfile: { include: { user: { select: { id: true, name: true, phone: true } } } },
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
    }) as Promise<ReservationWithDetails>;
  },

  async confirm(reservationId: string): Promise<ReservationWithDetails> {
    const ticketNumber = generateTicketNumber();
    const qrCode = JSON.stringify({ t: ticketNumber, r: reservationId, ts: Date.now() });

    return db.reservation.update({
      where: { id: reservationId },
      data: {
        status: "CONFIRMED",
        ticket: { create: { ticketNumber, qrCode, status: "ISSUED" } },
      },
      include: {
        trip: {
          include: {
            route: true,
            bus: { include: { seats: true } },
            driverProfile: { include: { user: { select: { id: true, name: true, phone: true } } } },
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
    }) as Promise<ReservationWithDetails>;
  },

  async recordPayment(dto: CreatePaymentDTO): Promise<void> {
    await db.payment.create({
      data: {
        reservationId: dto.reservationId,
        amount: dto.amount,
        method: dto.method,
        reference: dto.reference,
        status: "COMPLETED",
        paidAt: new Date(),
      },
    });
    await db.clientProfile.updateMany({
      where: { user: { reservations: { some: { id: dto.reservationId } } } },
      data: { totalTrips: { increment: 1 }, loyaltyPoints: { increment: 10 } },
    });
  },

  async cancel(reservationId: string): Promise<void> {
    const res = await db.reservation.findUniqueOrThrow({ where: { id: reservationId } });
    await db.reservation.update({
      where: { id: reservationId },
      data: {
        status: "CANCELLED",
        ...(res.status === "CONFIRMED"
          ? { ticket: { update: { status: "CANCELLED", cancelledAt: new Date() } } }
          : {}),
      },
    });
  },

  async validateTicket(qrCode: string): Promise<{ valid: boolean; message: string }> {
    const ticket = await db.ticket.findFirst({
      where: { qrCode },
      include: { reservation: { include: { trip: true } } },
    });

    if (!ticket) return { valid: false, message: "Ticket introuvable." };
    if (ticket.status === "VALIDATED") return { valid: false, message: "Ce ticket a déjà été validé." };
    if (ticket.status === "CANCELLED") return { valid: false, message: "Ce ticket est annulé." };
    if (ticket.reservation.status !== "CONFIRMED") {
      return { valid: false, message: "La réservation associée n'est pas confirmée." };
    }

    await db.ticket.update({
      where: { id: ticket.id },
      data: { status: "VALIDATED", validatedAt: new Date() },
    });
    await db.reservation.update({
      where: { id: ticket.reservationId },
      data: { status: "USED" },
    });

    return { valid: true, message: "Ticket validé avec succès." };
  },
};
