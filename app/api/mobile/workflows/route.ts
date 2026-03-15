import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status"); // DRAFT | PUBLISHED
    const limit = parseInt(searchParams.get("limit") ?? "50");
    const offset = parseInt(searchParams.get("offset") ?? "0");

    const workflows = await prisma.workflow.findMany({
      where: {
        userId,
        ...(status ? { status } : {}),
      },
      orderBy: { updatedAt: "desc" },
      take: Math.min(limit, 100),
      skip: offset,
      select: {
        id: true,
        name: true,
        description: true,
        status: true,
        creditsCost: true,
        cron: true,
        nextRunAt: true,
        lastRunAt: true,
        lastRunStatus: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const total = await prisma.workflow.count({ where: { userId } });

    return NextResponse.json({ workflows, total, limit, offset });
  } catch (error) {
    console.error("[MOBILE] GET /workflows error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
