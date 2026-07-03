"use server";

import { db } from "@/lib/db";
import { auth } from "@/auth";
import { generateTicketNumber } from "@/lib/utils";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import type { ApiResponse } from "@/types";

async function getSecretaireSession() {
  const session = await auth();
  if (!session?.user?.id) return null;
  if (!["SECRETAIRE", "AGENT", "ADMIN"].includes(session.user.role as string)) return null;
  const user = await db.user.findUnique({
    where: { id: session.user.id as string },
    select: { isActive: true },
  });
  if (!user?.isActive) return null;
  return session;
}

// ─── Dashboard data ───────────────────────────────────────────────────────────

export async function getSecretaireDashboard() {
  const session = await getSecretaireSession();
  if (!session) return { success: false as const, error: "Non autorisé." };

  const [recentReservations, recentColis, todayTrips] = await Promise.all([
    db.reservation.findMany({
      where: { agentId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true, status: true, passengerName: true, totalPrice: true, createdAt: true,
        trip: { select: { departureTime: true, route: { select: { origin: true, destination: true } } } },
        ticket: { select: { ticketNumber: true } },
      },
    }),
    db.colis.findMany({
      where: { enregistreParId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true, status: true, expediteurNom: true, destinataireNom: true,
        description: true, poids: true, prix: true, codeTracking: true, createdAt: true,
        trip: { select: { departureTime: true, route: { select: { origin: true, destination: true } } } },
      },
    }),
    db.trip.findMany({
      where: {
        status: { in: ["SCHEDULED", "BOARDING"] },
        departureTime: { gte: new Date() },
      },
      orderBy: { departureTime: "asc" },
      take: 10,
      select: {
        id: true, departureTime: true, price: true, status: true,
        route: { select: { origin: true, destination: true } },
        bus: { select: { capacity: true, plateNumber: true } },
        _count: { select: { reservations: { where: { status: { in: ["CONFIRMED", "PENDING"] } } } } },
      },
    }),
  ]);

  return { success: true as const, data: { recentReservations, recentColis, todayTrips } };
}

// ─── Get available trips for booking ─────────────────────────────────────────

export async function getAvailableTripsForBooking() {
  const session = await getSecretaireSession();
  if (!session) return { success: false as const, error: "Non autorisé." };

  const trips = await db.trip.findMany({
    where: {
      status: { in: ["SCHEDULED", "BOARDING"] },
      departureTime: { gte: new Date() },
    },
    orderBy: { departureTime: "asc" },
    select: {
      id: true, departureTime: true, arrivalTime: true, price: true, status: true,
      route: { select: { origin: true, destination: true, duration: true } },
      bus: { select: { id: true, capacity: true, plateNumber: true, model: true, brand: true } },
      _count: {
        select: { reservations: { where: { status: { in: ["CONFIRMED", "PENDING"] } } } },
      },
    },
  });

  return { success: true as const, data: trips };
}

// ─── Get available seats for a trip ──────────────────────────────────────────

export async function getTripAvailableSeats(tripId: string) {
  const session = await getSecretaireSession();
  if (!session) return { success: false as const, error: "Non autorisé." };

  const trip = await db.trip.findUnique({
    where: { id: tripId },
    select: { busId: true, status: true },
  });
  if (!trip) return { success: false as const, error: "Voyage introuvable." };

  const [seats, reservedSeatIds] = await Promise.all([
    db.seat.findMany({
      where: { busId: trip.busId, isActive: true },
      orderBy: { seatNumber: "asc" },
    }),
    db.reservation.findMany({
      where: { tripId, status: { in: ["CONFIRMED", "PENDING"] } },
      select: { seatId: true },
    }).then((r) => r.map((x) => x.seatId)),
  ]);

  const available = seats.filter((s) => !reservedSeatIds.includes(s.id));
  return { success: true as const, data: available };
}

// ─── Create reservation ───────────────────────────────────────────────────────

export interface CreateReservationInput {
  tripId: string;
  seatId: string;
  passengerName: string;
  passengerPhone: string;
  passengerEmail?: string;
  paymentMethod: "CASH" | "MOBILE_MONEY" | "BANK_TRANSFER";
}

export async function createReservationBySecretaire(
  input: CreateReservationInput
): Promise<ApiResponse<{ reservationId: string; ticketNumber: string }>> {
  const session = await getSecretaireSession();
  if (!session) return { success: false, error: "Non autorisé." };

  const trip = await db.trip.findUnique({
    where: { id: input.tripId },
    select: { price: true, status: true },
  });
  if (!trip) return { success: false, error: "Voyage introuvable." };
  if (!["SCHEDULED", "BOARDING"].includes(trip.status)) {
    return { success: false, error: "Ce voyage n'accepte plus de réservations." };
  }

  const existing = await db.reservation.findFirst({
    where: {
      tripId: input.tripId, seatId: input.seatId,
      OR: [
        { status: "CONFIRMED" },
        { status: "PENDING", expiresAt: { gt: new Date() } },
        { status: "PENDING", expiresAt: null },
      ],
    },
  });
  if (existing) return { success: false, error: "Ce siège est déjà réservé." };

  // Find or create a client user for walk-in passengers
  let clientUser = input.passengerPhone
    ? await db.user.findFirst({ where: { phone: input.passengerPhone, role: "CLIENT" } })
    : null;
  if (!clientUser) {
    const emailFallback = input.passengerEmail ?? `walk-in-${crypto.randomUUID()}@noreply.local`;
    const tempPassword = crypto.randomBytes(16).toString("hex");
    const passwordHash = await bcrypt.hash(tempPassword, 10);
    clientUser = await db.user.create({
      data: {
        name: input.passengerName,
        email: emailFallback,
        phone: input.passengerPhone,
        passwordHash,
        role: "CLIENT",
        clientProfile: { create: {} },
      },
    });
  }

  const ticketNumber = generateTicketNumber();

  const reservation = await db.reservation.create({
    data: {
      tripId: input.tripId,
      userId: clientUser.id,
      seatId: input.seatId,
      agentId: session.user.id,
      status: "CONFIRMED",
      passengerName: input.passengerName,
      passengerPhone: input.passengerPhone,
      passengerEmail: input.passengerEmail,
      totalPrice: trip.price,
      ticket: {
        create: {
          ticketNumber,
          qrCode: JSON.stringify({ ticket: ticketNumber, trip: input.tripId, seat: input.seatId }),
          status: "ISSUED",
        },
      },
      payment: {
        create: {
          amount: trip.price,
          method: input.paymentMethod,
          status: "COMPLETED",
          paidAt: new Date(),
        },
      },
    },
  });

  return { success: true, data: { reservationId: reservation.id, ticketNumber }, message: "Réservation créée." };
}

// ─── Register colis ───────────────────────────────────────────────────────────

export interface RegisterColisInput {
  tripId: string;
  expediteurNom: string;
  expediteurPhone: string;
  destinataireNom: string;
  destinatairePhone?: string;
  description?: string;
  poids?: number;
  prix: number;
  paymentMethod: "CASH" | "MOBILE_MONEY" | "BANK_TRANSFER";
  notes?: string;
}

export async function registerColis(
  input: RegisterColisInput
): Promise<ApiResponse<{ colisId: string; codeTracking: string; qrCode: string }>> {
  const session = await getSecretaireSession();
  if (!session) return { success: false, error: "Non autorisé." };

  const trip = await db.trip.findUnique({
    where: { id: input.tripId },
    select: { status: true },
  });
  if (!trip) return { success: false, error: "Voyage introuvable." };
  if (!["SCHEDULED", "BOARDING"].includes(trip.status)) {
    return { success: false, error: "Ce voyage n'accepte plus de colis." };
  }

  const codeTracking = `TBD-COL-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const qrCode = JSON.stringify({
    type: "COLIS",
    code: codeTracking,
    ts: Date.now(),
  });

  const colis = await db.colis.create({
    data: {
      tripId: input.tripId,
      enregistreParId: session.user.id,
      expediteurNom: input.expediteurNom,
      expediteurPhone: input.expediteurPhone,
      destinataireNom: input.destinataireNom,
      destinatairePhone: input.destinatairePhone,
      description: input.description,
      poids: input.poids,
      prix: input.prix,
      notes: input.notes,
      status: "ENREGISTRE",
      codeTracking,
      qrCode,
      payment: {
        create: {
          amount: input.prix,
          method: input.paymentMethod,
          status: "COMPLETED",
          paidAt: new Date(),
        },
      },
    },
  });

  return {
    success: true,
    data: { colisId: colis.id, codeTracking, qrCode },
    message: "Colis enregistré avec succès.",
  };
}

// ─── Get all colis created by this secretaire ─────────────────────────────────

export async function getMyColis(page = 1, perPage = 20) {
  const session = await getSecretaireSession();
  if (!session) return { success: false as const, error: "Non autorisé." };

  const where = { enregistreParId: session.user.id };
  const [items, total] = await Promise.all([
    db.colis.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true, status: true, expediteurNom: true, destinataireNom: true,
        description: true, poids: true, prix: true, codeTracking: true, createdAt: true,
        trip: { select: { departureTime: true, route: { select: { origin: true, destination: true } } } },
      },
    }),
    db.colis.count({ where }),
  ]);

  return { success: true as const, data: { items, total, page, perPage } };
}

// ─── Get my reservations ──────────────────────────────────────────────────────

export async function getMyReservations(page = 1, perPage = 20) {
  const session = await getSecretaireSession();
  if (!session) return { success: false as const, error: "Non autorisé." };

  const where = { agentId: session.user.id };
  const [items, total] = await Promise.all([
    db.reservation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true, status: true, passengerName: true, passengerPhone: true,
        totalPrice: true, createdAt: true,
        seat: { select: { seatNumber: true, seatClass: true } },
        trip: {
          select: {
            departureTime: true,
            route: { select: { origin: true, destination: true } },
          },
        },
        ticket: { select: { ticketNumber: true } },
      },
    }),
    db.reservation.count({ where }),
  ]);

  return { success: true as const, data: { items, total, page, perPage } };
}
