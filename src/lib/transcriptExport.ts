import { LD_STAGES, formatSide } from "@/lib/ldFormat";
import type { TranscriptTurn } from "@/lib/types";

const stageLabelById = new Map(LD_STAGES.map((stage) => [stage.id, stage.label]));

export function exportTranscriptToMarkdown(transcript: TranscriptTurn[]): string {
  const grouped = new Map<string, TranscriptTurn[]>();

  for (const turn of transcript) {
    const turns = grouped.get(turn.stageId) ?? [];
    turns.push(turn);
    grouped.set(turn.stageId, turns);
  }

  const sections = LD_STAGES.map((stage) => {
    const turns = grouped.get(stage.id) ?? [];
    const header = `## ${stage.label}`;

    if (turns.length === 0) {
      return `${header}\n\n_No transcript yet._`;
    }

    const body = turns
      .map((turn) => {
        const label =
          turn.speaker === "system"
            ? "System"
            : `${turn.speaker === "human" ? "Human" : "AI"} (${turn.side === "none" ? "None" : formatSide(turn.side)})`;

        return `- **${label}** | ${new Date(turn.timestamp).toLocaleTimeString()}\n  ${turn.text}`;
      })
      .join("\n");

    return `${header}\n\n${body}`;
  });

  return [
    "# LD Realtime Debate Coach Transcript",
    "",
    ...sections,
    "",
    `Export generated from ${stageLabelById.size} Lincoln-Douglas stages.`,
  ].join("\n");
}