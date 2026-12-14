"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import StatusPill from "@/components/StatusPill";
import { useSellerSession } from "@/lib/useSession";
import { useOrders } from "@/lib/useOrders";
import { formatDate, formatMoney } from "@/lib/data";
import { ShieldAlert, Phone, MapPin, Check, X, Eye } from "lucide-react";
import type { Order, OrderStatus } from "@/lib/types";

type Filter = "all" | "pending" | "spam" | "confirmed" | "shipped" | "delivered" | "cancelled";

export default function OrdersPage() {
  return (
    <DashboardShell
      title="Orders & fraud check"
      subtitle="Review orders, verify flagged ones, and move confirmed orders to delivery."
    >
      <Suspense fallback={<div className="py-10 text-center text-slate-500">Loading orders...</div>}>
        <OrdersInner />
      </Suspense>
    </DashboardShell>
  );
}

function OrdersInner() {
  const { seller } = useSellerSession();
  const { orders, ready, markConfirmed, markCancelled, setStatus } = useOrders();
  const searchParams = useSearchParams();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);

  useEffect(() => {
    const f = searchParams.get("filter");
    if (f === "spam" || f === "pending" || f === "confirmed" || f === "shipped" || f === "delivered" || f === "cancelled" || f === "all") {
      setFilter(f);
    }
  }, [searchParams]);

  const myOrders = useMemo(
    () => orders.filter((o) => o.sellerId === seller.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    [orders, seller.id]
  );

  const counts = {
    all: myOrders.length,
    pending: myOrders.filter((o) => o.status === "pending" && !o.isSpam).length,
    spam: myOrders.filter((o) => o.isSpam && o.status === "pending").length,
    confirmed: myOrders.filter((o) => o.status === "confirmed").length,
    shipped: myOrders.filter((o) => o.status === "shipped").length,
    delivered: myOrders.filter((o) => o.status === "delivered").length,
    cancelled: myOrders.filter((o) => o.status === "cancelled").length,
  };

  const filtered = myOrders.filter((o) => {
    if (filter === "spam" && !(o.isSpam && o.status === "pending")) return false;
    else if (filter === "pending" && !(o.status === "pending" && !o.isSpam)) return false;
    else if (filter !== "all" && filter !== "spam" && filter !== "pending" && o.status !== filter) return false;
    if (dateFrom && o.createdAt < dateFrom) return false;
    if (dateTo && o.createdAt > dateTo) return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      o.id.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q) ||
      o.productName.toLowerCase().includes(q)
    );
  });

  function downloadOrdersCsv() {
    const rows = [
      ["Order ID", "Date", "Customer", "Phone", "Address", "Product", "Quantity", "Total", "Status", "Risk", "Tracking"],
      ...filtered.map((o) => [o.id, o.createdAt, o.customerName, o.customerPhone, o.customerAddress, o.productName, String(o.quantity), String(o.total), o.isSpam && o.status === "pending" ? "spam/verify" : o.status, `${o.riskLevel}(${o.riskScore})`, o.trackingCode]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-${seller.slug}-${dateFrom || "all"}-${dateTo || "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function statusOptions(o: Order): OrderStatus[] {
    if (o.status === "cancelled") return ["cancelled"];
    if (o.isSpam && o.status === "pending") return ["pending"];
    return ["pending", "confirmed", "shipped", "delivered", "cancelled"];
  }

  return (
    <div className="space-y-6">
      {/* Spam banner */}
      {counts.spam > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-rose-600" />
            <div>
              <p className="font-semibold text-rose-900">{counts.spam} order{counts.spam > 1 ? "s" : ""} need verification</p>
              <p className="text-sm text-rose-800">These were flagged by fraud detection. Call the customer to verify, then confirm or cancel.</p>
            </div>
          </div>
          <button
            onClick={() => setFilter("spam")}
            className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Review spam queue
          </button>
        </div>
      )}

      {/* Search + Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 flex-1">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700">Search orders</label>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by order ID, customer, phone, product..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">From date</label>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-brand-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">To date</label>
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-brand-500" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-sm text-slate-500">{filtered.length} result{filtered.length !== 1 ? "s" : ""}</p>
            <button onClick={downloadOrdersCsv} className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">Download CSV</button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
        {([
          ["all", "All"],
          ["spam", "Spam / Verify"],
          ["pending", "Pending"],
          ["confirmed", "Confirmed"],
          ["shipped", "Shipped"],
          ["delivered", "Delivered"],
          ["cancelled", "Cancelled"],
        ] as [Filter, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium border transition ${
              filter === key
                ? "border-brand-300 bg-brand-50 text-brand-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {label}
            <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${filter === key ? "bg-brand-100 text-brand-700" : "bg-slate-100 text-slate-600"}`}>
              {counts[key]}
            </span>
          </button>
        ))}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Table */}
        <div className="xl:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Risk</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!ready && (
                  <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">Loading...</td></tr>
                )}
                {ready && filtered.length === 0 && (
                  <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">No orders in this view.</td></tr>
                )}
                {filtered.map((o) => (
                  <tr key={o.id} className={`hover:bg-slate-50/60 ${selected?.id === o.id ? "bg-brand-50/40" : ""}`}>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{o.id}</p>
                      <p className="text-xs text-slate-500">{o.productName}{o.quantity > 1 ? ` x${o.quantity}` : ""}</p>
                      <p className="text-xs text-slate-400">{formatDate(o.createdAt)}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-slate-800">{o.customerName}</p>
                      <p className="text-xs text-slate-500">{o.customerPhone}</p>
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-900">{formatMoney(o.total)}</td>
                    <td className="px-5 py-4">
                      <RiskBadge level={o.riskLevel} score={o.riskScore} />
                    </td>
                    <td className="px-5 py-4"><StatusPill status={o.status} isSpam={o.isSpam} /></td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelected(o)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                        {o.isSpam && o.status === "pending" && (
                          <>
                            <button
                              onClick={() => { markConfirmed(o.id); if (selected?.id === o.id) setSelected({ ...o, status: "confirmed", isSpam: false }); }}
                              className="inline-flex items-center rounded-lg bg-emerald-600 px-2 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                              title="Confirm order"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => { markCancelled(o.id); if (selected?.id === o.id) setSelected({ ...o, status: "cancelled", isSpam: false }); }}
                              className="inline-flex items-center rounded-lg bg-white border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                              title="Cancel order"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">Order details</h2>
          {!selected ? (
            <p className="mt-4 text-sm text-slate-500">Select an order to see details and fraud signals.</p>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-bold text-slate-900">{selected.id}</p>
                  <p className="text-sm text-slate-500">{formatDate(selected.createdAt)}</p>
                </div>
                <StatusPill status={selected.status} isSpam={selected.isSpam} />
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Product</span><span className="font-medium text-slate-900 text-right">{selected.productName}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Quantity</span><span className="font-medium text-slate-900">{selected.quantity}</span></div>

                <div className="flex justify-between"><span className="text-slate-500">Total</span><span className="font-semibold text-slate-900">{formatMoney(selected.total)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Tracking</span><span className="font-mono text-xs text-slate-700">{selected.trackingCode}</span></div>
              </div>

              <div className="space-y-2 text-sm">
                <p className="font-medium text-slate-900">Customer</p>
                <p className="text-slate-700">{selected.customerName}</p>
                <p className="flex items-center gap-2 text-slate-600"><Phone className="h-4 w-4 text-slate-400" /> {selected.customerPhone}</p>
                <p className="flex items-start gap-2 text-slate-600"><MapPin className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" /> {selected.customerAddress}</p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-900">Fraud assessment</p>
                  <RiskBadge level={selected.riskLevel} score={selected.riskScore} />
                </div>
                {selected.riskReasons.length === 0 ? (
                  <p className="mt-2 text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">No risk signals detected.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {selected.riskReasons.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-rose-700">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                        {r}
                      </li>
                    ))}
                  </ul>
                )}
                {selected.isSpam && selected.status === "pending" && (
                  <p className="mt-3 text-xs text-slate-500">Recommended: call the customer to verify the order before confirming.</p>
                )}
              </div>

              {/* Actions */}
              <div className="border-t border-slate-100 pt-4 space-y-3">
                {selected.isSpam && selected.status === "pending" ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => { markConfirmed(selected.id); setSelected({ ...selected, status: "confirmed", isSpam: false }); }}
                      className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      Confirm (verified)
                    </button>
                    <button
                      onClick={() => { markCancelled(selected.id); setSelected({ ...selected, status: "cancelled", isSpam: false }); }}
                      className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Cancel order
                    </button>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Update status</label>
                    <select
                      value={selected.status}
                      onChange={(e) => {
                        const s = e.target.value as OrderStatus;
                        setStatus(selected.id, s);
                        setSelected({ ...selected, status: s });
                      }}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    >
                      {statusOptions(selected).map((s) => (
                        <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function RiskBadge({ level, score }: { level: string; score: number }) {
  const styles: Record<string, string> = {
    low: "bg-emerald-50 text-emerald-700 border-emerald-200",
    medium: "bg-amber-50 text-amber-700 border-amber-200",
    high: "bg-rose-50 text-rose-700 border-rose-200",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[level] || styles.low}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${level === "high" ? "bg-rose-500" : level === "medium" ? "bg-amber-500" : "bg-emerald-500"}`} />
      {level} ({score})
    </span>
  );
}
