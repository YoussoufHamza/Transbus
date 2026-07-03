"use server";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { tripSchema, tripUpdateSchema } from "@/lib/validations";
import { revalidatePath } from "next/cache";
import type {
  Trip, Route, Bus, DriverProfile, User, Seat, TripStatus,
} from "@prisma/client";
import type { ApiResponse, PaginatedResponse, TripWithDetails, SearchTripsParams } from "@/types";

// ─── Types admin ──────────────────────────────────────────────────────────────

export type AdminTripWithDetails = Trip & {
  route: Route;
  bus: Bus;
  driverProfile: (DriverProfile & {
    user: Pick<User, "id" | "name" | "email">;
  }) | null;
  _count: {
    reservations: number;
    totalSeats: number;
  };
};

export type SeatWithStatus = Seat & {
  isReserved: boolean;
  passengerName: string | null;
  reservationStatus: string | null;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseDeparture(date: string, time: string): Date {
  return new Date(`${date}T${time}:00`);
}

function parseArrival(date?: string, time?: string): Date | null {
  if (!date || !time) return null;
  return new Date(`${date}T${time}:00`);
}

async function checkBusConflict(
  busId: string,
  departureTime: Date,
  arrivalTime: Date | null,
  excludeTripId?: string
): Promise<(Trip & { route: Route }) | null> {
  const effectiveEnd = arrivalTime ?? new Date(departureTime.getTime() + 24 * 60 * 60 * 1000);

  return db.trip.findFirst({
    where: {
      busId,
      status: { notIn: ["COMPLETED", "CANCELLED"] },
      ...(excludeTripId ? { NOT: { id: excludeTripId } } : {}),
      AND: [
        { departureTime: { lt: effectiveEnd } },
        { OR: [{ arrivalTime: { gt: departureTime } }, { arrivalTime: null }] },
      ],
    },
    include: { route: true },
  }) as Promise<(Trip & { route: Route }) | null>;
}

async function checkDriverConflict(
  driverProfileId: string,
  departureTime: Date,
  arrivalTime: Date | null,
  excludeTripId?: string
): Promise<(Trip & { route: Route }) | null> {
  const effectiveEnd = arrivalTime ?? new Date(departureTime.getTime() + 24 * 60 * 60 * 1000);

  return db.trip.findFirst({
    where: {
      driverProfileId,
      status: { notIn: ["COMPLETED", "CANCELLED"] },
      ...(excludeTripId ? { NOT: { id: excludeTripId } } : {}),
      AND: [
        { departureTime: { lt: effectiveEnd } },
        { OR: [{ arrivalTime: { gt: departureTime } }, { arrivalTime: null }] },
      ],
    },
    include: { route: true },
  }) as Promise<(Trip & { route: Route }) | null>;
}

// ─── Requêtes publiques (client) ──────────────────────────────────────────────

// ─── Type enrichi pour la recherche publique ────────────────────────────────

export type PublicTrip = {
  id: string;
  departureTime: Date;
  arrivalTime: Date | null;
  price: number;
  discountPrice: number | null;
  status: TripStatus;
  notes: string | null;
  route: { id: string; origin: string; destination: string; distance: number | null; duration: number | null };
  bus: {
    id: string;
    plateNumber: string;
    brand: string | null;
    model: string;
    year: number | null;
    capacity: number;
    amenities: string[];
  };
  availableSeats: number;
  seatBreakdown: { STANDARD: number; PREMIUM: number; VIP: number };
};

export async function getPublicTrips(params: {
  origin: string;
  destination: string;
  date: string;
}): Promise<ApiResponse<PublicTrip[]>> {
  try {
    const start = new Date(`${params.date}T00:00:00`);
    const end = new Date(`${params.date}T23:59:59`);
    const now = new Date();

    const trips = await db.trip.findMany({
      where: {
        status: { in: ["SCHEDULED", "BOARDING"] },
        departureTime: { gte: start > now ? start : now, lte: end },
        route: { origin: params.origin, destination: params.destination, isActive: true },
      },
      select: {
        id: true,
        departureTime: true,
        arrivalTime: true,
        price: true,
        discountPrice: true,
        status: true,
        notes: true,
        route: {
          select: { id: true, origin: true, destination: true, distance: true, duration: true },
        },
        bus: {
          select: {
            id: true, plateNumber: true, brand: true, model: true,
            year: true, capacity: true, amenities: true,
            seats: {
              where: { isActive: true },
              select: { seatClass: true, id: true },
            },
          },
        },
      },
      orderBy: { departureTime: "asc" },
    });

    // Fetch all reservations for all matching trips in one query
    const tripIds = trips.map((t) => t.id);
    const allReservations = tripIds.length > 0
      ? await db.reservation.findMany({
          where: { tripId: { in: tripIds }, status: { in: ["PENDING", "CONFIRMED"] } },
          select: { tripId: true, seatId: true },
        })
      : [];

    const reservedByTrip = new Map<string, Set<string>>();
    for (const r of allReservations) {
      if (!reservedByTrip.has(r.tripId)) reservedByTrip.set(r.tripId, new Set());
      reservedByTrip.get(r.tripId)!.add(r.seatId);
    }

    const data: PublicTrip[] = trips.map((trip) => {
      const reservedSet = reservedByTrip.get(trip.id) ?? new Set<string>();
      const available = { STANDARD: 0, PREMIUM: 0, VIP: 0 } as { STANDARD: number; PREMIUM: number; VIP: number };

      for (const seat of trip.bus.seats) {
        if (!reservedSet.has(seat.id)) {
          available[seat.seatClass as "STANDARD" | "PREMIUM" | "VIP"]++;
        }
      }

      return {
        id: trip.id,
        departureTime: trip.departureTime,
        arrivalTime: trip.arrivalTime,
        price: trip.price,
        discountPrice: trip.discountPrice,
        status: trip.status,
        notes: trip.notes,
        route: trip.route,
        bus: {
          id: trip.bus.id,
          plateNumber: trip.bus.plateNumber,
          brand: trip.bus.brand,
          model: trip.bus.model,
          year: trip.bus.year,
          capacity: trip.bus.capacity,
          amenities: trip.bus.amenities,
        },
        availableSeats: available.STANDARD + available.PREMIUM + available.VIP,
        seatBreakdown: available,
      };
    });

    // Filtrer les voyages complets
    const bookable = data.filter((t) => t.availableSeats > 0);

    return { success: true, data: bookable };
  } catch {
    return { success: false, error: "Erreur lors de la recherche des voyages." };
  }
}

export async function searchTrips(
  params: SearchTripsParams
): Promise<ApiResponse<TripWithDetails[]>> {
  try {
    const { origin, destination, date } = params;

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const trips = await db.trip.findMany({
      where: {
        status: { in: ["SCHEDULED", "BOARDING"] },
        departureTime: { gte: startOfDay, lte: endOfDay },
        route: { origin, destination },
      },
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
      orderBy: { departureTime: "asc" },
    });

    return { success: true, data: trips as TripWithDetails[] };
  } catch {
    return { success: false, error: "Erreur lors de la recherche des voyages." };
  }
}

export async function getTripById(id: string): Promise<ApiResponse<TripWithDetails>> {
  try {
    const trip = await db.trip.findUnique({
      where: { id },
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
    });

    if (!trip) return { success: false, error: "Voyage introuvable." };
    return { success: true, data: trip as TripWithDetails };
  } catch {
    return { success: false, error: "Erreur lors de la récupération du voyage." };
  }
}

export async function getUpcomingTrips(
  limit = 10
): Promise<ApiResponse<PaginatedResponse<TripWithDetails>>> {
  try {
    const now = new Date();

    const [trips, total] = await Promise.all([
      db.trip.findMany({
        where: { status: { in: ["SCHEDULED", "BOARDING"] }, departureTime: { gte: now } },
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
        orderBy: { departureTime: "asc" },
        take: limit,
      }),
      db.trip.count({
        where: { status: { in: ["SCHEDULED", "BOARDING"] }, departureTime: { gte: now } },
      }),
    ]);

    return {
      success: true,
      data: {
        data: trips as TripWithDetails[],
        total,
        page: 1,
        perPage: limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch {
    return { success: false, error: "Erreur lors de la récupération des voyages." };
  }
}

// ─── Requêtes admin ───────────────────────────────────────────────────────────

export async function getAdminTrips(
  filters: { status?: string; dateFrom?: string; dateTo?: string } = {}
): Promise<ApiResponse<AdminTripWithDetails[]>> {
  try {
    const where: Record<string, unknown> = {};

    if (filters.status && filters.status !== "ALL") {
      where.status = filters.status;
    }
    if (filters.dateFrom) {
      where.departureTime = {
        ...(where.departureTime as object ?? {}),
        gte: new Date(filters.dateFrom),
      };
    }
    if (filters.dateTo) {
      const end = new Date(filters.dateTo);
      end.setHours(23, 59, 59, 999);
      where.departureTime = {
        ...(where.departureTime as object ?? {}),
        lte: end,
      };
    }

    const trips = await db.trip.findMany({
      where,
      include: {
        route: true,
        bus: true,
        driverProfile: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        _count: {
          select: {
            reservations: { where: { status: { in: ["PENDING", "CONFIRMED"] } } },
          },
        },
      },
      orderBy: { departureTime: "asc" },
    });

    const data: AdminTripWithDetails[] = trips.map((t) => ({
      ...t,
      _count: {
        reservations: t._count.reservations,
        totalSeats: t.bus.capacity,
      },
    }));

    return { success: true, data };
  } catch {
    return { success: false, error: "Erreur lors de la récupération des voyages." };
  }
}

export async function getAdminTripById(id: string): Promise<ApiResponse<AdminTripWithDetails>> {
  try {
    const trip = await db.trip.findUnique({
      where: { id },
      include: {
        route: true,
        bus: true,
        driverProfile: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        _count: {
          select: {
            reservations: { where: { status: { in: ["PENDING", "CONFIRMED"] } } },
          },
        },
      },
    });

    if (!trip) return { success: false, error: "Voyage introuvable." };

    return {
      success: true,
      data: {
        ...trip,
        _count: {
          reservations: trip._count.reservations,
          totalSeats: trip.bus.capacity,
        },
      },
    };
  } catch {
    return { success: false, error: "Erreur lors de la récupération du voyage." };
  }
}

export async function getTripSeats(tripId: string): Promise<ApiResponse<SeatWithStatus[]>> {
  try {
    const trip = await db.trip.findUnique({
      where: { id: tripId },
      select: { busId: true },
    });
    if (!trip) return { success: false, error: "Voyage introuvable." };

    const seats = await db.seat.findMany({
      where: { busId: trip.busId, isActive: true },
      include: {
        reservations: {
          where: { tripId, status: { in: ["PENDING", "CONFIRMED"] } },
          select: { id: true, status: true, passengerName: true },
          take: 1,
        },
      },
      orderBy: { seatNumber: "asc" },
    });

    const data: SeatWithStatus[] = seats.map((seat) => {
      const { reservations, ...seatData } = seat;
      const res = reservations[0] ?? null;
      return {
        ...seatData,
        isReserved: !!res,
        passengerName: res?.passengerName ?? null,
        reservationStatus: res?.status ?? null,
      };
    });

    return { success: true, data };
  } catch {
    return { success: false, error: "Erreur lors de la récupération des places." };
  }
}

export async function getTripFormData(excludeTripId?: string) {
  const [routes, buses, drivers] = await Promise.all([
    db.route.findMany({
      where: { isActive: true },
      orderBy: [{ origin: "asc" }, { destination: "asc" }],
    }),
    db.bus.findMany({
      where: {
        OR: [
          { status: "AVAILABLE" },
          ...(excludeTripId ? [{ trips: { some: { id: excludeTripId } } }] : []),
        ],
      },
      orderBy: { plateNumber: "asc" },
    }),
    db.driverProfile.findMany({
      where: {
        OR: [
          { isAvailable: true, user: { isActive: true } },
          ...(excludeTripId ? [{ trips: { some: { id: excludeTripId } } }] : []),
        ],
      },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { user: { name: "asc" } },
    }),
  ]);

  return { routes, buses, drivers };
}

// ─── Mutations admin ──────────────────────────────────────────────────────────

export async function createTrip(formData: FormData): Promise<ApiResponse<Trip>> {
  await requireRole("ADMIN");

  const raw = Object.fromEntries(formData.entries());
  const parsed = tripSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message };
  }

  const {
    routeId, busId, driverProfileId,
    departureDate, departureTime,
    arrivalDate, arrivalTime,
    price, discountPrice, status, notes,
  } = parsed.data;

  const departureAt = parseDeparture(departureDate, departureTime);
  const arrivalAt = parseArrival(arrivalDate as string | undefined, arrivalTime as string | undefined);

  // 1. Bus disponible ?
  const bus = await db.bus.findUnique({ where: { id: busId } });
  if (!bus) return { success: false, error: "Bus introuvable." };
  if (bus.status !== "AVAILABLE") {
    return {
      success: false,
      error: `Le bus ${bus.plateNumber} n'est pas disponible (statut : ${bus.status}).`,
    };
  }

  // 2. Conflit de planning bus
  const busConflict = await checkBusConflict(busId, departureAt, arrivalAt);
  if (busConflict) {
    return {
      success: false,
      error: `Conflit bus : déjà affecté le ${new Date(busConflict.departureTime).toLocaleString("fr-FR")} — ${busConflict.route.origin} → ${busConflict.route.destination}.`,
    };
  }

  // 3. Chauffeur disponible + conflit planning
  if (driverProfileId) {
    const driver = await db.driverProfile.findUnique({
      where: { id: driverProfileId },
      include: { user: { select: { name: true } } },
    });
    if (!driver) return { success: false, error: "Chauffeur introuvable." };
    if (!driver.isAvailable) {
      return {
        success: false,
        error: `Le chauffeur ${driver.user.name} est marqué indisponible.`,
      };
    }

    const driverConflict = await checkDriverConflict(driverProfileId, departureAt, arrivalAt);
    if (driverConflict) {
      return {
        success: false,
        error: `Conflit chauffeur : déjà affecté le ${new Date(driverConflict.departureTime).toLocaleString("fr-FR")} — ${driverConflict.route.origin} → ${driverConflict.route.destination}.`,
      };
    }
  }

  try {
    const trip = await db.trip.create({
      data: {
        routeId,
        busId,
        driverProfileId: driverProfileId || null,
        departureTime: departureAt,
        arrivalTime: arrivalAt,
        price: Number(price),
        discountPrice: discountPrice ? Number(discountPrice) : null,
        status,
        notes: notes || null,
      },
    });

    revalidatePath("/admin/voyages");
    return { success: true, data: trip, message: "Voyage programmé avec succès." };
  } catch {
    return { success: false, error: "Erreur lors de la création du voyage." };
  }
}

export async function updateTrip(id: string, formData: FormData): Promise<ApiResponse<Trip>> {
  await requireRole("ADMIN");

  const raw = Object.fromEntries(formData.entries());
  const parsed = tripUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message };
  }

  const {
    routeId, busId, driverProfileId,
    departureDate, departureTime,
    arrivalDate, arrivalTime,
    price, discountPrice, status, notes,
  } = parsed.data;

  const departureAt = parseDeparture(departureDate, departureTime);
  const arrivalAt = parseArrival(arrivalDate as string | undefined, arrivalTime as string | undefined);

  // Vérifier voyage existant
  const existing = await db.trip.findUnique({ where: { id } });
  if (!existing) return { success: false, error: "Voyage introuvable." };
  if (["COMPLETED", "CANCELLED"].includes(existing.status)) {
    return { success: false, error: "Un voyage terminé ou annulé ne peut pas être modifié." };
  }

  // Bus disponible (si changement de bus)
  if (busId !== existing.busId) {
    const bus = await db.bus.findUnique({ where: { id: busId } });
    if (!bus) return { success: false, error: "Bus introuvable." };
    if (bus.status !== "AVAILABLE") {
      return { success: false, error: `Le bus ${bus.plateNumber} n'est pas disponible.` };
    }
  }

  // Conflit bus (exclu voyage courant)
  const busConflict = await checkBusConflict(busId, departureAt, arrivalAt, id);
  if (busConflict) {
    return {
      success: false,
      error: `Conflit bus : déjà affecté le ${new Date(busConflict.departureTime).toLocaleString("fr-FR")} — ${busConflict.route.origin} → ${busConflict.route.destination}.`,
    };
  }

  // Chauffeur
  if (driverProfileId) {
    if (driverProfileId !== existing.driverProfileId) {
      const driver = await db.driverProfile.findUnique({
        where: { id: driverProfileId },
        include: { user: { select: { name: true } } },
      });
      if (!driver) return { success: false, error: "Chauffeur introuvable." };
      if (!driver.isAvailable) {
        return { success: false, error: `Le chauffeur ${driver.user.name} est indisponible.` };
      }
    }

    const driverConflict = await checkDriverConflict(driverProfileId, departureAt, arrivalAt, id);
    if (driverConflict) {
      return {
        success: false,
        error: `Conflit chauffeur : déjà affecté le ${new Date(driverConflict.departureTime).toLocaleString("fr-FR")} — ${driverConflict.route.origin} → ${driverConflict.route.destination}.`,
      };
    }
  }

  try {
    const trip = await db.trip.update({
      where: { id },
      data: {
        routeId,
        busId,
        driverProfileId: driverProfileId || null,
        departureTime: departureAt,
        arrivalTime: arrivalAt,
        price: Number(price),
        discountPrice: discountPrice ? Number(discountPrice) : null,
        status,
        notes: notes || null,
      },
    });

    revalidatePath("/admin/voyages");
    revalidatePath(`/admin/voyages/${id}/modifier`);
    return { success: true, data: trip, message: "Voyage mis à jour." };
  } catch {
    return { success: false, error: "Erreur lors de la mise à jour du voyage." };
  }
}

export async function changeTripStatus(
  id: string,
  newStatus: TripStatus
): Promise<ApiResponse<Trip>> {
  await requireRole("ADMIN");

  const trip = await db.trip.findUnique({ where: { id } });
  if (!trip) return { success: false, error: "Voyage introuvable." };

  const TRANSITIONS: Record<string, string[]> = {
    SCHEDULED: ["BOARDING", "CANCELLED"],
    BOARDING: ["ONGOING", "CANCELLED"],
    ONGOING: ["COMPLETED", "CANCELLED"],
    COMPLETED: [],
    CANCELLED: [],
  };

  if (!TRANSITIONS[trip.status]?.includes(newStatus)) {
    return {
      success: false,
      error: `Transition ${trip.status} → ${newStatus} non autorisée.`,
    };
  }

  try {
    const updated = await db.$transaction(async (tx) => {
      const updatedTrip = await tx.trip.update({
        where: { id },
        data: { status: newStatus },
      });

      if (newStatus === "ONGOING") {
        await tx.bus.update({ where: { id: trip.busId }, data: { status: "ON_TRIP" } });
      }

      if (newStatus === "COMPLETED" || newStatus === "CANCELLED") {
        const otherActive = await tx.trip.count({
          where: {
            busId: trip.busId,
            status: { in: ["BOARDING", "ONGOING"] },
            NOT: { id },
          },
        });
        if (otherActive === 0) {
          await tx.bus.update({ where: { id: trip.busId }, data: { status: "AVAILABLE" } });
        }

        if (newStatus === "CANCELLED") {
          await tx.reservation.updateMany({
            where: { tripId: id, status: { in: ["PENDING", "CONFIRMED"] } },
            data: { status: "CANCELLED" },
          });
        }
      }

      return updatedTrip;
    });

    revalidatePath("/admin/voyages");
    revalidatePath(`/admin/voyages/${id}/modifier`);
    return { success: true, data: updated, message: `Statut mis à jour : ${newStatus}.` };
  } catch {
    return { success: false, error: "Erreur lors du changement de statut." };
  }
}
