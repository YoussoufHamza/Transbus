import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Erreur d'authentification" };

const ERROR_MESSAGES: Record<string, string> = {
  Configuration: "Problème de configuration du serveur.",
  AccessDenied: "Accès refusé. Vous n'avez pas les droits nécessaires.",
  Verification: "Le lien de vérification est expiré ou invalide.",
  Default: "Une erreur inattendue est survenue lors de la connexion.",
};

export default function AuthErrorPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  const message = ERROR_MESSAGES[searchParams.error ?? "Default"] ?? ERROR_MESSAGES.Default;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-red-50">
        <AlertTriangle className="h-10 w-10 text-red-500" />
      </div>
      <h1 className="mb-2 text-2xl font-extrabold text-gray-900">Erreur d'authentification</h1>
      <p className="mb-8 max-w-sm text-base text-gray-500">{message}</p>
      <div className="flex gap-3">
        <Button variant="secondary" asChild>
          <Link href="/" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Accueil
          </Link>
        </Button>
        <Button asChild>
          <Link href="/auth/signin">Réessayer</Link>
        </Button>
      </div>
    </div>
  );
}
