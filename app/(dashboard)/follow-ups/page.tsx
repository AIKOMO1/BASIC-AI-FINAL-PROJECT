"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Calendar,
  CheckCircle2,
  Trash2,
  Save,
  X,
  AlertCircle,
  Clock,
} from "lucide-react";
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
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/utils";
import { format } from "date-fns";

type Client = { id: string; name: string; email: string };
type FollowUp = {
  id: string;
  title: string;
  notes?: string;
  scheduledAt: string;
  completedAt?: string;
  status: string;
  sendEmail: boolean;
  client: Client;
};

const STATUS_STYLES: Record<string, { color: string; icon: React.ElementType }> = {
  PENDING: { color: "bg-yellow-100 text-yellow-800", icon: Clock },
  COMPLETED: { color: "bg-green-100 text-green-800", icon: CheckCircle2 },
  OVERDUE: { color: "bg-red-100 text-red-800", icon: AlertCircle },
};

function FollowUpsContent() {
  const searchParams = useSearchParams();
  const preClientId = searchParams.get("clientId");
  const openNew = searchParams.get("new") === "1";

  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [showForm, setShowForm] = useState(openNew);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [form, setForm] = useState({
    clientId: preClientId ?? "",
    title: "",
    notes: "",
    scheduledAt: format(new Date(Date.now() + 24 * 60 * 60 * 1000), "yyyy-MM-dd'T'HH:mm"),
    sendEmail: false,
  });

  const fetchAll = async () => {
    const [fu, cl] = await Promise.all([
      fetch("/api/follow-ups").then((r) => r.json()),
      fetch("/api/clients").then((r) => r.json()),
    ]);
    setFollowUps(fu);
    setClients(cl);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientId || !form.title) {
      toast.error("Client and title are required");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/follow-ups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      toast.success("Follow-up scheduled");
      setShowForm(false);
      setForm({ clientId: "", title: "", notes: "", scheduledAt: format(new Date(Date.now() + 24 * 60 * 60 * 1000), "yyyy-MM-dd'T'HH:mm"), sendEmail: false });
      fetchAll();
    } else {
      toast.error("Failed to schedule");
    }
  };

  const complete = async (id: string) => {
    await fetch(`/api/follow-ups/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "COMPLETED" }),
    });
    toast.success("Marked as complete");
    fetchAll();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this follow-up?")) return;
    await fetch(`/api/follow-ups/${id}`, { method: "DELETE" });
    toast.success("Deleted");
    fetchAll();
  };

  const filtered = followUps.filter((f) => statusFilter === "ALL" || f.status === statusFilter);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Follow-Ups</h1>
          <p className="text-gray-500 text-sm mt-0.5">{filtered.length} follow-ups</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? <X size={16} className="mr-2" /> : <Plus size={16} className="mr-2" />}
          {showForm ? "Cancel" : "Add Follow-Up"}
        </Button>
      </div>

      {/* Add form */}
      {showForm && (
        <Card className="mb-6 border-blue-200 bg-blue-50">
          <CardContent className="pt-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Client *</Label>
                  <Select value={form.clientId} onValueChange={(v) => setForm((f) => ({ ...f, clientId: v ?? "" }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select client…" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Scheduled Date & Time *</Label>
                  <Input
                    type="datetime-local"
                    value={form.scheduledAt}
                    onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Title *</Label>
                <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Renewal discussion call" required />
              </div>
              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={3} placeholder="Optional notes…" />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="sendEmail"
                  checked={form.sendEmail}
                  onChange={(e) => setForm((f) => ({ ...f, sendEmail: e.target.checked }))}
                  className="rounded"
                />
                <Label htmlFor="sendEmail" className="text-sm cursor-pointer">
                  Auto-send follow-up email on this date
                </Label>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowForm(false)}><X size={14} className="mr-1" /> Cancel</Button>
                <Button type="submit" disabled={saving}><Save size={14} className="mr-1" /> {saving ? "Saving…" : "Schedule"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Filter */}
      <div className="mb-5">
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "ALL")}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="OVERDUE">Overdue</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <Calendar size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500">No follow-ups found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((f) => {
            const { color, icon: Icon } = STATUS_STYLES[f.status] ?? STATUS_STYLES.PENDING;
            return (
              <Card key={f.id} className={f.status === "OVERDUE" ? "border-red-200" : ""}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <Icon size={16} className={`mt-0.5 shrink-0 ${f.status === "OVERDUE" ? "text-red-500" : f.status === "COMPLETED" ? "text-green-500" : "text-yellow-500"}`} />
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900">{f.title}</p>
                        <div className="flex items-center gap-2 text-sm text-gray-500 flex-wrap mt-0.5">
                          <Link href={`/clients/${f.client.id}`} className="text-blue-600 hover:underline font-medium">
                            {f.client.name}
                          </Link>
                          <span className="text-gray-300">·</span>
                          <span>{formatDateTime(f.scheduledAt)}</span>
                          {f.sendEmail && <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-blue-600 border-blue-200">Auto Email</Badge>}
                        </div>
                        {f.notes && <p className="text-sm text-gray-500 mt-1">{f.notes}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge className={`text-[10px] ${color}`}>{f.status}</Badge>
                      {f.status === "PENDING" && (
                        <button onClick={() => complete(f.id)} className="text-green-500 hover:text-green-700" title="Mark complete">
                          <CheckCircle2 size={18} />
                        </button>
                      )}
                      <button onClick={() => remove(f.id)} className="text-gray-400 hover:text-red-500" title="Delete">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function FollowUpsPage() {
  return <Suspense><FollowUpsContent /></Suspense>;
}
