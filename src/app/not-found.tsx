import Link from "next/link";
import { Bus, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-brand-50">
        <Bus className="h-10 w-10 text-brand-600" />
      </div>
      <h1 className="mb-2 text-5xl font-extrabold tracking-tight text-gray-900">404</h1>
      <h2 className="mb-4 text-xl font-semibold text-gray-700">Page introuvable</h2>
      <p className="mb-8 max-w-sm text-base text-gray-500">
        Cette page n'existe pas ou a été déplacée. Revenez à l'accueil pour trouver votre prochain voyage.
      </p>
      <Button asChild>
        <Link href="/" className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Retour à l'accueil
        </Link>
      </Button>
    </div>
  );
}
