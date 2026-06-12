import { exportTranscriptToMarkdown } from "@/lib/transcriptExport";
import { LD_STAGES, formatSide } from "@/lib/ldFormat";
import type { TranscriptTurn } from "@/lib/types";

type TranscriptPanelProps = {
  transcript: TranscriptTurn[];
};

export function TranscriptPanel({ transcript }: TranscriptPanelProps) {
  const transcriptByStage = new Map<string, TranscriptTurn[]>();
  const knownStageIds = new Set(LD_STAGES.map((stage) => stage.id));

  for (const turn of transcript) {
    const turns = transcriptByStage.get(turn.stageId) ?? [];
    turns.push(turn);
    transcriptByStage.set(turn.stageId, turns);
  }

  const extraStageEntries = [...transcriptByStage.entries()].filter(
    ([stageId]) => !knownStageIds.has(stageId),
  );

  const handleExport = () => {
    const markdown = exportTranscriptToMarkdown(transcript);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ld-realtime-transcript.md";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="panel flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-muted">Transcript</p>
          <h3 className="text-xl font-semibold">Stage-grouped round transcript</h3>
        </div>
        <button
          className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm font-medium"
          onClick={handleExport}
          type="button"
        >
          Export Markdown
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {LD_STAGES.map((stage) => {
          const turns = transcriptByStage.get(stage.id) ?? [];

          return (
            <article className="rounded-2xl border border-[color:var(--border)] bg-white/70 p-4" key={stage.id}>
              <h4 className="text-lg font-semibold">{stage.label}</h4>
              <div className="mt-3 space-y-3">
                {turns.length === 0 ? (
                  <p className="text-sm text-muted">No transcript yet for this stage.</p>
                ) : (
                  turns.map((turn) => (
                    <div className="rounded-2xl bg-stone-50 p-3" key={turn.id}>
                      <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted">
                        <span>{turn.speaker === "system" ? "System" : turn.speaker === "human" ? "Human" : "AI"}</span>
                        <span>{turn.side === "none" ? "No Side" : formatSide(turn.side)}</span>
                        <span>{new Date(turn.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <p className="mt-2 text-sm leading-6">{turn.text}</p>
                    </div>
                  ))
                )}
              </div>
            </article>
          );
        })}

        {extraStageEntries.map(([stageId, turns]) => (
          <article className="rounded-2xl border border-[color:var(--border)] bg-white/70 p-4" key={stageId}>
            <h4 className="text-lg font-semibold">Post-round feedback</h4>
            <div className="mt-3 space-y-3">
              {turns.map((turn) => (
                <div className="rounded-2xl bg-stone-50 p-3" key={turn.id}>
                  <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted">
                    <span>{turn.speaker === "system" ? "System" : turn.speaker === "human" ? "Human" : "AI"}</span>
                    <span>{turn.side === "none" ? "No Side" : formatSide(turn.side)}</span>
                    <span>{new Date(turn.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <p className="mt-2 text-sm leading-6">{turn.text}</p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}