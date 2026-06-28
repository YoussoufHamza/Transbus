import { auth } from "@/auth";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";

/** Retourne la session courante (null si non connecté). */
export async function getSession() {
  return auth();
}

/** Retourne l'utilisateur connecté, redirige vers /auth/signin sinon. */
export async function requireAuth() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  return session;
}

/** Vérifie le rôle requis, redirige vers le bon dashboard sinon. */
export async function requireRole(allowed: Role | Role[]) {
  const session = await requireAuth();
  const roles = Array.isArray(allowed) ? allowed : [allowed];
  if (!roles.includes(session.user.role as Role)) {
    const dashboards: Record<string, string> = {
      ADMIN: "/admin/dashboard",
      CLIENT: "/client/dashboard",
      AGENT: "/agent/dashboard",
      DRIVER: "/driver/dashboard",
    };
    redirect(dashboards[session.user.role] ?? "/");
  }
  return session;
}

/** Retourne l'utilisateur connecté ou null. */
export async function getCurrentUser() {
  const session = await auth();
  return session?.user ?? null;
}

/** Retourne le dashboard adapté au rôle. */
export function getDashboardForRole(role: string): string {
  const map: Record<string, string> = {
    ADMIN: "/admin/dashboard",
    CLIENT: "/client/dashboard",
    AGENT: "/agent/dashboard",
    DRIVER: "/driver/dashboard",
  };
  return map[role] ?? "/";
}
