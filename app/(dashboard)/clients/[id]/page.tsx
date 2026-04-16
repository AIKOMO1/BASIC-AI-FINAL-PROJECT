"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Edit2,
  Save,
  X,
  Mail,
  Calendar,
  CreditCard,
  Plus,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { formatDate, formatDateTime, formatCurrency, parseTags } from "@/lib/utils";

type Client = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  policyNumber?: string;
  notes?: string;
  tags: string;
  createdAt: string;
  scheduledEmails: any[];
  followUps: any[];
  payments: any[];
};

const statusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  SENT: "bg-green-100 text-green-800",
  FAILED: "bg-red-100 text-red-800",
  CANCELLED: "bg-gray-100 text-gray-600",
  COMPLETED: "bg-green-100 text-green-800",
  OVERDUE: "bg-red-100 text-red-800",
  PAID: "bg-green-100 text-green-800",
};

export default function ClientProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<Client>>({});
  const [saving, setSaving] = useState(false);

  const fetch_ = async () => {
    const res = await fetch(`/api/clients/${id}`);
    if (!res.ok) { router.push("/clients"); return; }
    const data = await res.json();
    setClient(data);
    setForm(data);
  };

  useEffect(() => { fetch_(); }, [id]);

  const set = (field: string) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSave = async () => {
    setSaving(true);
    const res = await fetch(`/api/clients/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      toast.success("Client updated");
      setEditing(false);
      fetch_();
    } else {
      toast.error("Failed to update");
    }
  };

  const markPaymentPaid = async (paymentId: string) => {
    await fetch(`/api/payments/${paymentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PAID" }),
    });
    toast.success("Payment marked as paid");
    fetch_();
  };

  const completeFollowUp = async (followUpId: string) => {
    await fetch(`/api/follow-ups/${followUpId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "COMPLETED" }),
    });
    toast.success("Follow-up completed");
    fetch_();
  };

  if (!client) return <div className="p-6 text-gray-400">Loading…</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link href="/clients">
            <Button variant="ghost" size="sm">
              <ArrowLeft size={16} className="mr-1" /> Back
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">{client.name}</h1>
            <p className="text-sm text-gray-500">{client.email}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/emails/schedule?clientId=${client.id}`}>
            <Button variant="outline" size="sm">
              <Mail size={14} className="mr-1.5" /> Schedule Email
            </Button>
          </Link>
          <Link href={`/follow-ups?clientId=${client.id}&new=1`}>
            <Button variant="outline" size="sm">
              <Calendar size={14} className="mr-1.5" /> Add Follow-Up
            </Button>
          </Link>
          <Link href={`/payments?clientId=${client.id}&new=1`}>
            <Button variant="outline" size="sm">
              <CreditCard size={14} className="mr-1.5" /> Add Payment
            </Button>
          </Link>
          {!editing ? (
            <Button size="sm" onClick={() => setEditing(true)}>
              <Edit2 size={14} className="mr-1.5" /> Edit
            </Button>
          ) : (
            <>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                <Save size={14} className="mr-1.5" /> {saving ? "Saving…" : "Save"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setForm(client); }}>
                <X size={14} />
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Info */}
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm font-semibold">Contact Details</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {editing ? (
                <div className="space-y-3">
                  {(["name", "email", "phone", "address", "policyNumber"] as const).map((field) => (
                    <div key={field} className="space-y-1">
                      <Label className="capitalize text-xs">{field === "policyNumber" ? "Policy Number" : field}</Label>
                      <Input value={(form as any)[field] ?? ""} onChange={set(field)} />
                    </div>
                  ))}
                  <div className="space-y-1">
                    <Label className="text-xs">Tags</Label>
                    <Input value={form.tags ?? ""} onChange={set("tags")} placeholder="VIP, New" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Notes</Label>
                    <Textarea value={form.notes ?? ""} onChange={set("notes")} rows={3} />
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-y-2 text-xs">
                    <span className="text-gray-500">Email</span>
                    <span className="font-medium truncate">{client.email}</span>
                    {client.phone && <>
                      <span className="text-gray-500">Phone</span>
                      <span className="font-medium">{client.phone}</span>
                    </>}
                    {client.policyNumber && <>
                      <span className="text-gray-500">Policy</span>
                      <span className="font-mono font-medium">{client.policyNumber}</span>
                    </>}
                    {client.address && <>
                      <span className="text-gray-500">Address</span>
                      <span className="font-medium">{client.address}</span>
                    </>}
                    <span className="text-gray-500">Since</span>
                    <span>{formatDate(client.createdAt)}</span>
                  </div>
                  {client.tags && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {parseTags(client.tags).map((t) => (
                        <Badge key={t} variant="secondary" className="text-[11px]">{t}</Badge>
                      ))}
                    </div>
                  )}
                  {client.notes && (
                    <div className="border-t pt-3">
                      <p className="text-xs text-gray-500 mb-1">Notes</p>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">{client.notes}</p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Tabs */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="emails">
            <TabsList className="w-full">
              <TabsTrigger value="emails" className="flex-1">
                Emails ({client.scheduledEmails.length})
              </TabsTrigger>
              <TabsTrigger value="followups" className="flex-1">
                Follow-Ups ({client.followUps.length})
              </TabsTrigger>
              <TabsTrigger value="payments" className="flex-1">
                Payments ({client.payments.length})
              </TabsTrigger>
            </TabsList>

            {/* Emails tab */}
            <TabsContent value="emails">
              <Card>
                <CardContent className="pt-4">
                  <div className="flex justify-end mb-3">
                    <Link href={`/emails/schedule?clientId=${client.id}`}>
                      <Button size="sm" variant="outline"><Plus size={14} className="mr-1" /> Schedule</Button>
                    </Link>
                  </div>
                  {client.scheduledEmails.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-6">No emails yet</p>
                  ) : (
                    <div className="space-y-3">
                      {client.scheduledEmails.map((e: any) => (
                        <div key={e.id} className="flex items-start justify-between gap-2 border-b pb-3 last:border-0">
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{e.subject}</p>
                            <p className="text-xs text-gray-400">
                              {e.status === "SENT"
                                ? `Sent ${formatDateTime(e.sentAt)}`
                                : `Scheduled ${formatDateTime(e.scheduledAt)}`}
                            </p>
                          </div>
                          <Badge className={`text-[10px] shrink-0 ${statusColors[e.status]}`}>
                            {e.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Follow-ups tab */}
            <TabsContent value="followups">
              <Card>
                <CardContent className="pt-4">
                  <div className="flex justify-end mb-3">
                    <Link href={`/follow-ups?clientId=${client.id}&new=1`}>
                      <Button size="sm" variant="outline"><Plus size={14} className="mr-1" /> Add</Button>
                    </Link>
                  </div>
                  {client.followUps.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-6">No follow-ups yet</p>
                  ) : (
                    <div className="space-y-3">
                      {client.followUps.map((f: any) => (
                        <div key={f.id} className="flex items-start justify-between gap-2 border-b pb-3 last:border-0">
                          <div>
                            <p className="text-sm font-medium">{f.title}</p>
                            <p className="text-xs text-gray-400">{formatDateTime(f.scheduledAt)}</p>
                            {f.notes && <p className="text-xs text-gray-500 mt-1">{f.notes}</p>}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge className={`text-[10px] ${statusColors[f.status]}`}>{f.status}</Badge>
                            {f.status === "PENDING" && (
                              <button
                                onClick={() => completeFollowUp(f.id)}
                                className="text-green-600 hover:text-green-700"
                                title="Mark complete"
                              >
                                <CheckCircle2 size={16} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Payments tab */}
            <TabsContent value="payments">
              <Card>
                <CardContent className="pt-4">
                  <div className="flex justify-end mb-3">
                    <Link href={`/payments?clientId=${client.id}&new=1`}>
                      <Button size="sm" variant="outline"><Plus size={14} className="mr-1" /> Add</Button>
                    </Link>
                  </div>
                  {client.payments.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-6">No payments yet</p>
                  ) : (
                    <div className="space-y-3">
                      {client.payments.map((p: any) => (
                        <div key={p.id} className="flex items-center justify-between gap-2 border-b pb-3 last:border-0">
                          <div>
                            <p className="text-sm font-medium">{formatCurrency(p.amount)}</p>
                            <p className="text-xs text-gray-400">
                              Due: {formatDate(p.dueDate)}
                              {p.paidDate && ` · Paid: ${formatDate(p.paidDate)}`}
                            </p>
                            {p.description && <p className="text-xs text-gray-500">{p.description}</p>}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge className={`text-[10px] ${statusColors[p.status]}`}>{p.status}</Badge>
                            {p.status !== "PAID" && (
                              <button
                                onClick={() => markPaymentPaid(p.id)}
                                className="text-green-600 hover:text-green-700"
                                title="Mark as paid"
                              >
                                <CheckCircle2 size={16} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
