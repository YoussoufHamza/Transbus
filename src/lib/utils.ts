import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(amount: number, currency = "XAF"): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: Date | string, options?: Intl.DateTimeFormatOptions): string {
  // Cannot mix dateStyle/timeStyle with individual component options (weekday, day, month…)
  const hasComponents =
    options &&
    ("weekday" in options ||
      "day" in options ||
      "month" in options ||
      "year" in options ||
      "hour" in options ||
      "minute" in options ||
      "second" in options);

  const defaults: Intl.DateTimeFormatOptions = hasComponents
    ? {}
    : { dateStyle: "medium", timeStyle: "short" };

  return new Intl.DateTimeFormat("fr-FR", { ...defaults, ...options }).format(
    new Date(date)
  );
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h${String(m).padStart(2, "0")}`;
}

export function generateTicketNumber(): string {
  const prefix = "AHT";
  const timestamp = Date.now().toString(36).toUpperCase();
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  const random = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase().slice(0, 6);
  return `${prefix}-${timestamp}-${random}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036F]/g, "")
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-")
    .trim();
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}
