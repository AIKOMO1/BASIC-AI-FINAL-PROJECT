"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus, Mail, X, Send, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/utils";
import { Suspense } from "react";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  SENT: "bg-green-100 text-green-800",
  FAILED: "bg-red-100 text-red-800",
  CANCELLED: "bg-gray-100 text-gray-600",
};

type Email = {
  id: string;
  subject: string;
  body: string;
  scheduledAt: string;
  sentAt?: string;
  status: string;
  client: { id: string; name: string; email: string };
};

function EmailsContent() {
  const searchParams = useSearchParams();
  const [emails, setEmails] = useState<Email[]>([]);
  const [status, setStatus] = useState(searchParams.get("status") ?? "ALL");
  const [loading, setLoading] = useState(true);

  const fetchEmails = async (s: string) => {
    const query = s !== "ALL" ? `?status=${s}` : "";
    const res = await fetch(`/api/emails${query}`);
    const data = await res.json();
    setEmails(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchEmails(status);
  }, [status]);

  const cancelEmail = async (id: string) => {
    if (!confirm("Cancel this scheduled email?")) return;
    await fetch(`/api/emails/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CANCELLED" }),
    });
    toast.success("Email cancelled");
    fetchEmails(status);
  };

  const sendNow = async (id: string) => {
    const res = await fetch("/api/emails/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success("Email sent!");
    } else {
      toast.error(data.error ?? "Failed to send");
    }
    fetchEmails(status);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Emails</h1>
          <p className="text-gray-500 text-sm mt-0.5">{emails.length} emails</p>
        </div>
        <div className="flex gap-2">
          <Link href="/emails/templates">
            <Button variant="outline">
              <Layers size={16} className="mr-2" /> Templates
            </Button>
          </Link>
          <Link href="/emails/schedule">
            <Button>
              <Plus size={16} className="mr-2" /> Schedule Email
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter */}
      <div className="mb-5">
        <Select value={status} onValueChange={(v) => setStatus(v ?? "ALL")}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="SENT">Sent</SelectItem>
            <SelectItem value="FAILED">Failed</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading…</div>
      ) : emails.length === 0 ? (
        <div className="text-center py-16">
          <Mail size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500">No emails found.</p>
          <Link href="/emails/schedule">
            <Button className="mt-4">
              <Plus size={16} className="mr-2" /> Schedule your first email
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {emails.map((email) => (
            <Card key={email.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-gray-900 truncate">{email.subject}</p>
                      <Badge className={`text-[10px] shrink-0 ${STATUS_COLORS[email.status]}`}>
                        {email.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-sm text-gray-500 flex-wrap">
                      <span>To:</span>
                      <Link
                        href={`/clients/${email.client.id}`}
                        className="text-blue-600 hover:underline font-medium"
                      >
                        {email.client.name}
                      </Link>
                      <span className="text-gray-400">·</span>
                      <span>
                        {email.status === "SENT" && email.sentAt
                          ? `Sent ${formatDateTime(email.sentAt)}`
                          : `Scheduled ${formatDateTime(email.scheduledAt)}`}
                      </span>
                    </div>
                  </div>

                  {email.status === "PENDING" && (
                    <div className="flex gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => sendNow(email.id)}
                        title="Send now"
                      >
                        <Send size={14} />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => cancelEmail(email.id)}
                        title="Cancel"
                        className="text-red-500 hover:text-red-700"
                      >
                        <X size={14} />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function EmailsPage() {
  return (
    <Suspense>
      <EmailsContent />
    </Suspense>
  );
}
