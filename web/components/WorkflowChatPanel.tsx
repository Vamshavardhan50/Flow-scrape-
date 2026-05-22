"use client";

import { chatWithWorkflow, getChatHistory } from "@/actions/ai-workflow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { AppNode } from "@/lib/types";
import { useReactFlow, Edge } from "@xyflow/react";
import { BotIcon, Loader2Icon, SendIcon, UserIcon, XIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

interface WorkflowChatPanelProps {
  workflowId: string;
  onClose: () => void;
}

export default function WorkflowChatPanel({
  workflowId,
  onClose,
}: WorkflowChatPanelProps) {
  const { getNodes, getEdges, setNodes, setEdges } = useReactFlow();
  const [input, setInput] = useState("");
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  const [isApplyingUpdate, startWorkflowUpdate] = useTransition();
  const scrollRef = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();

  const historyQuery = useQuery({
    queryKey: ["chat-history", workflowId],
    queryFn: () => getChatHistory(workflowId),
  });

  useEffect(() => {
    if (historyQuery.data) {
      setLocalMessages(
        historyQuery.data.map((m) => ({
          id: m.id,
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      );
    }
  }, [historyQuery.data]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [localMessages]);

  const { mutate, isPending } = useMutation({
    mutationFn: ({
      message,
      definition,
    }: {
      message: string;
      definition: string;
    }) =>
      chatWithWorkflow({ workflowId, message, currentDefinition: definition }),
    onSuccess: (result) => {
      const assistantMsg: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: result.response,
      };
      setLocalMessages((prev) => [...prev, assistantMsg]);

      if (result.workflow?.nodes && result.workflow?.edges) {
        const workflowDefinition = result.workflow;

        startWorkflowUpdate(() => {
          setNodes(workflowDefinition.nodes as AppNode[]);
          setEdges(workflowDefinition.edges as Edge[]);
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

      qc.invalidateQueries({ queryKey: ["chat-history", workflowId] });
    },
    onError: (e: Error) => {
      toast.error(e.message ?? "Chat failed");
    },
  });

  const handleSend = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed || isPending || isApplyingUpdate) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: trimmed,
    };
    setLocalMessages((prev) => [...prev, userMsg]);
    setInput("");

    const definition = JSON.stringify({
      nodes: getNodes(),
      edges: getEdges(),
    });

    mutate({ message: trimmed, definition });
  }, [input, isPending, isApplyingUpdate, getNodes, getEdges, mutate]);

  return (
    <div className="flex flex-col w-80 min-w-80 border-l bg-background h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b">
        <div className="flex items-center gap-2">
          <BotIcon className="w-4 h-4 text-purple-400" />
          <span className="text-sm font-semibold">AI Chat</span>
          {isApplyingUpdate && (
            <span className="text-[10px] text-muted-foreground">
              syncing...
            </span>
          )}
        </div>
        <Button size="icon" variant="ghost" onClick={onClose}>
          <XIcon className="w-4 h-4" />
        </Button>
      </div>

      <ScrollArea
        className="flex-1 px-3 py-2"
        ref={scrollRef as React.RefObject<HTMLDivElement>}
      >
        <div className="space-y-3">
          {localMessages.length === 0 && (
            <div className="text-xs text-muted-foreground text-center py-6 px-2">
              Ask me to modify this workflow. Try:{" "}
              <em>&quot;add a filter step&quot;</em> or{" "}
              <em>&quot;send results to my webhook&quot;</em>
            </div>
          )}
          {localMessages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                "flex gap-2",
                msg.role === "user" ? "flex-row-reverse" : "flex-row",
              )}
            >
              <div className="flex-shrink-0 mt-0.5">
                {msg.role === "user" ? (
                  <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                    <UserIcon className="w-3 h-3 text-primary-foreground" />
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-full bg-purple-500/20 flex items-center justify-center">
                    <BotIcon className="w-3 h-3 text-purple-400" />
                  </div>
                )}
              </div>
              <div
                className={cn(
                  "max-w-[220px] rounded-lg px-3 py-2 text-xs",
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground",
                )}
              >
                {msg.content}
              </div>
            </div>
          ))}
          {(isPending || isApplyingUpdate) && (
            <div className="flex gap-2">
              <div className="w-6 h-6 rounded-full bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                <BotIcon className="w-3 h-3 text-purple-400" />
              </div>
              <div className="bg-muted rounded-lg px-3 py-2">
                <Loader2Icon className="w-3 h-3 animate-spin" />
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-3 border-t flex gap-2">
        <Input
          placeholder="e.g. Add a webhook output..."
          className="text-xs h-8"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          disabled={isPending || isApplyingUpdate}
        />
        <Button
          size="icon"
          className="h-8 w-8 flex-shrink-0"
          onClick={handleSend}
          disabled={isPending || isApplyingUpdate || !input.trim()}
        >
          {isPending || isApplyingUpdate ? (
            <Loader2Icon className="w-3 h-3 animate-spin" />
          ) : (
            <SendIcon className="w-3 h-3" />
          )}
        </Button>
      </div>
    </div>
  );
}
