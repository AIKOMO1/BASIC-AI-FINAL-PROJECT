import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/mailer";
import { renderTemplate } from "@/lib/template-engine";
import { format } from "date-fns";

export async function POST(req: NextRequest) {
  const { id } = await req.json();

  const scheduled = await prisma.scheduledEmail.findUnique({
    where: { id },
    include: { client: true },
  });

  if (!scheduled) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (scheduled.status !== "PENDING")
    return NextResponse.json({ error: "Email is not pending" }, { status: 400 });

  const vars = {
    client_name: scheduled.client.name,
    client_email: scheduled.client.email,
    policy_number: scheduled.client.policyNumber ?? "",
    company_name: process.env.COMPANY_NAME ?? "Your Company",
  };

  const html = renderTemplate(scheduled.body, vars);
  const subject = renderTemplate(scheduled.subject, vars);

  try {
    await sendEmail({ to: scheduled.client.email, subject, html });
    await prisma.scheduledEmail.update({
      where: { id },
      data: { status: "SENT", sentAt: new Date() },
    });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    await prisma.scheduledEmail.update({ where: { id }, data: { status: "FAILED" } });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
