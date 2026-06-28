import { requireRole } from "@/lib/auth-helpers";
import { Settings, Info, Database, Shield } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Paramètres | Admin" };

export default async function ParametresPage() {
  await requireRole("ADMIN");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Paramètres</h1>
        <p className="mt-1 text-sm text-gray-500">Configuration de la plateforme</p>
      </div>

      {/* Informations de la compagnie */}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-gray-100 px-6 py-4">
          <Info className="h-4 w-4 text-gray-400" />
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">Informations de la compagnie</h2>
        </div>
        <div className="space-y-5 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-gray-400 mb-1.5">
                Nom de la compagnie
              </label>
              <input
                type="text"
                defaultValue="ABOU HAMAMA Trans"
                className="input-field"
                readOnly
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-gray-400 mb-1.5">
                Téléphone
              </label>
              <input
                type="text"
                defaultValue="+213 555 000 001"
                className="input-field"
                readOnly
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-gray-400 mb-1.5">
                Email de contact
              </label>
              <input
                type="email"
                defaultValue="contact@abouhamatrans.dz"
                className="input-field"
                readOnly
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-gray-400 mb-1.5">
                Adresse
              </label>
              <input
                type="text"
                defaultValue="Alger, Algérie"
                className="input-field"
                readOnly
              />
            </div>
          </div>
          <p className="text-xs text-gray-400">
            La modification des paramètres de la compagnie est disponible dans une prochaine version.
          </p>
        </div>
      </div>

      {/* Système */}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-gray-100 px-6 py-4">
          <Settings className="h-4 w-4 text-gray-400" />
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">Système</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {[
            { label: "Version de l'application", value: "1.0.0" },
            { label: "Framework", value: "Next.js 14 (App Router)" },
            { label: "Base de données", value: "PostgreSQL (Supabase)" },
            { label: "ORM", value: "Prisma 5.22" },
            { label: "Authentification", value: "NextAuth v5 (JWT)" },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between px-6 py-3">
              <span className="text-sm text-gray-600">{label}</span>
              <span className="font-mono text-xs font-bold text-gray-400">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Sécurité */}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-gray-100 px-6 py-4">
          <Shield className="h-4 w-4 text-gray-400" />
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">Sécurité</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {[
            { label: "Sessions JWT", value: "Activé" },
            { label: "Hachage des mots de passe", value: "bcrypt (12 rounds)" },
            { label: "En-têtes de sécurité", value: "CSP, HSTS, X-Frame-Options" },
            { label: "HTTPS", value: "Requis en production" },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between px-6 py-3">
              <span className="text-sm text-gray-600">{label}</span>
              <span className="text-xs font-semibold text-green-700 bg-green-50 rounded-full px-2.5 py-0.5">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Base de données */}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-gray-100 px-6 py-4">
          <Database className="h-4 w-4 text-gray-400" />
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">Base de données</h2>
        </div>
        <div className="p-6 space-y-3">
          <div className="flex items-center gap-3 rounded-xl bg-green-50 border border-green-100 px-4 py-3">
            <div className="h-2 w-2 rounded-full bg-green-500" />
            <span className="text-sm font-semibold text-green-800">Connexion active — Supabase (eu-central-1)</span>
          </div>
          <p className="text-xs text-gray-400">
            Mode de connexion : Transaction Pooler (pgbouncer) pour le runtime, Session Pooler pour les migrations.
          </p>
        </div>
      </div>
    </div>
  );
}
