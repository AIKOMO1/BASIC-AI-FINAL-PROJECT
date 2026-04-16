import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const email = await prisma.scheduledEmail.update({ where: { id }, data: body });
  return NextResponse.json(email);
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.scheduledEmail.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
