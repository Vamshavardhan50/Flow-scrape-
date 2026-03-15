import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const search = searchParams.get("search");
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "20"), 50);
  const offset = parseInt(searchParams.get("offset") ?? "0");

  const where = {
    isPublic: true,
    ...(category ? { category } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search } },
            { description: { contains: search } },
          ],
        }
      : {}),
  };

  const [templates, total] = await Promise.all([
    prisma.workflowTemplate.findMany({
      where,
      orderBy: { usageCount: "desc" },
      take: limit,
      skip: offset,
      select: {
        id: true,
        name: true,
        description: true,
        category: true,
        usageCount: true,
        definition: true,
        createdAt: true,
        ratings: { select: { rating: true } },
      },
    }),
    prisma.workflowTemplate.count({ where }),
  ]);

  // Compute node count and average rating from definition/ratings
  const enriched = templates.map(({ ratings, definition, ...t }) => {
    let nodeCount = 0;
    try {
      const def = JSON.parse(definition ?? "{}");
      nodeCount = Array.isArray(def.nodes) ? def.nodes.length : 0;
    } catch {}
    const averageRating =
      ratings.length > 0
        ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
        : null;
    return { ...t, nodeCount, averageRating };
  });

  return NextResponse.json({ templates: enriched, total });
}
