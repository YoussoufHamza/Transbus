import { db } from "@/lib/db";
import type { TripWithDetails, PaginatedResponse, SearchTripsParams } from "@/types";

export const tripService = {
  async search(params: SearchTripsParams): Promise<TripWithDetails[]> {
    const { origin, destination, date } = params;
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return db.trip.findMany({
      where: {
        status: { in: ["SCHEDULED", "BOARDING"] },
        departureTime: { gte: start, lte: end },
        route: { origin, destination },
      },
      include: {
        route: true,
        bus: { include: { seats: true } },
        driverProfile: { include: { user: { select: { id: true, name: true, phone: true } } } },
        reservations: {
          where: { status: { in: ["PENDING", "CONFIRMED"] } },
          select: { seatId: true, status: true },
        },
      },
      orderBy: { departureTime: "asc" },
    }) as Promise<TripWithDetails[]>;
  },

  async findById(id: string): Promise<TripWithDetails | null> {
    return db.trip.findUnique({
      where: { id },
      include: {
        route: true,
        bus: { include: { seats: true } },
        driverProfile: { include: { user: { select: { id: true, name: true, phone: true } } } },
        reservations: {
          where: { status: { in: ["PENDING", "CONFIRMED"] } },
          select: { seatId: true, status: true },
        },
      },
    }) as Promise<TripWithDetails | null>;
  },

  async getAvailableSeats(tripId: string): Promise<string[]> {
    const trip = await db.trip.findUnique({
      where: { id: tripId },
      include: {
        bus: { include: { seats: { where: { isActive: true } } } },
        reservations: {
          where: { status: { in: ["PENDING", "CONFIRMED"] } },
          select: { seatId: true },
        },
      },
    });

    if (!trip) return [];

    const reservedIds = new Set(trip.reservations.map((r) => r.seatId));
    return trip.bus.seats
      .filter((s) => !reservedIds.has(s.id))
      .map((s) => s.id);
  },

  async getPaginated(page = 1, perPage = 20): Promise<PaginatedResponse<TripWithDetails>> {
    const skip = (page - 1) * perPage;
    const now = new Date();

    const [data, total] = await Promise.all([
      db.trip.findMany({
        where: { departureTime: { gte: now } },
        include: {
          route: true,
          bus: { include: { seats: true } },
          driverProfile: { include: { user: { select: { id: true, name: true, phone: true } } } },
          reservations: {
            where: { status: { in: ["PENDING", "CONFIRMED"] } },
            select: { seatId: true, status: true },
          },
        },
        orderBy: { departureTime: "asc" },
        skip,
        take: perPage,
      }),
      db.trip.count({ where: { departureTime: { gte: now } } }),
    ]);

    return {
      data: data as TripWithDetails[],
      total,
      page,
      perPage,
      totalPages: Math.ceil(total / perPage),
    };
  },

  getOccupancyRate(trip: TripWithDetails): number {
    const reserved = trip.reservations.length;
    const total = trip.bus.capacity;
    return total > 0 ? Math.round((reserved / total) * 100) : 0;
  },

  getAvailableCount(trip: TripWithDetails): number {
    return trip.bus.capacity - trip.reservations.length;
  },
};
