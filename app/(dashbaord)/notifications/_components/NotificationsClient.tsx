"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getNotifications,
  markAllRead,
  markRead,
  deleteNotification,
} from "@/actions/notifications";
import { format } from "date-fns";
import {
  BellIcon,
  CheckCheckIcon,
  Trash2Icon,
  CheckIcon,
  XCircleIcon,
  InfoIcon,
  AlertTriangleIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { toast } from "sonner";

type Notification = Awaited<ReturnType<typeof getNotifications>>[number];

function typeIcon(type: string) {
  if (type === "success")
    return <CheckIcon className="h-4 w-4 text-emerald-500" />;
  if (type === "error")
    return <XCircleIcon className="h-4 w-4 text-destructive" />;
  if (type === "warning")
    return <AlertTriangleIcon className="h-4 w-4 text-yellow-500" />;
  return <InfoIcon className="h-4 w-4 text-blue-400" />;
}

export default function NotificationsClient({
  initialNotifications,
}: {
  initialNotifications: Notification[];
}) {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["notifications-page"],
    queryFn: () => getNotifications(),
    initialData: initialNotifications,
  });

  const markAllMutation = useMutation({
    mutationFn: markAllRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications-page"] });
      qc.invalidateQueries({ queryKey: ["notif-count"] });
      toast.success("All notifications marked as read");
    },
  });

  const markOneMutation = useMutation({
    mutationFn: markRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications-page"] });
      qc.invalidateQueries({ queryKey: ["notif-count"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteNotification,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications-page"] });
      qc.invalidateQueries({ queryKey: ["notif-count"] });
      toast.success("Notification deleted");
    },
  });

  const notifications = query.data ?? [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="flex flex-col gap-4 max-w-2xl">
      {/* Header actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Badge variant="secondary">{unreadCount} unread</Badge>
          )}
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending}
          >
            <CheckCheckIcon className="h-4 w-4" />
            Mark all read
          </Button>
        )}
      </div>

      {notifications.length === 0 && (
        <Card className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
          <BellIcon className="h-10 w-10 opacity-30" />
          <p className="text-sm">No notifications yet</p>
          <p className="text-xs">
            Notifications appear here when workflows complete or fail.
          </p>
        </Card>
      )}

      <div className="flex flex-col gap-2">
        {notifications.map((n) => (
          <Card
            key={n.id}
            className={cn(
              "flex items-start gap-3 p-4 transition-colors",
              !n.read && "border-primary/30 bg-primary/5",
            )}
          >
            <div className="mt-0.5 flex-shrink-0">{typeIcon(n.type)}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p
                  className={cn(
                    "text-sm font-medium",
                    n.read && "text-muted-foreground",
                  )}
                >
                  {n.title}
                </p>
                <span className="text-xs text-muted-foreground flex-shrink-0">
                  {format(new Date(n.createdAt), "MMM d, h:mm a")}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {n.message}
              </p>
              {n.executionId && n.workflowId && (
                <Link
                  href={`/workflow/runs/${n.workflowId}/${n.executionId}`}
                  className="text-xs text-primary hover:underline mt-1 inline-block"
                >
                  View execution →
                </Link>
              )}
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              {!n.read && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => markOneMutation.mutate(n.id)}
                >
                  <CheckIcon className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive hover:text-destructive"
                onClick={() => deleteMutation.mutate(n.id)}
              >
                <Trash2Icon className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
