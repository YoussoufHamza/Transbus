import type { SeatWithStatus } from "@/actions/trip.actions";

interface Props {
  seats: SeatWithStatus[];
  reserved: number;
  total: number;
}

const CLASS_COLORS = {
  VIP: "border-purple-300 bg-purple-100 text-purple-700",
  PREMIUM: "border-blue-300 bg-blue-100 text-blue-700",
  STANDARD: "border-gray-200 bg-white text-gray-500",
};

export function SeatMap({ seats, reserved, total }: Props) {
  // Regrouper les places par rangée (lettre)
  const rows = new Map<string, SeatWithStatus[]>();
  for (const seat of seats) {
    const rowLabel = seat.seatNumber.replace(/\d+/g, "");
    if (!rows.has(rowLabel)) rows.set(rowLabel, []);
    rows.get(rowLabel)!.push(seat);
  }

  return (
    <div>
      {/* Compteur */}
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-700">
          Plan des places —{" "}
          <span className="text-brand-700">{total - reserved} disponibles</span>{" "}
          sur {total}
        </h3>
        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-red-300 bg-red-100" />
            Réservée
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-purple-300 bg-purple-100" />
            VIP
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-blue-300 bg-blue-100" />
            Premium
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-gray-200 bg-white" />
            Standard
          </span>
        </div>
      </div>

      {/* Grille */}
      <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
        {/* En-tête colonnes */}
        <div className="mb-2 flex items-center">
          <span className="w-6 shrink-0" />
          <div className="flex gap-1">
            {[1, 2].map((n) => (
              <span key={n} className="flex h-6 w-6 items-center justify-center text-[10px] font-bold text-gray-400">
                {n}
              </span>
            ))}
          </div>
          <div className="w-4" />
          <div className="flex gap-1">
            {[3, 4].map((n) => (
              <span key={n} className="flex h-6 w-6 items-center justify-center text-[10px] font-bold text-gray-400">
                {n}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          {Array.from(rows.entries()).map(([rowLabel, rowSeats]) => {
            const sorted = [...rowSeats].sort((a, b) => {
              const na = parseInt(a.seatNumber.replace(/\D/g, ""), 10);
              const nb = parseInt(b.seatNumber.replace(/\D/g, ""), 10);
              return na - nb;
            });

            return (
              <div key={rowLabel} className="flex items-center gap-1">
                <span className="w-6 shrink-0 text-right text-[10px] font-bold text-gray-400">
                  {rowLabel}
                </span>
                {/* Left block (cols 1-2) */}
                <div className="flex gap-1">
                  {sorted.filter((s) => {
                    const col = parseInt(s.seatNumber.replace(/\D/g, ""), 10);
                    return col <= 2;
                  }).map((seat) => (
                    <SeatCell key={seat.id} seat={seat} />
                  ))}
                </div>
                {/* Aisle */}
                <div className="w-4" />
                {/* Right block (cols 3-4) */}
                <div className="flex gap-1">
                  {sorted.filter((s) => {
                    const col = parseInt(s.seatNumber.replace(/\D/g, ""), 10);
                    return col >= 3;
                  }).map((seat) => (
                    <SeatCell key={seat.id} seat={seat} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {rows.size === 0 && (
          <p className="py-4 text-center text-sm text-gray-400">Aucune place active sur ce bus.</p>
        )}
      </div>

      {/* Stats par classe */}
      <div className="mt-3 grid grid-cols-3 gap-3">
        {(["VIP", "PREMIUM", "STANDARD"] as const).map((cls) => {
          const classSeats = seats.filter((s) => s.seatClass === cls);
          const classReserved = classSeats.filter((s) => s.isReserved).length;
          return (
            <div key={cls} className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-center">
              <p className="text-xs font-semibold text-gray-500 uppercase">{cls}</p>
              <p className="text-sm font-bold text-gray-900">
                {classReserved} / {classSeats.length}
              </p>
              <p className="text-[10px] text-gray-400">réservées</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SeatCell({ seat }: { seat: SeatWithStatus }) {
  if (seat.isReserved) {
    return (
      <div
        title={`${seat.seatNumber}${seat.passengerName ? ` — ${seat.passengerName}` : ""} (${seat.reservationStatus})`}
        className="group relative flex h-6 w-6 cursor-default items-center justify-center rounded-sm border border-red-300 bg-red-100 text-[10px] font-semibold text-red-700"
      >
        ✕
      </div>
    );
  }

  return (
    <div
      title={`${seat.seatNumber} — ${seat.seatClass}`}
      className={`flex h-6 w-6 items-center justify-center rounded-sm border text-[10px] font-medium cursor-default ${CLASS_COLORS[seat.seatClass]}`}
    >
      {seat.seatNumber.replace(/[A-Z]+/gi, "")}
    </div>
  );
}
