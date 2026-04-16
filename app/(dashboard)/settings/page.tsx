"use client";

import { useState } from "react";
import { Save, CheckCircle, XCircle, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

export default function SettingsPage() {
  const [gmailUser, setGmailUser] = useState("");
  const [gmailPass, setGmailPass] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "test" }),
    });
    const data = await res.json();
    setTestResult(data);
    setTesting(false);
  };

  const triggerCron = async () => {
    toast.info("Running cron job…");
    const res = await fetch("/api/cron");
    const data = await res.json();
    toast.success(`Cron complete. ${data.processed} action(s) processed.`);
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Settings</h1>

      {/* Gmail Setup */}
      <Card className="mb-5">
        <CardHeader>
          <CardTitle className="text-base">Gmail SMTP Setup</CardTitle>
          <CardDescription>
            Configure your Gmail account for sending automated emails. You need to use a{" "}
            <a
              href="https://support.google.com/accounts/answer/185833"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              Gmail App Password
            </a>{" "}
            (not your regular Gmail password).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
            <strong>Setup instructions:</strong>
            <ol className="list-decimal ml-4 mt-1 space-y-0.5">
              <li>Edit <code className="bg-amber-100 px-1 rounded">.env.local</code> in the project root</li>
              <li>Set <code className="bg-amber-100 px-1 rounded">GMAIL_USER=your@gmail.com</code></li>
              <li>Set <code className="bg-amber-100 px-1 rounded">GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx</code></li>
              <li>Set <code className="bg-amber-100 px-1 rounded">COMPANY_NAME=Your Company</code></li>
              <li>Restart the dev server</li>
            </ol>
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={testConnection} disabled={testing} variant="outline">
              {testing ? <Loader2 size={14} className="animate-spin mr-2" /> : null}
              {testing ? "Testing…" : "Test Gmail Connection"}
            </Button>
            {testResult && (
              <div className={`flex items-center gap-1.5 text-sm font-medium ${testResult.success ? "text-green-600" : "text-red-600"}`}>
                {testResult.success ? <CheckCircle size={16} /> : <XCircle size={16} />}
                {testResult.message}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Cron / Scheduler */}
      <Card className="mb-5">
        <CardHeader>
          <CardTitle className="text-base">Scheduler</CardTitle>
          <CardDescription>
            The scheduler runs automatically every hour to send due emails and payment reminders.
            You can also trigger it manually here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={triggerCron} variant="outline">
            <RefreshCw size={14} className="mr-2" /> Run Scheduler Now
          </Button>
          <p className="text-xs text-gray-400 mt-3">
            The scheduler processes: scheduled emails, 7-day/1-day/overdue payment reminders, and
            follow-up emails.
          </p>
        </CardContent>
      </Card>

      {/* Template Variables Reference */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Template Variable Reference</CardTitle>
          <CardDescription>Use these placeholders in your email templates and subjects.</CardDescription>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 font-medium text-gray-600">Variable</th>
                <th className="text-left py-2 font-medium text-gray-600">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {[
                ["{{client_name}}", "Client's full name"],
                ["{{client_email}}", "Client's email address"],
                ["{{policy_number}}", "Client's policy number"],
                ["{{amount}}", "Payment amount (formatted)"],
                ["{{due_date}}", "Payment due date"],
                ["{{company_name}}", "Your company name (from COMPANY_NAME env)"],
              ].map(([v, d]) => (
                <tr key={v}>
                  <td className="py-2 font-mono text-blue-700 text-xs">{v}</td>
                  <td className="py-2 text-gray-600">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
