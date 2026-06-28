import { BusForm } from "@/components/admin/BusForm";

export const metadata = { title: "Nouveau bus | Admin" };

export default function NouveauBusPage() {
  return (
    <div className="section-padding">
      <BusForm />
    </div>
  );
}
