"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import type { ApiResponse } from "@/types";

export async function cancelMyReservation(
  reservationId: string
): Promise<ApiResponse<{ id: string }>> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: "Non autorisé." };
  if ((session.user as { role?: string }).role !== "CLIENT")
    return { success: false, error: "Non autorisé." };
  if (!reservationId || reservationId.length > 50)
    return { success: false, error: "Identifiant invalide." };

  const reservation = await db.reservation.findUnique({
    where: { id: reservationId },
    include: {
      trip: { select: { id: true, departureTime: true, status: true } },
      ticket: { select: { id: true } },
    },
  });

  if (!reservation) return { success: false, error: "Réservation introuvable." };
  if (reservation.userId !== (session.user.id as string)) {
    return { success: false, error: "Accès non autorisé." };
  }

  // Règles d'annulation
  if (!["PENDING", "CONFIRMED"].includes(reservation.status)) {
    return { success: false, error: "Cette réservation ne peut plus être annulée." };
  }
  if (["ONGOING", "COMPLETED"].includes(reservation.trip.status)) {
    return { success: false, error: "Le voyage est déjà en cours ou terminé." };
  }
  if (new Date(reservation.trip.departureTime) <= new Date()) {
    return { success: false, error: "Le voyage a déjà commencé." };
  }

  await db.$transaction(async (tx) => {
    await tx.reservation.update({
      where: { id: reservationId },
      data: { status: "CANCELLED" },
    });

    // Annuler le ticket si existant
    if (reservation.ticket) {
      await tx.ticket.update({
        where: { reservationId },
        data: { status: "CANCELLED", cancelledAt: new Date() },
      });
    }
  });

  revalidatePath("/client/reservations");
  revalidatePath(`/client/reservations/${reservationId}`);
  revalidatePath(`/voyages/${reservation.trip.id}`);

  return { success: true, data: { id: reservationId }, message: "Réservation annulée avec succès." };
}
