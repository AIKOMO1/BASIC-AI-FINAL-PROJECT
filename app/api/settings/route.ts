import { NextRequest, NextResponse } from "next/server";
import { verifyConnection } from "@/lib/mailer";
import fs from "fs";
import path from "path";

export async function GET() {
  return NextResponse.json({
    gmailUser: process.env.GMAIL_USER ?? "",
    companyName: process.env.COMPANY_NAME ?? "",
  });
}

export async function POST(req: NextRequest) {
  const { action } = await req.json();
  if (action === "test") {
    try {
      await verifyConnection();
      return NextResponse.json({ success: true, message: "Gmail connection verified!" });
    } catch (err: any) {
      return NextResponse.json({ success: false, message: err.message }, { status: 400 });
    }
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
