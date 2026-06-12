import Link from "next/link";

import { LD_STAGES, formatClock, getStageGuidance } from "@/lib/ldFormat";
import type { DebateSide, DebateStage } from "@/lib/types";

type SideGuide = {
  role: string;
  speakRule: string;
};

function getSpeechGuideForSide(stage: DebateStage, side: DebateSide): SideGuide {
  if (stage.type === "cross_examination") {
    if (stage.questioner === side) {
      return {
        role: "Questioner",
        speakRule: "Talk by asking short, strategic questions. Stay in control of time.",
      };
    }

    if (stage.answerer === side) {
      return {
        role: "Answerer",
        speakRule: "Talk by answering directly and briefly. Do not give a new speech.",
      };
    }

    return {
      role: "Observer",
      speakRule: "Stay quiet unless the round format specifically allows otherwise.",
    };
  }

  if (stage.speaker === side) {
    return {
      role: "Speaker",
      speakRule: "Talk continuously for this speech and develop arguments clearly.",
    };
  }

  return {
    role: "Listener",
    speakRule: "Stay quiet and flow notes. Do not interrupt the speaking side.",
  };
}

function getQuietSide(stage: DebateStage): string {
  if (stage.type === "cross_examination") {
    return "Neither side is fully quiet. One side asks and one side answers.";
  }

  if (stage.speaker === "affirmative") {
    return "Negative should be quiet while flowing.";
  }

  if (stage.speaker === "negative") {
    return "Affirmative should be quiet while flowing.";
  }

  return "Non-speaking side should be quiet while flowing.";
}

export default function HelpPage() {
  return (
    <main className="min-h-screen px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <section className="panel bg-paper-grid p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-3xl">
              <p className="text-sm uppercase tracking-[0.24em] text-muted">LD Help Guide</p>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
                Lincoln-Douglas stage rules: who talks and who stays quiet
              </h1>
              <p className="mt-4 text-base leading-7 text-muted">
                Use this page as a quick reference during practice rounds. In speeches, only one side should talk. In cross-examination, both sides can talk, but only as questioner and answerer.
              </p>
            </div>

            <Link
              className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm font-medium"
              href="/"
            >
              Back to Debate Coach
            </Link>
          </div>
        </section>

        <section className="panel panel-strong p-5 sm:p-6">
          <h2 className="text-2xl font-semibold">General rules</h2>
          <ul className="mt-4 list-disc space-y-2 pl-6 text-sm leading-7 text-muted">
            <li>Constructive and rebuttal stages are one-speaker stages.</li>
            <li>Cross-examination is a two-person exchange: one asks, one answers.</li>
            <li>The listening side should flow arguments and avoid interrupting the speaker.</li>
            <li>Prep time is silent planning time for the side using prep.</li>
          </ul>
        </section>

        <section className="panel p-5 sm:p-6">
          <h2 className="text-2xl font-semibold">Stage-by-stage breakdown</h2>

          <div className="mt-5 overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-0 overflow-hidden rounded-2xl border border-[color:var(--border)] bg-white/70">
              <thead>
                <tr className="bg-stone-100 text-left text-xs uppercase tracking-[0.12em] text-muted">
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Affirmative</th>
                  <th className="px-4 py-3">Negative</th>
                  <th className="px-4 py-3">Quiet expectation</th>
                </tr>
              </thead>
              <tbody>
                {LD_STAGES.map((stage) => {
                  const affirmativeGuide = getSpeechGuideForSide(stage, "affirmative");
                  const negativeGuide = getSpeechGuideForSide(stage, "negative");
                  const affirmativeStageGuidance = getStageGuidance(stage, "affirmative");
                  const negativeStageGuidance = getStageGuidance(stage, "negative");

                  return (
                    <tr key={stage.id} className="border-t border-[color:var(--border)] align-top text-sm">
                      <td className="px-4 py-3 font-medium">{stage.label}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatClock(stage.durationSeconds)}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{affirmativeGuide.role}</p>
                        <p className="mt-1 text-muted">{affirmativeGuide.speakRule}</p>
                        <p className="mt-2 text-xs text-muted">{affirmativeStageGuidance}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{negativeGuide.role}</p>
                        <p className="mt-1 text-muted">{negativeGuide.speakRule}</p>
                        <p className="mt-2 text-xs text-muted">{negativeStageGuidance}</p>
                      </td>
                      <td className="px-4 py-3 text-muted">{getQuietSide(stage)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}