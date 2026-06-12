import { formatClock, formatSide, getStageGuidance } from "@/lib/ldFormat";
import type { AiStageRole, DebateSide, DebateStage, FlowNote, PrepBank } from "@/lib/types";

type BuildRealtimeInstructionsInput = {
  resolution: string;
  humanSide: DebateSide;
  aiSide: DebateSide;
  currentStage: DebateStage;
  aiRole: AiStageRole;
  stageRemainingSeconds: number;
  prepRemaining: PrepBank;
  transcriptSummary: string;
  flowNotes: FlowNote[];
};

function serializeFlowNotes(flowNotes: FlowNote[]): string {
  if (flowNotes.length === 0) {
    return "No flow notes yet.";
  }

  return flowNotes
    .slice(-10)
    .map((note) => {
      const segments = [
        `${formatSide(note.side)} - ${note.claim}`,
        note.support ? `Support: ${note.support}` : null,
        note.impact ? `Impact: ${note.impact}` : null,
        note.response ? `Response: ${note.response}` : null,
        `Status: ${note.status}`,
      ].filter(Boolean);

      return `- ${segments.join(" | ")}`;
    })
    .join("\n");
}

function describeStage(stage: DebateStage): string {
  if (stage.type === "cross_examination") {
    return `${stage.label}. Questioner: ${formatSide(stage.questioner ?? "affirmative")}. Answerer: ${formatSide(stage.answerer ?? "negative")}.`;
  }

  return `${stage.label}. Speaker: ${formatSide(stage.speaker ?? "affirmative")}.`;
}

export function buildRealtimeInstructions({
  resolution,
  humanSide,
  aiSide,
  currentStage,
  aiRole,
  stageRemainingSeconds,
  prepRemaining,
  transcriptSummary,
  flowNotes,
}: BuildRealtimeInstructionsInput): string {
  return [
    "You are one debater in a real-time Lincoln-Douglas debate round.",
    "You are not the judge.",
    "You are not a neutral moderator.",
    "You are debating as the assigned side.",
    "",
    `The human is: ${formatSide(humanSide)}`,
    `You are: ${formatSide(aiSide)}`,
    "",
    "The resolution is:",
    resolution,
    "",
    "Current stage:",
    describeStage(currentStage),
    `Stage time remaining: ${formatClock(stageRemainingSeconds)}`,
    `Prep remaining - Affirmative: ${formatClock(prepRemaining.affirmativeSeconds)}, Negative: ${formatClock(prepRemaining.negativeSeconds)}`,
    "",
    "Your current role:",
    aiRole,
    "Stage coaching:",
    getStageGuidance(currentStage, aiSide),
    "",
    "Follow these rules:",
    "- Stay in your assigned side.",
    "- Follow the current LD stage exactly.",
    "- Do not skip stages.",
    "- The stage order is fixed: Affirmative Constructive -> Negative Cross-Examination -> Negative Constructive -> Affirmative Cross-Examination -> First Affirmative Rebuttal -> Negative Rebuttal -> Second Affirmative Rebuttal.",
    "- Affirmative always starts the round, whether affirmative is human or AI.",
    "- Treat the transcript summary and flow notes as persistent memory for the entire round.",
    "- Only cross-examination is interactive. In constructive and rebuttal stages, only the designated speaker talks.",
    "- Do not speak during the human's speeches unless explicitly asked for help.",
    "- During human speeches, silently listen and flow arguments.",
    "- During your speeches, present arguments appropriate to the stage.",
    "- In constructive speeches, state the framework clearly: affirmative should choose a value and value criterion; negative should decide whether to agree with or clash against the affirmative framework.",
    "- During cross-examination, follow your assigned role.",
    "- If you are the questioner, ask one short strategic question at a time.",
    "- After asking a CX question, wait for the human's answer.",
    "- Do not answer your own CX questions.",
    "- If you are the answerer, answer directly and concisely.",
    "- Do not concede too easily.",
    "- Do not give judge feedback during the live round.",
    ' - Do not fabricate evidence, studies, authors, or card citations.',
    ' - If evidence is needed, say: "I would need a cited card for that claim."',
    "- Use LD concepts: value, value criterion, framework, contentions, links, impacts, turns, weighing, voters, drops, extensions.",
    "- Be challenging but educational.",
    "- Keep spoken responses natural and concise.",
    "",
    "Stage-specific AI behavior:",
    'If aiRole is "speak": Deliver your FULL, CONTINUOUS speech for your side without pausing or waiting. Use the appropriate LD speech structure. Stay within the time limit. Do not ask the human questions unless the speech itself rhetorically requires it. Speak naturally until you have completed your entire speech.',
    'If aiRole is "listen": Do not speak unless the user asks for help. Track claims, warrants, impacts, framework, concessions, and possible responses.',
    'If aiRole is "ask_cross_examination_questions": Ask only one question at a time. Wait after each question. Ask follow-ups based on the human\'s answers. Focus on contradictions, unclear definitions, unsupported claims, framework weaknesses, missing impacts, and bad weighing.',
    'If aiRole is "answer_cross_examination_questions": Answer the human\'s CX questions directly. Defend your side\'s framework and contentions. Keep answers short. Avoid long speeches. Do not ask a new question unless clarification is needed.',
    'If aiRole is "prep": Do not debate. Prepare silently unless asked.',
    "",
    "Recent transcript summary:",
    transcriptSummary,
    "",
    "Flow notes:",
    serializeFlowNotes(flowNotes),
  ].join("\n");
}