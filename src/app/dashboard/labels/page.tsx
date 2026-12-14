"use client";

import { useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { useSellerSession } from "@/lib/useSession";
import { useOrders } from "@/lib/useOrders";
import { formatMoney, formatDate } from "@/lib/data";
import { Printer, Package } from "lucide-react";

export default function LabelsPage() {
  const { seller } = useSellerSession();
  const { orders, ready } = useOrders();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const eligible = orders.filter(
    (o) =>
      o.sellerId === seller.id &&
      o.status !== "cancelled" &&
      !(o.isSpam && o.status === "pending")
  );
  const selected = eligible.find((o) => o.id === selectedId) || eligible[0] || null;

  function handlePrint() {
    window.print();
  }

  return (
    <DashboardShell
      title="Label printing"
      subtitle="Generate and print delivery labels for your orders."
      action={
        <button
          onClick={handlePrint}
          disabled={!selected}
          className="no-print inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          <Printer className="h-4 w-4" /> Print label
        </button>
      }
    >
      {!ready ? null : (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Order list */}
          <div className="no-print lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Select an order</h2>
              <p className="text-sm text-slate-500">Confirmed/shippable orders.</p>
            </div>
            <div className="max-h-[560px] overflow-y-auto divide-y divide-slate-100">
              {eligible.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setSelectedId(o.id)}
                  className={`w-full px-5 py-4 text-left hover:bg-slate-50 transition ${
                    (selected?.id === o.id) ? "bg-brand-50/60" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-slate-900">{o.id}</p>
                    <span className="text-xs text-slate-500">{formatDate(o.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{o.customerName}</p>
                  <p className="mt-0.5 text-xs text-slate-500 truncate">{o.productName}{o.quantity > 1 ? ` x${o.quantity}` : ""} · {formatMoney(o.total)}</p>
                </button>
              ))}
              {eligible.length === 0 && (
                <div className="px-5 py-10 text-center text-slate-500">
                  <Package className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm">No orders available for labels.</p>
                </div>
              )}
            </div>
          </div>

          {/* Label preview */}
          <div className="lg:col-span-3">
            <p className="no-print mb-3 text-sm font-medium text-slate-600">Label preview (this is what will print)</p>
            {selected ? (
              <div className="print-area rounded-2xl border border-slate-300 bg-white p-8 shadow-sm" id="label-print-area">
                <div className="flex items-start justify-between gap-6 border-b-2 border-dashed border-slate-300 pb-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">From (Seller)</p>
                    <p className="mt-2 text-xl font-bold text-slate-900">{seller.name}</p>
                    <p className="mt-1 text-sm text-slate-600">{seller.phone}</p>
                    <p className="text-sm text-slate-600">{seller.email}</p>
                  </div>
                  <div className="text-right">
                    <div className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-white">
                      <span className="text-sm font-bold">SosalCRM</span>
                    </div>
                    <p className="mt-3 text-xs text-slate-500">Order date</p>
                    <p className="text-sm font-medium text-slate-800">{formatDate(selected.createdAt)}</p>
                  </div>
                </div>

                <div className="mt-6 grid gap-6 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Deliver to</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{selected.customerName}</p>
                    <p className="mt-2 text-base text-slate-700">{selected.customerPhone}</p>
                    <p className="mt-2 text-base leading-7 text-slate-700">{selected.customerAddress}</p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Order</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{selected.id}</p>
                    <p className="mt-2 text-sm text-slate-600">Tracking: <span className="font-mono font-semibold text-slate-900">{selected.trackingCode}</span></p>
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-slate-600">Item</span>
                    <span className="font-medium text-slate-900 text-right">
                      {selected.productName} {selected.quantity > 1 ? `× ${selected.quantity}` : ""}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-4 border-t border-slate-200 pt-3">
                    <span className="text-sm font-semibold text-slate-700">COD Amount</span>
                    <span className="text-2xl font-extrabold text-slate-900">{formatMoney(selected.total)}</span>
                  </div>
                </div>

                <div className="mt-6 flex items-end justify-between gap-6 border-t-2 border-dashed border-slate-300 pt-6">
                  <div>
                    <p className="text-xs text-slate-500">Handle with care. Verify recipient before delivery.</p>
                    <p className="mt-1 text-xs text-slate-400">Powered by SosalCRM</p>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="flex h-16 w-48 items-end justify-center gap-[2px] rounded bg-white px-2 py-1 border border-slate-200">
                      {Array.from({ length: 40 }).map((_, i) => (
                        <div
                          key={i}
                          className="bg-slate-900"
                          style={{ width: i % 3 === 0 ? 3 : 2, height: 20 + ((i * 7) % 28) }}
                        />
                      ))}
                    </div>
                    <p className="mt-1 font-mono text-[10px] tracking-widest text-slate-600">{selected.trackingCode}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">
                No order selected.
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
