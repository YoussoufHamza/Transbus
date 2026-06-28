import { requireRole } from "@/lib/auth-helpers";
import { QRScannerClient } from "@/components/controleur/QRScannerClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Scanner QR | Contrôleur" };

export default async function ScannerPage() {
  await requireRole("CONTROLEUR");
  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-gray-900">Scanner QR Code</h1>
        <p className="text-sm text-gray-500">Valider un billet passager ou suivre un colis</p>
      </div>
      <QRScannerClient />
    </div>
  );
}
