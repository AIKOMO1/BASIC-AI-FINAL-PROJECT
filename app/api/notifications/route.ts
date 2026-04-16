import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const now = new Date();

  const [overduePayments, overdueFollowUps, upcomingFollowUps] = await Promise.all([
    prisma.payment.count({ where: { status: "OVERDUE" } }),
    prisma.followUp.count({ where: { status: "OVERDUE" } }),
    prisma.followUp.count({
      where: {
        status: "PENDING",
        scheduledAt: { gte: now, lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) },
      },
    }),
  ]);

  const items = [];

  if (overduePayments > 0) {
    items.push({
      type: "overdue_payment",
      message: `${overduePayments} overdue payment${overduePayments > 1 ? "s" : ""}`,
      href: "/payments?status=OVERDUE",
    });
  }
  if (overdueFollowUps > 0) {
    items.push({
      type: "overdue_followup",
      message: `${overdueFollowUps} overdue follow-up${overdueFollowUps > 1 ? "s" : ""}`,
      href: "/follow-ups",
    });
  }
  if (upcomingFollowUps > 0) {
    items.push({
      type: "upcoming_followup",
      message: `${upcomingFollowUps} follow-up${upcomingFollowUps > 1 ? "s" : ""} in the next 7 days`,
      href: "/follow-ups",
    });
  }

  return NextResponse.json({ count: items.length, items });
}
