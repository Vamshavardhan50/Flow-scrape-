import { auth } from "@clerk/nextjs/server";
import { jsonError, jsonOk } from "@/lib/backend/api-response";
import { checkRateLimit } from "@/lib/backend/rate-limit";
import OpenAI from "openai";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return jsonError(401, "UNAUTHORIZED", "Unauthorized");
  }

  try {
    const rateLimit = checkRateLimit(`voice-transcript:${userId}`, {
      max: 20,
      windowMs: 60_000,
    });

    if (!rateLimit.allowed) {
      return jsonError(429, "RATE_LIMITED", "Too many transcription requests");
    }

    const formData = (await req.formData()) as unknown as {
      get: (name: string) => FormDataEntryValue | null;
    };
    const audioEntry = formData.get("audio");
    const audioFile = audioEntry instanceof File ? audioEntry : null;

    if (!audioFile) {
      return jsonError(400, "AUDIO_REQUIRED", "No audio file provided");
    }

    if (audioFile.size === 0) {
      return jsonError(400, "AUDIO_EMPTY", "Audio file is empty");
    }

    // Use the user's stored OpenAI credential or fall back to env key
    const credential = await prisma.credential.findFirst({
      where: { userId, name: { contains: "openai" } },
    });

    let apiKey = process.env.OPENAI_API_KEY ?? "";
    if (credential) {
      const { symmetricDecrypt } = await import("@/lib/credential");
      apiKey = symmetricDecrypt(credential.value);
    }

    if (!apiKey) {
      return jsonError(
        422,
        "OPENAI_KEY_MISSING",
        "No OpenAI API key configured",
      );
    }

    const openai = new OpenAI({ apiKey });

    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: "whisper-1",
      language: "en",
    });

    return jsonOk({ transcript: transcription.text });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Transcription failed";
    return jsonError(500, "TRANSCRIPTION_FAILED", message);
  }
}
