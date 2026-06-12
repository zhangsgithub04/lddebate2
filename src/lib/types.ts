export type DebateSide = "affirmative" | "negative";

export type ParticipantKind = "human" | "ai";

export type Player = {
  kind: ParticipantKind;
  side: DebateSide;
};

export type StageType = "constructive" | "cross_examination" | "rebuttal";

export type DebateStage = {
  id: string;
  label: string;
  type: StageType;
  speaker?: DebateSide;
  questioner?: DebateSide;
  answerer?: DebateSide;
  durationSeconds: number;
};

export type AiStageRole =
  | "speak"
  | "listen"
  | "ask_cross_examination_questions"
  | "answer_cross_examination_questions"
  | "prep"
  | "inactive";

export type PrepBank = {
  affirmativeSeconds: number;
  negativeSeconds: number;
};

export type TranscriptSpeaker = "human" | "ai" | "system";

export type TranscriptTurn = {
  id: string;
  timestamp: string;
  stageId: string;
  speaker: TranscriptSpeaker;
  side: DebateSide | "none";
  text: string;
};

export type FlowNoteStatus =
  | "new"
  | "extended"
  | "answered"
  | "dropped"
  | "turned"
  | "unclear";

export type FlowNote = {
  id: string;
  side: DebateSide;
  stageId: string;
  claim: string;
  support?: string;
  impact?: string;
  response?: string;
  status: FlowNoteStatus;
};

export type SkillLevel = "beginner" | "intermediate" | "advanced" | "varsity";

export type DebateRoundState = {
  resolution: string;
  humanSide: DebateSide;
  aiSide: DebateSide;
  skillLevel: SkillLevel;
  currentStageIndex: number;
  stageRemainingSeconds: number;
  prepRemaining: PrepBank;
  isUsingPrep: boolean;
  prepSide: DebateSide | null;
  isRunning: boolean;
  isComplete: boolean;
  autoAdvance: boolean;
  transcript: TranscriptTurn[];
  flowNotes: FlowNote[];
  currentAiQuestion: string | null;
  rawAudioEnabled: boolean;
};

export type RealtimeConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error";

export type RealtimeSessionMetadata = {
  clientSecret: string;
  model: string;
  sessionId: string;
  voice: string;
  expiresAt: number | null;
  realtimeBaseUrl: string;
};

export type RealtimeTranscriptEvent = {
  id: string;
  source: "human" | "ai";
  text: string;
  createdAt: string;
};