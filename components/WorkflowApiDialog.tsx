"use client";

import { getWorkflowApiUrl } from "@/actions/workflow-api-key";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQuery } from "@tanstack/react-query";
import { CopyIcon, Loader2Icon, ZapIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface WorkflowApiDialogProps {
  workflowId: string;
}

export default function WorkflowApiDialog({
  workflowId,
}: WorkflowApiDialogProps) {
  const [open, setOpen] = useState(false);

  const keyQuery = useQuery({
    queryKey: ["workflow-api-key", workflowId],
    queryFn: () => getWorkflowApiUrl(workflowId),
    enabled: open,
    staleTime: Infinity,
  });

  const apiKey = keyQuery.data ?? null;
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const apiUrl = apiKey
    ? `${origin}/api/data/${workflowId}?key=${apiKey}`
    : null;

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="gap-1"
        onClick={() => setOpen(true)}
        title="Auto-generated Data API"
      >
        <ZapIcon className="w-3.5 h-3.5 text-amber-400" />
        API
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ZapIcon className="w-4 h-4 text-amber-400" />
              Auto-Generated Data API
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              This endpoint returns the latest completed execution results as
              JSON. Your API key is embedded in the URL — keep it private.
            </p>

            {keyQuery.isLoading && (
              <div className="flex items-center gap-2 text-muted-foreground text-sm py-2">
                <Loader2Icon className="w-4 h-4 animate-spin" />
                Generating API key...
              </div>
            )}

            {apiUrl && (
              <>
                <div className="space-y-1.5">
                  <Label>API Endpoint (GET)</Label>
                  <div className="flex gap-2">
                    <Input
                      readOnly
                      value={apiUrl}
                      className="font-mono text-xs"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => copy(apiUrl)}
                    >
                      <CopyIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="rounded-md bg-muted p-3 text-xs font-mono space-y-1">
                  <div className="text-muted-foreground">Example:</div>
                  <div className="text-foreground break-all">
                    {`curl "${apiUrl}"`}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>API Key only</Label>
                  <div className="flex gap-2">
                    <Input
                      readOnly
                      value={apiKey ?? ""}
                      className="font-mono text-xs"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => copy(apiKey ?? "")}
                    >
                      <CopyIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </>
            )}

            <p className="text-xs text-muted-foreground">
              Run your workflow at least once to see data returned from this
              endpoint.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
