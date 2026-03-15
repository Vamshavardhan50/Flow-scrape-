import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { CreditsPack } from "@/lib/billing";

export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [balance, purchases] = await Promise.all([
      prisma.userBalance.findUnique({
        where: { userId },
        select: { credits: true },
      }),
      prisma.userPurchase.findMany({
        where: { userId },
        orderBy: { date: "desc" },
        take: 10,
        select: {
          id: true,
          description: true,
          amount: true,
          currency: true,
          date: true,
        },
      }),
    ]);

    return NextResponse.json({
      availableCredits: balance?.credits ?? 0,
      purchases,
      creditPacks: CreditsPack.map((p) => ({
        id: p.id,
        name: p.name,
        label: p.label,
        credits: p.credits,
        price: p.price,
      })),
    });
  } catch (error) {
    console.error("[MOBILE] GET /billing error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
