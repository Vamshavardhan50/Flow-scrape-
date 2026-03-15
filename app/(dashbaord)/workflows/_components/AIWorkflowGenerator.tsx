"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { createBlankWorkflow } from "@/actions/aiWorkflow";

const EXAMPLES = [
  "Extract laptop names and prices from Amazon search results",
  "Scrape all job listings from a company careers page",
  "Get product reviews and ratings from an e-commerce site",
  "Extract contact information from a business directory",
  "Monitor a news site and collect article headlines daily",
];

export function AIWorkflowGenerator() {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleGenerate() {
    if (!prompt.trim()) {
      toast.error("Please describe what you want to scrape");
      return;
    }
    setLoading(true);
    try {
      const workflowName =
        name.trim() ||
        `AI: ${prompt.trim().slice(0, 40)}${prompt.length > 40 ? "…" : ""}`;
      const { workflowId } = await createBlankWorkflow(workflowName);
      setOpen(false);
      setPrompt("");
      setName("");
      router.push(
        `/workflow/editor/${workflowId}?ai=1&prompt=${encodeURIComponent(prompt)}`,
      );
    } catch (err: any) {
      toast.error("Could not create workflow", {
        description: err?.message ?? "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="gap-2 border-purple-500/50 text-purple-400 hover:bg-purple-500/10"
        >
          <Wand2 className="h-4 w-4" />
          Generate with AI
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-400" />
            AI Workflow Generator
          </DialogTitle>
          <DialogDescription>
            Describe what you want to scrape in plain English. The AI will build
            the complete workflow for you.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          {/* Prompt */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ai-prompt">What do you want to scrape?</Label>
            <Textarea
              id="ai-prompt"
              placeholder="e.g. Extract all laptop names, prices, and ratings from Amazon search results for 'gaming laptop'"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="resize-none"
              disabled={loading}
            />
          </div>

          {/* Optional name */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ai-name">
              Workflow name{" "}
              <span className="text-muted-foreground text-xs">(optional)</span>
            </Label>
            <Input
              id="ai-name"
              placeholder="Leave blank to auto-generate"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
            />
          </div>

          {/* Example prompts */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-muted-foreground text-xs">
              Try an example:
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  disabled={loading}
                  onClick={() => setPrompt(ex)}
                  className="text-xs px-2 py-1 rounded-full border border-border hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                >
                  {ex.slice(0, 38)}…
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={loading || !prompt.trim()}
            className="w-full gap-2 bg-purple-600 hover:bg-purple-700"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating workflow…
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
