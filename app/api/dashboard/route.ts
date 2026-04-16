import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { startOfMonth, endOfMonth } from "date-fns";

export async function GET() {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const next7days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [
    totalClients,
    emailsSentThisMonth,
    upcomingFollowUps,
    overduePayments,
    pendingEmails,
    recentActivity,
  ] = await Promise.all([
    prisma.client.count(),
    prisma.scheduledEmail.count({
      where: { status: "SENT", sentAt: { gte: monthStart, lte: monthEnd } },
    }),
    prisma.followUp.count({
      where: { status: "PENDING", scheduledAt: { gte: now, lte: next7days } },
    }),
    prisma.payment.count({ where: { status: "OVERDUE" } }),
    prisma.scheduledEmail.count({ where: { status: "PENDING" } }),
    // Recent activity: last 10 sent emails + completed follow-ups
    prisma.scheduledEmail.findMany({
      where: { status: "SENT" },
      orderBy: { sentAt: "desc" },
      take: 10,
      include: { client: { select: { id: true, name: true } } },
    }),
  ]);

  return NextResponse.json({
    stats: {
      totalClients,
      emailsSentThisMonth,
      upcomingFollowUps,
      overduePayments,
      pendingEmails,
    },
    recentActivity,
  });
}
