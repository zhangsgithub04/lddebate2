import { formatAiRole, formatSide } from "@/lib/ldFormat";
import type { AiStageRole, DebateSide, DebateStage } from "@/lib/types";

type CrossExaminationPanelProps = {
  currentStage: DebateStage;
  humanSide: DebateSide;
  aiRole: AiStageRole;
  currentAiQuestion: string | null;
  suggestedGoals: string[];
  suggestedQuestions: string[];
  questionDraft: string;
  onInsertQuestion: (question: string) => void;
};

export function CrossExaminationPanel({
  currentStage,
  humanSide,
  aiRole,
  currentAiQuestion,
  suggestedGoals,
  suggestedQuestions,
  questionDraft,
  onInsertQuestion,
}: CrossExaminationPanelProps) {
  return (
    <section className="panel flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-muted">Cross-Examination</p>
          <h3 className="text-xl font-semibold">One question at a time</h3>
        </div>
        <p className="rounded-full bg-stone-900 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-stone-50">
          AI role: {formatAiRole(aiRole)}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr,1fr]">
        <div className="rounded-2xl border border-[color:var(--border)] bg-white/75 p-4">
          <div className="flex flex-wrap gap-3 text-sm text-muted">
            <span>Questioner: {formatSide(currentStage.questioner ?? "affirmative")}</span>
            <span>Answerer: {formatSide(currentStage.answerer ?? "negative")}</span>
            <span>Human side: {formatSide(humanSide)}</span>
          </div>

          <div className="mt-4 rounded-2xl bg-stone-100 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">Current AI question</p>
            <p className="mt-2 text-sm leading-6">
              {currentAiQuestion ?? "Waiting for the next AI question or answer."}
            </p>
          </div>

          <div className="mt-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">Draft question</p>
            <div className="mt-2 rounded-2xl border border-[color:var(--border)] bg-stone-50 p-3 text-sm leading-6">
              {questionDraft || "Click a suggested question to stage it here before you ask it."}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[color:var(--border)] bg-white/75 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">Suggested CX goals</p>
            <ul className="mt-3 space-y-2 text-sm leading-6">
              {suggestedGoals.map((goal) => (
                <li key={goal}>{goal}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[color:var(--border)] bg-white/75 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">Suggested questions</p>
            <div className="mt-3 flex flex-col gap-2">
              {suggestedQuestions.map((question) => (
                <button
                  className="rounded-2xl border border-[color:var(--border)] bg-stone-50 px-3 py-2 text-left text-sm leading-6"
                  key={question}
                  onClick={() => onInsertQuestion(question)}
                  type="button"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}