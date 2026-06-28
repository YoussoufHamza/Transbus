export const APP_NAME = "TransBus";
export const APP_SLOGAN = "Votre voyage commence ici";
export const APP_DESCRIPTION =
  "Réservez vos tickets de bus en ligne. Trajets confortables entre les principales villes du Tchad et du Cameroun.";

export const CONTACT = {
  phone: "+235 66 00 00 01",
  email: "contact@transbus.td",
  address: "Gare Routière de N'Djamena, Tchad",
  hours: "Lun – Dim : 06h00 – 21h00",
};

export const SOCIAL = {
  facebook: "#",
  instagram: "#",
  twitter: "#",
};

// Villes disponibles (peuvent être gérées en BDD via Route)
export const CITIES_TD_CM = [
  "N'Djamena", "Abéché", "Moundou", "Sarh", "Bongor", "Doba",
  "Am Timan", "Faya-Largeau", "Koumra", "Laï",
  "Douala", "Yaoundé", "Bafoussam", "Maroua", "Ngaoundéré",
  "Garoua", "Bamenda", "Bertoua", "Ebolowa",
] as const;

export const NAV_LINKS = [
  { label: "Accueil", href: "/" },
  { label: "Voyages", href: "/voyages" },
  { label: "Trajets", href: "/trajets" },
  { label: "Mes réservations", href: "/reservations" },
  { label: "Contact", href: "/contact" },
] as const;

export const FEATURES = [
  {
    icon: "Shield",
    title: "Sécurisé & Fiable",
    description: "Paiements sécurisés et tickets QR vérifiables pour voyager en toute tranquillité.",
  },
  {
    icon: "Clock",
    title: "Réservation rapide",
    description: "Réservez votre place en moins de 2 minutes depuis n'importe où, à toute heure.",
  },
  {
    icon: "MapPin",
    title: "Nombreux trajets",
    description: "Réseau couvrant les principales villes du Tchad et du Cameroun.",
  },
  {
    icon: "Headphones",
    title: "Support 24/7",
    description: "Notre équipe est disponible pour vous aider avant, pendant et après votre voyage.",
  },
] as const;

export const BUS_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  AVAILABLE:   { label: "Disponible",  color: "green"  },
  ON_TRIP:     { label: "En voyage",   color: "blue"   },
  MAINTENANCE: { label: "Maintenance", color: "yellow" },
  UNAVAILABLE: { label: "Indisponible", color: "red"  },
};

export const SEAT_CLASS_LABELS: Record<string, { label: string; color: string }> = {
  STANDARD: { label: "Standard", color: "gray"   },
  PREMIUM:  { label: "Premium",  color: "blue"   },
  VIP:      { label: "VIP",      color: "orange" },
};

export const BUS_AMENITIES = [
  { value: "Climatisation",  label: "Climatisation"    },
  { value: "WiFi",           label: "WiFi"             },
  { value: "USB",            label: "Ports USB"        },
  { value: "Toilettes",      label: "Toilettes à bord" },
  { value: "TV",             label: "TV / Écran"       },
  { value: "Snacks",         label: "Snacks & Boissons"},
  { value: "Prises 220V",    label: "Prises 220V"      },
] as const;

export const RESERVATION_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PENDING:   { label: "En attente", color: "yellow" },
  CONFIRMED: { label: "Confirmée",  color: "green"  },
  CANCELLED: { label: "Annulée",    color: "red"    },
  USED:      { label: "Utilisée",   color: "gray"   },
  EXPIRED:   { label: "Expirée",    color: "gray"   },
};

export const TRIP_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  SCHEDULED: { label: "Programmé",    color: "blue"   },
  BOARDING:  { label: "Embarquement", color: "yellow" },
  ONGOING:   { label: "En cours",     color: "green"  },
  COMPLETED: { label: "Terminé",      color: "gray"   },
  CANCELLED: { label: "Annulé",       color: "red"    },
};

export const COLIS_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  ENREGISTRE: { label: "Enregistré",  color: "blue"   },
  EN_TRANSIT: { label: "En transit",  color: "yellow" },
  ARRIVE:     { label: "Arrivé",      color: "green"  },
  LIVRE:      { label: "Livré",       color: "gray"   },
  ANNULE:     { label: "Annulé",      color: "red"    },
};

export const PAYMENT_METHOD_LABELS: Record<string, { label: string }> = {
  CASH:          { label: "Espèces"        },
  MOBILE_MONEY:  { label: "Mobile Money"  },
  BANK_TRANSFER: { label: "Virement"      },
  CARD:          { label: "Carte bancaire"},
};

export const TRIP_STATUS_TRANSITIONS: Record<string, string[]> = {
  SCHEDULED: ["BOARDING", "CANCELLED"],
  BOARDING:  ["ONGOING", "CANCELLED"],
  ONGOING:   ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const ROLE_DASHBOARDS: Record<string, string> = {
  ADMIN:      "/admin/dashboard",
  CLIENT:     "/client/dashboard",
  AGENT:      "/agent/dashboard",
  DRIVER:     "/driver/dashboard",
  SECRETAIRE: "/secretaire/dashboard",
  CONTROLEUR: "/controleur/dashboard",
};
