"use client";

import {
  getNotificationPreferences,
  saveNotificationPreferences,
} from "@/actions/notifications";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2Icon, SaveIcon, SettingsIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function NotificationPreferencesCard() {
  const qc = useQueryClient();

  const prefsQuery = useQuery({
    queryKey: ["notification-prefs"],
    queryFn: getNotificationPreferences,
  });

  const [emailEnabled, setEmailEnabled] = useState(true);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [onSuccess, setOnSuccess] = useState(false);
  const [onFailure, setOnFailure] = useState(true);
  const [onComplete, setOnComplete] = useState(true);

  useEffect(() => {
    if (prefsQuery.data) {
      setEmailEnabled(prefsQuery.data.emailEnabled);
      setWebhookUrl(prefsQuery.data.webhookUrl ?? "");
      setOnSuccess(prefsQuery.data.onSuccess);
      setOnFailure(prefsQuery.data.onFailure);
      setOnComplete(prefsQuery.data.onComplete);
    }
  }, [prefsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: saveNotificationPreferences,
    onSuccess: () => {
      toast.success("Preferences saved");
      qc.invalidateQueries({ queryKey: ["notification-prefs"] });
    },
    onError: (e: Error) => toast.error(e.message ?? "Save failed"),
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <SettingsIcon className="w-4 h-4" />
          Preferences
        </CardTitle>
        <CardDescription className="text-xs">
          Configure notification triggers and channels
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Triggers
          </p>
          {[
            {
              label: "On completion",
              description: "Any execution finishes",
              value: onComplete,
              setter: setOnComplete,
            },
            {
              label: "On success",
              description: "Successful runs only",
              value: onSuccess,
              setter: setOnSuccess,
            },
            {
              label: "On failure",
              description: "Failed executions",
              value: onFailure,
              setter: setOnFailure,
            },
          ].map(({ label, description, value, setter }) => (
            <div key={label} className="flex items-center justify-between">
              <div>
                <p className="text-sm">{label}</p>
                <p className="text-xs text-muted-foreground">{description}</p>
              </div>
              <Switch
                checked={value}
                onCheckedChange={setter}
                disabled={saveMutation.isPending}
              />
            </div>
          ))}
        </div>

        <div className="space-y-3 pt-1 border-t">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide pt-2">
            Channels
          </p>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm">In-app</p>
              <p className="text-xs text-muted-foreground">
                Bell icon in header
              </p>
            </div>
            <Switch checked disabled />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm">Email</p>
              <p className="text-xs text-muted-foreground">
                Your account email
              </p>
            </div>
            <Switch
              checked={emailEnabled}
              onCheckedChange={setEmailEnabled}
              disabled={saveMutation.isPending}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Webhook URL</Label>
            <Input
              placeholder="https://hooks.example.com/..."
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              className="text-xs h-8"
              disabled={saveMutation.isPending}
            />
            <p className="text-xs text-muted-foreground">
              POST JSON payload on each trigger
            </p>
          </div>
        </div>

        <Button
          size="sm"
          className="w-full gap-2"
          onClick={() =>
            saveMutation.mutate({
              emailEnabled,
              webhookUrl: webhookUrl.trim() || undefined,
              onSuccess,
              onFailure,
              onComplete,
            })
          }
          disabled={saveMutation.isPending}
        >
          {saveMutation.isPending ? (
            <Loader2Icon className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <SaveIcon className="w-3.5 h-3.5" />
          )}
          Save preferences
        </Button>
      </CardContent>
    </Card>
  );
}
