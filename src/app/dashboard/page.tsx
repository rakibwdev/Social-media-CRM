"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { useSellerSession } from "@/lib/useSession";
import { useOrders } from "@/lib/useOrders";
import { calcSubscription, formatMoney, formatDate, getProductsBySeller } from "@/lib/data";
import {
  ShoppingBag,
  TrendingUp,
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
  Package,
  CreditCard,
  Building2,
} from "lucide-react";
import StatusPill from "@/components/StatusPill";
import { fetchMySubscription, type SubscriptionMe } from "@/lib/api";
import { getApiToken } from "@/lib/businessSync";

export default function DashboardOverview() {
  const { seller } = useSellerSession();
  const { orders, ready } = useOrders();
  const [backendSub, setBackendSub] = useState<SubscriptionMe | null>(null);

  useEffect(() => {
    const token = getApiToken();
    if (!token) return;
    fetchMySubscription(token)
      .then(setBackendSub)
      .catch(() => {});
  }, []);

  const myOrders = orders.filter((o) => o.sellerId === seller.id);
  const revenue = myOrders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.total, 0);
  const delivered = myOrders.filter((o) => o.status === "delivered").length;
  const spam = myOrders.filter((o) => o.isSpam && o.status === "pending");
  const pending = myOrders.filter((o) => o.status === "pending" && !o.isSpam).length;
  const unitsSold = myOrders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.quantity, 0);
  const sub = calcSubscription(seller.planId, unitsSold);
  const usagePct = Math.min(100, Math.round((unitsSold / sub.plan.includedUnits) * 100));
  const products = getProductsBySeller(seller.id);
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 10).length;
  const outOfStock = products.filter((p) => p.stock === 0).length;

  const recent = [...myOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  return (
    <DashboardShell
      title={`Hi, ${seller.name.split(" ")[0]} 👋`}
      subtitle="Here's what's happening with your store today."
    >
      {!ready ? null : (
        <div className="space-y-6">
          {/* Backend subscription status (registered accounts only) */}
          {backendSub && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="flex items-center gap-2 font-semibold text-slate-900">
                    <CreditCard className="h-5 w-5 text-brand-600" />
                    {backendSub.subscription ? `${backendSub.subscription.plan.name} subscription` : "No subscription yet"}
                    {backendSub.subscription && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          backendSub.subscription.status === "active"
                            ? "bg-emerald-100 text-emerald-700"
                            : backendSub.subscription.status === "pending"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {backendSub.subscription.status}
                      </span>
                    )}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    Payment: <span className="font-medium capitalize">{backendSub.payment_status || "—"}</span>
                    {backendSub.subscription?.expires_at && (
                      <> · Expires <span className="font-medium">{new Date(backendSub.subscription.expires_at).toLocaleDateString("en-GB")}</span></>
                    )}
                    {" "}· Business: <span className="font-medium">{seller.name}</span> ({backendSub.businesses_used}
                    {backendSub.business_limit === null ? " / unlimited" : ` / ${backendSub.business_limit}`} used)
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Account: {backendSub.user.email}</p>
                  {backendSub.subscription?.status === "pending" && (
                    <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
                      Your Send Money payment is pending verification. Your plan activates as soon as an administrator verifies it.
                    </p>
                  )}
                  {!backendSub.subscription && (
                    <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
                      Choose a plan and pay by Send Money to activate your subscription.{" "}
                      <Link href="/plans" className="font-semibold underline underline-offset-2">View plans</Link>
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href="/plans" className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    Plans & payment
                  </Link>
                  <Link href="/dashboard/business" className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                    <Building2 className="h-3.5 w-3.5" /> My businesses
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={ShoppingBag}
              label="Total orders"
              value={String(myOrders.length)}
              note={`${pending} pending confirmation`}
              iconBg="bg-blue-50 text-brand-600"
            />
            <StatCard
              icon={TrendingUp}
              label="Revenue (non-cancelled)"
              value={formatMoney(revenue)}
              note={`${unitsSold} items sold`}
              iconBg="bg-emerald-50 text-emerald-600"
            />
            <StatCard
              icon={ShieldAlert}
              label="Needs verification"
              value={String(spam.length)}
              note={spam.length > 0 ? "Review flagged orders" : "No risky orders"}
              iconBg="bg-rose-50 text-rose-600"
              valueClass={spam.length > 0 ? "text-rose-600" : undefined}
            />
            <StatCard
              icon={CheckCircle2}
              label="Delivered"
              value={String(delivered)}
              note={`${outOfStock} out of stock, ${lowStock} low`}
              iconBg="bg-amber-50 text-amber-600"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            {/* Recent orders */}
            <div className="xl:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <div>
                  <h2 className="font-semibold text-slate-900">Recent orders</h2>
                  <p className="text-sm text-slate-500">Latest orders from your storefront.</p>
                </div>
                <Link href="/dashboard/orders" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
                  View all <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wider text-slate-500">
                      <th className="px-6 py-3 font-semibold">Order</th>
                      <th className="px-6 py-3 font-semibold">Customer</th>
                      <th className="px-6 py-3 font-semibold">Total</th>
                      <th className="px-6 py-3 font-semibold">Status</th>
                      <th className="px-6 py-3 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recent.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50/60">
                        <td className="px-6 py-4">
                          <p className="font-medium text-slate-900">{o.id}</p>
                          <p className="text-xs text-slate-500">{o.productName}{o.quantity > 1 ? ` x${o.quantity}` : ""}</p>
                        </td>
                        <td className="px-6 py-4 text-slate-700">{o.customerName}</td>
                        <td className="px-6 py-4 font-medium text-slate-900">{formatMoney(o.total)}</td>
                        <td className="px-6 py-4"><StatusPill status={o.status} isSpam={o.isSpam} /></td>
                        <td className="px-6 py-4 text-slate-500">{formatDate(o.createdAt)}</td>
                      </tr>
                    ))}
                    {recent.length === 0 && (
                      <tr><td colSpan={5} className="px-6 py-10 text-center text-slate-500">No orders yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right column */}
            <div className="space-y-6">
              {/* Spam alerts */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-rose-500" />
                  <h2 className="font-semibold text-slate-900">Fraud alerts</h2>
                </div>
                <p className="mt-1 text-sm text-slate-500">Orders flagged for verification.</p>
                <div className="mt-4 space-y-3">
                  {spam.length === 0 && (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3 text-sm text-emerald-700">
                      All clear. No orders need verification.
                    </div>
                  )}
                  {spam.slice(0, 3).map((o) => (
                    <div key={o.id} className="rounded-xl border border-rose-100 bg-rose-50/50 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">{o.id}</p>
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                          Risk {o.riskScore}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{o.customerName} &middot; {formatMoney(o.total)}</p>
                      <p className="mt-1 text-xs text-rose-700">{o.riskReasons[0]}</p>
                    </div>
                  ))}
                </div>
                {spam.length > 0 && (
                  <Link href="/dashboard/orders?filter=spam" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
                    Review spam queue <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>

              {/* Subscription usage */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-slate-900">Subscription usage</h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{sub.plan.name}</span>
                </div>
                <p className="mt-1 text-sm text-slate-500">This billing period.</p>
                <div className="mt-5">
                  <div className="flex items-end justify-between text-sm">
                    <span className="font-medium text-slate-700">{unitsSold.toLocaleString()} / {sub.plan.includedUnits.toLocaleString()} items</span>
                    <span className="text-slate-500">{usagePct}%</span>
                  </div>
                  <div className="mt-2 h-2.5 w-full rounded-full bg-slate-100">
                    <div
                      className={`h-2.5 rounded-full ${usagePct >= 100 ? "bg-rose-500" : usagePct >= 80 ? "bg-amber-500" : "bg-brand-600"}`}
                      style={{ width: `${usagePct}%` }}
                    />
                  </div>
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between text-slate-600"><span>Base fee</span><span>{formatMoney(sub.plan.monthlyFee)}</span></div>
                    <div className="flex justify-between text-slate-600">
                      <span>Overage ({sub.overUnits} x {formatMoney(sub.plan.overagePerUnit)})</span>
                      <span>{formatMoney(sub.overage)}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-100 pt-2 font-semibold text-slate-900">
                      <span>Estimated total</span><span>{formatMoney(sub.total)}</span>
                    </div>
                  </div>
                </div>
                <Link href="/dashboard/subscription" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
                  View subscription <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Low stock note */}
          {(lowStock > 0 || outOfStock > 0) && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
              <Package className="mt-0.5 h-5 w-5 text-amber-600" />
              <div>
                <p className="font-medium text-amber-900">Stock attention needed</p>
                <p className="mt-1 text-sm text-amber-800">
                  {outOfStock > 0 ? `${outOfStock} product(s) out of stock` : ""}
                  {outOfStock > 0 && lowStock > 0 ? " and " : ""}
                  {lowStock > 0 ? `${lowStock} product(s) running low` : ""}.{" "}
                  <Link href="/dashboard/products" className="font-semibold underline underline-offset-2">Manage products</Link>
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  note,
  iconBg,
  valueClass,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  note: string;
  iconBg: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className={`mt-2 text-2xl font-bold text-slate-900 ${valueClass || ""}`}>{value}</p>
          <p className="mt-2 text-xs text-slate-500">{note}</p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}


