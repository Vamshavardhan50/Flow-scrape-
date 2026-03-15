"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Mic, MicOff, Loader2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { generateWorkflowFromVoice } from "@/actions/ai-workflow";
import { cn } from "@/lib/utils";

// Web Speech API types
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}
declare class SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: Event) => void) | null;
  onend: (() => void) | null;
}
declare const webkitSpeechRecognition: typeof SpeechRecognition;

type RecordingState = "idle" | "recording" | "processing";

export function VoiceWorkflowCreator() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<RecordingState>("idle");
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [name, setName] = useState("");
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const router = useRouter();

  const isSupported =
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  const startRecording = useCallback(() => {
    if (!isSupported) {
      toast.error("Your browser does not support voice input");
      return;
    }
    const SR =
      window.SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    const recognition = new SR() as unknown as SpeechRecognition;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (e: SpeechRecognitionEvent) => {
      let finalText = "";
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript + " ";
        } else {
          interimText += result[0].transcript;
        }
      }
      if (finalText) setTranscript((prev) => (prev + finalText).trimStart());
      setInterim(interimText);
    };

    recognition.onerror = () => {
      toast.error("Voice recognition error — please try again");
      setState("idle");
    };

    recognition.onend = () => {
      setInterim("");
      if (state === "recording") setState("idle");
    };

    recognitionRef.current = recognition;
    recognition.start();
    setState("recording");
  }, [isSupported, state]);

  const stopRecording = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setState("idle");
  }, []);

  async function handleGenerate() {
    const finalPrompt = (transcript + " " + interim).trim();
    if (!finalPrompt) {
      toast.error("No voice input detected");
      return;
    }
    if (!name.trim()) {
      toast.error("Please enter a workflow name");
      return;
    }
    stopRecording();
    setState("processing");
    try {
      await generateWorkflowFromVoice({
        transcript: finalPrompt,
        name: name.trim(),
      });
      toast.success("Workflow created from voice!");
      setOpen(false);
      setTranscript("");
      setName("");
    } catch (err: any) {
      toast.error(err?.message ?? "Generation failed");
    } finally {
      setState("idle");
    }
  }

  function handleClose(v: boolean) {
    if (state === "processing") return;
    if (!v) stopRecording();
    setOpen(v);
    setTranscript("");
    setInterim("");
    setName("");
  }

  const displayText = transcript + (interim ? ` ${interim}` : "");

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="gap-2 border-blue-500/50 text-blue-400 hover:bg-blue-500/10"
        >
          <Mic className="h-4 w-4" />
          Voice Command
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mic className="h-5 w-5 text-blue-400" />
            Voice Workflow Creator
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          {/* Microphone button */}
          <div className="flex flex-col items-center gap-3 py-4">
            <button
              type="button"
              disabled={state === "processing" || !isSupported}
              onClick={state === "recording" ? stopRecording : startRecording}
              className={cn(
                "relative rounded-full p-6 transition-all duration-200",
                "border-2 focus:outline-none focus:ring-2 focus:ring-blue-500",
                state === "recording"
                  ? "bg-red-500/20 border-red-500 animate-pulse"
                  : "bg-blue-500/10 border-blue-500/50 hover:bg-blue-500/20",
                state === "processing" && "opacity-50 cursor-not-allowed",
              )}
            >
              {state === "processing" ? (
                <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
              ) : state === "recording" ? (
                <MicOff className="h-8 w-8 text-red-400" />
              ) : (
                <Mic className="h-8 w-8 text-blue-400" />
              )}
              {state === "recording" && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                </span>
              )}
            </button>
            <p className="text-sm text-muted-foreground">
              {!isSupported
                ? "Voice not supported in this browser"
                : state === "recording"
                  ? "Recording… speak now"
                  : state === "processing"
                    ? "Generating workflow…"
                    : "Click to start speaking"}
            </p>
          </div>

          {/* Transcript display */}
          <div className="min-h-[80px] rounded-md border bg-muted/50 p-3 text-sm">
            {displayText || (
              <span className="text-muted-foreground italic">
                Your speech will appear here…
              </span>
            )}
            {interim && (
              <span className="text-muted-foreground ml-1">{interim}</span>
            )}
          </div>

          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="voice-name">Workflow name</Label>
            <Input
              id="voice-name"
              placeholder="e.g. Amazon Price Monitor"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={state === "processing"}
            />
          </div>

          <Button
            onClick={handleGenerate}
            disabled={
              state === "processing" || !displayText.trim() || !name.trim()
            }
            className="w-full gap-2"
          >
            {state === "processing" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Building workflow…
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" />
                Generate Workflow
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
