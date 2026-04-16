import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding default email templates...");

  const templates = [
    {
      name: "Welcome Email",
      subject: "Welcome, {{client_name}}!",
      body: `<p>Dear {{client_name}},</p>
<p>Welcome aboard! We're thrilled to have you as a client.</p>
<p>Your policy number is: <strong>{{policy_number}}</strong></p>
<p>Please don't hesitate to reach out if you have any questions.</p>
<p>Warm regards,<br/>{{company_name}}</p>`,
      type: "WELCOME",
    },
    {
      name: "Payment Reminder (7 Days)",
      subject: "Friendly Reminder: Premium Due in 7 Days — {{client_name}}",
      body: `<p>Dear {{client_name}},</p>
<p>This is a friendly reminder that your insurance premium of <strong>{{amount}}</strong> is due on <strong>{{due_date}}</strong>.</p>
<p>Please ensure payment is made before the due date to keep your policy active.</p>
<p>If you have already made payment, please disregard this message.</p>
<p>Kind regards,<br/>{{company_name}}</p>`,
      type: "PAYMENT_REMINDER",
    },
    {
      name: "Payment Reminder (1 Day)",
      subject: "Urgent: Premium Due Tomorrow — {{client_name}}",
      body: `<p>Dear {{client_name}},</p>
<p>Your insurance premium of <strong>{{amount}}</strong> is due <strong>tomorrow, {{due_date}}</strong>.</p>
<p>Please make your payment today to avoid any lapse in coverage.</p>
<p>Kind regards,<br/>{{company_name}}</p>`,
      type: "PAYMENT_REMINDER",
    },
    {
      name: "Overdue Payment Notice",
      subject: "Action Required: Overdue Premium — {{client_name}}",
      body: `<p>Dear {{client_name}},</p>
<p>We notice that your insurance premium of <strong>{{amount}}</strong> which was due on <strong>{{due_date}}</strong> has not yet been received.</p>
<p>Please make payment immediately to avoid cancellation of your policy.</p>
<p>If you have already made payment or have any queries, please contact us urgently.</p>
<p>Regards,<br/>{{company_name}}</p>`,
      type: "PAYMENT_REMINDER",
    },
    {
      name: "Follow-Up Email",
      subject: "Following Up — {{client_name}}",
      body: `<p>Dear {{client_name}},</p>
<p>I hope this message finds you well. I'm following up on our recent conversation.</p>
<p>Please let me know if there is anything I can assist you with regarding your policy <strong>{{policy_number}}</strong>.</p>
<p>Kind regards,<br/>{{company_name}}</p>`,
      type: "FOLLOW_UP",
    },
    {
      name: "General Correspondence",
      subject: "Message for {{client_name}}",
      body: `<p>Dear {{client_name}},</p>
<p></p>
<p>Kind regards,<br/>{{company_name}}</p>`,
      type: "GENERAL",
    },
  ];

  // Only seed if no templates exist
  const count = await prisma.emailTemplate.count();
  if (count === 0) {
    await prisma.emailTemplate.createMany({ data: templates });
  }

  console.log(`✓ Seeded ${templates.length} email templates`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
