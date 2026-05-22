import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { startOfMonth, endOfMonth } from "date-fns";

export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const start = startOfMonth(now);
    const end = endOfMonth(now);

    const [
      totalWorkflows,
      publishedWorkflows,
      creditsBalance,
      monthExecutions,
      recentExecutions,
      scheduledWorkflows,
    ] = await Promise.all([
      prisma.workflow.count({ where: { userId } }),
      prisma.workflow.count({ where: { userId, status: "PUBLISHED" } }),
      prisma.userBalance.findUnique({
        where: { userId },
        select: { credits: true },
      }),
      prisma.workflowExecution.findMany({
        where: {
          userId,
          createdAt: { gte: start, lte: end },
        },
        select: { status: true, creditsConsumed: true },
      }),
      prisma.workflowExecution.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          workflow: { select: { name: true } },
        },
      }),
      prisma.workflow.findMany({
        where: { userId, cron: { not: null }, status: "PUBLISHED" },
        select: { id: true, name: true, cron: true, nextRunAt: true },
        orderBy: { nextRunAt: "asc" },
        take: 5,
      }),
    ]);

    const successCount = monthExecutions.filter(
      (e) => e.status === "COMPLETED",
    ).length;
    const failedCount = monthExecutions.filter(
      (e) => e.status === "FAILED",
    ).length;
    const totalCreditsUsed = monthExecutions.reduce(
      (sum, e) => sum + (e.creditsConsumed ?? 0),
      0,
    );

    return NextResponse.json({
      stats: {
        totalWorkflows,
        publishedWorkflows,
        availableCredits: creditsBalance?.credits ?? 0,
        monthExecutions: monthExecutions.length,
        successCount,
        failedCount,
        totalCreditsUsed,
        successRate:
          monthExecutions.length > 0
            ? Math.round((successCount / monthExecutions.length) * 100)
            : 0,
      },
      recentExecutions: recentExecutions.map((e) => ({
        id: e.id,
        workflowId: e.workflowId,
        workflowName: e.workflow.name,
        status: e.status,
        trigger: e.trigger,
        creditsConsumed: e.creditsConsumed,
        createdAt: e.createdAt,
        completedAt: e.completedAt,
      })),
      scheduledWorkflows,
    });
  } catch (error) {
    console.error("[MOBILE] GET /dashboard error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
