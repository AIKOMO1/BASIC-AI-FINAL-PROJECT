"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { renderTemplate, TEMPLATE_VARIABLES } from "@/lib/template-engine";
import { format } from "date-fns";

type Client = { id: string; name: string; email: string; policyNumber?: string };
type Template = { id: string; name: string; subject: string; body: string; type: string };

function ScheduleEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preClientId = searchParams.get("clientId");

  const [clients, setClients] = useState<Client[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    clientId: preClientId ?? "",
    templateId: "",
    subject: "",
    body: "",
    scheduledAt: format(new Date(Date.now() + 60 * 60 * 1000), "yyyy-MM-dd'T'HH:mm"),
  });

  useEffect(() => {
    Promise.all([fetch("/api/clients").then((r) => r.json()), fetch("/api/emails/templates").then((r) => r.json())]).then(
      ([c, t]) => {
        setClients(c);
        setTemplates(t);
        if (preClientId) {
          const client = c.find((x: Client) => x.id === preClientId);
          setSelectedClient(client ?? null);
        }
      }
    );
  }, []);

  const handleClientChange = (id: string | null) => {
    const client = clients.find((c) => c.id === id) ?? null;
    setSelectedClient(client);
    setForm((f) => ({ ...f, clientId: id ?? "" }));
  };

  const handleTemplateChange = (id: string | null) => {
    const tmpl = templates.find((t) => t.id === id);
    if (tmpl) {
      setForm((f) => ({ ...f, templateId: id ?? "", subject: tmpl.subject, body: tmpl.body }));
    } else {
      setForm((f) => ({ ...f, templateId: "", subject: "", body: "" }));
    }
  };

  const getVars = () => ({
    client_name: selectedClient?.name ?? "{{client_name}}",
    client_email: selectedClient?.email ?? "{{client_email}}",
    policy_number: selectedClient?.policyNumber ?? "{{policy_number}}",
    company_name: "Your Company",
  });

  const previewSubject = renderTemplate(form.subject, getVars());
  const previewBody = renderTemplate(form.body, getVars());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientId || !form.subject || !form.body) {
      toast.error("Client, subject and body are required");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      toast.success("Email scheduled!");
      router.push("/emails");
    } else {
      toast.error("Failed to schedule email");
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/emails">
          <Button variant="ghost" size="sm">
            <ArrowLeft size={16} className="mr-1" /> Back
          </Button>
        </Link>
        <h1 className="text-xl font-bold text-gray-900">Schedule Email</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Card>
          <CardHeader><CardTitle className="text-sm">Recipient & Template</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Client *</Label>
                <Select value={form.clientId} onValueChange={handleClientChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select client…" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} — {c.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Template (optional)</Label>
                <Select value={form.templateId} onValueChange={handleTemplateChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="None — write from scratch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {templates.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Schedule Date & Time *</Label>
              <Input
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                required
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">Email Content</CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setPreview(!preview)}
              >
                <Eye size={14} className="mr-1.5" /> {preview ? "Edit" : "Preview"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Template variables reference */}
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_VARIABLES.map((v) => (
                <Badge
                  key={v.key}
                  variant="outline"
                  className="text-xs cursor-pointer font-mono"
                  title={`Click to copy: {{${v.key}}}`}
                  onClick={() => navigator.clipboard.writeText(`{{${v.key}}}`)}
                >
                  {`{{${v.key}}}`}
                </Badge>
              ))}
              <span className="text-xs text-gray-400 self-center">click to copy</span>
            </div>

            {preview ? (
              <div className="border rounded-lg p-4 bg-gray-50 space-y-3">
                <p className="text-sm font-medium text-gray-700">Subject: {previewSubject}</p>
                <div
                  className="prose prose-sm max-w-none text-gray-800"
                  dangerouslySetInnerHTML={{ __html: previewBody }}
                />
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label>Subject *</Label>
                  <Input
                    value={form.subject}
                    onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                    placeholder="e.g. Your premium reminder"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Body * (HTML supported)</Label>
                  <Textarea
                    value={form.body}
                    onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                    rows={10}
                    placeholder="<p>Dear {{client_name}},</p>"
                    required
                    className="font-mono text-sm"
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Link href="/emails">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" disabled={saving}>
            <Send size={16} className="mr-2" />
            {saving ? "Scheduling…" : "Schedule Email"}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function ScheduleEmailPage() {
  return (
    <Suspense>
      <ScheduleEmailContent />
    </Suspense>
  );
}
