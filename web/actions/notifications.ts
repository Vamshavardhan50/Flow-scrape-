"use server";

import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

export async function getNotifications(limit = 20) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getUnreadCount() {
  const { userId } = await auth();
  if (!userId) return 0;

  return prisma.notification.count({
    where: { userId, read: false },
  });
}

export async function markAllRead() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  await prisma.notification.updateMany({
    where: { userId, read: false },
    data: { read: true },
  });

  revalidatePath("/");
}

export async function markRead(notificationId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  await prisma.notification.update({
    where: { id: notificationId, userId },
    data: { read: true },
  });
}

export async function deleteNotification(notificationId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  await prisma.notification.delete({
    where: { id: notificationId, userId },
  });
}

export async function getNotificationPreferences() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  const prefs = await prisma.notificationPreference.findUnique({
    where: { userId },
  });

  return (
    prefs ?? {
      userId,
      emailEnabled: true,
      webhookUrl: null,
      onSuccess: false,
      onFailure: true,
      onComplete: true,
    }
  );
}

export async function saveNotificationPreferences(data: {
  emailEnabled: boolean;
  webhookUrl?: string;
  onSuccess: boolean;
  onFailure: boolean;
  onComplete: boolean;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  await prisma.notificationPreference.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });

  revalidatePath("/");
}

// Internal: called by workflow execution engine
export async function createExecutionNotification({
  userId,
  workflowId,
  executionId,
  workflowName,
  status,
}: {
  userId: string;
  workflowId: string;
  executionId: string;
  workflowName: string;  
  status: "COMPLETED" | "FAILED";
}) {
  const prefs = await prisma.notificationPreference.findUnique({
    where: { userId },
  });

  const shouldNotify =
    (status === "COMPLETED" &&
      ((prefs?.onSuccess ?? true) || (prefs?.onComplete ?? true))) ||
    (status === "FAILED" &&
      ((prefs?.onFailure ?? true) || (prefs?.onComplete ?? true)));

  if (shouldNotify === false) return;

  const isSuccess = status === "COMPLETED";

  await prisma.notification.create({
    data: {
      userId,
      title: isSuccess
        ? `Workflow completed: ${workflowName}`
        : `Workflow failed: ${workflowName}`,
      message: isSuccess
        ? `Your workflow "${workflowName}" finished successfully.`
        : `Your workflow "${workflowName}" encountered an error. Check the run logs.`,
      type: isSuccess ? "success" : "error",
      workflowId,
      executionId,
    },
  });

  // Fire webhook if configured
  if (prefs?.webhookUrl) {
    try {
      await fetch(prefs.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "workflow_execution",
          status,
          workflowId,
          executionId,
          workflowName,
          timestamp: new Date().toISOString(),
        }),
      });
    } catch {
      // Webhook failure must not break execution
    }
  }
}
