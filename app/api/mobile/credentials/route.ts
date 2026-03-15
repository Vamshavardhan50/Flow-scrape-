import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { symmetricEncrypt } from "@/lib/credential";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1).max(30),
  value: z.string().min(1).max(500),
});

export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const credentials = await prisma.credential.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, createdAt: true },
    });

    return NextResponse.json({ credentials });
  } catch (error) {
    console.error("[MOBILE] GET /credentials error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { name, value } = parsed.data;

    const existing = await prisma.credential.findUnique({
      where: { userId_name: { userId, name } },
    });
    if (existing) {
      return NextResponse.json(
        { error: "A credential with that name already exists" },
        { status: 409 },
      );
    }

    const encryptedValue = symmetricEncrypt(value);
    const credential = await prisma.credential.create({
      data: { userId, name, value: encryptedValue },
      select: { id: true, name: true, createdAt: true },
    });

    return NextResponse.json({ credential }, { status: 201 });
  } catch (error) {
    console.error("[MOBILE] POST /credentials error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const credential = await prisma.credential.findUnique({
      where: { id, userId },
      select: { id: true },
    });
    if (!credential) {
      return NextResponse.json(
        { error: "Credential not found" },
        { status: 404 },
      );
    }

    await prisma.credential.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[MOBILE] DELETE /credentials error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
