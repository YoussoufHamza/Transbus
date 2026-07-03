"use server";

import { db } from "@/lib/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { generateTicketNumber } from "@/lib/utils";
import type { ApiResponse } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────

export type AgentBookingResult = {
  id: string;
  ticketNumber: string;
  passengerName: string;
  totalPrice: number;
  seatNumber: string;
  seatClass: string;
  tripId: string;
  tripOrigin: string;
  tripDestination: string;
  departureTime: Date;
  arrivalTime: Date | null;
};

export type TodayReservation = {
  id: string;
  status: string;
  passengerName: string;
  passengerPhone: string | null;
  totalPrice: number;
  createdAt: Date;
  seat: { seatNumber: string; seatClass: string };
  ticket: { ticketNumber: string; status: string } | null;
  trip: {
    departureTime: Date;
    route: { origin: string; destination: string };
  };
};

export type TicketVerification = {
  ticketNumber: string;
  ticketStatus: string;
  issuedAt: Date;
  validatedAt: Date | null;
  passenger: { name: string; phone: string | null; email: string | null };
  seat: { seatNumber: string; seatClass: string };
  trip: {
    id: string;
    departureTime: Date;
    arrivalTime: Date | null;
    status: string;
    route: { origin: string; destination: string };
    bus: { model: string; brand: string | null; plateNumber: string };
  };
  reservation: { id: string; status: string; totalPrice: number };
};

export type QuickClientResult = {
  userId: string;
  name: string;
  email: string;
  phone: string | null;
  isExisting?: boolean;
};

// ─── Auth helper ──────────────────────────────────────────────────────────────

async function requireAgent(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Non authentifié.");
  const user = await db.user.findUnique({
    where: { id: session.user.id as string },
    select: { role: true, isActive: true },
  });
  if (!user || user.role !== "AGENT") throw new Error("Accès refusé.");
  if (user.isActive === false) throw new Error("Compte désactivé.");
  return session.user.id as string;
}

// ─── Agent booking ────────────────────────────────────────────────────────────

export async function agentBookSeat(
  tripId: string,
  seatId: string,
  passenger: { name: string; phone?: string; email?: string },
  clientUserId?: string
): Promise<ApiResponse<AgentBookingResult>> {
  let agentId: string;
  try {
    agentId = await requireAgent();
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }

  const passengerName = passenger.name.trim().slice(0, 100);
  if (!passengerName) return { success: false, error: "Le nom du passager est requis." };

  if (tripId.length > 50 || seatId.length > 50)
    return { success: false, error: "Identifiants invalides." };

  try {
    const result = await db.$transaction(async (tx) => {
      // Valider clientUserId si fourni — doit être un CLIENT
      if (clientUserId) {
        if (clientUserId.length > 50) throw new Error("Identifiant client invalide.");
        const clientUser = await tx.user.findUnique({
          where: { id: clientUserId },
          select: { role: true, isActive: true },
        });
        if (!clientUser || clientUser.role !== "CLIENT")
          throw new Error("L'identifiant client fourni est invalide.");
        if (clientUser.isActive === false)
          throw new Error("Le compte client est désactivé.");
      }

      // Valider le voyage
      const trip = await tx.trip.findUnique({
        where: { id: tripId },
        select: {
          id: true, status: true, price: true, discountPrice: true,
          departureTime: true, arrivalTime: true,
          route: { select: { origin: true, destination: true } },
          bus: { select: { id: true } },
        },
      });
      if (!trip) throw new Error("Voyage introuvable.");
      if (!["SCHEDULED", "BOARDING"].includes(trip.status))
        throw new Error("Ce voyage n'est plus disponible à la réservation.");

      // Valider la place
      const seat = await tx.seat.findUnique({
        where: { id: seatId },
        select: { id: true, seatNumber: true, seatClass: true, isActive: true, busId: true },
      });
      if (!seat || !seat.isActive) throw new Error("Place invalide ou inactive.");
      if (seat.busId !== trip.bus.id) throw new Error("Cette place n'appartient pas à ce bus.");

      // Vérifier que la place n'est pas déjà réservée (ignorer les PENDING expirées)
      const taken = await tx.reservation.findFirst({
        where: {
          tripId, seatId,
          OR: [
            { status: "CONFIRMED" },
            { status: "PENDING", expiresAt: { gt: new Date() } },
            { status: "PENDING", expiresAt: null },
          ],
        },
      });
      if (taken) throw new Error("Cette place vient d'être réservée. Choisissez-en une autre.");

      // Créer la réservation + ticket
      const ticketNumber = generateTicketNumber();
      const qrCode = JSON.stringify({ ticket: ticketNumber, trip: tripId, seat: seatId });
      const price = trip.discountPrice ?? trip.price;

      const reservation = await tx.reservation.create({
        data: {
          tripId,
          seatId,
          userId: clientUserId || agentId,
          agentId,
          passengerName,
          passengerPhone: passenger.phone?.trim().slice(0, 20) || null,
          passengerEmail: passenger.email?.trim().toLowerCase().slice(0, 254) || null,
          totalPrice: price,
          status: "CONFIRMED",
          ticket: {
            create: { ticketNumber, qrCode, status: "ISSUED" },
          },
        },
        include: {
          ticket: { select: { ticketNumber: true } },
          seat: { select: { seatNumber: true, seatClass: true } },
        },
      });

      return { reservation, trip };
    });

    revalidatePath("/agent/dashboard");
    revalidatePath(`/agent/voyages/${tripId}`);

    return {
      success: true,
      data: {
        id: result.reservation.id,
        ticketNumber: result.reservation.ticket!.ticketNumber,
        passengerName: result.reservation.passengerName,
        totalPrice: result.reservation.totalPrice,
        seatNumber: result.reservation.seat.seatNumber,
        seatClass: result.reservation.seat.seatClass,
        tripId: result.trip.id,
        tripOrigin: result.trip.route.origin,
        tripDestination: result.trip.route.destination,
        departureTime: result.trip.departureTime,
        arrivalTime: result.trip.arrivalTime,
      },
      message: `Réservation confirmée pour ${passengerName}.`,
    };
  } catch (e) {
    if ((e as { code?: string }).code === "P2002")
      return { success: false, error: "Cette place a été réservée simultanément. Choisissez-en une autre." };
    return { success: false, error: (e as Error).message || "Erreur lors de la réservation." };
  }
}

// ─── Rechercher un client existant ───────────────────────────────────────────

export async function searchClientByEmail(
  email: string
): Promise<ApiResponse<QuickClientResult | null>> {
  try {
    await requireAgent();
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }

  const cleaned = email.trim().toLowerCase().slice(0, 254);
  if (!cleaned) return { success: true, data: null };

  const user = await db.user.findFirst({
    where: { email: cleaned, role: "CLIENT" },
    select: { id: true, name: true, email: true, phone: true },
  });

  return {
    success: true,
    data: user
      ? { userId: user.id, name: user.name, email: user.email, phone: user.phone }
      : null,
  };
}

// ─── Créer un client rapidement ──────────────────────────────────────────────

export async function createQuickClient(
  name: string,
  email: string,
  phone?: string
): Promise<ApiResponse<QuickClientResult>> {
  try {
    await requireAgent();
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }

  const cleanName = name.trim().slice(0, 100);
  const cleanEmail = email.trim().toLowerCase().slice(0, 254);
  const cleanPhone = phone?.trim().slice(0, 20) || null;

  if (!cleanName || !cleanEmail)
    return { success: false, error: "Le nom et l'email sont requis." };

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))
    return { success: false, error: "Email invalide." };

  // Si le client existe déjà, le retourner
  const existing = await db.user.findUnique({
    where: { email: cleanEmail },
    select: { id: true, name: true, email: true, phone: true, role: true },
  });

  if (existing) {
    if (existing.role !== "CLIENT")
      return { success: false, error: "Ce compte n'est pas un compte client." };
    return {
      success: true,
      data: { userId: existing.id, name: existing.name, email: existing.email, phone: existing.phone, isExisting: true },
      message: `Client existant sélectionné : ${existing.name}.`,
    };
  }

  try {
    // Mot de passe temporaire cryptographiquement sûr
    const tempPassword = randomBytes(16).toString("hex");
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    const user = await db.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        passwordHash,
        role: "CLIENT",
        clientProfile: { create: {} },
      },
    });

    return {
      success: true,
      data: { userId: user.id, name: user.name, email: user.email, phone: user.phone },
      message: `Client ${user.name} créé avec succès.`,
    };
  } catch {
    return { success: false, error: "Erreur lors de la création du client." };
  }
}

// ─── Vérifier un ticket ───────────────────────────────────────────────────────

export async function verifyTicket(
  identifier: string
): Promise<ApiResponse<TicketVerification>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: "Non authentifié." };
    const role = session.user.role as string;
    if (!["AGENT", "DRIVER", "ADMIN"].includes(role))
      return { success: false, error: "Accès refusé." };
  } catch {
    return { success: false, error: "Non authentifié." };
  }

  const cleaned = identifier.trim().slice(0, 500);
  if (!cleaned) return { success: false, error: "Saisissez un numéro de ticket." };

  // Support QR JSON payload
  let ticketNumber = cleaned;
  if (cleaned.startsWith("{")) {
    try {
      const parsed = JSON.parse(cleaned) as { ticket?: string };
      if (parsed.ticket && typeof parsed.ticket === "string")
        ticketNumber = parsed.ticket.slice(0, 50);
    } catch {
      // utiliser tel quel
    }
  }

  const include = {
    reservation: {
      include: {
        seat: { select: { seatNumber: true, seatClass: true } },
        trip: {
          include: {
            route: { select: { origin: true, destination: true } },
            bus: { select: { model: true, brand: true, plateNumber: true } },
          },
        },
      },
    },
  };

  const ticket =
    (await db.ticket.findUnique({ where: { ticketNumber: ticketNumber.toUpperCase() }, include })) ??
    (await db.ticket.findUnique({ where: { ticketNumber }, include }));

  if (!ticket)
    return { success: false, error: `Aucun ticket trouvé pour "${identifier.slice(0, 50)}".` };

  return buildVerificationResult(ticket);
}

type RawTicket = {
  ticketNumber: string;
  status: string;
  issuedAt: Date;
  validatedAt: Date | null;
  reservation: {
    id: string;
    status: string;
    totalPrice: number;
    passengerName: string;
    passengerPhone: string | null;
    passengerEmail: string | null;
    seat: { seatNumber: string; seatClass: string };
    trip: {
      id: string;
      departureTime: Date;
      arrivalTime: Date | null;
      status: string;
      route: { origin: string; destination: string };
      bus: { model: string; brand: string | null; plateNumber: string };
    };
  };
};

function buildVerificationResult(ticket: RawTicket): ApiResponse<TicketVerification> {
  const r = ticket.reservation;
  return {
    success: true,
    data: {
      ticketNumber: ticket.ticketNumber,
      ticketStatus: ticket.status,
      issuedAt: ticket.issuedAt,
      validatedAt: ticket.validatedAt,
      passenger: { name: r.passengerName, phone: r.passengerPhone, email: r.passengerEmail },
      seat: r.seat,
      trip: {
        id: r.trip.id,
        departureTime: r.trip.departureTime,
        arrivalTime: r.trip.arrivalTime,
        status: r.trip.status,
        route: r.trip.route,
        bus: r.trip.bus,
      },
      reservation: { id: r.id, status: r.status, totalPrice: r.totalPrice },
    },
  };
}

// ─── Valider un ticket (embarquement) ────────────────────────────────────────

export async function validateTicketByAgent(
  ticketNumber: string
): Promise<ApiResponse<{ ticketNumber: string; status: string }>> {
  try {
    await requireAgent();
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }

  if (!ticketNumber || ticketNumber.length > 50)
    return { success: false, error: "Numéro de ticket invalide." };

  const ticket = await db.ticket.findUnique({ where: { ticketNumber } });
  if (!ticket) return { success: false, error: "Ticket introuvable." };
  if (ticket.status === "VALIDATED")
    return { success: false, error: "Ce ticket a déjà été validé." };
  if (ticket.status === "CANCELLED")
    return { success: false, error: "Ce ticket est annulé et ne peut pas être validé." };

  const updated = await db.ticket.update({
    where: { ticketNumber },
    data: { status: "VALIDATED", validatedAt: new Date() },
  });

  return {
    success: true,
    data: { ticketNumber: updated.ticketNumber, status: updated.status },
    message: "Ticket validé avec succès.",
  };
}

// ─── Réservations du jour (agent) ─────────────────────────────────────────────

export async function getTodayReservations(): Promise<ApiResponse<TodayReservation[]>> {
  let agentId: string;
  try {
    agentId = await requireAgent();
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  try {
    const reservations = await db.reservation.findMany({
      where: {
        agentId,
        trip: { departureTime: { gte: todayStart, lte: todayEnd } },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, status: true, passengerName: true, passengerPhone: true,
        totalPrice: true, createdAt: true,
        seat: { select: { seatNumber: true, seatClass: true } },
        ticket: { select: { ticketNumber: true, status: true } },
        trip: {
          select: {
            departureTime: true,
            route: { select: { origin: true, destination: true } },
          },
        },
      },
    });
    return { success: true, data: reservations };
  } catch {
    return { success: false, error: "Erreur lors de la récupération." };
  }
}
