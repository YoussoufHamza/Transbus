import type { Metadata } from "next";
import Link from "next/link";
import { Bus, CheckCircle2 } from "lucide-react";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Créer un compte",
};

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen">
      {/* Left — avantages */}
      <div className="hidden lg:flex lg:w-2/5 flex-col justify-between bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 p-12">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
            <Bus className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-bold text-white">{APP_NAME}</span>
        </Link>

        <div className="space-y-6">
          <h2 className="text-3xl font-bold text-white leading-tight">
            Rejoignez des milliers<br />
            de voyageurs satisfaits
          </h2>
          <ul className="space-y-3">
            {[
              "Réservez en moins de 2 minutes",
              "Ticket QR disponible immédiatement",
              "Annulation flexible",
              "Support disponible 24h/24",
              "Programme de fidélité inclus",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3 text-sm text-white/80">
                <CheckCircle2 className="h-4 w-4 text-accent-400 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-white/30">© {new Date().getFullYear()} {APP_NAME}</p>
      </div>

      {/* Right — form */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-lg">
          {/* Mobile logo */}
          <Link href="/" className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700">
              <Bus className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-gray-900">{APP_NAME}</span>
          </Link>

          <div className="mb-8">
            <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
              Créer un compte
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Inscription gratuite et immédiate.
            </p>
          </div>

          <RegisterForm />
        </div>
      </div>
    </div>
  );
}
