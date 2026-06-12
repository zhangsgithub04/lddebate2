import { NextResponse } from "next/server";

export const runtime = "nodejs";

const DEFAULT_OPENAI_REALTIME_BASE_URL = "https://api.openai.com/v1";

function normalizeBaseUrl(input: string): string {
  return input.replace(/\/+$/, "");
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_REALTIME_MODEL || "gpt-realtime";
  const realtimeBaseUrl = normalizeBaseUrl(
    process.env.OPENAI_REALTIME_BASE_URL?.trim() || DEFAULT_OPENAI_REALTIME_BASE_URL,
  );
  const clientSecretsUrl = `${realtimeBaseUrl}/realtime/client_secrets`;

  if (!apiKey) {
    return NextResponse.json(
      {
        error: "OPENAI_API_KEY is not configured on the server.",
      },
      { status: 500 },
    );
  }

  let requestedVoice = "alloy";

  try {
    const body = (await request.json()) as { voice?: string };
    if (typeof body.voice === "string" && body.voice.trim()) {
      requestedVoice = body.voice.trim();
    }
  } catch {
    requestedVoice = "alloy";
  }

  try {
    const upstreamResponse = await fetch(clientSecretsUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        session: {
          type: "realtime",
          model,
          audio: {
            output: {
              voice: requestedVoice,
            },
            input: {
              turn_detection: {
                type: "server_vad",
                create_response: false,
                interrupt_response: false,
              },
              transcription: {
                model: "gpt-4o-mini-transcribe",
              },
            },
          },
          output_modalities: ["audio"],
        },
      }),
      cache: "no-store",
    });

    const payloadText = await upstreamResponse.text();
    const payload = payloadText ? (JSON.parse(payloadText) as Record<string, unknown>) : {};

    if (!upstreamResponse.ok) {
      const message =
        typeof payload.error === "object" &&
        payload.error !== null &&
        "message" in payload.error &&
        typeof payload.error.message === "string"
          ? payload.error.message
          : "OpenAI Realtime GA session creation failed.";

      return NextResponse.json(
        {
          error: message,
          model,
          realtimeBaseUrl,
          status: upstreamResponse.status,
        },
        { status: upstreamResponse.status >= 500 ? 502 : upstreamResponse.status },
      );
    }

    const nestedClientSecret =
      typeof payload.client_secret === "object" && payload.client_secret !== null
        ? (payload.client_secret as Record<string, unknown>)
        : null;
    const session =
      typeof payload.session === "object" && payload.session !== null
        ? (payload.session as Record<string, unknown>)
        : null;

    const clientSecret =
      (nestedClientSecret && typeof nestedClientSecret.value === "string"
        ? nestedClientSecret.value
        : null) || (typeof payload.value === "string" ? payload.value : null);

    const expiresAt =
      (nestedClientSecret && typeof nestedClientSecret.expires_at === "number"
        ? nestedClientSecret.expires_at
        : null) || (typeof payload.expires_at === "number" ? payload.expires_at : null);

    if (!clientSecret) {
      return NextResponse.json(
        {
          error: "OpenAI returned a session payload without an ephemeral client secret.",
          model,
          realtimeBaseUrl,
          payloadKeys: Object.keys(payload),
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      clientSecret,
      expiresAt,
      model:
        (typeof payload.model === "string" && payload.model.trim()
          ? payload.model
          : null) ||
        (session && typeof session.model === "string" && session.model.trim()
          ? session.model
          : null) ||
        model,
      sessionId:
        (typeof payload.id === "string" && payload.id.trim() ? payload.id : null) ||
        (session && typeof session.id === "string" && session.id.trim()
          ? session.id
          : null) ||
        "unknown",
      voice:
        typeof payload.voice === "string" && payload.voice.trim()
          ? payload.voice
          : session &&
              typeof session.audio === "object" &&
              session.audio !== null &&
              "output" in session.audio &&
              typeof session.audio.output === "object" &&
              session.audio.output !== null &&
              "voice" in session.audio.output &&
              typeof session.audio.output.voice === "string" &&
              session.audio.output.voice.trim()
            ? session.audio.output.voice
          : requestedVoice,
      realtimeBaseUrl,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error";

    return NextResponse.json(
      {
        error: `Unable to create a realtime session: ${message}`,
        model,
        realtimeBaseUrl,
      },
      { status: 500 },
    );
  }
}