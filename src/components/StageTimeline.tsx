import { formatClock } from "@/lib/ldFormat";
import type { DebateStage } from "@/lib/types";

type StageTimelineProps = {
  stages: DebateStage[];
  currentStageIndex: number;
};

export function StageTimeline({ stages, currentStageIndex }: StageTimelineProps) {
  return (
    <section className="panel flex flex-col gap-4 p-5">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-muted">Stage Timeline</p>
        <h3 className="text-xl font-semibold">Seven-stage LD format</h3>
      </div>

      <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {stages.map((stage, index) => {
          const isCurrent = index === currentStageIndex;
          const isComplete = index < currentStageIndex;

          return (
            <li
              className={`rounded-2xl border p-4 transition-colors ${isCurrent ? "border-[color:var(--accent)] bg-[color:var(--accent-soft)]" : isComplete ? "border-[color:var(--secondary)] bg-[color:var(--secondary-soft)]" : "border-[color:var(--border)] bg-white/70"}`}
              key={stage.id}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted">
                  Stage {index + 1}
                </span>
                <span className="text-sm text-muted">{formatClock(stage.durationSeconds)}</span>
              </div>
              <p className="mt-3 text-base font-semibold">{stage.label}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}