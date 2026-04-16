import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();

  const data: any = { ...body };
  if (body.status === "COMPLETED" && !body.completedAt) {
    data.completedAt = new Date();
  }
  if (body.scheduledAt) data.scheduledAt = new Date(body.scheduledAt);

  const followUp = await prisma.followUp.update({ where: { id }, data });
  return NextResponse.json(followUp);
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.followUp.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
