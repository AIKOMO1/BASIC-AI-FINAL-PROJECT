import nodemailer from "nodemailer";

function getTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    throw new Error(
      "Gmail credentials not configured. Please set GMAIL_USER and GMAIL_APP_PASSWORD in .env.local or via the Settings page."
    );
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from: `"${process.env.GMAIL_USER}" <${process.env.GMAIL_USER}>`,
    to,
    subject,
    html,
  });
  return info;
}

export async function verifyConnection() {
  const transporter = getTransporter();
  await transporter.verify();
}
