import type {
  User,
  ClientProfile,
  DriverProfile,
  Bus,
  Seat,
  Route,
  Trip,
  Reservation,
  Ticket,
  Payment,
  Notification,
  ActionHistory,
  Role,
  BusStatus,
  SeatClass,
  TripStatus,
  ReservationStatus,
  TicketStatus,
  PaymentMethod,
  PaymentStatus,
  NotificationType,
  ActionType,
} from "@prisma/client";

// ─── Re-exports ───────────────────────────────────────────────────────────────

export type {
  User, ClientProfile, DriverProfile, Bus, Seat, Route, Trip,
  Reservation, Ticket, Payment, Notification, ActionHistory,
  Role, BusStatus, SeatClass, TripStatus, ReservationStatus,
  TicketStatus, PaymentMethod, PaymentStatus, NotificationType, ActionType,
};

// ─── Extended / composed types ────────────────────────────────────────────────

export type UserWithProfile = User & {
  clientProfile: ClientProfile | null;
  driverProfile: DriverProfile | null;
};

export type TripWithDetails = Trip & {
  route: Route;
  bus: Bus & { seats: Seat[] };
  driverProfile: (DriverProfile & { user: Pick<User, "id" | "name" | "phone"> }) | null;
  reservations: { seatId: string; status: ReservationStatus }[];
};

export type ReservationWithDetails = Reservation & {
  trip: TripWithDetails;
  user: Pick<User, "id" | "name" | "email" | "phone">;
  seat: Seat;
  ticket: Ticket | null;
  payment: Payment | null;
};

export type RouteWithTrips = Route & {
  trips: Trip[];
};

// ─── Form / DTO types ─────────────────────────────────────────────────────────

export interface SearchTripsParams {
  origin: string;
  destination: string;
  date: string;
  passengers?: number;
}

export interface CreateReservationDTO {
  tripId: string;
  seatId: string;
  userId: string;
  passengerName: string;
  passengerPhone?: string;
  passengerEmail?: string;
  agentId?: string;
}

export interface CreatePaymentDTO {
  reservationId: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
}

// ─── API Response types ───────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

// ─── UI / Component types ─────────────────────────────────────────────────────

export interface NavLink {
  label: string;
  href: string;
}

export interface Feature {
  icon: string;
  title: string;
  description: string;
}

export interface PopularRoute {
  origin: string;
  destination: string;
  price: number;
  duration: number;
  tripsCount: number;
}
