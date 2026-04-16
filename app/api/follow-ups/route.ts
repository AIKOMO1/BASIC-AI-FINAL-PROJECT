import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");

  const followUps = await prisma.followUp.findMany({
    where: clientId ? { clientId } : undefined,
    include: { client: { select: { id: true, name: true, email: true } } },
    orderBy: { scheduledAt: "asc" },
  });

  // Auto-mark overdue ones
  const now = new Date();
  const overduIds = followUps
    .filter((f) => f.status === "PENDING" && f.scheduledAt < now)
    .map((f) => f.id);

  if (overduIds.length > 0) {
    await prisma.followUp.updateMany({
      where: { id: { in: overduIds } },
      data: { status: "OVERDUE" },
    });
    overduIds.forEach((id) => {
      const f = followUps.find((x) => x.id === id);
      if (f) f.status = "OVERDUE";
    });
  }

  return NextResponse.json(followUps);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const followUp = await prisma.followUp.create({
    data: {
      clientId: body.clientId,
      title: body.title,
      notes: body.notes ?? null,
      scheduledAt: new Date(body.scheduledAt),
      sendEmail: body.sendEmail ?? false,
    },
    include: { client: { select: { id: true, name: true, email: true } } },
  });
  return NextResponse.json(followUp, { status: 201 });
}
