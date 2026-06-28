import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Email invalide").max(254, "Email trop long").trim(),
  password: z.string().min(1, "Mot de passe requis").max(256, "Mot de passe trop long"),
});

export const registerSchema = z
  .object({
    name: z.string().min(2, "Le nom doit contenir au moins 2 caractères").max(100, "Nom trop long").trim(),
    email: z.string().email("Email invalide").max(254, "Email trop long").trim(),
    phone: z.string().max(20, "Numéro de téléphone trop long").optional(),
    password: z
      .string()
      .min(8, "Le mot de passe doit contenir au moins 8 caractères")
      .max(256, "Mot de passe trop long")
      .regex(/[A-Z]/, "Doit contenir au moins une majuscule")
      .regex(/[0-9]/, "Doit contenir au moins un chiffre"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

export const routeSchema = z
  .object({
    origin: z.string().min(2, "Ville de départ requise").max(100, "Nom de ville trop long").trim(),
    destination: z.string().min(2, "Ville d'arrivée requise").max(100, "Nom de ville trop long").trim(),
    distance: z.coerce.number().positive("Distance invalide").max(10000, "Distance trop grande").optional().or(z.literal("")),
    duration: z.coerce.number().positive("Durée invalide").max(10000, "Durée trop grande").optional().or(z.literal("")),
    description: z.string().max(1000, "Description trop longue").optional(),
  })
  .refine((d) => d.origin !== d.destination, {
    message: "Le départ et l'arrivée doivent être différents",
    path: ["destination"],
  });

export const busSchema = z.object({
  plateNumber: z.string().min(3, "Matricule invalide (min. 3 caractères)").max(20, "Matricule trop long").trim(),
  brand: z.string().max(50, "Marque trop longue").optional(),
  model: z.string().min(1, "Modèle requis").max(100, "Modèle trop long").trim(),
  year: z.coerce.number().int().min(1990).max(new Date().getFullYear()).optional().or(z.literal("")),
  capacity: z.coerce
    .number()
    .int("Capacité entière requise")
    .min(1, "La capacité doit être supérieure à 0")
    .max(100, "Capacité maximum : 100 places"),
  status: z.enum(["AVAILABLE", "MAINTENANCE", "UNAVAILABLE"]),
  notes: z.string().max(500, "Notes trop longues").optional(),
});

export const driverCreateSchema = z.object({
  name: z.string().min(2, "Nom requis (min. 2 caractères)").max(100, "Nom trop long").trim(),
  email: z.string().email("Email invalide").max(254, "Email trop long").trim(),
  phone: z.string().max(20, "Numéro trop long").optional(),
  licenseNumber: z.string().min(3, "Numéro de permis invalide").max(50, "Numéro de permis trop long").trim(),
  licenseExpiry: z.string().max(10).optional(),
  experience: z.coerce.number().int().min(0).max(60, "Expérience invalide").optional().or(z.literal("")),
  password: z
    .string()
    .min(8, "Mot de passe : 8 caractères minimum")
    .max(256, "Mot de passe trop long")
    .regex(/[A-Z]/, "Doit contenir une majuscule")
    .regex(/[0-9]/, "Doit contenir un chiffre"),
});

export const driverUpdateSchema = z.object({
  name: z.string().min(2, "Nom requis").max(100, "Nom trop long").trim(),
  phone: z.string().max(20, "Numéro trop long").optional(),
  licenseNumber: z.string().min(3, "Numéro de permis invalide").max(50, "Numéro trop long").trim(),
  licenseExpiry: z.string().max(10).optional(),
  experience: z.coerce.number().int().min(0).max(60).optional().or(z.literal("")),
  isAvailable: z.coerce.boolean().optional(),
});

// Validation commune création + modification voyage
const tripFields = z
  .object({
    routeId: z.string().min(1, "Trajet requis").max(50),
    busId: z.string().min(1, "Bus requis").max(50),
    driverProfileId: z.string().max(50).optional(),
    departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date de départ invalide"),
    departureTime: z.string().regex(/^\d{2}:\d{2}$/, "Heure de départ invalide"),
    arrivalDate: z.string().optional(),
    arrivalTime: z.string().optional(),
    price: z.coerce.number().positive("Le prix doit être supérieur à 0").max(999_999, "Prix invalide"),
    discountPrice: z.coerce.number().positive().max(999_999).optional().or(z.literal("")),
    status: z.enum(["SCHEDULED", "BOARDING", "ONGOING", "COMPLETED", "CANCELLED"]).default("SCHEDULED"),
    notes: z.string().max(500, "Notes trop longues").optional(),
  })
  .refine(
    (d) => {
      if (d.arrivalDate && d.arrivalTime) {
        return new Date(`${d.arrivalDate}T${d.arrivalTime}`) > new Date(`${d.departureDate}T${d.departureTime}`);
      }
      return true;
    },
    { message: "L'heure d'arrivée doit être après l'heure de départ", path: ["arrivalTime"] }
  );

// Utilisé pour la modification — sans contrainte "départ dans le futur"
export const tripUpdateSchema = tripFields;

// Utilisé pour la création — avec contrainte "départ dans le futur"
export const tripSchema = tripFields.refine(
  (d) => new Date(`${d.departureDate}T${d.departureTime}`) > new Date(),
  { message: "Le départ doit être dans le futur", path: ["departureDate"] }
);

// Schéma pour la vérification de ticket côté agent
export const ticketVerifySchema = z.object({
  identifier: z.string().min(1, "Identifiant requis").max(500, "Identifiant trop long").trim(),
});

// Schéma pour la création rapide d'un client
export const quickClientSchema = z.object({
  name: z.string().min(2, "Nom requis").max(100, "Nom trop long").trim(),
  email: z.string().email("Email invalide").max(254, "Email trop long").trim(),
  phone: z.string().max(20, "Numéro trop long").optional().or(z.literal("")),
});

// Schéma pour les informations passager (réservation agent)
export const agentPassengerSchema = z.object({
  name: z.string().min(2, "Nom requis").max(100, "Nom trop long").trim(),
  phone: z.string().max(20, "Numéro trop long").optional().or(z.literal("")),
  email: z.string().email("Email invalide").max(254).optional().or(z.literal("")),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type RouteInput = z.infer<typeof routeSchema>;
export type BusInput = z.infer<typeof busSchema>;
export type TripInput = z.infer<typeof tripSchema>;
export type TripUpdateInput = z.infer<typeof tripUpdateSchema>;
export type DriverCreateInput = z.infer<typeof driverCreateSchema>;
export type DriverUpdateInput = z.infer<typeof driverUpdateSchema>;
export type QuickClientInput = z.infer<typeof quickClientSchema>;
export type AgentPassengerInput = z.infer<typeof agentPassengerSchema>;
