"use server";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { auth } from "@/auth";
import { driverCreateSchema, driverUpdateSchema } from "@/lib/validations";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import type { DriverProfile, User, Trip, Route } from "@prisma/client";
import type { ApiResponse } from "@/types";

// ─── Types ───────────────────────────────────────────────────────────────────

export type DriverWithDetails = DriverProfile & {
  user: Pick<User, "id" | "name" | "email" | "phone" | "isActive">;
  nextTrip:
    | (Pick<Trip, "id" | "departureTime" | "status"> & { route: Pick<Route, "origin" | "destination"> })
    | null;
  _count: { trips: number };
};

// ─── Queries ─────────────────────────────────────────────────────────────────

export async function getDrivers(): Promise<ApiResponse<DriverWithDetails[]>> {
  try {
    const profiles = await db.driverProfile.findMany({
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true, isActive: true },
        },
        _count: { select: { trips: true } },
      },
      orderBy: { user: { name: "asc" } },
    });

    // Récupérer le prochain voyage pour chaque chauffeur
    const now = new Date();
    const drivers: DriverWithDetails[] = await Promise.all(
      profiles.map(async (profile) => {
        const nextTrip = await db.trip.findFirst({
          where: {
            driverProfileId: profile.id,
            departureTime: { gte: now },
            status: { in: ["SCHEDULED", "BOARDING"] },
          },
          include: { route: { select: { origin: true, destination: true } } },
          orderBy: { departureTime: "asc" },
        });
        return { ...profile, nextTrip: nextTrip as DriverWithDetails["nextTrip"] };
      })
    );

    return { success: true, data: drivers };
  } catch {
    return { success: false, error: "Erreur lors de la récupération des chauffeurs." };
  }
}

export async function getDriverById(id: string): Promise<ApiResponse<DriverWithDetails>> {
  try {
    const profile = await db.driverProfile.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
        _count: { select: { trips: true } },
      },
    });
    if (!profile) return { success: false, error: "Chauffeur introuvable." };

    const now = new Date();
    const nextTrip = await db.trip.findFirst({
      where: {
        driverProfileId: id,
        departureTime: { gte: now },
        status: { in: ["SCHEDULED", "BOARDING"] },
      },
      include: { route: { select: { origin: true, destination: true } } },
      orderBy: { departureTime: "asc" },
    });

    return {
      success: true,
      data: { ...profile, nextTrip: nextTrip as DriverWithDetails["nextTrip"] },
    };
  } catch {
    return { success: false, error: "Erreur lors de la récupération." };
  }
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export async function createDriver(formData: FormData): Promise<ApiResponse<{ profileId: string }>> {
  await requireRole("ADMIN");

  const raw = Object.fromEntries(formData.entries());
  const parsed = driverCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message };
  }

  const { name, email, phone, licenseNumber, licenseExpiry, experience, password } = parsed.data;

  // Vérifications unicité
  const existingEmail = await db.user.findUnique({ where: { email } });
  if (existingEmail) {
    return { success: false, error: `L'email "${email}" est déjà utilisé.` };
  }

  const existingLicense = await db.driverProfile.findUnique({ where: { licenseNumber } });
  if (existingLicense) {
    return { success: false, error: `Le permis "${licenseNumber}" est déjà enregistré.` };
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await db.user.create({
      data: {
        name,
        email,
        phone: phone || undefined,
        passwordHash,
        role: "DRIVER",
        driverProfile: {
          create: {
            licenseNumber,
            licenseExpiry: licenseExpiry ? new Date(licenseExpiry) : undefined,
            experience: experience ? Number(experience) : 0,
            isAvailable: true,
          },
        },
      },
      include: { driverProfile: true },
    });

    revalidatePath("/admin/chauffeurs");
    return {
      success: true,
      data: { profileId: user.driverProfile!.id },
      message: `Chauffeur ${name} créé avec succès.`,
    };
  } catch {
    return { success: false, error: "Erreur lors de la création du chauffeur." };
  }
}

export async function updateDriver(
  profileId: string,
  formData: FormData
): Promise<ApiResponse<DriverProfile>> {
  await requireRole("ADMIN");

  const raw = Object.fromEntries(formData.entries());
  const parsed = driverUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message };
  }

  const { name, phone, licenseNumber, licenseExpiry, experience } = parsed.data;

  // Vérifier doublon permis
  const profile = await db.driverProfile.findUniqueOrThrow({ where: { id: profileId } });
  const existingLicense = await db.driverProfile.findFirst({
    where: { licenseNumber, NOT: { id: profileId } },
  });
  if (existingLicense) {
    return { success: false, error: `Le numéro de permis "${licenseNumber}" est déjà utilisé.` };
  }

  try {
    // Mettre à jour User et DriverProfile en transaction
    const [, updatedProfile] = await db.$transaction([
      db.user.update({
        where: { id: profile.userId },
        data: { name, phone: phone || null },
      }),
      db.driverProfile.update({
        where: { id: profileId },
        data: {
          licenseNumber,
          licenseExpiry: licenseExpiry ? new Date(licenseExpiry) : null,
          experience: experience ? Number(experience) : 0,
        },
      }),
    ]);

    revalidatePath("/admin/chauffeurs");
    revalidatePath(`/admin/chauffeurs/${profileId}/modifier`);
    return { success: true, data: updatedProfile, message: "Chauffeur mis à jour." };
  } catch {
    return { success: false, error: "Erreur lors de la mise à jour." };
  }
}

export async function toggleDriverAvailability(
  profileId: string
): Promise<ApiResponse<{ isAvailable: boolean }>> {
  await requireRole("ADMIN");

  try {
    const profile = await db.driverProfile.findUniqueOrThrow({ where: { id: profileId } });
    const newAvailability = !profile.isAvailable;

    // Vérifier s'il a des voyages imminents (si on le rend indisponible)
    if (!newAvailability) {
      const upcomingTrips = await db.trip.count({
        where: {
          driverProfileId: profileId,
          status: { in: ["SCHEDULED", "BOARDING"] },
          departureTime: { gte: new Date() },
        },
      });
      if (upcomingTrips > 0) {
        return {
          success: false,
          error: `Ce chauffeur a ${upcomingTrips} voyage(s) planifié(s). Réaffectez-les avant de le rendre indisponible.`,
        };
      }
    }

    const updated = await db.driverProfile.update({
      where: { id: profileId },
      data: { isAvailable: newAvailability },
    });

    revalidatePath("/admin/chauffeurs");
    return {
      success: true,
      data: { isAvailable: updated.isAvailable },
      message: newAvailability ? "Chauffeur disponible." : "Chauffeur marqué indisponible.",
    };
  } catch (e) {
    if (e instanceof Error && e.message.includes("voyage")) throw e;
    return { success: false, error: "Erreur lors du changement de disponibilité." };
  }
}

export async function deactivateDriver(profileId: string): Promise<ApiResponse<void>> {
  await requireRole("ADMIN");

  try {
    const profile = await db.driverProfile.findUniqueOrThrow({ where: { id: profileId } });

    // Bloquer si voyages actifs
    const activeTrips = await db.trip.count({
      where: {
        driverProfileId: profileId,
        status: { in: ["BOARDING", "ONGOING"] },
      },
    });
    if (activeTrips > 0) {
      return {
        success: false,
        error: `Impossible de désactiver : ce chauffeur est actuellement en service (${activeTrips} voyage(s)).`,
      };
    }

    await db.$transaction([
      db.user.update({ where: { id: profile.userId }, data: { isActive: false } }),
      db.driverProfile.update({ where: { id: profileId }, data: { isAvailable: false } }),
    ]);

    revalidatePath("/admin/chauffeurs");
    return { success: true, message: "Chauffeur désactivé." };
  } catch {
    return { success: false, error: "Erreur lors de la désactivation." };
  }
}

// ─── Driver self-service ──────────────────────────────────────────────────────

export type DriverTripSummary = {
  id: string;
  departureTime: Date;
  arrivalTime: Date | null;
  status: string;
  price: number;
  route: { origin: string; destination: string; distance: number | null; duration: number | null };
  bus: { model: string; brand: string | null; plateNumber: string; capacity: number };
  confirmedPassengers: number;
};

export type DriverTripPassenger = {
  seatNumber: string;
  seatClass: string;
  passengerName: string;
  passengerPhone: string | null;
  ticketStatus: string | null;
  reservationStatus: string;
};

export type DriverTripDetail = DriverTripSummary & {
  notes: string | null;
  passengers: DriverTripPassenger[];
};

export async function getMyAssignedTrips(): Promise<ApiResponse<DriverTripSummary[]>> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: "Non authentifié." };

  const driverProfile = await db.driverProfile.findUnique({
    where: { userId: session.user.id as string },
    select: { id: true },
  });
  if (!driverProfile) return { success: false, error: "Profil chauffeur introuvable." };

  const trips = await db.trip.findMany({
    where: {
      driverProfileId: driverProfile.id,
      status: { not: "CANCELLED" },
      departureTime: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    },
    orderBy: { departureTime: "asc" },
    select: {
      id: true,
      departureTime: true,
      arrivalTime: true,
      status: true,
      price: true,
      route: { select: { origin: true, destination: true, distance: true, duration: true } },
      bus: { select: { model: true, brand: true, plateNumber: true, capacity: true } },
      _count: { select: { reservations: { where: { status: { in: ["CONFIRMED", "USED"] } } } } },
    },
  });

  return {
    success: true,
    data: trips.map((t) => ({
      id: t.id,
      departureTime: t.departureTime,
      arrivalTime: t.arrivalTime,
      status: t.status,
      price: t.price,
      route: t.route,
      bus: t.bus,
      confirmedPassengers: t._count.reservations,
    })),
  };
}

export async function getMyTripWithPassengers(
  tripId: string
): Promise<ApiResponse<DriverTripDetail>> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: "Non authentifié." };

  const driverProfile = await db.driverProfile.findUnique({
    where: { userId: session.user.id as string },
    select: { id: true },
  });
  if (!driverProfile) return { success: false, error: "Profil chauffeur introuvable." };

  const trip = await db.trip.findUnique({
    where: { id: tripId },
    select: {
      id: true, departureTime: true, arrivalTime: true, status: true,
      price: true, notes: true, driverProfileId: true,
      route: { select: { origin: true, destination: true, distance: true, duration: true } },
      bus: { select: { model: true, brand: true, plateNumber: true, capacity: true } },
      reservations: {
        where: { status: { in: ["CONFIRMED", "USED"] } },
        select: {
          status: true, passengerName: true, passengerPhone: true,
          seat: { select: { seatNumber: true, seatClass: true } },
          ticket: { select: { status: true } },
        },
        orderBy: { seat: { seatNumber: "asc" } },
      },
      _count: { select: { reservations: { where: { status: { in: ["CONFIRMED", "USED"] } } } } },
    },
  });

  if (!trip) return { success: false, error: "Voyage introuvable." };
  if (trip.driverProfileId !== driverProfile.id)
    return { success: false, error: "Ce voyage ne vous est pas affecté." };

  return {
    success: true,
    data: {
      id: trip.id,
      departureTime: trip.departureTime,
      arrivalTime: trip.arrivalTime,
      status: trip.status,
      price: trip.price,
      notes: trip.notes,
      route: trip.route,
      bus: trip.bus,
      confirmedPassengers: trip._count.reservations,
      passengers: trip.reservations.map((r) => ({
        seatNumber: r.seat.seatNumber,
        seatClass: r.seat.seatClass,
        passengerName: r.passengerName,
        passengerPhone: r.passengerPhone,
        ticketStatus: r.ticket?.status ?? null,
        reservationStatus: r.status,
      })),
    },
  };
}

export async function driverUpdateTripStatus(
  tripId: string,
  newStatus: "ONGOING" | "COMPLETED"
): Promise<ApiResponse<{ id: string; status: string }>> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: "Non authentifié." };

  const driverProfile = await db.driverProfile.findUnique({
    where: { userId: session.user.id as string },
    select: { id: true },
  });
  if (!driverProfile) return { success: false, error: "Profil chauffeur introuvable." };

  const trip = await db.trip.findUnique({
    where: { id: tripId },
    select: { id: true, status: true, driverProfileId: true, busId: true },
  });
  if (!trip) return { success: false, error: "Voyage introuvable." };
  if (trip.driverProfileId !== driverProfile.id)
    return { success: false, error: "Ce voyage ne vous est pas affecté." };

  const allowed: Record<string, string[]> = { BOARDING: ["ONGOING"], ONGOING: ["COMPLETED"] };
  if (!allowed[trip.status]?.includes(newStatus)) {
    return { success: false, error: `Transition impossible : ${trip.status} → ${newStatus}.` };
  }

  try {
    const updated = await db.$transaction(async (tx) => {
      const t = await tx.trip.update({ where: { id: tripId }, data: { status: newStatus } });

      if (newStatus === "ONGOING") {
        await tx.bus.update({ where: { id: trip.busId }, data: { status: "ON_TRIP" } });
      } else if (newStatus === "COMPLETED") {
        await tx.bus.update({ where: { id: trip.busId }, data: { status: "AVAILABLE" } });
        await tx.reservation.updateMany({
          where: { tripId, status: "CONFIRMED" },
          data: { status: "USED" },
        });
        await tx.driverProfile.update({
          where: { id: driverProfile.id },
          data: { totalTrips: { increment: 1 } },
        });
      }
      return t;
    });

    revalidatePath("/driver/voyages");
    revalidatePath(`/driver/voyages/${tripId}`);
    return {
      success: true,
      data: { id: updated.id, status: updated.status },
      message: newStatus === "ONGOING" ? "Voyage démarré. Bon voyage !" : "Voyage terminé. Merci !",
    };
  } catch {
    return { success: false, error: "Erreur lors de la mise à jour." };
  }
}

// ─────────────────────────────────────────────────────────────────────────────

/**
 * Vérifie si un chauffeur a un conflit d'horaire.
 * Utilisé lors de l'affectation d'un voyage.
 */
export async function checkDriverScheduleConflict(
  driverProfileId: string,
  departureTime: Date,
  arrivalTime: Date | null,
  excludeTripId?: string
): Promise<boolean> {
  const estimatedEnd =
    arrivalTime ?? new Date(departureTime.getTime() + 8 * 60 * 60 * 1000);

  const conflict = await db.trip.findFirst({
    where: {
      driverProfileId,
      status: { in: ["SCHEDULED", "BOARDING", "ONGOING"] },
      ...(excludeTripId ? { NOT: { id: excludeTripId } } : {}),
      AND: [
        { departureTime: { lt: estimatedEnd } },
        {
          OR: [
            { arrivalTime: { gt: departureTime } },
            { arrivalTime: null },
          ],
        },
      ],
    },
  });

  return !!conflict;
}
