"use client";

import { useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { calcSubscription, formatMoney, getProductsBySeller, plans, slugifySeller } from "@/lib/data";
import { useOrders } from "@/lib/useOrders";
import { useSellers } from "@/lib/useSellers";
import type { Plan, Seller } from "@/lib/types";
import { ApiError, backendLogin, backendPatchMe, backendPatchSite, provisionBackendSeller } from "@/lib/api";
import { ExternalLink, Pencil, Plus, Store, X } from "lucide-react";

type SellerForm = {
  name: string;
  username: string;
  email: string;
  password: string;
  phone: string;
  domain: string;
  slug: string;
  planId: Plan["id"];
};

const emptyForm: SellerForm = {
  name: "",
  username: "",
  email: "",
  password: "",
  phone: "",
  domain: "",
  slug: "",
  planId: "starter",
};

export default function AdminSellersPage() {
  const { orders, ready } = useOrders();
  const { sellers, ready: sellersReady, addSeller, updateSeller } = useSellers();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SellerForm>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function onChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function openAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setSavedMsg(null);
    setShowForm(true);
  }

  function openEdit(seller: Seller) {
    setEditingId(seller.id);
    setForm({
      name: seller.name,
      username: seller.username,
      email: seller.email,
      password: "",
      phone: seller.phone,
      domain: seller.domain,
      slug: seller.slug,
      planId: seller.planId,
    });
    setError(null);
    setSavedMsg(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
  }

  function normalizeDomain(value: string) {
    return value.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);

    const name = form.name.trim();
    const username = form.username.trim().toLowerCase();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const slug = slugifySeller(form.slug || form.name || form.username);
    const domain = normalizeDomain(form.domain) || (slug ? `${slug}.com` : "");
    const isEdit = Boolean(editingId);

    if (!name) return setError("Seller / shop name is required.");
    if (!username) return setError("User ID (username) is required — the seller uses this to log in.");
    if (!/^[a-z0-9_.-]+$/.test(username)) return setError("User ID can only contain letters, numbers, _ . - (no spaces).");
    if (!email || !email.includes("@") || !email.includes(".")) return setError("A valid email is required.");
    if (!isEdit && (!form.password || form.password.length < 6)) return setError("Password is required and must be at least 6 characters.");
    if (isEdit && form.password && form.password.length < 6) return setError("New password must be at least 6 characters (or leave blank to keep the current one).");
    if (!slug) return setError("Could not create a store slug from the name — please enter a slug manually.");
    if (!domain || !domain.includes(".") || domain.includes(" ")) return setError("Domain must look like myshop.com (or leave blank to auto-create it).");

    const others = sellers.filter((s) => s.id !== editingId);
    if (others.some((s) => s.username.toLowerCase() === username)) return setError(`User ID "${username}" is already taken.`);
    if (others.some((s) => s.email.toLowerCase() === email)) return setError(`Email "${email}" is already used by another seller.`);
    if (others.some((s) => s.slug === slug)) return setError(`Store slug "${slug}" is already taken.`);
    if (others.some((s) => s.domain.toLowerCase() === domain)) return setError(`Domain "${domain}" is already used by another seller.`);

    // --- Backend account (best effort; local demo record is always saved) ---
    let backendIds: Partial<Pick<Seller, "backendUserId" | "backendSiteId">> = {};
    let backendNote = "";
    setSaving(true);
    try {
      if (isEdit) {
        const existing = sellers.find((s) => s.id === editingId);
        const isSeed = ["s1", "s2", "s3"].includes(editingId as string);
        if (existing && !isSeed) {
          try {
            if (!existing.backendSiteId) {
              // Seller was created browser-only before server accounts existed:
              // saving the edit now migrates it to a real backend account.
              const pw = form.password || existing.password || "";
              if (pw) {
                backendIds = await provisionBackendSeller({ username, email, name, password: pw, slug, domain });
                backendNote = " A server account was created too — this seller can now log in from any browser.";
              }
            } else if (existing.password) {
              const { token } = await backendLogin(existing.email, existing.password);
              await backendPatchMe(token, {
                username,
                email,
                name,
                ...(form.password ? { password: form.password } : {}),
              });
              await backendPatchSite(token, existing.backendSiteId, { name, slug });
              backendNote = " Server account updated too.";
            }
          } catch {
            backendNote = " (Saved in this browser only — backend sync failed; check the API is running.)";
          }
        }
      } else {
        try {
          backendIds = await provisionBackendSeller({
            username,
            email,
            name,
            password: form.password,
            slug,
            domain,
          });
          backendNote = " A server account was also created, so they can log in from any browser.";
        } catch (err) {
          if (err instanceof ApiError) {
            setError(`Backend rejected this seller: ${err.message}`);
            setSaving(false);
            return;
          }
          backendNote = " Saved in this browser only — backend API unreachable (is the Docker backend running?).";
        }
      }

      // --- Local demo record (dashboard/session/storefront in this browser) ---
      try {
        if (isEdit) {
          updateSeller(editingId as string, {
            name,
            username,
            email,
            phone,
            slug,
            domain,
            planId: form.planId,
            ...backendIds,
            ...(form.password ? { password: form.password } : {}),
          });
          setSavedMsg(
            `Seller "${name}" updated. Login: @${username}${form.password ? " with the new password" : ""}.${backendNote}`
          );
        } else {
          addSeller({
            name,
            username,
            email,
            password: form.password,
            phone,
            slug,
            domain,
            planId: form.planId,
            ...backendIds,
          });
          setSavedMsg(
            `Seller "${name}" added. They can log in as @${username} with the password you set.${backendNote}`
          );
        }
      } catch {
        setError("Could not save the seller in this browser's storage (storage full or private browsing?). The seller was NOT saved — please try again.");
        setSaving(false);
        return;
      }
      closeForm();
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="Sellers"
      subtitle="All seller accounts, their domains, and performance."
      action={
        <button
          onClick={() => (showForm ? closeForm() : openAdd())}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Close" : "Add new seller"}
        </button>
      }
    >
      {!ready || !sellersReady ? <p className="text-slate-500">Loading...</p> : (
        <div className="space-y-6">
          <p className="text-sm text-slate-500">
            {sellers.length} seller account{sellers.length !== 1 ? "s" : ""} — use the <span className="font-semibold text-slate-700">“Add new seller”</span> button at the top right, or <span className="font-semibold text-slate-700">Edit</span> on any seller card below.
          </p>

          {savedMsg && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{savedMsg}</p>
          )}

          {showForm && (
            <div className="rounded-2xl border border-brand-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">{editingId ? "Edit seller" : "Add new seller"}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {editingId
                  ? "Update the seller's details. Leave the password blank to keep the current one."
                  : "Create the seller's login account. They sign in to the CRM with this User ID, email and password — and get their own storefront."}
              </p>
              <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Seller / shop name *</label>
                  <input name="name" value={form.name} onChange={onChange} placeholder="e.g. Arif Electronics" className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">User ID (username) *</label>
                  <input name="username" value={form.username} onChange={onChange} placeholder="e.g. arif123" autoComplete="off" className={inputCls} />
                  <p className="mt-1 text-xs text-slate-500">This is the login ID for the seller dashboard.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Email *</label>
                  <input name="email" type="email" value={form.email} onChange={onChange} placeholder="seller@example.com" className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Password {editingId ? "" : "*"}</label>
                  <input
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={onChange}
                    placeholder={editingId ? "Leave blank to keep current password" : "At least 6 characters"}
                    autoComplete="new-password"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Phone</label>
                  <input name="phone" value={form.phone} onChange={onChange} placeholder="e.g. 01711-000000" className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Plan</label>
                  <select name="planId" value={form.planId} onChange={onChange} className={inputCls}>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} — {formatMoney(p.monthlyFee)}/mo</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Domain</label>
                  <input name="domain" value={form.domain} onChange={onChange} placeholder="e.g. arifelectronics.com (blank = auto)" className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Store slug</label>
                  <input name="slug" value={form.slug} onChange={onChange} placeholder="Auto from shop name, e.g. arif-electronics" className={inputCls} />
                  <p className="mt-1 text-xs text-slate-500">Storefront URL: /store/&lt;slug&gt;</p>
                </div>
                {error && <p className="sm:col-span-2 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
                <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-2">
                  <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
                    <Plus className="h-4 w-4" /> {saving ? "Saving..." : editingId ? "Save changes" : "Add seller"}
                  </button>
                  <button type="button" onClick={closeForm} className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
                </div>
              </form>
            </div>
          )}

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
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 capitalize">{seller.planId} plan</span>
                    <button
                      onClick={() => openEdit(seller)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-4 w-4" /> Edit
                    </button>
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
                  {products.length > 0 ? products.map((p) => p.name).join(", ") : "No products yet"}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}

const inputCls =
  "mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

function Metric({ label, value, note, valueClass }: { label: string; value: string; note?: string; valueClass?: string }) {
  return (
    <div className="bg-white px-5 py-4">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-1.5 text-lg font-bold text-slate-900 ${valueClass || ""}`}>{value}</p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </div>
  );
}
