"use client";

import AdminShell from "@/components/AdminShell";
import { plans, calcSubscription, formatMoney } from "@/lib/data";
import { useOrders } from "@/lib/useOrders";
import { useSellers } from "@/lib/useSellers";
import { Check } from "lucide-react";

export default function AdminSubscriptionsPage() {
  const { orders, ready } = useOrders();
  const { sellers, ready: sellersReady } = useSellers();

  const rows = sellers.map((seller) => {
    const units = orders
      .filter((o) => o.sellerId === seller.id && o.status !== "cancelled")
      .reduce((sum, o) => sum + o.quantity, 0);
    const sub = calcSubscription(seller.planId, units);
    return { seller, units, sub };
  });
  const total = rows.reduce((s, r) => s + r.sub.total, 0);
  const totalOverage = rows.reduce((s, r) => s + r.sub.overage, 0);

  return (
    <AdminShell title="Subscriptions & billing" subtitle="Plans, usage, and estimated monthly charges for all sellers.">
      {!ready || !sellersReady ? <p className="text-slate-500">Loading...</p> : (
        <div className="space-y-8">
          {/* Plans */}
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Plan tiers</h2>
            <p className="mt-1 text-sm text-slate-500">Base fee + per-item overage after the included sales limit.</p>
            <div className="mt-4 grid gap-6 lg:grid-cols-3">
              {plans.map((p) => (
                <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <p className="text-sm font-semibold uppercase tracking-wider" style={{ color: p.color }}>{p.name}</p>
                  <p className="mt-3 text-3xl font-bold text-slate-900">{formatMoney(p.monthlyFee)}<span className="text-base font-medium text-slate-500">/mo</span></p>
                  <ul className="mt-5 space-y-2 text-sm text-slate-700">
                    <li className="flex gap-2"><Check className="h-4 w-4 text-emerald-600 mt-0.5" /> Includes {p.includedUnits.toLocaleString()} items</li>
                    <li className="flex gap-2"><Check className="h-4 w-4 text-emerald-600 mt-0.5" /> Overage: {formatMoney(p.overagePerUnit)} per extra item</li>
                  </ul>
                  <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-600">
                    <p className="font-medium text-slate-800">Example (1,200 items sold)</p>
                    <p className="mt-1">
                      {(() => {
                        const over = Math.max(0, 1200 - p.includedUnits);
                        return `${formatMoney(p.monthlyFee)} + (${over} × ${formatMoney(p.overagePerUnit)}) = ${formatMoney(p.monthlyFee + over * p.overagePerUnit)}`;
                      })()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Billing table */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="font-semibold text-slate-900">Seller billing (current period)</h2>
              <p className="text-sm text-slate-500">Calculated from non-cancelled order quantities.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3 font-semibold">Seller</th>
                    <th className="px-6 py-3 font-semibold">Plan</th>
                    <th className="px-6 py-3 font-semibold">Items sold</th>
                    <th className="px-6 py-3 font-semibold">Limit</th>
                    <th className="px-6 py-3 font-semibold">Base</th>
                    <th className="px-6 py-3 font-semibold">Overage</th>
                    <th className="px-6 py-3 font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map(({ seller, units, sub }) => (
                    <tr key={seller.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-4 font-medium text-slate-900">{seller.name}</td>
                      <td className="px-6 py-4 capitalize text-slate-700">{seller.planId}</td>
                      <td className="px-6 py-4 text-slate-700">{units.toLocaleString()}</td>
                      <td className="px-6 py-4 text-slate-700">{sub.plan.includedUnits.toLocaleString()}</td>
                      <td className="px-6 py-4 text-slate-700">{formatMoney(sub.plan.monthlyFee)}</td>
                      <td className="px-6 py-4">
                        {sub.overage > 0 ? (
                          <span className="text-amber-700 font-medium">{formatMoney(sub.overage)} <span className="text-xs text-slate-500">({sub.overUnits} items)</span></span>
                        ) : (
                          <span className="text-slate-400">{formatMoney(0)}</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-900">{formatMoney(sub.total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-slate-50/60">
                    <td className="px-6 py-4 font-semibold text-slate-900" colSpan={5}>Platform total</td>
                    <td className="px-6 py-4 font-semibold text-amber-700">{formatMoney(totalOverage)}</td>
                    <td className="px-6 py-4 font-bold text-slate-900">{formatMoney(total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
