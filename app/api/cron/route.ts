import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/mailer";
import { renderTemplate } from "@/lib/template-engine";
import { addDays, isBefore, isAfter, startOfDay, endOfDay } from "date-fns";
import { format } from "date-fns";

/** This endpoint is called by the node-cron scheduler every hour.
 *  It dispatches:
 *  1. Pending scheduled emails whose time has come.
 *  2. Payment reminder emails (7d, 1d, overdue).
 *  3. Follow-up emails on their scheduled date.
 */
export async function POST() {
  const results: string[] = [];
  const now = new Date();

  // 1. Send due scheduled emails
  const dueEmails = await prisma.scheduledEmail.findMany({
    where: { status: "PENDING", scheduledAt: { lte: now } },
    include: { client: true },
  });

  for (const email of dueEmails) {
    const vars = {
      client_name: email.client.name,
      client_email: email.client.email,
      policy_number: email.client.policyNumber ?? "",
      company_name: process.env.COMPANY_NAME ?? "Your Company",
    };
    try {
      await sendEmail({
        to: email.client.email,
        subject: renderTemplate(email.subject, vars),
        html: renderTemplate(email.body, vars),
      });
      await prisma.scheduledEmail.update({
        where: { id: email.id },
        data: { status: "SENT", sentAt: now },
      });
      results.push(`email:sent:${email.id}`);
    } catch {
      await prisma.scheduledEmail.update({ where: { id: email.id }, data: { status: "FAILED" } });
      results.push(`email:failed:${email.id}`);
    }
  }

  // 2. Payment reminders
  const pendingPayments = await prisma.payment.findMany({
    where: { status: { in: ["PENDING", "OVERDUE"] } },
    include: { client: true },
  });

  const reminderTemplates = await prisma.emailTemplate.findMany({
    where: { type: "PAYMENT_REMINDER" },
    orderBy: { name: "asc" },
  });

  const tmpl7d = reminderTemplates.find((t) => t.name.includes("7"));
  const tmpl1d = reminderTemplates.find((t) => t.name.includes("1"));
  const tmplOverdue = reminderTemplates.find((t) => t.name.toLowerCase().includes("overdue"));

  for (const payment of pendingPayments) {
    const vars = {
      client_name: payment.client.name,
      client_email: payment.client.email,
      policy_number: payment.client.policyNumber ?? "",
      amount: `R ${payment.amount.toFixed(2)}`,
      due_date: format(new Date(payment.dueDate), "dd MMMM yyyy"),
      company_name: process.env.COMPANY_NAME ?? "Your Company",
    };

    const in7days = addDays(now, 7);
    const in1day = addDays(now, 1);
    const yesterday = addDays(now, -1);

    // 7-day reminder
    if (
      !payment.reminded7d &&
      tmpl7d &&
      isAfter(payment.dueDate, now) &&
      isBefore(payment.dueDate, in7days)
    ) {
      try {
        await sendEmail({
          to: payment.client.email,
          subject: renderTemplate(tmpl7d.subject, vars),
          html: renderTemplate(tmpl7d.body, vars),
        });
        await prisma.payment.update({ where: { id: payment.id }, data: { reminded7d: true } });
        results.push(`reminder:7d:${payment.id}`);
      } catch {}
    }

    // 1-day reminder
    if (
      !payment.reminded1d &&
      tmpl1d &&
      isAfter(payment.dueDate, now) &&
      isBefore(payment.dueDate, in1day)
    ) {
      try {
        await sendEmail({
          to: payment.client.email,
          subject: renderTemplate(tmpl1d.subject, vars),
          html: renderTemplate(tmpl1d.body, vars),
        });
        await prisma.payment.update({ where: { id: payment.id }, data: { reminded1d: true } });
        results.push(`reminder:1d:${payment.id}`);
      } catch {}
    }

    // Overdue reminder
    if (!payment.remindedOverdue && tmplOverdue && isBefore(payment.dueDate, now)) {
      try {
        await sendEmail({
          to: payment.client.email,
          subject: renderTemplate(tmplOverdue.subject, vars),
          html: renderTemplate(tmplOverdue.body, vars),
        });
        await prisma.payment.update({
          where: { id: payment.id },
          data: { remindedOverdue: true, status: "OVERDUE" },
        });
        results.push(`reminder:overdue:${payment.id}`);
      } catch {}
    }
  }

  // 3. Follow-up emails on their scheduled date
  const todayFollowUps = await prisma.followUp.findMany({
    where: {
      sendEmail: true,
      status: "PENDING",
      scheduledAt: { gte: startOfDay(now), lte: endOfDay(now) },
    },
    include: { client: true },
  });

  const followUpTemplate = await prisma.emailTemplate.findFirst({
    where: { type: "FOLLOW_UP" },
  });

  for (const followUp of todayFollowUps) {
    if (!followUpTemplate) continue;
    const vars = {
      client_name: followUp.client.name,
      client_email: followUp.client.email,
      policy_number: followUp.client.policyNumber ?? "",
      company_name: process.env.COMPANY_NAME ?? "Your Company",
    };
    try {
      await sendEmail({
        to: followUp.client.email,
        subject: renderTemplate(followUpTemplate.subject, vars),
        html: renderTemplate(followUpTemplate.body, vars),
      });
      results.push(`followup:email:${followUp.id}`);
    } catch {}
  }

  return NextResponse.json({ processed: results.length, results });
}

// Allow GET for manual browser testing
export async function GET() {
  return POST();
}
