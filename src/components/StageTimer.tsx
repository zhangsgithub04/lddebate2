import { formatClock } from "@/lib/ldFormat";

type StageTimerProps = {
  label: string;
  remainingSeconds: number;
  totalSeconds: number;
  isRunning: boolean;
  autoAdvance: boolean;
  isComplete: boolean;
  onToggleRunning: () => void;
  onNextStage: () => void;
  onAutoAdvanceChange: (value: boolean) => void;
};

export function StageTimer({
  label,
  remainingSeconds,
  totalSeconds,
  isRunning,
  autoAdvance,
  isComplete,
  onToggleRunning,
  onNextStage,
  onAutoAdvanceChange,
}: StageTimerProps) {
  const progress = totalSeconds > 0 ? ((totalSeconds - remainingSeconds) / totalSeconds) * 100 : 100;
  const isWarning = remainingSeconds <= 30;
  const canGoToNextStage = !isRunning || remainingSeconds === 0 || isComplete;

  return (
    <section className="panel panel-strong flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-muted">Current Stage</p>
          <h2 className="text-2xl font-semibold">{label}</h2>
        </div>
        <div className={`text-right text-4xl font-semibold ${isWarning ? "text-amber-700" : "text-[color:var(--foreground)]"}`}>
          {formatClock(remainingSeconds)}
        </div>
      </div>

      <div className="h-3 overflow-hidden rounded-full bg-stone-200">
        <div
          className={`h-full rounded-full transition-all ${isWarning ? "bg-amber-600" : "bg-[color:var(--accent)]"}`}
          style={{ width: `${Math.min(Math.max(progress, 0), 100)}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          className="rounded-full bg-[color:var(--accent)] px-4 py-2 text-sm font-medium text-white"
          onClick={onToggleRunning}
          type="button"
        >
          {isRunning ? "Pause" : isComplete ? "Round Complete" : "Resume"}
        </button>
        <button
          className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!canGoToNextStage}
          onClick={onNextStage}
          type="button"
        >
          Next Stage
        </button>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input
            checked={autoAdvance}
            onChange={(event) => onAutoAdvanceChange(event.target.checked)}
            type="checkbox"
          />
          Auto-advance
        </label>
      </div>
    </section>
  );
}