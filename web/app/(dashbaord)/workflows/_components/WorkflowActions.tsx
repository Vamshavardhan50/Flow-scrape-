"use client";

import TooltipWrapper from "@/components/TooltipWrapper";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { publishWorkflowAsTemplate } from "@/actions/templates";
import { useMutation } from "@tanstack/react-query";
import {
  Loader2Icon,
  MoreVerticalIcon,
  ShareIcon,
  TrashIcon,
} from "lucide-react";
import { Fragment, useState } from "react";
import { toast } from "sonner";
import DeleteWorkflowDialog from "./DeleteWorkflowDialog";

const CATEGORIES = [
  "general",
  "e-commerce",
  "real-estate",
  "jobs",
  "news",
  "social",
  "finance",
];

function WorkflowActions({
  workflowName,
  workflowId,
}: {
  workflowName: string;
  workflowId: string;
}) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showPublishTemplate, setShowPublishTemplate] = useState(false);
  const [templateName, setTemplateName] = useState(workflowName);
  const [templateDesc, setTemplateDesc] = useState("");
  const [templateCategory, setTemplateCategory] = useState("general");

  const publishMutation = useMutation({
    mutationFn: publishWorkflowAsTemplate,
    onSuccess: () => {
      toast.success("Published to Marketplace!", { id: "publish-template" });
      setShowPublishTemplate(false);
    },
    onError: (e: Error) => {
      toast.error(e.message ?? "Publish failed", { id: "publish-template" });
    },
  });

  return (
    <Fragment>
      <DeleteWorkflowDialog
        open={showDeleteDialog}
        setOpen={setShowDeleteDialog}
        workflowName={workflowName}
        workflowId={workflowId}
      />

      <Dialog
        open={showPublishTemplate}
        onOpenChange={(v) => {
          if (!publishMutation.isPending) setShowPublishTemplate(v);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShareIcon className="w-4 h-4" />
              Publish to Marketplace
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Template name</Label>
              <Input
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                disabled={publishMutation.isPending}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={templateDesc}
                onChange={(e) => setTemplateDesc(e.target.value)}
                className="resize-none"
                rows={3}
                disabled={publishMutation.isPending}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={templateCategory}
                onValueChange={setTemplateCategory}
                disabled={publishMutation.isPending}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c} className="capitalize">
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              className="w-full"
              onClick={() => {
                toast.loading("Publishing...", { id: "publish-template" });
                publishMutation.mutate({
                  workflowId,
                  name: templateName,
                  description: templateDesc,
                  category: templateCategory,
                  isPublic: true,
                });
              }}
              disabled={publishMutation.isPending || !templateName.trim()}
            >
              {publishMutation.isPending ? (
                <Loader2Icon className="animate-spin w-4 h-4 mr-2" />
              ) : (
                <ShareIcon className="w-4 h-4 mr-2" />
              )}
              Publish
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            <TooltipWrapper content="More actions">
              <div className="flex items-center justify-center w-full h-full">
                <MoreVerticalIcon size={18} />
              </div>
            </TooltipWrapper>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="flex items-center gap-2"
            onSelect={() => setShowPublishTemplate(true)}
          >
            <ShareIcon size={16} />
            Publish to Marketplace
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive flex items-center gap-2"
            onSelect={() => setShowDeleteDialog((prev) => !prev)}
          >
            <TrashIcon size={18} />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </Fragment>
  );
}

export default WorkflowActions;
