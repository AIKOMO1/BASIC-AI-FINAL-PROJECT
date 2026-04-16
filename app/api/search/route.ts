import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? "";

  if (!q.trim()) return NextResponse.json({ clients: [], emails: [] });

  const [clients, emails] = await Promise.all([
    prisma.client.findMany({
      where: {
        OR: [
          { name: { contains: q } },
          { email: { contains: q } },
          { policyNumber: { contains: q } },
          { notes: { contains: q } },
        ],
      },
      take: 5,
    }),
    prisma.scheduledEmail.findMany({
      where: {
        OR: [{ subject: { contains: q } }, { body: { contains: q } }],
      },
      include: { client: { select: { id: true, name: true } } },
      take: 5,
    }),
  ]);

  return NextResponse.json({ clients, emails });
}
