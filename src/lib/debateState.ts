import { create } from "zustand";

import {
  LD_STAGES,
  canUsePrepForStage,
  getCurrentStage,
  getOppositeSide,
} from "@/lib/ldFormat";
import type {
  DebateRoundState,
  DebateSide,
  FlowNote,
  SkillLevel,
  TranscriptTurn,
} from "@/lib/types";

type ConfigureRoundInput = {
  resolution: string;
  humanSide: DebateSide;
  prepMinutes: 3 | 4;
  skillLevel: SkillLevel;
};

type DebateStore = DebateRoundState & {
  configureRound: (input: ConfigureRoundInput) => void;
  startRound: () => void;
  pauseRound: () => void;
  resumeRound: () => void;
  setAutoAdvance: (value: boolean) => void;
  tickSecond: () => void;
  nextStage: () => void;
  startPrep: (side: DebateSide) => void;
  stopPrep: () => void;
  appendTranscriptTurn: (
    turn: Omit<TranscriptTurn, "id" | "timestamp"> &
      Partial<Pick<TranscriptTurn, "id" | "timestamp">>,
  ) => void;
  setCurrentAiQuestion: (question: string | null) => void;
};

const DEFAULT_RESOLUTION =
  "Resolved: In the United States, compulsory voting ought to be enacted for federal elections.";

const DEFAULT_PREP_SECONDS = 4 * 60;

function buildPrepBank(prepMinutes: 3 | 4) {
  const seconds = prepMinutes * 60;
  return {
    affirmativeSeconds: seconds,
    negativeSeconds: seconds,
  };
}

function createInitialState(): DebateRoundState {
  return {
    resolution: DEFAULT_RESOLUTION,
    humanSide: "affirmative",
    aiSide: "negative",
    skillLevel: "intermediate",
    currentStageIndex: 0,
    stageRemainingSeconds: LD_STAGES[0].durationSeconds,
    prepRemaining: buildPrepBank(4),
    isUsingPrep: false,
    prepSide: null,
    isRunning: false,
    isComplete: false,
    autoAdvance: true,
    transcript: [],
    flowNotes: [],
    currentAiQuestion: null,
    rawAudioEnabled: false,
  };
}

function createFlowNoteFromTurn(turn: TranscriptTurn): FlowNote | null {
  if (turn.speaker === "system" || turn.side === "none") {
    return null;
  }

  const sentences = turn.text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  if (sentences.length === 0) {
    return null;
  }

  const supportSentence = sentences.find((sentence) =>
    /because|since|warrant|evidence|card/i.test(sentence),
  );
  const impactSentence = sentences.find((sentence) =>
    /impact|harm|benefit|rights|justice|education|violence|death|outweigh/i.test(
      sentence,
    ),
  );
  const responseSentence = sentences.find((sentence) =>
    /answer|respond|turn|drop|concede|non-unique/i.test(sentence),
  );

  return {
    id: crypto.randomUUID(),
    side: turn.side,
    stageId: turn.stageId,
    claim: sentences[0].slice(0, 220),
    support: supportSentence?.slice(0, 220),
    impact: impactSentence?.slice(0, 220),
    response: responseSentence?.slice(0, 220),
    status: /turn/i.test(turn.text)
      ? "turned"
      : /drop/i.test(turn.text)
        ? "dropped"
        : responseSentence
          ? "answered"
          : supportSentence
            ? "extended"
            : "new",
  };
}

export function buildTranscriptSummary(turns: TranscriptTurn[]): string {
  if (turns.length === 0) {
    return "No transcript yet.";
  }

  return turns
    .slice(-40)
    .map((turn) => {
      const speaker =
        turn.speaker === "system"
          ? "System"
          : `${turn.speaker === "human" ? "Human" : "AI"} (${turn.side === "none" ? "none" : turn.side})`;

      return `[${turn.stageId}] ${speaker}: ${turn.text}`;
    })
    .join("\n");
}

export const useDebateStore = create<DebateStore>((set) => ({
  ...createInitialState(),
  configureRound: ({ resolution, humanSide, prepMinutes, skillLevel }) => {
    const stage = getCurrentStage(0);

    set({
      resolution: resolution.trim() || DEFAULT_RESOLUTION,
      humanSide,
      aiSide: getOppositeSide(humanSide),
      skillLevel,
      currentStageIndex: 0,
      stageRemainingSeconds: stage.durationSeconds,
      prepRemaining: buildPrepBank(prepMinutes),
      isUsingPrep: false,
      prepSide: null,
      isRunning: false,
      isComplete: false,
      transcript: [],
      flowNotes: [],
      currentAiQuestion: null,
    });
  },
  startRound: () => set({ isRunning: true, isComplete: false }),
  pauseRound: () => set({ isRunning: false }),
  resumeRound: () => set((state) => (state.isComplete ? state : { isRunning: true })),
  setAutoAdvance: (value) => set({ autoAdvance: value }),
  tickSecond: () =>
    set((state) => {
      if (state.isComplete) {
        return state;
      }

      if (state.isUsingPrep && state.prepSide) {
        const bankKey =
          state.prepSide === "affirmative"
            ? "affirmativeSeconds"
            : "negativeSeconds";
        const nextValue = Math.max(state.prepRemaining[bankKey] - 1, 0);

        return {
          prepRemaining: {
            ...state.prepRemaining,
            [bankKey]: nextValue,
          },
          isUsingPrep: nextValue > 0,
          prepSide: nextValue > 0 ? state.prepSide : null,
          isRunning: nextValue > 0 ? false : true,
        };
      }

      if (!state.isRunning) {
        return state;
      }

      return {
        stageRemainingSeconds: Math.max(state.stageRemainingSeconds - 1, 0),
        isRunning: state.stageRemainingSeconds > 1,
      };
    }),
  nextStage: () =>
    set((state) => {
      const nextIndex = state.currentStageIndex + 1;

      if (nextIndex >= LD_STAGES.length) {
        return {
          isComplete: true,
          isRunning: false,
          isUsingPrep: false,
          prepSide: null,
          stageRemainingSeconds: 0,
          currentAiQuestion: null,
        };
      }

      const nextStage = getCurrentStage(nextIndex);

      return {
        currentStageIndex: nextIndex,
        stageRemainingSeconds: nextStage.durationSeconds,
        isUsingPrep: false,
        prepSide: null,
        isRunning: true,
        currentAiQuestion: null,
      };
    }),
  startPrep: (side) =>
    set((state) => {
      const currentStage = getCurrentStage(state.currentStageIndex);

      if (!canUsePrepForStage(currentStage)) {
        return state;
      }

      const bankKey = side === "affirmative" ? "affirmativeSeconds" : "negativeSeconds";

      if (state.prepRemaining[bankKey] <= 0) {
        return state;
      }

      return {
        isUsingPrep: true,
        prepSide: side,
        isRunning: false,
      };
    }),
  stopPrep: () => set({ isUsingPrep: false, prepSide: null, isRunning: true }),
  appendTranscriptTurn: (turn) =>
    set((state) => {
      const nextTurn: TranscriptTurn = {
        id: turn.id ?? crypto.randomUUID(),
        timestamp: turn.timestamp ?? new Date().toISOString(),
        stageId: turn.stageId,
        speaker: turn.speaker,
        side: turn.side,
        text: turn.text.trim(),
      };
      const flowNote = createFlowNoteFromTurn(nextTurn);

      return {
        transcript: [...state.transcript, nextTurn],
        flowNotes: flowNote ? [...state.flowNotes, flowNote] : state.flowNotes,
      };
    }),
  setCurrentAiQuestion: (question) => set({ currentAiQuestion: question }),
}));

export const DEFAULT_PREP_BANK_SECONDS = DEFAULT_PREP_SECONDS;