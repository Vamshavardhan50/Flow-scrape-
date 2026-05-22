"use client";

import { createBlankWorkflow } from "@/actions/aiWorkflow";
import CustomDialogHeader from "@/components/CustomDialogHeader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMutation } from "@tanstack/react-query";
import { Loader2, SparklesIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export default function AiWorkflowDialog() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [prompt, setPrompt] = useState("");
  const router = useRouter();

  const { mutate, isPending, error, reset } = useMutation({
    mutationFn: async (vars: { name: string; prompt: string }) => {
      console.log("%c[AiDialog] 2. mutationFn called — calling createBlankWorkflow", "color:#a855f7;font-weight:bold", { name: vars.name });
      const { workflowId } = await createBlankWorkflow(vars.name);
      console.log("%c[AiDialog] 3. createBlankWorkflow returned workflowId:", "color:#22c55e;font-weight:bold", workflowId);
      return { workflowId, prompt: vars.prompt };
    },
    onSuccess: ({ workflowId, prompt }) => {
      const url = `/workflow/editor/${workflowId}?ai=1&prompt=${encodeURIComponent(prompt)}`;
      console.log("%c[AiDialog] 4. onSuccess — navigating to:", "color:#22c55e;font-weight:bold", url);
      setOpen(false);
      router.push(url);
    },
    onError: (e: Error) => {
      console.error("%c[AiDialog] ERROR in mutationFn:", "color:#ef4444;font-weight:bold", e);
      toast.error(e.message || "Could not create workflow", {
        id: "ai-create",
        duration: 5000,
      });
    },
  });

  function handleGenerate() {
    console.log("%c[AiDialog] 1. handleGenerate clicked", "color:#a855f7;font-weight:bold", { name: name.trim(), prompt: prompt.trim(), nameEmpty: !name.trim(), promptEmpty: !prompt.trim() });
    if (!name.trim() || !prompt.trim()) {
      console.warn("[AiDialog] BLOCKED — name or prompt is empty");
      return;
    }
    reset();
    mutate({ name: name.trim(), prompt: prompt.trim() });
  }

  function handleClose(v: boolean) {
    if (isPending) return;
    setOpen(v);
    if (!v) {
      setName("");
      setPrompt("");
      reset();
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <SparklesIcon className="w-4 h-4 text-purple-400" />
          AI Generate
        </Button>
      </DialogTrigger>

      <DialogContent className="px-0 sm:max-w-lg">
        <CustomDialogHeader
          icon={SparklesIcon}
          title="Generate with AI"
          subTitle="Describe what you want to scrape — editor opens instantly and builds live"
        />

        <div className="px-6 pb-6 space-y-4">
          {error && !isPending && (
            <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-3">
              {error.message}
            </p>
          )}

          <div className="space-y-2">
            <Label htmlFor="ai-name">
              Workflow name{" "}
              <span className="text-primary text-xs">(required)</span>
            </Label>
            <Input
              id="ai-name"
              placeholder="e.g. Amazon Laptop Prices"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isPending}
              onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ai-prompt">
              What should this workflow do?{" "}
              <span className="text-primary text-xs">(required)</span>
            </Label>
            <Textarea
              id="ai-prompt"
              placeholder="e.g. Go to amazon.com, search for laptops, extract the name and price of each result"
              className="resize-none min-h-[110px]"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isPending}
            />
            <p className="text-xs text-muted-foreground">
              Be specific — mention the URL and what data to extract.
            </p>
          </div>

          <Button
            type="button"
            className="w-full"
            onClick={handleGenerate}
            disabled={isPending || !name.trim() || !prompt.trim()}
          >
            {isPending ? (
              <>
                <Loader2 className="animate-spin w-4 h-4 mr-2" />
                Creating workspace...
              </>
            ) : (
              <>
                <SparklesIcon className="w-4 h-4 mr-2" />
                Generate Workflow
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
