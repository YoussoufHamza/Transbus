"use client";

import { useState, useTransition, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserPlus, Loader2, CheckCircle2, XCircle, User, Mail, Phone } from "lucide-react";
import { createQuickClient } from "@/actions/agent.actions";

function NewClientForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillEmail = searchParams.get("email") ?? "";

  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(prefillEmail);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ name: string; email: string; isExisting?: boolean } | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await createQuickClient(name, email, phone || undefined);
      if (result.success) {
        setSuccess({ name: result.data!.name, email: result.data!.email, isExisting: result.data!.isExisting });
      } else {
        setError(result.error ?? null);
      }
    });
  }

  if (success) {
    return (
      <div className="card p-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <CheckCircle2 className="h-8 w-8 text-green-600" />
        </div>
        <h2 className="text-xl font-extrabold text-gray-900">
          {success.isExisting ? "Client trouvé" : "Client créé !"}
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          {success.isExisting
            ? `Le compte de ${success.name} (${success.email}) existe déjà et a été sélectionné.`
            : `Le compte de ${success.name} (${success.email}) a été créé avec succès.`}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/agent/voyages"
            className="flex items-center justify-center gap-2 rounded-full bg-amber-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-amber-700 transition-colors"
          >
            Réserver un voyage pour ce client
          </Link>
          <button
            type="button"
            onClick={() => {
              setSuccess(null);
              setName("");
              setEmail("");
              setPhone("");
            }}
            className="rounded-full border border-gray-200 px-6 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Créer un autre client
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 space-y-5">
      <div>
        <h2 className="text-base font-bold text-gray-900">Informations du client</h2>
        <p className="mt-0.5 text-sm text-gray-500">
          Si l'email existe déjà, le compte existant sera sélectionné.
        </p>
      </div>

      {/* Nom */}
      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-600">
          <User className="h-3.5 w-3.5" />
          Nom complet <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Prénom Nom"
          required
          className="input-field"
        />
      </div>

      {/* Email */}
      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-600">
          <Mail className="h-3.5 w-3.5" />
          Email <span className="text-red-500">*</span>
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="client@exemple.com"
          required
          className="input-field"
        />
      </div>

      {/* Téléphone */}
      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-600">
          <Phone className="h-3.5 w-3.5" />
          Téléphone
        </label>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+213 5xx xxx xxx"
          className="input-field"
        />
      </div>

      {/* Erreur */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-amber-600 py-3 text-sm font-bold text-white hover:bg-amber-700 transition-colors disabled:opacity-60"
      >
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
        {isPending ? "Création en cours…" : "Créer le client"}
      </button>
    </form>
  );
}

export default function AgentNewClientPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/agent/dashboard"
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Tableau de bord
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Créer un client</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Créez rapidement un compte client pour lier ses réservations.
        </p>
      </div>

      <div className="max-w-lg">
        <Suspense fallback={<div className="card p-6 text-sm text-gray-400">Chargement…</div>}>
          <NewClientForm />
        </Suspense>
      </div>
    </div>
  );
}
