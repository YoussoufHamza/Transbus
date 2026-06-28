import Link from "next/link";
import { Bus, Phone, Mail, MapPin, Facebook, Instagram, Twitter } from "lucide-react";
import { APP_NAME, CONTACT, SOCIAL } from "@/lib/constants";

const FOOTER_LINKS = {
  Services: [
    { label: "Réservation de tickets", href: "/voyages" },
    { label: "Trajets disponibles", href: "/trajets" },
    { label: "Groupes & Entreprises", href: "/contact" },
    { label: "Abonnements", href: "/abonnements" },
  ],
  Information: [
    { label: "À propos de nous", href: "/a-propos" },
    { label: "Politique de voyage", href: "/politique" },
    { label: "Conditions générales", href: "/cgu" },
    { label: "Politique de remboursement", href: "/remboursements" },
  ],
  Compte: [
    { label: "Mon compte", href: "/profil" },
    { label: "Mes réservations", href: "/reservations" },
    { label: "Connexion", href: "/auth/signin" },
    { label: "Inscription", href: "/auth/signup" },
  ],
};

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-gray-950 text-gray-400">
      <div className="container-app py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand column */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-2.5 group w-fit">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600">
                <Bus className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-sm font-bold text-white leading-none">{APP_NAME}</div>
                <div className="text-[11px] text-gray-500 leading-none mt-0.5">Transport Voyageurs</div>
              </div>
            </Link>
            <p className="text-sm leading-relaxed max-w-xs">
              Votre partenaire de confiance pour les voyages en bus à travers toute l'Algérie.
              Confort, ponctualité et sécurité à bord.
            </p>
            <div className="space-y-2">
              <a href={`tel:${CONTACT.phone}`} className="flex items-center gap-2 text-sm hover:text-white transition-colors">
                <Phone className="h-4 w-4 text-brand-500 shrink-0" />
                {CONTACT.phone}
              </a>
              <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-2 text-sm hover:text-white transition-colors">
                <Mail className="h-4 w-4 text-brand-500 shrink-0" />
                {CONTACT.email}
              </a>
              <div className="flex items-start gap-2 text-sm">
                <MapPin className="h-4 w-4 text-brand-500 shrink-0 mt-0.5" />
                {CONTACT.address}
              </div>
            </div>
            <div className="flex gap-3 pt-1">
              {[
                { icon: Facebook, href: SOCIAL.facebook, label: "Facebook" },
                { icon: Instagram, href: SOCIAL.instagram, label: "Instagram" },
                { icon: Twitter, href: SOCIAL.twitter, label: "Twitter" },
              ].map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-800 text-gray-500 hover:border-brand-600 hover:text-brand-400 transition-colors"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([title, links]) => (
            <div key={title}>
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-300">
                {title}
              </h3>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm hover:text-white transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-800">
        <div className="container-app flex flex-col gap-2 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-gray-600">
            © {year} {APP_NAME}. Tous droits réservés.
          </p>
          <div className="flex gap-4 text-xs text-gray-600">
            <Link href="/cgu" className="hover:text-gray-400 transition-colors">CGU</Link>
            <Link href="/confidentialite" className="hover:text-gray-400 transition-colors">Confidentialité</Link>
            <Link href="/cookies" className="hover:text-gray-400 transition-colors">Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
