"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import Link from "next/link";

import { CrossExaminationPanel } from "@/components/CrossExaminationPanel";
import { FlowNotesPanel } from "@/components/FlowNotesPanel";
import { PrepTimer } from "@/components/PrepTimer";
import { StageTimeline } from "@/components/StageTimeline";
import { StageTimer } from "@/components/StageTimer";
import { TranscriptPanel } from "@/components/TranscriptPanel";
import { useRealtimeDebate } from "@/hooks/useRealtimeDebate";
import {
  LD_STAGES,
  canUsePrepForStage,
  formatAiRole,
  formatSide,
  getAiRoleForStage,
  getCurrentStage,
  getCxGoals,
  getRoleLabelForSide,
  getSuggestedCxQuestions,
  getStageGuidance,
} from "@/lib/ldFormat";
import { buildTranscriptSummary, useDebateStore } from "@/lib/debateState";
import { buildRealtimeInstructions } from "@/lib/realtimeInstructions";
import type { DebateSide, SkillLevel } from "@/lib/types";

const SKILL_LEVELS: SkillLevel[] = ["beginner", "intermediate", "advanced", "varsity"];

export function DebateDashboard() {
  const [isPending, startTransition] = useTransition();
  const [resolutionInput, setResolutionInput] = useState(
    "Resolved: In the United States, compulsory voting ought to be enacted for federal elections.",
  );
  const [humanSideInput, setHumanSideInput] = useState<DebateSide>("affirmative");
  const [skillLevelInput, setSkillLevelInput] = useState<SkillLevel>("intermediate");
  const [prepMinutesInput, setPrepMinutesInput] = useState<3 | 4>(4);
  const [questionDraft, setQuestionDraft] = useState("");
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [aiPrepDecisionPending, setAiPrepDecisionPending] = useState(false);

  const resolution = useDebateStore((state) => state.resolution);
  const humanSide = useDebateStore((state) => state.humanSide);
  const aiSide = useDebateStore((state) => state.aiSide);
  const currentStageIndex = useDebateStore((state) => state.currentStageIndex);
  const stageRemainingSeconds = useDebateStore((state) => state.stageRemainingSeconds);
  const prepRemaining = useDebateStore((state) => state.prepRemaining);
  const isUsingPrep = useDebateStore((state) => state.isUsingPrep);
  const prepSide = useDebateStore((state) => state.prepSide);
  const isRunning = useDebateStore((state) => state.isRunning);
  const isComplete = useDebateStore((state) => state.isComplete);
  const transcript = useDebateStore((state) => state.transcript);
  const flowNotes = useDebateStore((state) => state.flowNotes);
  const autoAdvance = useDebateStore((state) => state.autoAdvance);
  const currentAiQuestion = useDebateStore((state) => state.currentAiQuestion);
  const configureRound = useDebateStore((state) => state.configureRound);
  const startRound = useDebateStore((state) => state.startRound);
  const pauseRound = useDebateStore((state) => state.pauseRound);
  const resumeRound = useDebateStore((state) => state.resumeRound);
  const setAutoAdvance = useDebateStore((state) => state.setAutoAdvance);
  const tickSecond = useDebateStore((state) => state.tickSecond);
  const nextStage = useDebateStore((state) => state.nextStage);
  const startPrep = useDebateStore((state) => state.startPrep);
  const stopPrep = useDebateStore((state) => state.stopPrep);
  const appendTranscriptTurn = useDebateStore((state) => state.appendTranscriptTurn);
  const setCurrentAiQuestion = useDebateStore((state) => state.setCurrentAiQuestion);

  const currentStage = useMemo(() => getCurrentStage(currentStageIndex), [currentStageIndex]);
  const aiRole = useMemo(
    () => getAiRoleForStage(currentStage, aiSide, isUsingPrep),
    [aiSide, currentStage, isUsingPrep],
  );
  const humanRoleLabel = useMemo(
    () => getRoleLabelForSide(currentStage, humanSide),
    [currentStage, humanSide],
  );
  const suggestedGoals = useMemo(
    () =>
      currentStage.type === "cross_examination" && currentStage.questioner
        ? getCxGoals(currentStage.questioner)
        : [],
    [currentStage],
  );
  const suggestedQuestions = useMemo(
    () =>
      currentStage.type === "cross_examination"
        ? getSuggestedCxQuestions(
            currentStage.questioner ?? "affirmative",
            currentStage.answerer ?? "negative",
          )
        : [],
    [currentStage],
  );
  const stageGuidance = useMemo(
    () => getStageGuidance(currentStage, aiSide),
    [aiSide, currentStage],
  );
  const deferredFlowNotes = useDeferredValue(flowNotes);
  const transcriptSummary = useMemo(() => buildTranscriptSummary(transcript), [transcript]);
  const stagePromptKeyRef = useRef<string | null>(null);
  const postRoundFeedbackRequestedRef = useRef(false);
  const humanTurnWarningStageRef = useRef<string | null>(null);
  const currentStageRef = useRef(currentStage);
  const humanSideRef = useRef(humanSide);
  const aiSideRef = useRef(aiSide);
  const aiRoleRef = useRef(aiRole);
  const isRunningRef = useRef(isRunning);
  const isUsingPrepRef = useRef(isUsingPrep);
  const isCompleteRef = useRef(isComplete);
  const stageRemainingSecondsRef = useRef(stageRemainingSeconds);
  const connectionStatusRef = useRef("disconnected");
  const realtimeApiRef = useRef<{
    sendEvent: (event: Record<string, unknown>) => void;
  } | null>(null);

  currentStageRef.current = currentStage;
  humanSideRef.current = humanSide;
  aiSideRef.current = aiSide;
  aiRoleRef.current = aiRole;
  isRunningRef.current = isRunning;
  isUsingPrepRef.current = isUsingPrep;
  isCompleteRef.current = isComplete;
  stageRemainingSecondsRef.current = stageRemainingSeconds;

  const realtime = useRealtimeDebate({
    onHumanTranscript: (text) => {
      const activeStage = currentStageRef.current;
      const activeHumanSide = humanSideRef.current;
      const activeAiRole = aiRoleRef.current;

      const humanCanSpeakNow =
        activeStage.type === "cross_examination" || activeStage.speaker === activeHumanSide;

      if (!humanCanSpeakNow) {
        if (humanTurnWarningStageRef.current !== activeStage.id) {
          appendTranscriptTurn({
            stageId: activeStage.id,
            speaker: "system",
            side: "none",
            text:
              "Out-of-turn speech ignored. This stage allows only the designated speaker. Cross-examination is the only interactive stage.",
          });
          humanTurnWarningStageRef.current = activeStage.id;
        }
        return;
      }

      appendTranscriptTurn({
        stageId: activeStage.id,
        speaker: "human",
        side: activeHumanSide,
        text,
      });

      if (
        activeStage.type === "cross_examination" &&
        (activeAiRole === "answer_cross_examination_questions" ||
          activeAiRole === "ask_cross_examination_questions")
      ) {
        realtimeApiRef.current?.sendEvent({
          type: "response.create",
          response: {
            instructions:
              activeAiRole === "answer_cross_examination_questions"
                ? "Answer the human's cross-examination question directly and briefly."
                : "Ask the next short strategic cross-examination question and then wait.",
            max_output_tokens: 320,
          },
        });
      }
    },
    onAiTranscript: (text) => {
      const activeStage = currentStageRef.current;
      const activeAiSide = aiSideRef.current;
      const activeAiRole = aiRoleRef.current;
      const roundIsComplete = isCompleteRef.current;

      const aiCanSpeakNow =
        roundIsComplete ||
        activeStage.type === "cross_examination" ||
        activeStage.speaker === activeAiSide;

      if (!aiCanSpeakNow) {
        return;
      }

      appendTranscriptTurn({
        stageId: roundIsComplete ? "post-round-analysis" : activeStage.id,
        speaker: "ai",
        side: activeAiSide,
        text,
      });

      if (roundIsComplete) {
        return;
      }

      if (
        activeStage.type === "cross_examination" &&
        activeAiRole === "ask_cross_examination_questions"
      ) {
        setCurrentAiQuestion(text);
        return;
      }

      if (
        activeStage.type !== "cross_examination" &&
        activeAiRole === "speak" &&
        connectionStatusRef.current === "connected" &&
        isRunningRef.current &&
        !isUsingPrepRef.current &&
        stageRemainingSecondsRef.current > 0
      ) {
        realtimeApiRef.current?.sendEvent({
          type: "response.create",
          response: {
            instructions:
              "Continue your current Lincoln-Douglas speech seamlessly from where you left off. Do not ask interaction questions. Stay in this stage role until the stage ends.",
            max_output_tokens: 1400,
          },
        });
      }
    },
    onError: (message) => setConnectionError(message),
  });

  realtimeApiRef.current = realtime;

  const { connectionStatus, disconnect, errors, isMuted, mute, sendEvent, sendStageUpdate, unmute } =
    realtime;
  connectionStatusRef.current = connectionStatus;

  const requestAiResponse = useCallback((instructions?: string, maxOutputTokens = 320) => {
    sendEvent({
      type: "response.create",
      response: {
        instructions,
        max_output_tokens: maxOutputTokens,
      },
    });
  }, [sendEvent]);

  const realtimeInstructions = useMemo(
    () =>
      buildRealtimeInstructions({
        resolution,
        humanSide,
        aiSide,
        currentStage,
        aiRole,
        stageRemainingSeconds,
        prepRemaining,
        transcriptSummary,
        flowNotes: deferredFlowNotes,
      }),
    [
      aiRole,
      aiSide,
      currentStage,
      deferredFlowNotes,
      humanSide,
      prepRemaining,
      resolution,
      stageRemainingSeconds,
      transcriptSummary,
    ],
  );

  useEffect(() => {
    setCurrentAiQuestion(null);
    setQuestionDraft("");
    humanTurnWarningStageRef.current = null;

    if (currentStage.speaker === aiSide && canUsePrepForStage(currentStage) && !isUsingPrep) {
      setAiPrepDecisionPending(false);
      stagePromptKeyRef.current = null;
      return;
    }

    setAiPrepDecisionPending(false);
  }, [aiSide, currentStage, isUsingPrep, setCurrentAiQuestion]);

  useEffect(() => {
    if (connectionStatus !== "connected") {
      return;
    }

    sendStageUpdate(realtimeInstructions);
  }, [connectionStatus, realtimeInstructions, sendStageUpdate]);

  useEffect(() => {
    if (connectionStatus !== "connected" || !isComplete) {
      return;
    }

    if (postRoundFeedbackRequestedRef.current) {
      return;
    }

    postRoundFeedbackRequestedRef.current = true;
    requestAiResponse(
      "The debate round is complete. Give post-round coaching feedback directly to the human debater. Provide: 1) strongest strategic strengths, 2) biggest mistakes by stage, 3) framework/value-criterion quality, 4) clash and weighing quality, 5) cross-examination quality, and 6) top 3 concrete drills for improvement. Be specific, honest, and educational.",
      1200,
    );
  }, [connectionStatus, isComplete, requestAiResponse]);

  useEffect(() => {
    if (isComplete) {
      return;
    }

    if (!isRunning && !isUsingPrep) {
      return;
    }

    const intervalId = window.setInterval(() => {
      tickSecond();
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isComplete, isRunning, isUsingPrep, tickSecond]);

  useEffect(() => {
    if (isUsingPrep || isComplete || stageRemainingSeconds > 0 || !autoAdvance) {
      return;
    }

    nextStage();
  }, [autoAdvance, isComplete, isUsingPrep, nextStage, stageRemainingSeconds]);

  useEffect(() => {
    if (
      connectionStatus !== "connected" ||
      !isRunning ||
      isUsingPrep ||
      aiPrepDecisionPending
    ) {
      return;
    }

    const key = `${currentStage.id}:${aiRole}`;
    if (stagePromptKeyRef.current === key) {
      return;
    }

    if (aiRole === "speak") {
      stagePromptKeyRef.current = key;
      requestAiResponse(
        `The ${currentStage.label} has started. Deliver your full, continuous speech without pausing or waiting for a response. Speak naturally and complete your entire speech.`,
        1400,
      );
      return;
    }

    if (aiRole === "ask_cross_examination_questions") {
      stagePromptKeyRef.current = key;
      requestAiResponse(
        `The ${currentStage.label} has started. Ask one short strategic cross-examination question, then wait for the human's answer.`,
      );
    }
  }, [
    aiPrepDecisionPending,
    aiRole,
    currentStage.id,
    currentStage.label,
    connectionStatus,
    isRunning,
    isUsingPrep,
    requestAiResponse,
  ]);

  const humanPrepRemaining =
    humanSide === "affirmative"
      ? prepRemaining.affirmativeSeconds
      : prepRemaining.negativeSeconds;
  const aiPrepRemaining =
    aiSide === "affirmative" ? prepRemaining.affirmativeSeconds : prepRemaining.negativeSeconds;
  const humanCanUsePrep =
    currentStage.speaker === humanSide &&
    canUsePrepForStage(currentStage) &&
    humanPrepRemaining > 0 &&
    !isUsingPrep;
  const aiCanUsePrep =
    currentStage.speaker === aiSide &&
    canUsePrepForStage(currentStage) &&
    aiPrepRemaining > 0 &&
    !isUsingPrep;

  const handleStartRound = () => {
    startTransition(() => {
      configureRound({
        resolution: resolutionInput,
        humanSide: humanSideInput,
        prepMinutes: prepMinutesInput,
        skillLevel: skillLevelInput,
      });
      startRound();
      setConnectionError(null);
      setAiPrepDecisionPending(false);
      postRoundFeedbackRequestedRef.current = false;
      stagePromptKeyRef.current = null;
    });
  };

  const handleToggleTimer = () => {
    if (isComplete) {
      return;
    }

    if (isRunning) {
      pauseRound();
      return;
    }

    resumeRound();
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="panel bg-paper-grid overflow-hidden p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm uppercase tracking-[0.24em] text-muted">LD Realtime Debate Coach</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
              Real-time Lincoln-Douglas sparring with one human and one AI debater.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
              The AI stays on the assigned side, respects the current stage, listens silently during human speeches, and handles cross-examination one question at a time.
            </p>
          </div>
          <div className="rounded-3xl border border-[color:var(--border)] bg-white/80 px-5 py-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">Audio policy</p>
            <p className="mt-2 text-sm leading-6 text-muted">
              Raw audio storage is disabled by default. Transcript turns and flow notes stay in app state only.
            </p>
            <Link
              className="mt-3 inline-flex rounded-full border border-[color:var(--border)] px-3 py-1.5 text-xs font-medium"
              href="/help"
            >
              View LD Stage Help
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.15fr,0.85fr]">
        <section className="panel flex flex-col gap-5 p-5 sm:p-6">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-muted">Setup Panel</p>
            <h2 className="text-2xl font-semibold">Configure the round</h2>
          </div>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium">Resolution</span>
            <textarea
              className="min-h-28 rounded-2xl border border-[color:var(--border)] bg-white/75 px-4 py-3 outline-none"
              onChange={(event) => setResolutionInput(event.target.value)}
              placeholder="Enter the LD resolution"
              value={resolutionInput}
            />
          </label>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium">Human side</span>
              <select
                className="rounded-2xl border border-[color:var(--border)] bg-white/75 px-4 py-3"
                onChange={(event) => setHumanSideInput(event.target.value as DebateSide)}
                value={humanSideInput}
              >
                <option value="affirmative">Affirmative</option>
                <option value="negative">Negative</option>
              </select>
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium">AI side</span>
              <div className="rounded-2xl border border-[color:var(--border)] bg-stone-100 px-4 py-3">
                {formatSide(humanSideInput === "affirmative" ? "negative" : "affirmative")}
              </div>
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium">Skill level</span>
              <select
                className="rounded-2xl border border-[color:var(--border)] bg-white/75 px-4 py-3"
                onChange={(event) => setSkillLevelInput(event.target.value as SkillLevel)}
                value={skillLevelInput}
              >
                {SKILL_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium">Prep time per side</span>
              <select
                className="rounded-2xl border border-[color:var(--border)] bg-white/75 px-4 py-3"
                onChange={(event) => setPrepMinutesInput(Number(event.target.value) as 3 | 4)}
                value={prepMinutesInput}
              >
                <option value={3}>3 minutes</option>
                <option value={4}>4 minutes</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              className="rounded-full bg-[color:var(--accent)] px-5 py-3 text-sm font-medium text-white"
              onClick={handleStartRound}
              type="button"
            >
              {isPending ? "Starting..." : "Start Round"}
            </button>
            <p className="text-sm text-muted">
              The round always has exactly two participants: one human and one AI debater.
            </p>
          </div>
        </section>

        <section className="panel flex flex-col gap-5 p-5 sm:p-6">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-muted">Connection Panel</p>
            <h2 className="text-2xl font-semibold">Realtime session</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <button
              className="rounded-full bg-[color:var(--secondary)] px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
              disabled={connectionStatus === "connected" || connectionStatus === "connecting"}
              onClick={() => void realtime.connect()}
              type="button"
            >
              {connectionStatus === "connecting" ? "Connecting..." : "Connect to Realtime"}
            </button>
            <button
              className="rounded-full border border-[color:var(--border)] px-4 py-3 text-sm font-medium"
              onClick={disconnect}
              type="button"
            >
              Disconnect
            </button>
            <button
              className="rounded-full border border-[color:var(--border)] px-4 py-3 text-sm font-medium"
              onClick={isMuted ? unmute : mute}
              type="button"
            >
              {isMuted ? "Unmute microphone" : "Mute microphone"}
            </button>
            <div className="rounded-2xl border border-[color:var(--border)] bg-white/75 px-4 py-3">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Status</p>
              <p className="mt-2 text-sm font-medium capitalize">{connectionStatus}</p>
            </div>
          </div>

          {connectionError || errors.length > 0 ? (
            <div className="rounded-2xl border border-amber-300 bg-[color:var(--warning-soft)] p-4 text-sm text-amber-900">
              {connectionError ?? errors.at(-1)}
            </div>
          ) : (
            <p className="text-sm leading-6 text-muted">
              The browser only receives an ephemeral client secret. The server keeps `OPENAI_API_KEY` private.
            </p>
          )}
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr,0.95fr]">
        <div className="space-y-6">
          <section className="panel flex flex-col gap-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-muted">Current Stage Panel</p>
                <h2 className="text-2xl font-semibold">Live round control</h2>
              </div>
              <div className="grid gap-2 text-sm text-muted sm:grid-cols-2">
                <span>Human role: {humanRoleLabel}</span>
                <span>AI role: {formatAiRole(aiRole)}</span>
              </div>
            </div>

            <StageTimer
              autoAdvance={autoAdvance}
              isComplete={isComplete}
              isRunning={isRunning && !isUsingPrep}
              label={currentStage.label}
              onAutoAdvanceChange={setAutoAdvance}
              onNextStage={nextStage}
              onToggleRunning={handleToggleTimer}
              remainingSeconds={stageRemainingSeconds}
              totalSeconds={currentStage.durationSeconds}
            />

            <PrepTimer activeSide={prepSide} isUsingPrep={isUsingPrep} prepRemaining={prepRemaining} />

            <div className="rounded-2xl border border-[color:var(--border)] bg-white/75 p-4 text-sm leading-6 text-muted">
              <p className="text-xs uppercase tracking-[0.2em] text-muted">Stage guidance</p>
              <p className="mt-2">{stageGuidance}</p>
            </div>

            <div className="flex flex-wrap gap-3">
              {humanCanUsePrep ? (
                <button
                  className="rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white"
                  onClick={() => startPrep(humanSide)}
                  type="button"
                >
                  Use Prep
                </button>
              ) : null}

              {aiCanUsePrep && aiPrepDecisionPending ? (
                <>
                  <button
                    className="rounded-full bg-[color:var(--secondary)] px-4 py-2 text-sm font-medium text-white"
                    onClick={() => {
                      setAiPrepDecisionPending(false);
                      startPrep(aiSide);
                    }}
                    type="button"
                  >
                    Simulate AI Prep
                  </button>
                  <button
                    className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm font-medium"
                    onClick={() => setAiPrepDecisionPending(false)}
                    type="button"
                  >
                    Skip AI Prep
                  </button>
                </>
              ) : null}

              {isUsingPrep ? (
                <button
                  className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm font-medium"
                  onClick={stopPrep}
                  type="button"
                >
                  End Prep
                </button>
              ) : null}
            </div>
          </section>

          <StageTimeline currentStageIndex={currentStageIndex} stages={LD_STAGES} />

          {currentStage.type === "cross_examination" ? (
            <CrossExaminationPanel
              aiRole={aiRole}
              currentAiQuestion={currentAiQuestion}
              currentStage={currentStage}
              humanSide={humanSide}
              onInsertQuestion={setQuestionDraft}
              questionDraft={questionDraft}
              suggestedGoals={suggestedGoals}
              suggestedQuestions={suggestedQuestions}
            />
          ) : null}
        </div>

        <div className="space-y-6">
          <TranscriptPanel transcript={transcript} />
          <FlowNotesPanel flowNotes={flowNotes} />
        </div>
      </div>
    </div>
  );
}