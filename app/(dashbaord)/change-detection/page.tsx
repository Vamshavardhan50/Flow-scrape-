"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  checkJobForChanges,
  createChangeDetectionJob,
  deleteChangeDetectionJob,
  getChangeDetectionJobs,
  toggleChangeDetectionJob,
} from "@/actions/changeDetection";
import { getWorkflowsForUser } from "@/actions/workflows";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EyeIcon,
  Loader2Icon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

type Job = Awaited<ReturnType<typeof getChangeDetectionJobs>>[number];

const INTERVALS = [
  { label: "Every 15 minutes", value: 900 },
  { label: "Every 30 minutes", value: 1800 },
  { label: "Every hour", value: 3600 },
  { label: "Every 6 hours", value: 21600 },
  { label: "Every 12 hours", value: 43200 },
  { label: "Every 24 hours", value: 86400 },
];

function AddJobDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [selector, setSelector] = useState("");
  const [workflowId, setWorkflowId] = useState("");
  const [interval, setInterval] = useState(3600);

  const workflowsQuery = useQuery({
    queryKey: ["workflows"],
    queryFn: getWorkflowsForUser,
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: createChangeDetectionJob,
    onSuccess: () => {
      toast.success("Change detection job created");
      setOpen(false);
      setUrl("");
      setSelector("");
      setWorkflowId("");
      onSuccess();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <PlusIcon className="h-4 w-4" />
          Add Monitor
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Monitor Website for Changes</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1.5">
            <Label>URL to monitor</Label>
            <Input
              placeholder="https://example.com/products"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>
              CSS Selector{" "}
              <span className="text-muted-foreground text-xs">(optional)</span>
            </Label>
            <Input
              placeholder=".product-price or #main-content"
              value={selector}
              onChange={(e) => setSelector(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Narrow monitoring to a specific element. Leave blank to monitor
              the whole page.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Linked workflow</Label>
            <Select value={workflowId} onValueChange={setWorkflowId}>
              <SelectTrigger>
                <SelectValue placeholder="Select workflow (optional)" />
              </SelectTrigger>
              <SelectContent>
                {workflowsQuery.data?.map((w) => (
                  <SelectItem key={w.id} value={w.id}>
                    {w.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Check interval</Label>
            <Select
              value={String(interval)}
              onValueChange={(v) => setInterval(Number(v))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INTERVALS.map((iv) => (
                  <SelectItem key={iv.value} value={String(iv.value)}>
                    {iv.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={() =>
              createMutation.mutate({
                url,
                workflowId: workflowId || "none",
                selector: selector || undefined,
                checkInterval: interval,
              })
            }
            disabled={!url.trim() || createMutation.isPending}
            className="w-full"
          >
            {createMutation.isPending ? (
              <Loader2Icon className="h-4 w-4 animate-spin" />
            ) : (
              "Start Monitoring"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function JobCard({ job }: { job: Job }) {
  const qc = useQueryClient();
  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["change-detection-jobs"] });

  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      toggleChangeDetectionJob(id, enabled),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteChangeDetectionJob,
    onSuccess: () => {
      toast.success("Monitor deleted");
      invalidate();
    },
  });

  const checkMutation = useMutation({
    mutationFn: checkJobForChanges,
    onSuccess: (result) => {
      if (result.changed) {
        toast.success("Change detected! Notification sent.");
      } else {
        toast.info("No changes detected.");
      }
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const intervalLabel =
    INTERVALS.find((i) => i.value === job.checkInterval)?.label ??
    `${job.checkInterval}s`;

  return (
    <Card className={!job.enabled ? "opacity-60" : ""}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-sm truncate">{job.url}</CardTitle>
            {job.selector && (
              <CardDescription className="text-xs mt-0.5">
                Selector: <code>{job.selector}</code>
              </CardDescription>
            )}
          </div>
          <Switch
            checked={job.enabled}
            onCheckedChange={(v) =>
              toggleMutation.mutate({ id: job.id, enabled: v })
            }
          />
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground mb-3">
          <Badge variant="outline" className="text-xs">
            {intervalLabel}
          </Badge>
          {job.lastChecked && (
            <span>
              Checked{" "}
              {formatDistanceToNow(new Date(job.lastChecked), {
                addSuffix: true,
              })}
            </span>
          )}
          {job.lastChanged && (
            <Badge variant="secondary" className="text-xs text-yellow-600">
              Changed{" "}
              {formatDistanceToNow(new Date(job.lastChanged), {
                addSuffix: true,
              })}
            </Badge>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 gap-2 text-xs"
            onClick={() => checkMutation.mutate(job.id)}
            disabled={checkMutation.isPending}
          >
            {checkMutation.isPending ? (
              <Loader2Icon className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCwIcon className="h-3 w-3" />
            )}
            Check now
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive"
            onClick={() => deleteMutation.mutate(job.id)}
          >
            <Trash2Icon className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ChangeDetectionPage() {
  const qc = useQueryClient();

  const jobsQuery = useQuery({
    queryKey: ["change-detection-jobs"],
    queryFn: getChangeDetectionJobs,
  });

  const jobs = jobsQuery.data ?? [];

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-start justify-between">
        <div className="flex flex-col">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <EyeIcon className="w-7 h-7" />
            Change Detection
          </h1>
          <p className="text-muted-foreground">
            Monitor websites for content changes and get notified automatically
          </p>
        </div>
        <AddJobDialog
          onSuccess={() =>
            qc.invalidateQueries({ queryKey: ["change-detection-jobs"] })
          }
        />
      </div>

      {jobsQuery.isLoading && (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2Icon className="h-4 w-4 animate-spin" />
          Loading monitors...
        </div>
      )}

      {!jobsQuery.isLoading && jobs.length === 0 && (
        <Card className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
          <EyeIcon className="h-12 w-12 opacity-30" />
          <p>No monitors yet</p>
          <p className="text-sm">
            Add a URL to start monitoring it for changes.
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {jobs.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>
    </div>
  );
}
