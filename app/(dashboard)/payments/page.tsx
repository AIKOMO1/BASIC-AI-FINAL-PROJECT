"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Plus, CreditCard, CheckCircle2, Trash2, Save, X, AlertCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { formatDate, formatCurrency } from "@/lib/utils";
import { format } from "date-fns";

type Client = { id: string; name: string; email: string };
type Payment = {
  id: string;
  amount: number;
  dueDate: string;
  paidDate?: string;
  status: string;
  description?: string;
  client: Client;
  reminded7d: boolean;
  reminded1d: boolean;
  remindedOverdue: boolean;
};

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  PAID: "bg-green-100 text-green-800",
  OVERDUE: "bg-red-100 text-red-800",
};

function PaymentsContent() {
  const searchParams = useSearchParams();
  const preClientId = searchParams.get("clientId");
  const openNew = searchParams.get("new") === "1";

  const [payments, setPayments] = useState<Payment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [showForm, setShowForm] = useState(openNew);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") ?? "ALL");

  const [form, setForm] = useState({
    clientId: preClientId ?? "",
    amount: "",
    dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), "yyyy-MM-dd"),
    description: "",
  });

  const fetchAll = async () => {
    const [pmt, cl] = await Promise.all([
      fetch("/api/payments").then((r) => r.json()),
      fetch("/api/clients").then((r) => r.json()),
    ]);
    setPayments(pmt);
    setClients(cl);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientId || !form.amount || !form.dueDate) {
      toast.error("Client, amount, and due date are required");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      toast.success("Payment added");
      setShowForm(false);
      setForm({ clientId: "", amount: "", dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), "yyyy-MM-dd"), description: "" });
      fetchAll();
    } else {
      toast.error("Failed to add payment");
    }
  };

  const markPaid = async (id: string) => {
    await fetch(`/api/payments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PAID" }),
    });
    toast.success("Marked as paid");
    fetchAll();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this payment record?")) return;
    await fetch(`/api/payments/${id}`, { method: "DELETE" });
    toast.success("Deleted");
    fetchAll();
  };

  const filtered = payments.filter((p) => statusFilter === "ALL" || p.status === statusFilter);

  const totalOverdue = payments.filter((p) => p.status === "OVERDUE").reduce((s, p) => s + p.amount, 0);
  const totalPending = payments.filter((p) => p.status === "PENDING").reduce((s, p) => s + p.amount, 0);

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
          <p className="text-gray-500 text-sm mt-0.5">{filtered.length} payment records</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? <X size={16} className="mr-2" /> : <Plus size={16} className="mr-2" />}
          {showForm ? "Cancel" : "Add Payment"}
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-red-50 border border-red-100 rounded-xl p-4">
          <p className="text-xs text-red-500 font-medium mb-1">Total Overdue</p>
          <p className="text-xl font-bold text-red-700">{formatCurrency(totalOverdue)}</p>
        </div>
        <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-4">
          <p className="text-xs text-yellow-600 font-medium mb-1">Total Pending</p>
          <p className="text-xl font-bold text-yellow-700">{formatCurrency(totalPending)}</p>
        </div>
      </div>

      {/* Add form */}
      {showForm && (
        <Card className="mb-6 border-blue-200 bg-blue-50">
          <CardContent className="pt-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>Client *</Label>
                  <Select value={form.clientId} onValueChange={(v) => setForm((f) => ({ ...f, clientId: v ?? "" }))}>
                    <SelectTrigger><SelectValue placeholder="Select client…" /></SelectTrigger>
                    <SelectContent>
                      {clients.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Amount (R) *</Label>
                  <Input type="number" step="0.01" min="0" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} placeholder="0.00" required />
                </div>
                <div className="space-y-1.5">
                  <Label>Due Date *</Label>
                  <Input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} required />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="e.g. Monthly premium — April 2026" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowForm(false)}><X size={14} className="mr-1" /> Cancel</Button>
                <Button type="submit" disabled={saving}><Save size={14} className="mr-1" /> {saving ? "Saving…" : "Add Payment"}</Button>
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
            <SelectItem value="PAID">Paid</SelectItem>
            <SelectItem value="OVERDUE">Overdue</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <CreditCard size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500">No payment records found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <Card key={p.id} className={p.status === "OVERDUE" ? "border-red-200" : ""}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <CreditCard size={16} className={`mt-0.5 shrink-0 ${p.status === "OVERDUE" ? "text-red-500" : p.status === "PAID" ? "text-green-500" : "text-yellow-500"}`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-gray-900">{formatCurrency(p.amount)}</p>
                        <Badge className={`text-[10px] ${STATUS_STYLES[p.status]}`}>{p.status}</Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-500 flex-wrap mt-0.5">
                        <Link href={`/clients/${p.client.id}`} className="text-blue-600 hover:underline font-medium">
                          {p.client.name}
                        </Link>
                        <span className="text-gray-300">·</span>
                        <span>Due: {formatDate(p.dueDate)}</span>
                        {p.paidDate && <><span className="text-gray-300">·</span><span>Paid: {formatDate(p.paidDate)}</span></>}
                      </div>
                      {p.description && <p className="text-xs text-gray-500 mt-0.5">{p.description}</p>}
                      {/* Reminder badges */}
                      <div className="flex gap-1 mt-1">
                        {p.reminded7d && <Badge variant="outline" className="text-[9px] px-1 py-0 text-blue-500">7d sent</Badge>}
                        {p.reminded1d && <Badge variant="outline" className="text-[9px] px-1 py-0 text-orange-500">1d sent</Badge>}
                        {p.remindedOverdue && <Badge variant="outline" className="text-[9px] px-1 py-0 text-red-500">overdue sent</Badge>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {p.status !== "PAID" && (
                      <button onClick={() => markPaid(p.id)} className="text-green-500 hover:text-green-700" title="Mark as paid">
                        <CheckCircle2 size={18} />
                      </button>
                    )}
                    <button onClick={() => remove(p.id)} className="text-gray-400 hover:text-red-500" title="Delete">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PaymentsPage() {
  return <Suspense><PaymentsContent /></Suspense>;
}
