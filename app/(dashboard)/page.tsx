import { prisma } from "@/lib/db";
import { startOfMonth, endOfMonth, addDays } from "date-fns";
import { Users, Mail, Calendar, CreditCard, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { formatDateTime, formatCurrency } from "@/lib/utils";

async function getDashboardData() {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const next7days = addDays(now, 7);

  const [
    totalClients,
    emailsSentThisMonth,
    upcomingFollowUps,
    overduePayments,
    pendingEmails,
    recentEmails,
    upcomingFollowUpList,
    overduePaymentList,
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
    prisma.scheduledEmail.findMany({
      where: { status: "SENT" },
      orderBy: { sentAt: "desc" },
      take: 8,
      include: { client: { select: { id: true, name: true } } },
    }),
    prisma.followUp.findMany({
      where: { status: "PENDING", scheduledAt: { gte: now, lte: next7days } },
      orderBy: { scheduledAt: "asc" },
      take: 5,
      include: { client: { select: { id: true, name: true } } },
    }),
    prisma.payment.findMany({
      where: { status: "OVERDUE" },
      orderBy: { dueDate: "asc" },
      take: 5,
      include: { client: { select: { id: true, name: true } } },
    }),
  ]);

  return {
    stats: { totalClients, emailsSentThisMonth, upcomingFollowUps, overduePayments, pendingEmails },
    recentEmails,
    upcomingFollowUpList,
    overduePaymentList,
  };
}

export default async function DashboardPage() {
  const { stats, recentEmails, upcomingFollowUpList, overduePaymentList } =
    await getDashboardData();

  const statCards = [
    {
      title: "Total Clients",
      value: stats.totalClients,
      icon: Users,
      href: "/clients",
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Emails Sent (Month)",
      value: stats.emailsSentThisMonth,
      icon: Mail,
      href: "/emails",
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      title: "Follow-Ups (7 days)",
      value: stats.upcomingFollowUps,
      icon: Calendar,
      href: "/follow-ups",
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      title: "Overdue Payments",
      value: stats.overduePayments,
      icon: CreditCard,
      href: "/payments?status=OVERDUE",
      color: stats.overduePayments > 0 ? "text-red-600" : "text-gray-600",
      bg: stats.overduePayments > 0 ? "bg-red-50" : "bg-gray-50",
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome back. Here's what needs your attention.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((card) => (
          <Link key={card.title} href={card.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">{card.title}</p>
                    <p className={`text-3xl font-bold mt-1 ${card.color}`}>{card.value}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${card.bg}`}>
                    <card.icon size={22} className={card.color} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Follow-Ups */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">Upcoming Follow-Ups</CardTitle>
            <Link href="/follow-ups" className="text-sm text-blue-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingFollowUpList.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">No upcoming follow-ups</p>
            ) : (
              <div className="space-y-3">
                {upcomingFollowUpList.map((f) => (
                  <div key={f.id} className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <Calendar size={14} className="text-purple-500 mt-1 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{f.title}</p>
                        <Link
                          href={`/clients/${f.client.id}`}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          {f.client.name}
                        </Link>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap shrink-0">
                      {formatDateTime(f.scheduledAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Overdue Payments */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">Overdue Payments</CardTitle>
            <Link href="/payments" className="text-sm text-blue-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {overduePaymentList.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">No overdue payments</p>
            ) : (
              <div className="space-y-3">
                {overduePaymentList.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CreditCard size={14} className="text-red-500 shrink-0" />
                      <div className="min-w-0">
                        <Link
                          href={`/clients/${p.client.id}`}
                          className="text-sm font-medium text-gray-900 hover:underline truncate block"
                        >
                          {p.client.name}
                        </Link>
                        <p className="text-xs text-gray-500">{p.description ?? "Premium"}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-red-600">
                        {formatCurrency(p.amount)}
                      </p>
                      <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                        Overdue
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Email Activity */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">Recent Email Activity</CardTitle>
            <Link href="/emails" className="text-sm text-blue-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {recentEmails.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">No emails sent yet</p>
            ) : (
              <div className="space-y-2">
                {recentEmails.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-4 py-2 border-b last:border-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail size={14} className="text-green-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{e.subject}</p>
                        <Link
                          href={`/clients/${e.client.id}`}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          {e.client.name}
                        </Link>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className="text-green-700 border-green-300 text-[10px]">
                        Sent
                      </Badge>
                      <span className="text-xs text-gray-400">
                        {e.sentAt ? formatDateTime(e.sentAt) : "—"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Pending emails notice */}
      {stats.pendingEmails > 0 && (
        <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-3">
          <Clock size={16} className="text-amber-600 shrink-0" />
          <p className="text-sm text-amber-800">
            <strong>{stats.pendingEmails}</strong> email{stats.pendingEmails > 1 ? "s are" : " is"}{" "}
            scheduled to be sent.{" "}
            <Link href="/emails?status=PENDING" className="underline font-medium">
              View scheduled emails
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
