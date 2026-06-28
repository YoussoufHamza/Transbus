import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function ReservationsPage() {
  const session = await auth();
  if (!session) {
    redirect("/auth/signin?callbackUrl=/client/reservations");
  }
  redirect("/client/reservations");
}
