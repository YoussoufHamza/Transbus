import { Phone, Mail, MapPin, Clock } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact | ABOU HAMAMA Trans",
  description: "Contactez notre équipe pour toute information ou assistance.",
};

const CONTACTS = [
  {
    icon: Phone,
    title: "Téléphone",
    lines: ["+213 555 000 001", "+213 555 000 002"],
    note: "Lun–Sam, 7h–20h",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: Mail,
    title: "Email",
    lines: ["contact@abouhamatrans.dz", "reservations@abouhamatrans.dz"],
    note: "Réponse sous 24h",
    color: "bg-brand-50 text-brand-600",
  },
  {
    icon: MapPin,
    title: "Adresse",
    lines: ["Terminal ABOU HAMAMA Trans", "Alger, Algérie"],
    note: "Ouvert 7j/7",
    color: "bg-green-50 text-green-600",
  },
  {
    icon: Clock,
    title: "Horaires",
    lines: ["Lundi–Vendredi : 6h–21h", "Samedi–Dimanche : 7h–20h"],
    note: "Guichet & assistance",
    color: "bg-amber-50 text-amber-600",
  },
];

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <div className="bg-gray-50 border-b border-gray-100">
        <div className="container-app py-12 md:py-16">
          <div className="flex items-center gap-2 mb-3">
            <Phone className="h-5 w-5 text-brand-600" />
            <span className="text-sm font-bold uppercase tracking-wide text-brand-600">Nous contacter</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight">
            Service client
          </h1>
          <p className="mt-3 max-w-lg text-base text-gray-500">
            Notre équipe est disponible pour vous aider avec vos réservations et toute autre question.
          </p>
        </div>
      </div>

      {/* Cartes de contact */}
      <div className="container-app py-12">
        <div className="grid gap-5 sm:grid-cols-2">
          {CONTACTS.map(({ icon: Icon, title, lines, note, color }) => (
            <div key={title} className="card p-6 flex items-start gap-5">
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400 mb-1">{title}</h2>
                {lines.map((line) => (
                  <p key={line} className="font-semibold text-gray-900">{line}</p>
                ))}
                <p className="mt-1 text-xs text-gray-400">{note}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Message d'information */}
        <div className="mt-10 card bg-brand-50 border-brand-100 p-8 text-center">
          <h2 className="text-xl font-extrabold text-gray-900 mb-2">Une question sur votre réservation ?</h2>
          <p className="text-sm text-gray-600 mb-6 max-w-md mx-auto">
            Connectez-vous à votre compte pour consulter vos billets et réservations, ou appelez-nous directement.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a href="/auth/signin" className="btn-primary">
              Mon espace client
            </a>
            <a href="tel:+213555000001" className="btn-secondary">
              <Phone className="h-4 w-4" />
              Appeler maintenant
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
