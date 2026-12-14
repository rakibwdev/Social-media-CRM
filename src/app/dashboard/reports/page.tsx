"use client";

import { useMemo, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { useSellerSession } from "@/lib/useSession";
import { useOrders } from "@/lib/useOrders";
import { formatMoney } from "@/lib/data";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;

export default function ReportsPage() {
  const { seller } = useSellerSession();
  const { orders, ready } = useOrders();
  const [from, setFrom] = useState("2026-12-01");
  const [to, setTo] = useState("2026-12-31");
  const [selected, setSelected] = useState<string[]>(["confirmed", "shipped", "delivered"]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (o.sellerId !== seller.id) return false;
      if (from && o.createdAt < from) return false;
      if (to && o.createdAt > to) return false;
      if (selected.length && !selected.includes(o.status)) return false;
      return true;
    });
  }, [orders, seller.id, from, to, selected]);

  const totals = useMemo(() => {
    const count = filtered.length;
    const total = filtered.reduce((s, o) => s + o.total, 0);
    const subtotal = filtered.reduce((s, o) => s + o.total, 0); // demo: no separate delivery
    return { count, total, subtotal, delivery: 0 };
  }, [filtered]);

  const byDay = useMemo(() => {
    const map = new Map<string, { day: string; orders: number; total: number }>();
    for (const o of filtered) {
      const row = map.get(o.createdAt) || { day: o.createdAt, orders: 0, total: 0 };
      row.orders += 1;
      row.total += o.total;
      map.set(o.createdAt, row);
    }
    return Array.from(map.values()).sort((a, b) => a.day.localeCompare(b.day));
  }, [filtered]);

  function downloadCsv() {
    const rows = [
      ["Order ID", "Date", "Customer", "Phone", "Product", "Quantity", "Total", "Status"],
      ...filtered.map((o) => [o.id, o.createdAt, o.customerName, o.customerPhone, o.productName, String(o.quantity), String(o.total), o.status]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sales-orders-${from}-to-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function toggleStatus(s: string) {
    setSelected((prev) => prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]);
  }

  return (
    <DashboardShell title="Sales report" subtitle="View order totals and sales by date range, based on selected order statuses.">
      {!ready ? null : (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-end justify-between gap-4 mb-4">
              <p className="text-sm text-slate-500">Filter and download report data.</p>
              <button onClick={downloadCsv} className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">Download CSV</button>
            </div>
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">From</label>
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">To</label>
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700">Order statuses</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <button key={s} onClick={() => toggleStatus(s)} className={`rounded-full px-3 py-1.5 text-xs font-semibold border ${selected.includes(s) ? "bg-brand-50 border-brand-300 text-brand-700" : "bg-white border-slate-200 text-slate-600"}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Orders" value={String(totals.count)} />
            <Stat label="Subtotal" value={formatMoney(totals.subtotal)} />
            <Stat label="Delivery" value={formatMoney(totals.delivery)} />
            <Stat label="Total sales" value={formatMoney(totals.total)} />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="font-semibold text-slate-900">Sales by day</h2>
              <p className="text-sm text-slate-500">Based on selected statuses and date range.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3 font-semibold">Date</th>
                    <th className="px-6 py-3 font-semibold">Orders</th>
                    <th className="px-6 py-3 font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {byDay.map((r) => (
                    <tr key={r.day}>
                      <td className="px-6 py-4 text-slate-700">{r.day}</td>
                      <td className="px-6 py-4 text-slate-700">{r.orders}</td>
                      <td className="px-6 py-4 font-medium text-slate-900">{formatMoney(r.total)}</td>
                    </tr>
                  ))}
                  {byDay.length === 0 && (
                    <tr><td colSpan={3} className="px-6 py-10 text-center text-slate-500">No sales for the selected filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
