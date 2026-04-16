import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();

  const data: any = { ...body };
  if (body.status === "PAID" && !body.paidDate) data.paidDate = new Date();
  if (body.dueDate) data.dueDate = new Date(body.dueDate);
  if (body.amount) data.amount = parseFloat(body.amount);

  const payment = await prisma.payment.update({ where: { id }, data });
  return NextResponse.json(payment);
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.payment.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
