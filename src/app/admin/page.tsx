"use client";

import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { calcSubscription, formatMoney, getPlan } from "@/lib/data";
import { useOrders } from "@/lib/useOrders";
import { useSellers } from "@/lib/useSellers";
import { Users, ShoppingBag, TrendingUp, Wallet, ArrowRight, AlertTriangle } from "lucide-react";

export default function AdminOverview() {
  const { orders, ready } = useOrders();
  const { sellers, ready: sellersReady } = useSellers();

  const allOrders = orders;
  const activeOrders = allOrders.filter((o) => o.status !== "cancelled");
  const totalGMV = activeOrders.reduce((s, o) => s + o.total, 0);
  const totalOrders = allOrders.length;
  const spamCount = allOrders.filter((o) => o.isSpam && o.status === "pending").length;

  const sellerRows = sellers.map((seller) => {
    const sOrders = allOrders.filter((o) => o.sellerId === seller.id);
    const sActive = sOrders.filter((o) => o.status !== "cancelled");
    const revenue = sActive.reduce((sum, o) => sum + o.total, 0);
    const units = sActive.reduce((sum, o) => sum + o.quantity, 0);
    const sub = calcSubscription(seller.planId, units);
    const spam = sOrders.filter((o) => o.isSpam && o.status === "pending").length;
    const delivered = sOrders.filter((o) => o.status === "delivered").length;
    return { seller, revenue, units, sub, spam, delivered, orderCount: sOrders.length };
  });

  const subscriptionRevenue = sellerRows.reduce((s, r) => s + r.sub.total, 0);

  return (
    <AdminShell
      title="Platform overview"
      subtitle="Track all sellers, sales performance, and subscription revenue."
    >
      {!ready || !sellersReady ? (
        <p className="text-slate-500">Loading...</p>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card icon={Users} label="Total sellers" value={String(sellers.length)} note="Active seller accounts" iconBg="bg-blue-50 text-brand-600" />
            <Card icon={ShoppingBag} label="Total orders" value={String(totalOrders)} note={`${spamCount} flagged for verification`} iconBg="bg-amber-50 text-amber-600" />
            <Card icon={TrendingUp} label="Total GMV (all sellers)" value={formatMoney(totalGMV)} note="Non-cancelled order value" iconBg="bg-emerald-50 text-emerald-600" />
            <Card icon={Wallet} label="Est. subscription revenue" value={formatMoney(subscriptionRevenue)} note="Base + overage this period" iconBg="bg-violet-50 text-violet-600" />
          </div>

          {spamCount > 0 && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600" />
              <div>
                <p className="font-medium text-amber-900">Platform-wide fraud alerts</p>
                <p className="mt-1 text-sm text-amber-800">
                  {spamCount} order(s) across all sellers are flagged as potential spam and awaiting seller verification.
                </p>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-semibold text-slate-900">Seller performance</h2>
                <p className="text-sm text-slate-500">Sales, orders, and subscription status by seller.</p>
              </div>
              <Link href="/admin/sellers" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
                View details <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3 font-semibold">Seller</th>
                    <th className="px-6 py-3 font-semibold">Plan</th>
                    <th className="px-6 py-3 font-semibold">Orders</th>
                    <th className="px-6 py-3 font-semibold">Items sold</th>
                    <th className="px-6 py-3 font-semibold">Revenue (GMV)</th>
                    <th className="px-6 py-3 font-semibold">Subscription</th>
                    <th className="px-6 py-3 font-semibold">Flags</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sellerRows.map(({ seller, revenue, units, sub, spam, orderCount }) => (
                    <tr key={seller.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full text-white text-sm font-bold" style={{ backgroundColor: seller.avatarColor }}>
                            {seller.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{seller.name}</p>
                            <p className="text-xs text-slate-500">@{seller.username} · {seller.domain}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 capitalize">{seller.planId}</span>
                      </td>
                      <td className="px-6 py-4 text-slate-700">{orderCount}</td>
                      <td className="px-6 py-4 text-slate-700">
                        {units.toLocaleString()} <span className="text-slate-400">/ {sub.plan.includedUnits.toLocaleString()}</span>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">{formatMoney(revenue)}</td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-slate-900">{formatMoney(sub.total)}</p>
                        {sub.overage > 0 && <p className="text-xs text-amber-600">incl. {formatMoney(sub.overage)} overage</p>}
                      </td>
                      <td className="px-6 py-4">
                        {spam > 0 ? (
                          <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700">{spam} spam</span>
                        ) : (
                          <span className="text-xs text-emerald-600 font-medium">Clear</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-semibold text-slate-900">Subscription revenue breakdown</h2>
              <p className="mt-1 text-sm text-slate-500">Estimated monthly billing per seller.</p>
              <div className="mt-5 space-y-4">
                {sellerRows.map(({ seller, sub, units }) => {
                  const pct = Math.min(100, Math.round((units / sub.plan.includedUnits) * 100));
                  return (
                    <div key={seller.id}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-800">{seller.name}</span>
                        <span className="text-slate-600">{formatMoney(sub.total)}</span>
                      </div>
                      <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100">
                        <div className="h-2 rounded-full bg-brand-600" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{units} / {sub.plan.includedUnits} items ({sub.plan.name})</p>
                    </div>
                  );
                })}
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 font-semibold text-slate-900">
                <span>Total</span>
                <span>{formatMoney(subscriptionRevenue)}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-semibold text-slate-900">Plans at a glance</h2>
              <p className="mt-1 text-sm text-slate-500">The 3 subscription tiers offered to sellers.</p>
              <div className="mt-5 space-y-4">
                {(["starter", "growth", "scale"] as const).map((id) => {
                  const plan = getPlan(id);
                  const count = sellers.filter((s) => s.planId === id).length;
                  return (
                    <div key={id} className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-4">
                      <div>
                        <p className="font-semibold text-slate-900">{plan.name}</p>
                        <p className="text-sm text-slate-500">{formatMoney(plan.monthlyFee)}/mo · {plan.includedUnits.toLocaleString()} items · +{formatMoney(plan.overagePerUnit)}/extra</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-slate-900">{count}</p>
                        <p className="text-xs text-slate-500">seller{count !== 1 ? "s" : ""}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

function Card({ icon: Icon, label, value, note, iconBg }: { icon: any; label: string; value: string; note: string; iconBg: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          <p className="mt-2 text-xs text-slate-500">{note}</p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
