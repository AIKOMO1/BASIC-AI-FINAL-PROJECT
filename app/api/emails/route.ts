import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");
  const status = searchParams.get("status");

  const emails = await prisma.scheduledEmail.findMany({
    where: {
      ...(clientId ? { clientId } : {}),
      ...(status ? { status: status as any } : {}),
    },
    include: { client: { select: { id: true, name: true, email: true } } },
    orderBy: { scheduledAt: "asc" },
  });

  return NextResponse.json(emails);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const email = await prisma.scheduledEmail.create({
    data: {
      clientId: body.clientId,
      templateId: body.templateId ?? null,
      subject: body.subject,
      body: body.body,
      scheduledAt: new Date(body.scheduledAt),
      status: "PENDING",
    },
    include: { client: { select: { id: true, name: true, email: true } } },
  });
  return NextResponse.json(email, { status: 201 });
}
