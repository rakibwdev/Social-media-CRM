"use client";

import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { sellers, calcSubscription, formatMoney, getProductsBySeller } from "@/lib/data";
import { useOrders } from "@/lib/useOrders";
import { ExternalLink, Store } from "lucide-react";

export default function AdminSellersPage() {
  const { orders, ready } = useOrders();

  return (
    <AdminShell title="Sellers" subtitle="All seller accounts, their domains, and performance.">
      {!ready ? <p className="text-slate-500">Loading...</p> : (
        <div className="space-y-6">
          {sellers.map((seller) => {
            const sOrders = orders.filter((o) => o.sellerId === seller.id);
            const active = sOrders.filter((o) => o.status !== "cancelled");
            const revenue = active.reduce((sum, o) => sum + o.total, 0);
            const units = active.reduce((sum, o) => sum + o.quantity, 0);
            const sub = calcSubscription(seller.planId, units);
            const spam = sOrders.filter((o) => o.isSpam && o.status === "pending").length;
            const delivered = sOrders.filter((o) => o.status === "delivered").length;
            const products = getProductsBySeller(seller.id);

            return (
              <div key={seller.id} className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full text-white font-bold" style={{ backgroundColor: seller.avatarColor }}>
                      {seller.name.charAt(0)}
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">{seller.name}</h2>
                      <p className="text-sm text-slate-500">@{seller.username} · {seller.domain} · {seller.phone}</p>
                      <p className="text-xs text-slate-400">{seller.email} · Joined {seller.joinedAt}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 capitalize">{seller.planId} plan</span>
                    <Link href={`/store/${seller.slug}`} target="_blank" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                      <Store className="h-4 w-4" /> {seller.domain} <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
                <div className="grid gap-px bg-slate-100 sm:grid-cols-2 lg:grid-cols-6">
                  <Metric label="Orders" value={String(sOrders.length)} />
                  <Metric label="Delivered" value={String(delivered)} />
                  <Metric label="Revenue (GMV)" value={formatMoney(revenue)} />
                  <Metric label="Items sold" value={`${units} / ${sub.plan.includedUnits}`} />
                  <Metric label="Subscription bill" value={formatMoney(sub.total)} note={sub.overage > 0 ? `+${formatMoney(sub.overage)} overage` : "No overage"} />
                  <Metric label="Spam flags" value={String(spam)} valueClass={spam > 0 ? "text-rose-600" : "text-emerald-600"} />
                </div>
                <div className="px-6 py-4 text-sm text-slate-600">
                  <span className="font-medium text-slate-800">Products:</span>{" "}
                  {products.map((p) => p.name).join(", ")}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}

function Metric({ label, value, note, valueClass }: { label: string; value: string; note?: string; valueClass?: string }) {
  return (
    <div className="bg-white px-5 py-4">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-1.5 text-lg font-bold text-slate-900 ${valueClass || ""}`}>{value}</p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </div>
  );
}
