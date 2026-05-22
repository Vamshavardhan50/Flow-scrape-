"use client";

import { createBlankWorkflow } from "@/actions/aiWorkflow";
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
import { cn } from "@/lib/utils";
import { useMutation } from "@tanstack/react-query";
import { MicIcon, MicOffIcon, Loader2, SparklesIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

type SpeechRecognitionEvent = {
  results: { [i: number]: { [j: number]: { transcript: string } } };
  resultIndex: number;
};

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition: new () => SpeechRecognitionInstance;
  }
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

export default function VoiceWorkflowDialog() {
  const [open, setOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [workflowName, setWorkflowName] = useState("");
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const router = useRouter();

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setSupported(false);
      return;
    }
    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let final = "";
      let interim = "";
      for (
        let i = event.resultIndex;
        i < Object.keys(event.results).length;
        i++
      ) {
        const result = event.results[i];
        if (result[0]) {
          const t = result[0].transcript;
          // Check if final (result has isFinal property)
          const isFinal = (result as unknown as { isFinal: boolean }).isFinal;
          if (isFinal) {
            final += t;
          } else {
            interim += t;
          }
        }
      }
      if (final) setTranscript((prev) => prev + " " + final);
      setInterimText(interim);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;
  }, []);

  function toggleListening() {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setTranscript("");
      setInterimText("");
      recognitionRef.current.start();
      setIsListening(true);
    }
  }

  const { mutate, isPending } = useMutation({
    mutationFn: ({ transcript, name }: { transcript: string; name: string }) =>
      createBlankWorkflow(name),
    onSuccess: ({ workflowId }, { transcript }) => {
      setOpen(false);
      router.push(
        `/workflow/editor/${workflowId}?ai=1&prompt=${encodeURIComponent(transcript)}`,
      );
    },
    onError: (e: Error) => {
      toast.error(e.message ?? "Could not create workflow", {
        id: "voice-gen",
      });
    },
  });

  function handleGenerate() {
    const finalText = transcript.trim();
    if (!finalText || !workflowName.trim()) return;
    mutate({ transcript: finalText, name: workflowName.trim() });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!isPending) {
          if (!v && isListening) recognitionRef.current?.stop();
          setOpen(v);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <MicIcon className="w-4 h-4 text-rose-400" />
          Voice
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MicIcon className="w-5 h-5 text-rose-400" />
            Voice Workflow Creator
          </DialogTitle>
        </DialogHeader>

        {!supported && (
          <p className="text-sm text-destructive">
            Your browser does not support speech recognition. Try Chrome or
            Edge.
          </p>
        )}

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Workflow name</Label>
            <Input
              placeholder="e.g. Amazon Scraper"
              value={workflowName}
              onChange={(e) => setWorkflowName(e.target.value)}
              disabled={isPending}
            />
          </div>

          <div className="flex flex-col items-center gap-4 py-4">
            <button
              type="button"
              onClick={toggleListening}
              disabled={!supported || isPending}
              className={cn(
                "w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 border-4",
                isListening
                  ? "bg-rose-500/20 border-rose-500 animate-pulse shadow-lg shadow-rose-500/30"
                  : "bg-muted border-muted-foreground/30 hover:border-rose-400",
              )}
            >
              {isListening ? (
                <MicIcon className="w-8 h-8 text-rose-400" />
              ) : (
                <MicOffIcon className="w-8 h-8 text-muted-foreground" />
              )}
            </button>
            <p className="text-sm text-muted-foreground">
              {isListening
                ? "Listening... tap to stop"
                : "Tap to start speaking"}
            </p>
          </div>

          <div className="min-h-[80px] rounded-lg border bg-muted/40 p-3 text-sm">
            {transcript && (
              <span className="text-foreground">{transcript}</span>
            )}
            {interimText && (
              <span className="text-muted-foreground ml-1">{interimText}</span>
            )}
            {!transcript && !interimText && (
              <span className="text-muted-foreground">
                Your speech will appear here...
              </span>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                setTranscript("");
                setInterimText("");
              }}
              disabled={isPending || isListening}
            >
              Clear
            </Button>
            <Button
              className="flex-1 gap-2"
              onClick={handleGenerate}
              disabled={isPending || !transcript.trim() || !workflowName.trim()}
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <SparklesIcon className="w-4 h-4" />
              )}
              {isPending ? "Generating..." : "Generate"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
