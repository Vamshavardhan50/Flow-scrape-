"use client";

import {
  getNotifications,
  getUnreadCount,
  markAllRead,
  markRead,
} from "@/actions/notifications";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { BellIcon, CheckCheckIcon } from "lucide-react";
import Link from "next/link";

export default function NotificationBell() {
  const qc = useQueryClient();

  const countQuery = useQuery({
    queryKey: ["notif-count"],
    queryFn: getUnreadCount,
    refetchInterval: 30_000,
  });

  const notifsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: () => getNotifications(10),
    enabled: false,
  });

  const markAllMutation = useMutation({
    mutationFn: markAllRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notif-count"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markOneMutation = useMutation({
    mutationFn: markRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notif-count"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const unread = countQuery.data ?? 0;

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) notifsQuery.refetch();
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <BellIcon className="w-5 h-5" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-destructive text-[10px] font-bold text-white flex items-center justify-center">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          {unread > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-1 text-xs gap-1"
              onClick={() => markAllMutation.mutate()}
            >
              <CheckCheckIcon className="w-3 h-3" />
              Mark all read
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {notifsQuery.isLoading && (
          <div className="py-4 text-center text-xs text-muted-foreground">
            Loading...
          </div>
        )}
        {notifsQuery.data?.length === 0 && (
          <div className="py-4 text-center text-xs text-muted-foreground">
            No notifications yet
          </div>
        )}
        {notifsQuery.data?.map((n) => (
          <DropdownMenuItem
            key={n.id}
            className={cn(
              "flex flex-col items-start gap-1 cursor-pointer py-2 px-3",
              !n.read && "bg-muted/50",
            )}
            onClick={() => {
              if (!n.read) markOneMutation.mutate(n.id);
            }}
            asChild
          >
            <Link
              href={
                n.executionId && n.workflowId
                  ? `/workflow/runs/${n.workflowId}/${n.executionId}`
                  : "#"
              }
            >
              <div className="flex items-center gap-2 w-full">
                <span
                  className={cn(
                    "w-2 h-2 rounded-full flex-shrink-0",
                    n.type === "success" ? "bg-emerald-400" : "bg-destructive",
                    n.read && "opacity-30",
                  )}
                />
                <span
                  className={cn(
                    "text-xs font-medium flex-1",
                    !n.read && "text-foreground",
                    n.read && "text-muted-foreground",
                  )}
                >
                  {n.title}
                </span>
              </div>
              <p className="text-xs text-muted-foreground pl-4 leading-tight">
                {n.message}
              </p>
              <p className="text-[10px] text-muted-foreground/60 pl-4">
                {formatDistanceToNow(new Date(n.createdAt), {
                  addSuffix: true,
                })}
              </p>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
