"use server";

import { db } from "@/lib/db";
import { auth } from "@/auth";
import type { ApiResponse } from "@/types";

async function getControleurSession() {
  const session = await auth();
  if (!session?.user?.id) return null;
  if (!["CONTROLEUR", "AGENT", "ADMIN"].includes(session.user.role as string)) return null;
  return session;
}

// ─── Validate ticket by QR code ───────────────────────────────────────────────

export interface TicketValidationResult {
  ticketNumber: string;
  status: string;
  wasAlreadyValidated: boolean;
  passengerName: string;
  passengerPhone: string | null;
  seatNumber: string;
  seatClass: string;
  route: { origin: string; destination: string };
  departureTime: Date;
  busPlate: string;
}

export async function validateTicketByQR(
  qrCodeRaw: string
): Promise<ApiResponse<TicketValidationResult>> {
  const session = await getControleurSession();
  if (!session) return { success: false, error: "Non autorisé." };

  let qrCodeData: string = qrCodeRaw;
  try {
    // The QR may contain a JSON object with field "r" (reservation id)
    const parsed = JSON.parse(qrCodeRaw);
    if (parsed?.r) {
      // Look up by reservation id
      const ticket = await db.ticket.findFirst({
        where: { reservation: { id: parsed.r } },
        include: {
          reservation: {
            include: {
              seat: true,
              trip: { include: { route: true, bus: true } },
            },
          },
        },
      });

      if (!ticket) return { success: false, error: "Ticket introuvable." };

      const wasAlreadyValidated = ticket.status === "VALIDATED";

      if (!wasAlreadyValidated && ticket.status === "ISSUED") {
        await db.ticket.update({
          where: { id: ticket.id },
          data: { status: "VALIDATED", validatedAt: new Date() },
        });
      }

      const r = ticket.reservation;
      return {
        success: true,
        data: {
          ticketNumber: ticket.ticketNumber,
          status: wasAlreadyValidated ? "VALIDATED" : "JUST_VALIDATED",
          wasAlreadyValidated,
          passengerName: r.passengerName,
          passengerPhone: r.passengerPhone,
          seatNumber: r.seat.seatNumber,
          seatClass: r.seat.seatClass,
          route: { origin: r.trip.route.origin, destination: r.trip.route.destination },
          departureTime: r.trip.departureTime,
          busPlate: r.trip.bus.plateNumber,
        },
      };
    }
  } catch {
    // Not JSON — treat as ticket number
    qrCodeData = qrCodeRaw;
  }

  // Fallback: search by ticket number
  const ticket = await db.ticket.findFirst({
    where: { ticketNumber: qrCodeData },
    include: {
      reservation: {
        include: {
          seat: true,
          trip: { include: { route: true, bus: true } },
        },
      },
    },
  });

  if (!ticket) return { success: false, error: "Ticket introuvable. Vérifiez le QR code." };

  const wasAlreadyValidated = ticket.status === "VALIDATED";
  if (!wasAlreadyValidated && ticket.status === "ISSUED") {
    await db.ticket.update({
      where: { id: ticket.id },
      data: { status: "VALIDATED", validatedAt: new Date() },
    });
  }

  const r = ticket.reservation;
  return {
    success: true,
    data: {
      ticketNumber: ticket.ticketNumber,
      status: wasAlreadyValidated ? "VALIDATED" : "JUST_VALIDATED",
      wasAlreadyValidated,
      passengerName: r.passengerName,
      passengerPhone: r.passengerPhone,
      seatNumber: r.seat.seatNumber,
      seatClass: r.seat.seatClass,
      route: { origin: r.trip.route.origin, destination: r.trip.route.destination },
      departureTime: r.trip.departureTime,
      busPlate: r.trip.bus.plateNumber,
    },
  };
}

// ─── Track colis by QR code ───────────────────────────────────────────────────

export interface ColisTrackingResult {
  codeTracking: string;
  status: string;
  expediteurNom: string;
  destinataireNom: string;
  description: string | null;
  poids: number | null;
  prix: number;
  route: { origin: string; destination: string };
  departureTime: Date;
}

export async function trackColisByQR(
  qrCodeRaw: string
): Promise<ApiResponse<ColisTrackingResult>> {
  const session = await getControleurSession();
  if (!session) return { success: false, error: "Non autorisé." };

  let codeTracking: string = qrCodeRaw;
  try {
    const parsed = JSON.parse(qrCodeRaw);
    if (parsed?.code) codeTracking = parsed.code;
    if (parsed?.type !== "COLIS") {
      return { success: false, error: "Ce QR code est un ticket passager, pas un colis." };
    }
  } catch {
    codeTracking = qrCodeRaw;
  }

  const colis = await db.colis.findFirst({
    where: { OR: [{ codeTracking }, { qrCode: qrCodeRaw }] },
    include: {
      trip: { include: { route: true } },
    },
  });

  if (!colis) return { success: false, error: "Colis introuvable. Vérifiez le QR code." };

  // Mark as EN_TRANSIT if scanning at departure
  if (colis.status === "ENREGISTRE") {
    await db.colis.update({
      where: { id: colis.id },
      data: { status: "EN_TRANSIT" },
    });
  }

  return {
    success: true,
    data: {
      codeTracking: colis.codeTracking,
      status: colis.status === "ENREGISTRE" ? "EN_TRANSIT" : colis.status,
      expediteurNom: colis.expediteurNom,
      destinataireNom: colis.destinataireNom,
      description: colis.description,
      poids: colis.poids,
      prix: colis.prix,
      route: { origin: colis.trip.route.origin, destination: colis.trip.route.destination },
      departureTime: colis.trip.departureTime,
    },
  };
}

// ─── Get recent validations ───────────────────────────────────────────────────

export async function getTodayValidations() {
  const session = await getControleurSession();
  if (!session) return { success: false as const, error: "Non autorisé." };

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [tickets, colis] = await Promise.all([
    db.ticket.findMany({
      where: { status: "VALIDATED", validatedAt: { gte: todayStart } },
      orderBy: { validatedAt: "desc" },
      take: 20,
      select: {
        ticketNumber: true, validatedAt: true,
        reservation: {
          select: {
            passengerName: true,
            trip: { select: { route: { select: { origin: true, destination: true } } } },
          },
        },
      },
    }),
    db.colis.findMany({
      where: { status: "EN_TRANSIT", updatedAt: { gte: todayStart } },
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: {
        codeTracking: true, expediteurNom: true, destinataireNom: true, updatedAt: true,
        trip: { select: { route: { select: { origin: true, destination: true } } } },
      },
    }),
  ]);

  return { success: true as const, data: { tickets, colis } };
}
