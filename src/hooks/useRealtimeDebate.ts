"use client";

import { useCallback, useRef, useState } from "react";

import type {
  RealtimeConnectionStatus,
  RealtimeSessionMetadata,
  RealtimeTranscriptEvent,
} from "@/lib/types";

const DEFAULT_REALTIME_BASE_URL = "https://api.openai.com/v1";

type RealtimeServerEvent = Record<string, unknown> & {
  type?: string;
  transcript?: string;
  text?: string;
};

type UseRealtimeDebateOptions = {
  onHumanTranscript?: (text: string) => void;
  onAiTranscript?: (text: string) => void;
  onError?: (message: string) => void;
};

type SessionUpdatePayload = Record<string, unknown>;

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

function extractTextFromEvent(event: RealtimeServerEvent): string | null {
  if (typeof event.transcript === "string" && event.transcript.trim()) {
    return event.transcript.trim();
  }

  if (typeof event.text === "string" && event.text.trim()) {
    return event.text.trim();
  }

  if (typeof event.output_text === "string" && event.output_text.trim()) {
    return event.output_text.trim();
  }

  if (typeof event.delta === "string" && event.delta.trim()) {
    return event.delta.trim();
  }

  if (
    typeof event.item === "object" &&
    event.item !== null &&
    "content" in event.item &&
    Array.isArray(event.item.content)
  ) {
    const joined = event.item.content
      .map((entry) =>
        typeof entry === "object" &&
        entry !== null &&
        "text" in entry &&
        typeof entry.text === "string"
          ? entry.text
          : "",
      )
      .join(" ")
      .trim();

    if (joined) {
      return joined;
    }
  }

  return null;
}

function getFinalTranscript(event: RealtimeServerEvent): {
  source: "human" | "ai";
  text: string;
} | null {
  const transcript = extractTextFromEvent(event);

  if (!transcript?.trim()) {
    return null;
  }

  if (event.type?.includes("input_audio_transcription.completed")) {
    return { source: "human", text: transcript.trim() };
  }

  if (
    event.type?.includes("output_audio_transcript.done") ||
    event.type?.includes("output_text.done") ||
    event.type?.includes("audio_transcript.done") ||
    event.type?.includes("response.audio.done") ||
    event.type?.includes("response.output_audio_transcript.done") ||
    event.type?.includes("response.output_text.done")
  ) {
    return { source: "ai", text: transcript.trim() };
  }

  return null;
}

export function useRealtimeDebate(options: UseRealtimeDebateOptions = {}) {
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const optionsRef = useRef(options);

  optionsRef.current = options;

  const [connectionStatus, setConnectionStatus] =
    useState<RealtimeConnectionStatus>("disconnected");
  const [errors, setErrors] = useState<string[]>([]);
  const [transcriptEvents, setTranscriptEvents] = useState<RealtimeTranscriptEvent[]>([]);
  const [isMuted, setIsMuted] = useState(false);

  const pushError = useCallback((message: string) => {
    setErrors((current) => [...current, message]);
    setConnectionStatus("error");
    optionsRef.current.onError?.(message);
  }, []);

  const cleanup = useCallback(() => {
    dataChannelRef.current?.close();
    peerConnectionRef.current?.close();
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    remoteStreamRef.current?.getTracks().forEach((track) => track.stop());

    if (remoteAudioRef.current) {
      remoteAudioRef.current.pause();
      remoteAudioRef.current.srcObject = null;
      remoteAudioRef.current.remove();
    }

    dataChannelRef.current = null;
    peerConnectionRef.current = null;
    localStreamRef.current = null;
    remoteStreamRef.current = null;
    remoteAudioRef.current = null;
    setIsMuted(false);
  }, []);

  const handleRealtimeEvent = useCallback((event: RealtimeServerEvent) => {
    if (event.type === "error") {
      const message =
        typeof event.error === "object" &&
        event.error !== null &&
        "message" in event.error &&
        typeof event.error.message === "string"
          ? event.error.message
          : "Unknown realtime error.";

      pushError(message);
      return;
    }

    const transcript = getFinalTranscript(event);
    if (!transcript) {
      return;
    }

    const entry: RealtimeTranscriptEvent = {
      id: crypto.randomUUID(),
      source: transcript.source,
      text: transcript.text,
      createdAt: new Date().toISOString(),
    };

    setTranscriptEvents((current) => [...current, entry]);

    if (transcript.source === "human") {
      optionsRef.current.onHumanTranscript?.(transcript.text);
      return;
    }

    optionsRef.current.onAiTranscript?.(transcript.text);
  }, [pushError]);

  const sendEvent = useCallback(
    (event: Record<string, unknown>) => {
      const channel = dataChannelRef.current;

      if (!channel || channel.readyState !== "open") {
        pushError("Realtime data channel is not open.");
        return;
      }

      channel.send(JSON.stringify(event));
    },
    [pushError],
  );

  const sendSessionUpdate = useCallback(
    (session: SessionUpdatePayload) => {
      sendEvent({
        type: "session.update",
        session: {
          ...session,
          type: "realtime",
        },
      });
    },
    [sendEvent],
  );

  const sendStageUpdate = useCallback(
    (instructions: string) => {
      sendSessionUpdate({ instructions });
    },
    [sendSessionUpdate],
  );

  const disconnect = useCallback(() => {
    cleanup();
    setConnectionStatus("disconnected");
  }, [cleanup]);

  const connect = useCallback(async () => {
    if (connectionStatus === "connected" || connectionStatus === "connecting") {
      return;
    }

    setErrors([]);
    setTranscriptEvents([]);
    setConnectionStatus("connecting");

    try {
      const sessionResponse = await fetch("/api/realtime/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ voice: "alloy" }),
      });

      const sessionPayload = (await sessionResponse.json()) as
        | RealtimeSessionMetadata
        | { error?: string };

      if (!sessionResponse.ok || !("clientSecret" in sessionPayload)) {
        throw new Error(
          "error" in sessionPayload && typeof sessionPayload.error === "string"
            ? sessionPayload.error
            : "Failed to fetch an ephemeral realtime session token.",
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const peerConnection = new RTCPeerConnection();
      const dataChannel = peerConnection.createDataChannel("oai-events");
      const remoteAudio = document.createElement("audio");
      const remoteStream = new MediaStream();

      peerConnection.addTransceiver("audio", { direction: "recvonly" });

      remoteAudio.autoplay = true;
      remoteAudio.setAttribute("playsinline", "true");
      remoteAudio.muted = false;
      remoteAudio.volume = 1;
      remoteAudio.style.display = "none";
      remoteAudio.srcObject = remoteStream;
      document.body.appendChild(remoteAudio);

      peerConnection.ontrack = (event) => {
        remoteStream.addTrack(event.track);
        void remoteAudio.play().catch((error: unknown) => {
          const message =
            error instanceof Error
              ? error.message
              : "The browser blocked autoplay for model audio.";
          pushError(`Model audio playback failed: ${message}`);
        });
      };

      peerConnection.onconnectionstatechange = () => {
        if (peerConnection.connectionState === "failed") {
          pushError("WebRTC connection failed.");
        }

        if (peerConnection.connectionState === "disconnected") {
          setConnectionStatus("disconnected");
        }
      };

      dataChannel.onopen = () => {
        setConnectionStatus("connected");
      };
      dataChannel.onerror = () => {
        pushError("Realtime data channel error.");
      };
      dataChannel.onmessage = (event) => {
        try {
          handleRealtimeEvent(JSON.parse(event.data) as RealtimeServerEvent);
        } catch {
          pushError("Received malformed realtime event payload.");
        }
      };

      for (const track of stream.getTracks()) {
        peerConnection.addTrack(track, stream);
      }

      const offer = await peerConnection.createOffer({
        offerToReceiveAudio: true,
      });
      await peerConnection.setLocalDescription(offer);

      const realtimeBaseUrl = normalizeBaseUrl(
        sessionPayload.realtimeBaseUrl || DEFAULT_REALTIME_BASE_URL,
      );
      const requestSdp = async (url: string) =>
        fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${sessionPayload.clientSecret}`,
            "Content-Type": "application/sdp",
          },
          body: offer.sdp,
        });

      const gaCallsUrl = `${realtimeBaseUrl}/realtime/calls`;
      const gaCallsWithModelUrl = `${realtimeBaseUrl}/realtime/calls?model=${encodeURIComponent(
        sessionPayload.model,
      )}`;

      let sdpResponse = await requestSdp(gaCallsUrl);
      if (!sdpResponse.ok) {
        sdpResponse = await requestSdp(gaCallsWithModelUrl);
      }

      if (!sdpResponse.ok) {
        throw new Error(
          `Realtime GA SDP exchange failed with status ${sdpResponse.status}.`,
        );
      }

      const answerSdp = await sdpResponse.text();
      await peerConnection.setRemoteDescription({
        type: "answer",
        sdp: answerSdp,
      });

      peerConnectionRef.current = peerConnection;
      dataChannelRef.current = dataChannel;
      localStreamRef.current = stream;
      remoteStreamRef.current = remoteStream;
      remoteAudioRef.current = remoteAudio;
    } catch (error) {
      cleanup();
      pushError(
        error instanceof Error ? error.message : "Unable to connect to the Realtime API.",
      );
    }
  }, [cleanup, connectionStatus, handleRealtimeEvent, pushError]);

  const mute = useCallback(() => {
    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = false;
    });
    setIsMuted(true);
  }, []);

  const unmute = useCallback(() => {
    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = true;
    });
    setIsMuted(false);
  }, []);

  return {
    connect,
    disconnect,
    mute,
    unmute,
    sendEvent,
    sendSessionUpdate,
    sendStageUpdate,
    connectionStatus,
    transcriptEvents,
    errors,
    isMuted,
  };
}