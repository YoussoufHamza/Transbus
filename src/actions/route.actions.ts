"use server";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { routeSchema } from "@/lib/validations";
import { revalidatePath } from "next/cache";
import type { ApiResponse, Route } from "@/types";

export async function getRoutes(): Promise<
  ApiResponse<(Route & { _count: { trips: number } })[]>
> {
  try {
    const routes = await db.route.findMany({
      include: { _count: { select: { trips: true } } },
      orderBy: [{ isActive: "desc" }, { origin: "asc" }],
    });
    return { success: true, data: routes };
  } catch {
    return { success: false, error: "Erreur lors de la récupération des trajets." };
  }
}

export async function createRoute(
  formData: FormData
): Promise<ApiResponse<Route>> {
  await requireRole("ADMIN");

  const raw = Object.fromEntries(formData.entries());
  const parsed = routeSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message };
  }

  const { origin, destination, distance, duration, description } = parsed.data;

  const existing = await db.route.findUnique({
    where: { origin_destination: { origin, destination } },
  });
  if (existing) {
    return { success: false, error: `Le trajet ${origin} → ${destination} existe déjà.` };
  }

  try {
    const route = await db.route.create({
      data: {
        origin,
        destination,
        distance: distance ? Number(distance) : undefined,
        duration: duration ? Number(duration) : undefined,
        description: description || undefined,
      },
    });
    revalidatePath("/admin/trajets");
    return { success: true, data: route, message: "Trajet créé avec succès." };
  } catch {
    return { success: false, error: "Erreur lors de la création du trajet." };
  }
}

export async function updateRoute(
  id: string,
  formData: FormData
): Promise<ApiResponse<Route>> {
  await requireRole("ADMIN");

  const raw = Object.fromEntries(formData.entries());
  const parsed = routeSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message };
  }

  const { origin, destination, distance, duration, description } = parsed.data;

  // Vérifier doublon (exclure l'ID courant)
  const existing = await db.route.findFirst({
    where: {
      origin,
      destination,
      NOT: { id },
    },
  });
  if (existing) {
    return { success: false, error: `Le trajet ${origin} → ${destination} existe déjà.` };
  }

  try {
    const route = await db.route.update({
      where: { id },
      data: {
        origin,
        destination,
        distance: distance ? Number(distance) : null,
        duration: duration ? Number(duration) : null,
        description: description || null,
      },
    });
    revalidatePath("/admin/trajets");
    revalidatePath(`/admin/trajets/${id}/modifier`);
    return { success: true, data: route, message: "Trajet mis à jour." };
  } catch {
    return { success: false, error: "Erreur lors de la mise à jour." };
  }
}

export async function toggleRouteActive(id: string): Promise<ApiResponse<Route>> {
  await requireRole("ADMIN");

  try {
    const current = await db.route.findUniqueOrThrow({ where: { id } });
    const route = await db.route.update({
      where: { id },
      data: { isActive: !current.isActive },
    });
    revalidatePath("/admin/trajets");
    return {
      success: true,
      data: route,
      message: route.isActive ? "Trajet activé." : "Trajet désactivé.",
    };
  } catch {
    return { success: false, error: "Erreur lors du changement de statut." };
  }
}

export async function deleteOrDeactivateRoute(
  id: string
): Promise<ApiResponse<{ action: "deleted" | "deactivated" }>> {
  await requireRole("ADMIN");

  try {
    const tripsCount = await db.trip.count({ where: { routeId: id } });

    if (tripsCount > 0) {
      // Ne pas supprimer — désactiver seulement
      await db.route.update({ where: { id }, data: { isActive: false } });
      revalidatePath("/admin/trajets");
      return {
        success: true,
        data: { action: "deactivated" },
        message: "Trajet désactivé (des voyages y sont liés).",
      };
    }

    await db.route.delete({ where: { id } });
    revalidatePath("/admin/trajets");
    return { success: true, data: { action: "deleted" }, message: "Trajet supprimé." };
  } catch {
    return { success: false, error: "Erreur lors de la suppression." };
  }
}
