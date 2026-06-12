import { formatSide } from "@/lib/ldFormat";
import type { DebateSide, FlowNote } from "@/lib/types";

type FlowNotesPanelProps = {
  flowNotes: FlowNote[];
};

function FlowColumn({
  title,
  notes,
}: {
  title: string;
  notes: FlowNote[];
}) {
  return (
    <div className="rounded-2xl border border-[color:var(--border)] bg-white/75 p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-muted">{title}</p>
      <div className="mt-3 space-y-3">
        {notes.length === 0 ? (
          <p className="text-sm text-muted">No flow notes yet.</p>
        ) : (
          notes.map((note) => (
            <div className="rounded-2xl bg-stone-50 p-3" key={note.id}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">{note.claim}</p>
                <span className="text-xs uppercase tracking-[0.16em] text-muted">{note.status}</span>
              </div>
              {note.support ? <p className="mt-2 text-sm text-muted">Support: {note.support}</p> : null}
              {note.impact ? <p className="mt-2 text-sm text-muted">Impact: {note.impact}</p> : null}
              {note.response ? <p className="mt-2 text-sm text-muted">Response: {note.response}</p> : null}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function pickNotes(notes: FlowNote[], side: DebateSide, matcher: (note: FlowNote) => boolean) {
  return notes.filter((note) => note.side === side && matcher(note)).slice(-6);
}

export function FlowNotesPanel({ flowNotes }: FlowNotesPanelProps) {
  return (
    <section className="panel flex flex-col gap-4 p-5">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-muted">Flow Notes</p>
        <h3 className="text-xl font-semibold">Framework, offense, responses, and voters</h3>
      </div>

      {["affirmative", "negative"].map((side) => {
        const typedSide = side as DebateSide;

        return (
          <div className="space-y-3" key={typedSide}>
            <h4 className="text-lg font-semibold">{formatSide(typedSide)}</h4>
            <div className="grid gap-3 xl:grid-cols-4">
              <FlowColumn
                notes={pickNotes(flowNotes, typedSide, (note) => /value|criterion|framework/i.test(note.claim))}
                title="Framework"
              />
              <FlowColumn
                notes={pickNotes(flowNotes, typedSide, (note) => !/value|criterion|framework/i.test(note.claim))}
                title="Contentions"
              />
              <FlowColumn
                notes={pickNotes(flowNotes, typedSide, (note) => Boolean(note.response) || note.status === "answered")}
                title="Responses"
              />
              <FlowColumn
                notes={pickNotes(flowNotes, typedSide, (note) => /voter|weigh|drop|turn/i.test(`${note.claim} ${note.impact ?? ""} ${note.response ?? ""}`))}
                title="Turns / Drops / Voters"
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}