"use client";

import { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Save, X } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { TEMPLATE_VARIABLES } from "@/lib/template-engine";

type Template = {
  id: string;
  name: string;
  subject: string;
  body: string;
  type: string;
};

const TYPE_LABELS: Record<string, string> = {
  GENERAL: "General",
  FOLLOW_UP: "Follow-Up",
  PAYMENT_REMINDER: "Payment Reminder",
  WELCOME: "Welcome",
};

const TYPE_COLORS: Record<string, string> = {
  GENERAL: "bg-gray-100 text-gray-700",
  FOLLOW_UP: "bg-purple-100 text-purple-700",
  PAYMENT_REMINDER: "bg-orange-100 text-orange-700",
  WELCOME: "bg-blue-100 text-blue-700",
};

const BLANK: Omit<Template, "id"> = { name: "", subject: "", body: "", type: "GENERAL" };

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [editing, setEditing] = useState<string | null>(null); // id or "new"
  const [form, setForm] = useState<Omit<Template, "id">>(BLANK);
  const [saving, setSaving] = useState(false);

  const fetchTemplates = async () => {
    const data = await fetch("/api/emails/templates").then((r) => r.json());
    setTemplates(data);
  };

  useEffect(() => { fetchTemplates(); }, []);

  const startEdit = (t: Template) => {
    setEditing(t.id);
    setForm({ name: t.name, subject: t.subject, body: t.body, type: t.type });
  };

  const startNew = () => {
    setEditing("new");
    setForm(BLANK);
  };

  const cancelEdit = () => { setEditing(null); setForm(BLANK); };

  const set = (field: string) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSave = async () => {
    if (!form.name || !form.subject || !form.body) {
      toast.error("Name, subject, and body are required");
      return;
    }
    setSaving(true);
    let res;
    if (editing === "new") {
      res = await fetch("/api/emails/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    } else {
      res = await fetch(`/api/emails/templates/${editing}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    }
    setSaving(false);
    if (res.ok) {
      toast.success(editing === "new" ? "Template created" : "Template updated");
      cancelEdit();
      fetchTemplates();
    } else {
      toast.error("Failed to save");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete template "${name}"?`)) return;
    await fetch(`/api/emails/templates/${id}`, { method: "DELETE" });
    toast.success("Template deleted");
    fetchTemplates();
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Email Templates</h1>
        <Button onClick={startNew}>
          <Plus size={16} className="mr-2" /> New Template
        </Button>
      </div>

      {/* Edit/New form */}
      {editing && (
        <Card className="mb-6 border-blue-200 bg-blue-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-blue-800">
              {editing === "new" ? "New Template" : "Edit Template"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={form.name} onChange={set("name")} placeholder="Template name" />
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v ?? "" }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TYPE_LABELS).map(([v, l]) => (
                      <SelectItem key={v} value={v}>{l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Input value={form.subject} onChange={set("subject")} placeholder="Email subject" />
            </div>

            <div className="space-y-1.5">
              <Label>Body (HTML supported)</Label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {TEMPLATE_VARIABLES.map((v) => (
                  <Badge
                    key={v.key}
                    variant="outline"
                    className="text-xs cursor-pointer font-mono hover:bg-blue-100"
                    onClick={() => navigator.clipboard.writeText(`{{${v.key}}}`)}
                    title={`Copy: {{${v.key}}}`}
                  >
                    {`{{${v.key}}}`}
                  </Badge>
                ))}
                <span className="text-xs text-gray-400 self-center">click to copy</span>
              </div>
              <Textarea value={form.body} onChange={set("body")} rows={8} className="font-mono text-sm" />
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="ghost" onClick={cancelEdit}>
                <X size={14} className="mr-1" /> Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                <Save size={14} className="mr-1" /> {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Template list */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {templates.map((t) => (
          <Card key={t.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{t.name}</p>
                  <p className="text-sm text-gray-500 truncate">{t.subject}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Badge className={`text-[10px] ${TYPE_COLORS[t.type] ?? "bg-gray-100"}`}>
                    {TYPE_LABELS[t.type] ?? t.type}
                  </Badge>
                </div>
              </div>
              <p className="text-xs text-gray-400 line-clamp-2 mb-3" dangerouslySetInnerHTML={{ __html: t.body.replace(/<[^>]+>/g, " ").trim() }} />
              <div className="flex gap-2 justify-end">
                <Button size="sm" variant="ghost" onClick={() => startEdit(t)}>
                  <Edit2 size={13} className="mr-1" /> Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-500 hover:text-red-700"
                  onClick={() => handleDelete(t.id, t.name)}
                >
                  <Trash2 size={13} />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
