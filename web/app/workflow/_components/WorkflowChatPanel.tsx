"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { chatWithWorkflow, getChatHistory } from "@/actions/ai-workflow";
import {
  Loader2,
  MessageSquare,
  Send,
  X,
  BotIcon,
  UserIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Msg = {
  role: "user" | "assistant";
  content: string;
  id: string;
};

interface WorkflowChatPanelProps {
  workflowId: string;
  currentDefinition: string;
  onWorkflowUpdate: (newDefinition: {
    nodes: unknown[];
    edges: unknown[];
  }) => void;
}

export default function WorkflowChatPanel({
  workflowId,
  currentDefinition,
  onWorkflowUpdate,
}: WorkflowChatPanelProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [localMsgs, setLocalMsgs] = useState<Msg[]>([]);
  const [isApplyingUpdate, startWorkflowUpdate] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);

  const history = useQuery({
    queryKey: ["chatHistory", workflowId],
    queryFn: () => getChatHistory(workflowId),
    enabled: open,
  });

  useEffect(() => {
    if (history.data) {
      setLocalMsgs(
        history.data.map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
          id: m.id,
        })),
      );
    }
  }, [history.data]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMsgs]);

  const { mutate, isPending } = useMutation({
    mutationFn: (message: string) =>
      chatWithWorkflow({ workflowId, message, currentDefinition }),
    onSuccess: (result) => {
      const assistantMsg: Msg = {
        role: "assistant",
        content: result.response,
        id: crypto.randomUUID(),
      };
      setLocalMsgs((prev) => [...prev, assistantMsg]);

      if (result.workflow) {
        startWorkflowUpdate(() => {
          onWorkflowUpdate(result.workflow as any);
        });

        const sourceLabel =
          result.meta?.source === "agent-fast-path"
            ? "Fast agent"
            : result.meta?.source === "agent-cache"
              ? "Cache hit"
              : "AI model";

        toast.success(
          `Workflow updated (${sourceLabel}${typeof result.meta?.latencyMs === "number" ? `, ${result.meta.latencyMs}ms` : ""})`,
        );
      } else if (result.meta?.source === "agent-cache") {
        toast.success("Served from fast cache");
      }
    },
    onError: (e: Error) => {
      toast.error(e.message ?? "Chat error");
    },
  });

  function handleSend() {
    const msg = input.trim();
    if (!msg || isPending || isApplyingUpdate) return;
    setLocalMsgs((prev) => [
      ...prev,
      { role: "user", content: msg, id: crypto.randomUUID() },
    ]);
    setInput("");
    mutate(msg);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <>
      {/* Toggle button */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "gap-2 absolute bottom-4 right-4 z-10 shadow-lg",
          open && "bg-primary text-primary-foreground",
        )}
      >
        {open ? (
          <X className="h-4 w-4" />
        ) : (
          <MessageSquare className="h-4 w-4" />
        )}
        {open ? "Close chat" : "AI Assistant"}
      </Button>

      {/* Panel */}
      {open && (
        <div className="absolute bottom-16 right-4 z-10 w-[360px] h-[480px] flex flex-col rounded-xl border bg-background shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center gap-2 px-4 py-3 border-b bg-muted/50">
            <BotIcon className="h-5 w-5 text-purple-400" />
            <div>
              <p className="text-sm font-semibold">Workflow AI Assistant</p>
              <p className="text-xs text-muted-foreground">
                Ask me to modify this workflow
              </p>
            </div>
            {isApplyingUpdate && (
              <span className="ml-auto text-[11px] text-muted-foreground">
                Syncing graph...
              </span>
            )}
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 px-3 py-3">
            {localMsgs.length === 0 && !history.isLoading && (
              <div className="flex flex-col gap-2 text-center text-muted-foreground text-sm py-8">
                <BotIcon className="h-8 w-8 mx-auto text-purple-400 opacity-60" />
                <p>Ask me to change your workflow.</p>
                <div className="flex flex-col gap-1 mt-2">
                  {[
                    "Add a filter for prices under $500",
                    "Schedule this workflow daily at 9am",
                    "Export results to webhook",
                    "Add a scroll step before extraction",
                  ].map((ex) => (
                    <button
                      key={ex}
                      onClick={() => setInput(ex)}
                      className="text-xs px-2 py-1 rounded border border-border hover:bg-muted transition-colors text-left"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {localMsgs.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex gap-2 mb-3",
                  m.role === "user" ? "flex-row-reverse" : "flex-row",
                )}
              >
                <div
                  className={cn(
                    "flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs mt-0.5",
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-purple-500/20 text-purple-400",
                  )}
                >
                  {m.role === "user" ? (
                    <UserIcon className="h-3.5 w-3.5" />
                  ) : (
                    <BotIcon className="h-3.5 w-3.5" />
                  )}
                </div>
                <div
                  className={cn(
                    "max-w-[80%] rounded-xl px-3 py-2 text-sm",
                    m.role === "user"
                      ? "bg-primary text-primary-foreground rounded-tr-none"
                      : "bg-muted rounded-tl-none",
                  )}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {(isPending || isApplyingUpdate) && (
              <div className="flex gap-2 mb-3">
                <div className="h-6 w-6 flex items-center justify-center rounded-full bg-purple-500/20 text-purple-400">
                  <BotIcon className="h-3.5 w-3.5" />
                </div>
                <div className="bg-muted rounded-xl rounded-tl-none px-3 py-2 flex items-center gap-1">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    {isApplyingUpdate ? "Applying update..." : "Thinking..."}
                  </span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </ScrollArea>

          {/* Input */}
          <div className="border-t px-3 py-2 flex gap-2 items-end">
            <Textarea
              className="text-sm resize-none min-h-[36px] max-h-[120px]"
              placeholder="e.g. Add a price filter…"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isPending || isApplyingUpdate}
            />
            <Button
              size="icon"
              className="flex-shrink-0 h-9 w-9"
              onClick={handleSend}
              disabled={isPending || isApplyingUpdate || !input.trim()}
            >
              {isPending || isApplyingUpdate ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
