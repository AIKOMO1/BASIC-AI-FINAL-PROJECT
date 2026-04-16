"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, Users, Mail, Calendar, CreditCard, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { parseTags } from "@/lib/utils";
import Papa from "papaparse";

type Client = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  policyNumber?: string;
  tags: string;
  createdAt: string;
  _count: { payments: number; followUps: number; scheduledEmails: number };
};

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchClients = async (q = "") => {
    const res = await fetch(`/api/clients${q ? `?search=${encodeURIComponent(q)}` : ""}`);
    const data = await res.json();
    setClients(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    fetchClients(e.target.value);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete ${name}? This will remove all their emails, follow-ups, and payments.`))
      return;
    await fetch(`/api/clients/${id}`, { method: "DELETE" });
    toast.success(`${name} deleted`);
    fetchClients(search);
  };

  const handleCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        let imported = 0;
        for (const row of results.data as any[]) {
          const payload = {
            name: row.name || row.Name || "",
            email: row.email || row.Email || "",
            phone: row.phone || row.Phone || "",
            address: row.address || row.Address || "",
            policyNumber: row.policyNumber || row["Policy Number"] || "",
            notes: row.notes || row.Notes || "",
            tags: row.tags || row.Tags || "",
          };
          if (!payload.name || !payload.email) continue;
          await fetch("/api/clients", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }).catch(() => {});
          imported++;
        }
        toast.success(`Imported ${imported} client(s)`);
        fetchClients(search);
      },
    });
    e.target.value = "";
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
          <p className="text-gray-500 text-sm mt-0.5">{clients.length} total clients</p>
        </div>
        <div className="flex gap-2">
          <label className="cursor-pointer">
            <input type="file" accept=".csv" className="hidden" onChange={handleCSVImport} />
            <Button variant="outline" asChild>
              <span>
                <Upload size={16} className="mr-2" /> Import CSV
              </span>
            </Button>
          </label>
          <Link href="/clients/new">
            <Button>
              <Plus size={16} className="mr-2" /> Add Client
            </Button>
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <Input
          placeholder="Search by name, email, or policy number…"
          className="pl-9"
          value={search}
          onChange={handleSearch}
        />
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading…</div>
      ) : clients.length === 0 ? (
        <div className="text-center py-16">
          <Users size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500">
            {search ? "No clients match your search." : "No clients yet."}
          </p>
          {!search && (
            <Link href="/clients/new">
              <Button className="mt-4">
                <Plus size={16} className="mr-2" /> Add your first client
              </Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {clients.map((client) => (
            <Card key={client.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <Link href={`/clients/${client.id}`} className="group">
                    <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                      {client.name}
                    </h3>
                    <p className="text-sm text-gray-500">{client.email}</p>
                    {client.phone && <p className="text-xs text-gray-400">{client.phone}</p>}
                  </Link>
                  <button
                    onClick={() => handleDelete(client.id, client.name)}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {client.policyNumber && (
                  <p className="text-xs text-gray-500 mb-2">
                    Policy: <span className="font-mono font-medium">{client.policyNumber}</span>
                  </p>
                )}

                {/* Tags */}
                {client.tags && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {parseTags(client.tags).map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-[11px] px-1.5 py-0">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Counts */}
                <div className="flex gap-3 text-xs text-gray-400 border-t pt-3 mt-2">
                  <span className="flex items-center gap-1">
                    <Mail size={11} /> {client._count.scheduledEmails}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar size={11} /> {client._count.followUps}
                  </span>
                  <span className="flex items-center gap-1">
                    <CreditCard size={11} /> {client._count.payments}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
