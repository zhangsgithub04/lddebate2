import { formatClock, formatSide } from "@/lib/ldFormat";
import type { DebateSide, PrepBank } from "@/lib/types";

type PrepTimerProps = {
  prepRemaining: PrepBank;
  activeSide: DebateSide | null;
  isUsingPrep: boolean;
};

function PrepBankCard({
  label,
  seconds,
  isActive,
}: {
  label: string;
  seconds: number;
  isActive: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border px-4 py-3 ${isActive ? "border-[color:var(--secondary)] bg-[color:var(--secondary-soft)]" : "border-[color:var(--border)] bg-white/70"}`}
    >
      <p className="text-xs uppercase tracking-[0.2em] text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{formatClock(seconds)}</p>
    </div>
  );
}

export function PrepTimer({ prepRemaining, activeSide, isUsingPrep }: PrepTimerProps) {
  return (
    <section className="panel flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-muted">Prep Time</p>
          <h3 className="text-xl font-semibold">Available prep banks</h3>
        </div>
        <p className="rounded-full bg-stone-900 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-stone-50">
          {isUsingPrep && activeSide ? `${formatSide(activeSide)} prep active` : "Prep idle"}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <PrepBankCard
          isActive={activeSide === "affirmative"}
          label="Affirmative"
          seconds={prepRemaining.affirmativeSeconds}
        />
        <PrepBankCard
          isActive={activeSide === "negative"}
          label="Negative"
          seconds={prepRemaining.negativeSeconds}
        />
      </div>
    </section>
  );
}