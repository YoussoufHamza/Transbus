"use server";

import { AuthError } from "next-auth";
import { signIn, signOut, auth } from "@/auth";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { registerSchema } from "@/lib/validations";
import { getDashboardForRole } from "@/lib/auth-helpers";
import type { ApiResponse } from "@/types";

export async function loginAction(
  email: string,
  password: string
): Promise<ApiResponse<{ redirectUrl: string }>> {
  try {
    await signIn("credentials", { email, password, redirect: false });

    // Récupère le rôle depuis la DB pour déterminer la redirection
    const user = await db.user.findUnique({
      where: { email },
      select: { role: true },
    });

    const redirectUrl = getDashboardForRole(user?.role ?? "CLIENT");
    return { success: true, data: { redirectUrl } };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: "Email ou mot de passe incorrect." };
    }
    throw error;
  }
}

export async function registerAction(
  raw: Record<string, string>
): Promise<ApiResponse<{ redirectUrl: string }>> {
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message };
  }

  const { name, email, phone, password } = parsed.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return { success: false, error: "Un compte existe déjà avec cet email." };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await db.user.create({
    data: {
      name,
      email,
      phone: phone || undefined,
      passwordHash,
      role: "CLIENT",
      clientProfile: { create: {} },
    },
  });

  // Auto-connexion après inscription
  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch {
    // Si l'auto-login échoue, on redirige vers signin
    return { success: true, data: { redirectUrl: "/auth/signin" } };
  }

  return {
    success: true,
    data: { redirectUrl: "/client/dashboard" },
    message: "Compte créé avec succès !",
  };
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirect: false });
}

export async function getSessionUser() {
  const session = await auth();
  return session?.user ?? null;
}
