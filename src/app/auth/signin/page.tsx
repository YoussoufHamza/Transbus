import type { Metadata } from "next";
import Link from "next/link";
import { Bus } from "lucide-react";
import { LoginForm } from "@/components/auth/LoginForm";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Connexion",
};

interface Props {
  searchParams: { callbackUrl?: string; error?: string };
}

export default function SignInPage({ searchParams }: Props) {
  return (
    <div className="flex min-h-screen">
      {/* Left — illustration */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-gradient-to-br from-brand-900 to-brand-700 p-12">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
            <Bus className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-bold text-white">{APP_NAME}</span>
        </Link>

        <div>
          <blockquote className="text-2xl font-semibold leading-relaxed text-white/90">
            "Votre voyage commence ici.<br />
            Réservez en quelques clics."
          </blockquote>
          <p className="mt-4 text-sm text-white/50">Transport voyageurs — Tchad</p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {[
            { value: "20+", label: "Villes desservies" },
            { value: "200+", label: "Départs/jour" },
            { value: "50K+", label: "Clients" },
          ].map(({ value, label }) => (
            <div key={label} className="rounded-2xl bg-white/5 p-4 text-center">
              <div className="text-2xl font-bold text-white">{value}</div>
              <div className="text-xs text-white/50 mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right — form */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <Link href="/" className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700">
              <Bus className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-gray-900">{APP_NAME}</span>
          </Link>

          <div className="mb-8">
            <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
              Bon retour !
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Connectez-vous à votre espace personnel.
            </p>
          </div>

          <LoginForm callbackUrl={searchParams.callbackUrl} />

          {searchParams.error === "OAuthAccountNotLinked" && (
            <p className="mt-4 text-center text-sm text-red-600">
              Ce compte est lié à une autre méthode de connexion.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
