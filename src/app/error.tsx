"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-red-50">
        <AlertCircle className="h-10 w-10 text-red-500" />
      </div>
      <h1 className="mb-2 text-2xl font-extrabold tracking-tight text-gray-900">
        Une erreur est survenue
      </h1>
      <p className="mb-2 text-base text-gray-500 max-w-sm">
        {error.message || "Quelque chose s'est mal passé. Veuillez réessayer."}
      </p>
      {error.digest && (
        <p className="mb-8 text-xs text-gray-400 font-mono">Réf : {error.digest}</p>
      )}
      <div className="flex gap-3">
        <Button variant="secondary" onClick={reset} className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Réessayer
        </Button>
        <Button asChild>
          <Link href="/">Retour à l'accueil</Link>
        </Button>
      </div>
    </div>
  );
}
