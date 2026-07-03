import type { SeatWithStatus } from "@/actions/trip.actions";

interface Props {
  seats: SeatWithStatus[];
  reserved: number;
  total: number;
}

const CLASS_COLORS = {
  VIP:      "border-purple-300 bg-purple-100 text-purple-700",
  PREMIUM:  "border-blue-300 bg-blue-100 text-blue-700",
  STANDARD: "border-gray-200 bg-white text-gray-500",
};

function SeatCell({ seat }: { seat: SeatWithStatus }) {
  if (seat.isReserved) {
    return (
      <div
        title={`Siège ${seat.seatNumber}${seat.passengerName ? ` — ${seat.passengerName}` : ""}`}
        className="flex h-8 w-8 shrink-0 cursor-default items-center justify-center rounded-sm border border-red-300 bg-red-100 text-[9px] font-bold text-red-700"
      >
        ✕
      </div>
    );
  }
  return (
    <div
      title={`Siège ${seat.seatNumber} — ${seat.seatClass}`}
      className={`flex h-8 w-8 shrink-0 cursor-default items-center justify-center rounded-sm border text-[9px] font-bold ${CLASS_COLORS[seat.seatClass]}`}
    >
      {seat.seatNumber}
    </div>
  );
}

export function SeatMap({ seats, reserved, total }: Props) {
  // Sort seats numerically
  const sorted = [...seats].sort((a, b) => {
    const na = parseInt(a.seatNumber.replace(/\D/g, ""), 10) || 0;
    const nb = parseInt(b.seatNumber.replace(/\D/g, ""), 10) || 0;
    if (na !== nb) return na - nb;
    return a.seatNumber.localeCompare(b.seatNumber);
  });

  // Detect numbering scheme: letter-based (A1, B2) vs pure numeric (01, 02)
  const hasLetterRows = sorted.some((s) => /[A-Za-z]/.test(s.seatNumber));

  type RowGroup = { label: string; left: SeatWithStatus[]; right: SeatWithStatus[] };
  const rowGroups: RowGroup[] = [];

  if (hasLetterRows) {
    // Group by the letter prefix
    const rowMap = new Map<string, SeatWithStatus[]>();
    for (const seat of sorted) {
      const rowLabel = seat.seatNumber.replace(/\d+/g, "") || "?";
      if (!rowMap.has(rowLabel)) rowMap.set(rowLabel, []);
      rowMap.get(rowLabel)!.push(seat);
    }
    for (const [label, rowSeats] of Array.from(rowMap.entries())) {
      const rs = [...rowSeats].sort((a, b) => {
        const na = parseInt(a.seatNumber.replace(/\D/g, ""), 10) || 0;
        const nb = parseInt(b.seatNumber.replace(/\D/g, ""), 10) || 0;
        return na - nb;
      });
      rowGroups.push({ label, left: rs.slice(0, 2), right: rs.slice(2) });
    }
  } else {
    // Pure numeric: group every 4 seats into one bus row (2 left + 2 right)
    for (let i = 0; i < sorted.length; i += 4) {
      const chunk = sorted.slice(i, i + 4);
      rowGroups.push({
        label: String(Math.floor(i / 4) + 1),
        left:  chunk.slice(0, 2),
        right: chunk.slice(2, 4),
      });
    }
  }

  const classStats = (["VIP", "PREMIUM", "STANDARD"] as const)
    .map((cls) => {
      const cs = seats.filter((s) => s.seatClass === cls);
      return { cls, total: cs.length, reserved: cs.filter((s) => s.isReserved).length };
    })
    .filter((s) => s.total > 0);

  return (
    <div>
      {/* Légende + compteur */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-gray-700">
          Plan des places —{" "}
          <span className="text-brand-700">{total - reserved} disponible(s)</span> sur {total}
        </h3>
        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
          {[
            { color: "border-red-300 bg-red-100",     label: "Réservée" },
            { color: "border-purple-300 bg-purple-100", label: "VIP" },
            { color: "border-blue-300 bg-blue-100",   label: "Premium" },
            { color: "border-gray-200 bg-white",       label: "Standard" },
          ].map(({ color, label }) => (
            <span key={label} className="flex items-center gap-1.5">
              <span className={`h-3 w-3 rounded-sm border ${color}`} />
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Plan du bus — scrollable horizontalement sur mobile */}
      <div className="overflow-x-auto">
        <div className="inline-block min-w-[220px] rounded-2xl border-2 border-gray-200 bg-gray-50 p-4">
          {/* Rangée chauffeur */}
          <div className="mb-3 flex items-center justify-between border-b border-dashed border-gray-200 pb-3">
            <div className="flex h-8 w-10 items-center justify-center rounded-md border border-gray-300 bg-gray-100 text-sm">
              🚌
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Avant</span>
          </div>

          {/* Grille des sièges */}
          <div className="flex flex-col gap-1.5">
            {rowGroups.map((row) => (
              <div key={row.label} className="flex items-center gap-2">
                {/* Numéro de rangée */}
                <span className="w-5 shrink-0 text-right text-[10px] font-bold text-gray-400">
                  {row.label}
                </span>
                {/* Côté gauche (fenêtre) */}
                <div className="flex gap-1">
                  {row.left.map((s) => <SeatCell key={s.id} seat={s} />)}
                  {row.left.length < 2 && <div className="h-8 w-8 shrink-0" />}
                </div>
                {/* Couloir */}
                <div className="w-4 shrink-0" />
                {/* Côté droit */}
                <div className="flex gap-1">
                  {row.right.map((s) => <SeatCell key={s.id} seat={s} />)}
                  {row.right.length < 2 && <div className="h-8 w-8 shrink-0" />}
                </div>
              </div>
            ))}
            {rowGroups.length === 0 && (
              <p className="py-4 text-center text-xs text-gray-400">Aucune place active sur ce bus.</p>
            )}
          </div>

          {/* Arrière */}
          <div className="mt-3 border-t border-dashed border-gray-200 pt-2 text-center">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Arrière</span>
          </div>
        </div>
      </div>

      {/* Stats par classe */}
      {classStats.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-3">
          {classStats.map(({ cls, total: ct, reserved: cr }) => (
            <div key={cls} className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wide text-gray-500">{cls}</p>
              <p className="text-sm font-bold text-gray-900">{cr} / {ct}</p>
              <p className="text-[10px] text-gray-400">réservées</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
