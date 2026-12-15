"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Clock, ShieldCheck } from "lucide-react";
import { ApiError, createPayment, fetchPlans, type BackendPlan } from "@/lib/api";
import { getApiToken } from "@/lib/businessSync";
import { formatMoney } from "@/lib/data";

const PROVIDERS = [
  { value: "bkash", label: "bKash" },
  { value: "nagad", label: "Nagad" },
  { value: "rocket", label: "Rocket" },
  { value: "upay", label: "Upay" },
  { value: "other", label: "Other" },
];

const SEND_MONEY_NUMBER = process.env.NEXT_PUBLIC_SEND_MONEY_NUMBER || "01711-000000";

function durationLabel(days: number) {
  return days === 30 ? "month" : `${days} days`;
}

function limitLabel(plan: BackendPlan) {
  if (plan.business_limit === null) return "Unlimited businesses";
  if (plan.business_limit === 1) return "1 business";
  return `Up to ${plan.business_limit} businesses`;
}

export default function PlansPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<BackendPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<BackendPlan | null>(null);
  const [form, setForm] = useState({ provider: "bkash", sender_phone: "", transaction_id: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetchPlans()
      .then((data) => {
        setPlans(data);
        setLoading(false);
      })
      .catch(() => {
        setLoadError("Could not load plans from the server. Is the backend running (Docker)?");
        setLoading(false);
      });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!selected) return;
    const token = getApiToken();
    if (!token) {
      sessionStorage.setItem("smcrm_after_login", "/plans");
      router.push("/login");
      return;
    }
    if (!form.sender_phone.trim()) return setError("Sender phone number is required.");
    if (!form.transaction_id.trim()) return setError("Transaction ID is required.");

    setBusy(true);
    try {
      const payment = await createPayment(token, {
        plan_id: selected.id,
        provider: form.provider,
        sender_phone: form.sender_phone.trim(),
        transaction_id: form.transaction_id.trim(),
        amount_minor: selected.price_minor,
      });
      setSuccess(
        `Payment of ${formatMoney(selected.price_minor / 100)} submitted (Transaction ${payment.transaction_id}). Status: Pending verification — your ${selected.name} plan will activate once an administrator verifies it.`
      );
      setSelected(null);
      setForm({ provider: "bkash", sender_phone: "", transaction_id: "" });
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

  return (
    <div className="min-h-screen bg-[#f6f8fb]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white font-bold">S</div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Sosal<span className="text-brand-600">CRM</span>
            </span>
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link href="/dashboard" className="text-slate-600 hover:text-slate-900">Dashboard</Link>
            <Link href="/login" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">Log in</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Subscription plans</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900">Choose your plan</h1>
          <p className="mt-4 text-lg text-slate-600">
            One account can manage multiple businesses. Pick a plan, pay by Send Money, and your subscription activates after payment verification.
          </p>
        </div>

        {success && (
          <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-emerald-200 bg-emerald-50 px-6 py-5">
            <p className="flex items-start gap-2 font-medium text-emerald-900">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /> {success}
            </p>
            <Link href="/dashboard" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
              Go to dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {loading ? (
          <p className="py-20 text-center text-slate-500">Loading plans...</p>
        ) : loadError ? (
          <div className="mx-auto mt-12 max-w-xl rounded-2xl border border-rose-200 bg-rose-50 px-6 py-6 text-center">
            <p className="text-rose-700">{loadError}</p>
            <button onClick={() => window.location.reload()} className="mt-4 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700">Retry</button>
          </div>
        ) : (
          <>
            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {plans.map((p) => {
                const isSelected = selected?.id === p.id;
                return (
                  <div
                    key={p.id}
                    className={`relative rounded-2xl border bg-white p-8 shadow-sm ${isSelected ? "border-brand-300 ring-2 ring-brand-100" : "border-slate-200"}`}
                  >
                    <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">{p.name}</p>
                    <div className="mt-4 flex items-end gap-1">
                      <span className="text-4xl font-extrabold text-slate-900">{formatMoney(p.price)}</span>
                      <span className="mb-1 text-slate-500">/{durationLabel(p.billing_duration_days)}</span>
                    </div>
                    <p className="mt-3 text-sm text-slate-600">{p.description}</p>
                    <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                      {limitLabel(p)}
                    </p>
                    <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                      {(p.features || []).map((f) => (
                        <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {f}</li>
                      ))}
                    </ul>
                    <button
                      onClick={() => { setSelected(p); setError(null); }}
                      className={`mt-8 flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold ${
                        isSelected ? "bg-brand-600 text-white hover:bg-brand-700" : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {isSelected ? "Selected — pay below" : `Select ${p.name}`}
                    </button>
                  </div>
                );
              })}
            </div>

            {selected && (
              <div className="mx-auto mt-12 max-w-3xl rounded-2xl border border-brand-200 bg-white p-8 shadow-sm">
                <h2 className="text-xl font-bold text-slate-900">Pay for {selected.name} — {formatMoney(selected.price)}/{durationLabel(selected.billing_duration_days)}</h2>
                <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 space-y-1.5">
                  <p className="font-semibold text-slate-900">Send Money instructions</p>
                  <p>1. Open your mobile banking app and choose <span className="font-semibold">Send Money</span>.</p>
                  <p>2. Send exactly <span className="font-semibold">{formatMoney(selected.price)}</span> to: <span className="font-mono font-bold text-slate-900">{SEND_MONEY_NUMBER}</span></p>
                  <p>3. Copy the Transaction ID from the confirmation and submit it below.</p>
                  <p className="flex items-center gap-1.5 text-slate-500"><Clock className="h-4 w-4" /> Payment stays <span className="font-semibold">Pending</span> until an administrator verifies it.</p>
                </div>

                <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Payment provider</label>
                    <select value={form.provider} onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))} className={inputCls}>
                      {PROVIDERS.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Amount (৳)</label>
                    <input value={formatMoney(selected.price)} readOnly className={`${inputCls} bg-slate-50`} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Sender phone number</label>
                    <input value={form.sender_phone} onChange={(e) => setForm((f) => ({ ...f, sender_phone: e.target.value }))} placeholder="e.g. 01711-000000" className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Transaction ID</label>
                    <input value={form.transaction_id} onChange={(e) => setForm((f) => ({ ...f, transaction_id: e.target.value }))} placeholder="e.g. 9HX7K2M4PQ" className={inputCls} />
                  </div>
                  {error && <p className="sm:col-span-2 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
                  <div className="sm:col-span-2">
                    <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
                      {busy ? "Submitting..." : "Submit payment"} <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
