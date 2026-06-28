export const APP_NAME = "ABOU HAMAMA TRANS";
export const APP_SLOGAN = "Votre voyage commence ici";
export const APP_DESCRIPTION =
  "Réservez vos tickets de bus en ligne facilement. Trajets confortables entre les principales villes d'Algérie.";

export const CONTACT = {
  phone: "+213 555 00 00 00",
  email: "contact@abouhamatrans.dz",
  address: "Gare Routière Centrale, Alger, Algérie",
  hours: "Lun – Dim : 06h00 – 22h00",
};

export const SOCIAL = {
  facebook: "#",
  instagram: "#",
  twitter: "#",
};

export const ALGERIAN_WILAYAS = [
  "Adrar", "Chlef", "Laghouat", "Oum El Bouaghi", "Batna", "Béjaïa",
  "Biskra", "Béchar", "Blida", "Bouira", "Tamanrasset", "Tébessa",
  "Tlemcen", "Tiaret", "Tizi Ouzou", "Alger", "Djelfa", "Jijel",
  "Sétif", "Saïda", "Skikda", "Sidi Bel Abbès", "Annaba", "Guelma",
  "Constantine", "Médéa", "Mostaganem", "M'Sila", "Mascara", "Ouargla",
  "Oran", "El Bayadh", "Illizi", "Bordj Bou Arréridj", "Boumerdès",
  "El Tarf", "Tindouf", "Tissemsilt", "El Oued", "Khenchela",
  "Souk Ahras", "Tipaza", "Mila", "Aïn Defla", "Naâma",
  "Aïn Témouchent", "Ghardaïa", "Relizane", "Timimoun",
  "Bordj Badji Mokhtar", "Ouled Djellal", "Béni Abbès",
  "In Salah", "In Guezzam", "Touggourt", "Djanet", "M'Ghair", "El Menia",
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
    description:
      "Paiements sécurisés et tickets QR vérifiables pour voyager en toute tranquillité.",
  },
  {
    icon: "Clock",
    title: "Réservation rapide",
    description:
      "Réservez votre place en moins de 2 minutes depuis n'importe où, à toute heure.",
  },
  {
    icon: "MapPin",
    title: "Nombreux trajets",
    description:
      "Réseau couvrant les principales villes d'Algérie avec des départs réguliers.",
  },
  {
    icon: "Headphones",
    title: "Support 24/7",
    description:
      "Notre équipe est disponible pour vous aider avant, pendant et après votre voyage.",
  },
] as const;

export const BUS_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  AVAILABLE: { label: "Disponible", color: "green" },
  ON_TRIP: { label: "En voyage", color: "blue" },
  MAINTENANCE: { label: "Maintenance", color: "yellow" },
  UNAVAILABLE: { label: "Indisponible", color: "red" },
};

export const SEAT_CLASS_LABELS: Record<string, { label: string; color: string }> = {
  STANDARD: { label: "Standard", color: "gray" },
  PREMIUM: { label: "Premium", color: "blue" },
  VIP: { label: "VIP", color: "orange" },
};

export const BUS_AMENITIES = [
  { value: "Climatisation", label: "Climatisation" },
  { value: "WiFi", label: "WiFi" },
  { value: "USB", label: "Ports USB" },
  { value: "Toilettes", label: "Toilettes à bord" },
  { value: "TV", label: "TV / Écran" },
  { value: "Snacks", label: "Snacks & Boissons" },
  { value: "Prises 220V", label: "Prises 220V" },
] as const;

export const RESERVATION_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PENDING: { label: "En attente", color: "yellow" },
  CONFIRMED: { label: "Confirmée", color: "green" },
  CANCELLED: { label: "Annulée", color: "red" },
  USED: { label: "Utilisée", color: "gray" },
  EXPIRED: { label: "Expirée", color: "gray" },
};

export const TRIP_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  SCHEDULED: { label: "Programmé", color: "blue" },
  BOARDING: { label: "Embarquement", color: "yellow" },
  ONGOING: { label: "En cours", color: "green" },
  COMPLETED: { label: "Terminé", color: "gray" },
  CANCELLED: { label: "Annulé", color: "red" },
};

export const TRIP_STATUS_TRANSITIONS: Record<string, string[]> = {
  SCHEDULED: ["BOARDING", "CANCELLED"],
  BOARDING: ["ONGOING", "CANCELLED"],
  ONGOING: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};
