"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { useSellerSession } from "@/lib/useSession";
import { Globe, Plus, CheckCircle2, Clock, Trash2, Star } from "lucide-react";

type DomainRow = {
  id: string;
  hostname: string;
  is_primary: boolean;
  verification_status: "pending" | "verified" | "failed";
  created_at: string;
};

function keyFor(sellerId: string) {
  return `smcrm_domains_${sellerId}`;
}

export default function DomainsPage() {
  const { seller } = useSellerSession();
  const [domains, setDomains] = useState<DomainRow[]>([]);
  const [host, setHost] = useState("");

  useEffect(() => {
    const raw = localStorage.getItem(keyFor(seller.id));
    if (raw) {
      try { setDomains(JSON.parse(raw)); return; } catch {}
    }
    setDomains([{
      id: "d1",
      hostname: seller.domain,
      is_primary: true,
      verification_status: "verified",
      created_at: seller.joinedAt,
    }]);
  }, [seller.id, seller.domain, seller.joinedAt]);

  function persist(next: DomainRow[]) {
    setDomains(next);
    localStorage.setItem(keyFor(seller.id), JSON.stringify(next));
  }

  function addDomain(e: React.FormEvent) {
    e.preventDefault();
    const hostname = host.trim().toLowerCase();
    if (!hostname || !hostname.includes(".")) return;
    if (domains.some((d) => d.hostname === hostname)) return;
    persist([{
      id: `d-${Date.now()}`,
      hostname,
      is_primary: domains.length === 0,
      verification_status: "pending",
      created_at: new Date().toISOString().slice(0, 10),
    }, ...domains]);
    setHost("");
  }

  function makePrimary(id: string) {
    persist(domains.map((d) => ({ ...d, is_primary: d.id === id })));
  }

  function remove(id: string) {
    const next = domains.filter((d) => d.id !== id);
    if (next.length && !next.some((d) => d.is_primary)) next[0].is_primary = true;
    persist(next);
  }

  return (
    <DashboardShell title="Domains" subtitle="Connect and manage custom domains for your storefront. Each domain resolves to one site.">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-brand-600" />
            <h2 className="font-semibold text-slate-900">Connect domain</h2>
          </div>
          <p className="mt-2 text-sm text-slate-500">Add your custom domain. Point your DNS (CNAME/A record) to the platform, then verification will complete.</p>
          <form onSubmit={addDomain} className="mt-5 space-y-3">
            <input value={host} onChange={(e) => setHost(e.target.value)} placeholder="e.g. shop.yourdomain.com" className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500" />
            <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-700">
              <Plus className="h-4 w-4" /> Add domain
            </button>
          </form>
          <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600 space-y-1">
            <p className="font-medium text-slate-800">DNS setup (example)</p>
            <p>CNAME: <span className="font-mono">www</span> → <span className="font-mono">proxy.sosalcrm.com</span></p>
            <p>A record: <span className="font-mono">@</span> → <span className="font-mono">YOUR_SERVER_IP</span></p>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="font-semibold text-slate-900">Your domains</h2>
            <p className="text-sm text-slate-500">Primary domain is used as the main storefront address.</p>
          </div>
          <div className="divide-y divide-slate-100">
            {domains.map((d) => (
              <div key={d.id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-slate-900">{d.hostname}</p>
                    {d.is_primary && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">Primary</span>}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                    {d.verification_status === "verified" ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Clock className="h-3.5 w-3.5 text-amber-500" />}
                    <span className="capitalize">{d.verification_status}</span>
                    <span>· Added {d.created_at}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!d.is_primary && (
                    <button onClick={() => makePrimary(d.id)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <Star className="h-3.5 w-3.5" /> Make primary
                    </button>
                  )}
                  <button onClick={() => remove(d.id)} className="inline-flex items-center rounded-lg border border-slate-200 px-2.5 py-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            {domains.length === 0 && <div className="px-6 py-10 text-center text-slate-500">No domains connected yet.</div>}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
