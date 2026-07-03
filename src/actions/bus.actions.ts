"use server";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { busSchema } from "@/lib/validations";
import { revalidatePath } from "next/cache";
import type { Bus, BusStatus, Seat, SeatClass } from "@prisma/client";
import type { ApiResponse } from "@/types";

// ─── Types ───────────────────────────────────────────────────────────────────

export type BusWithDetails = Bus & {
  seats: Seat[];
  _count: {
    trips: number;
    seats: number;
  };
};

// ─── Utilitaires ─────────────────────────────────────────────────────────────

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SEATS_PER_ROW = 4;

function generateSeats(
  capacity: number,
  startIndex = 0
): Array<{ seatNumber: string; seatClass: SeatClass }> {
  return Array.from({ length: capacity }, (_, i) => {
    const absIndex = startIndex + i;
    const rowIndex = Math.floor(absIndex / SEATS_PER_ROW);
    const colNum = (absIndex % SEATS_PER_ROW) + 1;
    const rowLabel =
      rowIndex < 26
        ? ALPHABET[rowIndex]
        : ALPHABET[Math.floor(rowIndex / 26) - 1] + ALPHABET[rowIndex % 26];

    let seatClass: SeatClass = "STANDARD";
    if (rowIndex === 0) seatClass = "VIP";
    else if (rowIndex === 1) seatClass = "PREMIUM";

    return { seatNumber: `${rowLabel}${colNum}`, seatClass };
  });
}

// ─── CRUD ────────────────────────────────────────────────────────────────────

export async function getBuses(): Promise<ApiResponse<BusWithDetails[]>> {
  try {
    const buses = await db.bus.findMany({
      include: {
        seats: { where: { isActive: true }, orderBy: { seatNumber: "asc" } },
        _count: {
          select: {
            trips: { where: { status: { in: ["SCHEDULED", "BOARDING", "ONGOING"] } } },
            seats: { where: { isActive: true } },
          },
        },
      },
      orderBy: [{ status: "asc" }, { plateNumber: "asc" }],
    });
    return { success: true, data: buses as BusWithDetails[] };
  } catch {
    return { success: false, error: "Erreur lors de la récupération des bus." };
  }
}

export async function getBusById(id: string): Promise<ApiResponse<BusWithDetails>> {
  try {
    const bus = await db.bus.findUnique({
      where: { id },
      include: {
        seats: { where: { isActive: true }, orderBy: { seatNumber: "asc" } },
        _count: {
          select: {
            trips: { where: { status: { in: ["SCHEDULED", "BOARDING", "ONGOING"] } } },
            seats: { where: { isActive: true } },
          },
        },
      },
    });
    if (!bus) return { success: false, error: "Bus introuvable." };
    return { success: true, data: bus as BusWithDetails };
  } catch {
    return { success: false, error: "Erreur lors de la récupération du bus." };
  }
}

export async function createBus(formData: FormData): Promise<ApiResponse<Bus>> {
  await requireRole("ADMIN");

  const raw = Object.fromEntries(formData.entries());
  const amenities = formData.getAll("amenities") as string[];
  const parsed = busSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message };
  }

  const { plateNumber, brand, model, year, capacity, status, notes } = parsed.data;

  const existing = await db.bus.findUnique({ where: { plateNumber } });
  if (existing) {
    return { success: false, error: `Le matricule "${plateNumber}" est déjà enregistré.` };
  }

  try {
    const seats = generateSeats(Number(capacity));
    const bus = await db.$transaction(async (tx) => {
      const created = await tx.bus.create({
        data: {
          plateNumber,
          brand: brand || undefined,
          model,
          year: year ? Number(year) : undefined,
          capacity: Number(capacity),
          status,
          amenities,
          notes: notes || undefined,
        },
      });
      await tx.seat.createMany({
        data: seats.map(({ seatNumber, seatClass }) => ({ busId: created.id, seatNumber, seatClass })),
      });
      return created;
    });

    revalidatePath("/admin/bus");
    return {
      success: true,
      data: bus,
      message: `Bus créé avec ${capacity} places générées (${seats[0].seatNumber} → ${seats[seats.length - 1].seatNumber}).`,
    };
  } catch {
    return { success: false, error: "Erreur lors de la création du bus." };
  }
}

export async function updateBus(
  id: string,
  formData: FormData
): Promise<ApiResponse<Bus>> {
  await requireRole("ADMIN");

  const raw = Object.fromEntries(formData.entries());
  const amenities = formData.getAll("amenities") as string[];
  const parsed = busSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message };
  }

  const { plateNumber, brand, model, year, capacity, status, notes } = parsed.data;
  const newCapacity = Number(capacity);

  // Vérifier doublon matricule (exclure l'ID courant)
  const existing = await db.bus.findFirst({
    where: { plateNumber, NOT: { id } },
  });
  if (existing) {
    return { success: false, error: `Le matricule "${plateNumber}" est déjà utilisé.` };
  }

  try {
    const bus = await db.$transaction(async (tx) => {
      // Synchroniser les places si la capacité change
      const currentSeats = await tx.seat.findMany({
        where: { busId: id, isActive: true },
        orderBy: { seatNumber: "asc" },
      });
      const currentCount = currentSeats.length;

      if (newCapacity > currentCount) {
        const additional = generateSeats(newCapacity - currentCount, currentCount);
        await tx.seat.createMany({
          data: additional.map(({ seatNumber, seatClass }) => ({ busId: id, seatNumber, seatClass })),
        });
      } else if (newCapacity < currentCount) {
        const toDeactivate = currentSeats.slice(newCapacity);
        const reserved = await tx.reservation.count({
          where: {
            seatId: { in: toDeactivate.map((s) => s.id) },
            status: { in: ["PENDING", "CONFIRMED"] },
          },
        });
        if (reserved > 0) {
          throw new Error(
            `Impossible de réduire la capacité : ${reserved} réservation(s) active(s) sur les places concernées.`
          );
        }
        await tx.seat.updateMany({
          where: { id: { in: toDeactivate.map((s) => s.id) } },
          data: { isActive: false },
        });
      }

      return tx.bus.update({
        where: { id },
        data: {
          plateNumber,
          brand: brand || null,
          model,
          year: year ? Number(year) : null,
          capacity: newCapacity,
          status,
          amenities,
          notes: notes || null,
        },
      });
    });

    revalidatePath("/admin/bus");
    revalidatePath(`/admin/bus/${id}/modifier`);
    return { success: true, data: bus, message: "Bus mis à jour avec succès." };
  } catch (e) {
    const message = (e as Error).message;
    if (message.includes("Impossible de réduire")) return { success: false, error: message };
    return { success: false, error: "Erreur lors de la mise à jour du bus." };
  }
}

export async function changeBusStatus(
  id: string,
  status: BusStatus
): Promise<ApiResponse<Bus>> {
  await requireRole("ADMIN");

  // Un bus en cours de voyage ne peut pas être mis en maintenance
  if (status === "MAINTENANCE" || status === "UNAVAILABLE") {
    const activeTripCount = await db.trip.count({
      where: { busId: id, status: { in: ["BOARDING", "ONGOING"] } },
    });
    if (activeTripCount > 0) {
      return {
        success: false,
        error: "Ce bus est actuellement en service. Impossible de changer son statut.",
      };
    }
  }

  try {
    const bus = await db.bus.update({ where: { id }, data: { status } });
    revalidatePath("/admin/bus");
    return { success: true, data: bus, message: `Statut mis à jour : ${status}.` };
  } catch {
    return { success: false, error: "Erreur lors du changement de statut." };
  }
}

export async function deleteOrDeactivateBus(
  id: string
): Promise<ApiResponse<{ action: "deleted" | "deactivated" }>> {
  await requireRole("ADMIN");

  try {
    const tripsCount = await db.trip.count({
      where: { busId: id, status: { in: ["SCHEDULED", "BOARDING", "ONGOING"] } },
    });

    if (tripsCount > 0) {
      await db.bus.update({ where: { id }, data: { status: "UNAVAILABLE" } });
      revalidatePath("/admin/bus");
      return {
        success: true,
        data: { action: "deactivated" },
        message: `Bus désactivé (${tripsCount} voyage(s) planifié(s) lié(s)).`,
      };
    }

    // Supprimer places et bus
    await db.seat.deleteMany({ where: { busId: id } });
    await db.bus.delete({ where: { id } });
    revalidatePath("/admin/bus");
    return { success: true, data: { action: "deleted" }, message: "Bus supprimé définitivement." };
  } catch {
    return { success: false, error: "Erreur lors de la suppression du bus." };
  }
}
