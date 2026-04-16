import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");
  const status = searchParams.get("status");

  const payments = await prisma.payment.findMany({
    where: {
      ...(clientId ? { clientId } : {}),
      ...(status ? { status: status as any } : {}),
    },
    include: { client: { select: { id: true, name: true, email: true } } },
    orderBy: { dueDate: "asc" },
  });

  // Auto-mark overdue
  const now = new Date();
  const overdueIds = payments
    .filter((p) => p.status === "PENDING" && p.dueDate < now)
    .map((p) => p.id);

  if (overdueIds.length > 0) {
    await prisma.payment.updateMany({
      where: { id: { in: overdueIds } },
      data: { status: "OVERDUE" },
    });
    overdueIds.forEach((id) => {
      const p = payments.find((x) => x.id === id);
      if (p) p.status = "OVERDUE";
    });
  }

  return NextResponse.json(payments);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const payment = await prisma.payment.create({
    data: {
      clientId: body.clientId,
      amount: parseFloat(body.amount),
      dueDate: new Date(body.dueDate),
      description: body.description ?? null,
      status: "PENDING",
    },
    include: { client: { select: { id: true, name: true, email: true } } },
  });
  return NextResponse.json(payment, { status: 201 });
}
