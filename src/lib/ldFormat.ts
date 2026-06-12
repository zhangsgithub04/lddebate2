import type { AiStageRole, DebateSide, DebateStage } from "@/lib/types";

export const LD_STAGES: DebateStage[] = [
  {
    id: "affirmative-constructive",
    label: "Affirmative Constructive",
    type: "constructive",
    speaker: "affirmative",
    durationSeconds: 6 * 60,
  },
  {
    id: "negative-cross-examination",
    label: "Negative Cross-Examination",
    type: "cross_examination",
    questioner: "negative",
    answerer: "affirmative",
    durationSeconds: 3 * 60,
  },
  {
    id: "negative-constructive",
    label: "Negative Constructive",
    type: "constructive",
    speaker: "negative",
    durationSeconds: 7 * 60,
  },
  {
    id: "affirmative-cross-examination",
    label: "Affirmative Cross-Examination",
    type: "cross_examination",
    questioner: "affirmative",
    answerer: "negative",
    durationSeconds: 3 * 60,
  },
  {
    id: "first-affirmative-rebuttal",
    label: "First Affirmative Rebuttal",
    type: "rebuttal",
    speaker: "affirmative",
    durationSeconds: 4 * 60,
  },
  {
    id: "negative-rebuttal",
    label: "Negative Rebuttal",
    type: "rebuttal",
    speaker: "negative",
    durationSeconds: 6 * 60,
  },
  {
    id: "second-affirmative-rebuttal",
    label: "Second Affirmative Rebuttal",
    type: "rebuttal",
    speaker: "affirmative",
    durationSeconds: 3 * 60,
  },
];

export function getOppositeSide(side: DebateSide): DebateSide {
  return side === "affirmative" ? "negative" : "affirmative";
}

export function getCurrentStage(index: number): DebateStage {
  const safeIndex = Math.min(Math.max(index, 0), LD_STAGES.length - 1);
  return LD_STAGES[safeIndex] ?? LD_STAGES[0];
}

export function getParticipantForSide(
  side: DebateSide,
  humanSide: DebateSide,
): "human" | "ai" {
  return side === humanSide ? "human" : "ai";
}

export function getAiRoleForStage(
  stage: DebateStage,
  aiSide: DebateSide,
  isUsingPrep: boolean,
): AiStageRole {
  if (isUsingPrep) {
    return stage.speaker === aiSide ? "prep" : "inactive";
  }

  if (stage.type === "cross_examination") {
    if (stage.questioner === aiSide) {
      return "ask_cross_examination_questions";
    }

    if (stage.answerer === aiSide) {
      return "answer_cross_examination_questions";
    }
  }

  if (stage.speaker === aiSide) {
    return "speak";
  }

  return "listen";
}

export function formatSide(side: DebateSide): string {
  return side === "affirmative" ? "Affirmative" : "Negative";
}

export function formatClock(totalSeconds: number): string {
  const safeSeconds = Math.max(totalSeconds, 0);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function canUsePrepForStage(stage: DebateStage): boolean {
  return stage.type !== "cross_examination" && Boolean(stage.speaker);
}

export function getRoleLabelForSide(stage: DebateStage, side: DebateSide): string {
  if (stage.type === "cross_examination") {
    if (stage.questioner === side) {
      return "Questioner";
    }

    if (stage.answerer === side) {
      return "Answerer";
    }

    return "Observing";
  }

  if (stage.speaker === side) {
    return "Speaker";
  }

  return "Listener";
}

export function getCxGoals(questioner: DebateSide): string[] {
  const baseGoals = [
    "Expose vague definitions or framework gaps.",
    "Push for warrants instead of conclusory claims.",
    "Test whether impacts are comparative and weighed.",
    "Check whether the opponent can defend solvency or links.",
  ];

  if (questioner === "affirmative") {
    return [
      "Pin down negative offense and whether it actually links.",
      ...baseGoals,
    ];
  }

  return [
    "Force the affirmative to defend standards, burdens, and impacts.",
    ...baseGoals,
  ];
}

export function getSuggestedCxQuestions(
  questioner: DebateSide,
  answerer: DebateSide,
): string[] {
  const direction = `${formatSide(questioner)} to ${formatSide(answerer)}`;

  return [
    `${direction}: What is your clearest warrant for the claim you just made?`,
    `${direction}: Which impact should control if the judge accepts both frameworks?`,
    `${direction}: What evidence would you rely on for that argument?`,
    `${direction}: Where do you answer the strongest objection to your case?`,
  ];
}

export function getStageGuidance(stage: DebateStage, side: DebateSide): string {
  if (stage.type === "cross_examination") {
    if (stage.questioner === side) {
      return "Ask one short question at a time. Stay in control and do not turn the exchange into a speech.";
    }

    if (stage.answerer === side) {
      return "Answer directly and briefly. If needed, clarify; do not launch a new speech.";
    }

    return "Observe and flow the exchange.";
  }

  if (stage.speaker === side) {
    if (stage.type === "constructive") {
      if (side === "affirmative") {
        return "Choose a value and value criterion for your framework, then build your contentions underneath it.";
      }

      return "Decide whether to agree with the affirmative framework or clash with it. If you agree, defend that framework and attack offense. If you clash, state your own value and value criterion before your contentions.";
    }

    return "Extend, collapse, and weigh. Do not introduce a brand-new framework unless the round demands it.";
  }

  return "Listen and flow the speech without interrupting.";
}

export function formatAiRole(role: AiStageRole): string {
  return role
    .split("_")
    .map((chunk) => chunk.charAt(0).toUpperCase() + chunk.slice(1))
    .join(" ");
}