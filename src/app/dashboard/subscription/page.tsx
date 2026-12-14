"use client";

import DashboardShell from "@/components/DashboardShell";
import { useSellerSession } from "@/lib/useSession";
import { useOrders } from "@/lib/useOrders";
import { calcSubscription, formatMoney, plans } from "@/lib/data";
import { Check, TrendingUp } from "lucide-react";

export default function SubscriptionPage() {
  const { seller } = useSellerSession();
  const { orders, ready } = useOrders();

  const myOrders = orders.filter((o) => o.sellerId === seller.id && o.status !== "cancelled");
  const unitsSold = myOrders.reduce((sum, o) => sum + o.quantity, 0);
  const sub = calcSubscription(seller.planId, unitsSold);
  const usagePct = Math.min(100, Math.round((unitsSold / sub.plan.includedUnits) * 100));
  const remaining = Math.max(0, sub.plan.includedUnits - unitsSold);

  return (
    <DashboardShell
      title="Subscription & billing"
      subtitle="Your plan is based on sales volume. Pay a base fee, plus a small per-item charge after your included limit."
    >
      {!ready ? null : (
        <div className="space-y-6">
          {/* Current plan summary */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Current plan</p>
                  <div className="mt-2 flex items-center gap-3">
                    <h2 className="text-2xl font-bold text-slate-900">{sub.plan.name}</h2>
                    <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 border border-brand-100">Active</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{sub.plan.description}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-5 py-4 text-right">
                  <p className="text-sm text-slate-500">Estimated this month</p>
                  <p className="mt-1 text-3xl font-bold text-slate-900">{formatMoney(sub.total)}</p>
                </div>
              </div>

              <div className="mt-8">
                <div className="flex items-end justify-between text-sm">
                  <div>
                    <span className="font-semibold text-slate-900">{unitsSold.toLocaleString()}</span>
                    <span className="text-slate-500"> of {sub.plan.includedUnits.toLocaleString()} included items sold</span>
                  </div>
                  <span className={`font-medium ${usagePct >= 100 ? "text-rose-600" : "text-slate-600"}`}>{usagePct}%</span>
                </div>
                <div className="mt-2 h-3 w-full rounded-full bg-slate-100">
                  <div
                    className={`h-3 rounded-full transition-all ${usagePct >= 100 ? "bg-rose-500" : usagePct >= 80 ? "bg-amber-500" : "bg-brand-600"}`}
                    style={{ width: `${usagePct}%` }}
                  />
                </div>
                <p className="mt-2 text-sm text-slate-500">
                  {sub.overUnits > 0
                    ? `You are ${sub.overUnits.toLocaleString()} items over your included limit. Overage applies.`
                    : `${remaining.toLocaleString()} items remaining before overage applies.`}
                </p>
              </div>

              <div className="mt-8 border-t border-slate-100 pt-6">
                <h3 className="font-semibold text-slate-900">Billing breakdown</h3>
                <div className="mt-4 space-y-3 text-sm">
                  <Row label="Base monthly fee" value={formatMoney(sub.plan.monthlyFee)} />
                  <Row label="Included items" value={sub.plan.includedUnits.toLocaleString()} />
                  <Row label="Items sold (this period)" value={unitsSold.toLocaleString()} />
                  <Row label="Overage items" value={sub.overUnits.toLocaleString()} highlight={sub.overUnits > 0} />
                  <Row
                    label={`Overage charge (${sub.overUnits} × ${formatMoney(sub.plan.overagePerUnit)})`}
                    value={formatMoney(sub.overage)}
                    highlight={sub.overUnits > 0}
                  />
                  <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-semibold text-slate-900">
                    <span>Total (estimated)</span>
                    <span>{formatMoney(sub.total)}</span>
                  </div>
                </div>
                <p className="mt-4 text-xs text-slate-500">
                  * Items sold = total quantity from non-cancelled orders in the current period. This is a demo calculation.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-brand-600" />
                <h3 className="font-semibold text-slate-900">How it works</h3>
              </div>
              <ol className="mt-4 space-y-4 text-sm text-slate-600">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">1</span>
                  <span>You pay a fixed monthly base fee for your plan.</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">2</span>
                  <span>Each plan includes a sales volume limit (items sold).</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">3</span>
                  <span>If you sell more than the limit, you pay a small per-item overage.</span>
                </li>
              </ol>
              <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm">
                <p className="font-medium text-slate-900">Example</p>
                <p className="mt-2 text-slate-600">
                  Starter plan: {formatMoney(480)} base + 1,000 items included. Sell 1,120 items:
                </p>
                <p className="mt-2 font-semibold text-slate-900">
                  {formatMoney(480)} + (120 × {formatMoney(3)}) = {formatMoney(840)}
                </p>
              </div>
            </div>
          </div>

          {/* Plan comparison */}
          <div>
            <h2 className="text-lg font-semibold text-slate-900">All plans</h2>
            <p className="mt-1 text-sm text-slate-500">Compare tiers. You can change plans by contacting the platform admin (demo).</p>
            <div className="mt-4 grid gap-6 lg:grid-cols-3">
              {plans.map((p) => {
                const isCurrent = p.id === seller.planId;
                const calc = calcSubscription(p.id, unitsSold);
                return (
                  <div
                    key={p.id}
                    className={`rounded-2xl border bg-white p-6 shadow-sm ${isCurrent ? "border-brand-300 ring-2 ring-brand-100" : "border-slate-200"}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold uppercase tracking-wider" style={{ color: p.color }}>{p.name}</p>
                        <div className="mt-2 flex items-end gap-1">
                          <span className="text-3xl font-bold text-slate-900">{formatMoney(p.monthlyFee)}</span>
                          <span className="mb-1 text-sm text-slate-500">/mo</span>
                        </div>
                      </div>
                      {isCurrent && (
                        <span className="rounded-full bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white">Current</span>
                      )}
                    </div>
                    <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                      <li className="flex gap-2"><Check className="h-4 w-4 text-emerald-600 mt-0.5" /> Up to <span className="font-semibold">{p.includedUnits.toLocaleString()}</span> items/month</li>
                      <li className="flex gap-2"><Check className="h-4 w-4 text-emerald-600 mt-0.5" /> {formatMoney(p.overagePerUnit)} per extra item</li>
                      <li className="flex gap-2"><Check className="h-4 w-4 text-emerald-600 mt-0.5" /> Storefront + dashboard</li>
                      <li className="flex gap-2"><Check className="h-4 w-4 text-emerald-600 mt-0.5" /> Fraud detection &amp; labels</li>
                    </ul>
                    <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm">
                      <div className="flex justify-between text-slate-600">
                        <span>For your volume ({unitsSold} items)</span>
                        <span className="font-semibold text-slate-900">{formatMoney(calc.total)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-600">{label}</span>
      <span className={`font-medium ${highlight ? "text-rose-600" : "text-slate-900"}`}>{value}</span>
    </div>
  );
}
