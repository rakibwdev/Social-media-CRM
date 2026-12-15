"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import {
  ApiError,
  backendMySites,
  createBusiness,
  fetchMySubscription,
  updateBusiness,
  type BackendSite,
  type SubscriptionMe,
} from "@/lib/api";
import { getApiToken, syncBackendBusinesses } from "@/lib/businessSync";
import { loadAllSellers, slugifySeller } from "@/lib/data";
import { ArrowRight, Building2, Pencil, Plus, RefreshCw, Upload, X } from "lucide-react";

const BUSINESS_TYPES = ["Restaurant", "Clothing Store", "Agency", "Retail Shop", "Services", "Other"];

const emptyForm = {
  name: "",
  slug: "",
  business_type: "Retail Shop",
  email: "",
  phone: "",
  address: "",
  description: "",
};

export default function BusinessPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [businesses, setBusinesses] = useState<BackendSite[]>([]);
  const [subInfo, setSubInfo] = useState<SubscriptionMe | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [justCreatedLocalId, setJustCreatedLocalId] = useState<string | null>(null);

  const reload = useCallback(async (t: string) => {
    const [sites, me] = await Promise.all([backendMySites(t), fetchMySubscription(t)]);
    setBusinesses(sites);
    setSubInfo(me);
  }, []);

  useEffect(() => {
    const t = getApiToken();
    setToken(t);
    if (!t) {
      setLoading(false);
      return;
    }
    reload(t)
      .catch(() => setError("Could not load your businesses from the server. Is the backend running (Docker)?"))
      .finally(() => setLoading(false));
  }, [reload]);

  function onChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function onLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setLogoFile(null);
    setLogoPreview(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
  }

  function openEdit(site: BackendSite) {
    setEditingId(site.id);
    setForm({
      name: site.name,
      slug: site.slug,
      business_type: site.business_type || "Other",
      email: site.email || "",
      phone: site.phone || "",
      address: site.address || "",
      description: site.description || "",
    });
    setLogoFile(null);
    setLogoPreview(site.logo_url || null);
    setError(null);
    setSavedMsg(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function switchToBusiness(site: BackendSite) {
    if (!token) return;
    try {
      const list = await syncBackendBusinesses(token);
      const local = list.find((s) => s.backendSiteId === site.id);
      if (local) {
        localStorage.setItem("smcrm_sellerId", local.id);
        localStorage.setItem("smcrm_role", "seller");
      }
      router.push("/dashboard");
    } catch {
      setError("Could not switch business. Please try again.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    setJustCreatedLocalId(null);
    if (!token) return;
    const name = form.name.trim();
    if (!name) return setError("Business name is required.");
    const slug = slugifySeller(form.slug || name);
    if (!slug) return setError("Could not create a store slug — please enter one manually.");

    const fd = new FormData();
    fd.append("name", name);
    fd.append("slug", slug);
    fd.append("business_type", form.business_type);
    fd.append("email", form.email.trim());
    fd.append("phone", form.phone.trim());
    fd.append("address", form.address.trim());
    fd.append("description", form.description.trim());
    if (!editingId) fd.append("status", "active");
    if (logoFile) fd.append("logo", logoFile);

    setSaving(true);
    try {
      let site: BackendSite;
      if (editingId) {
        site = await updateBusiness(token, editingId, fd);
        setSavedMsg(`Business "${site.name}" updated.`);
      } else {
        site = await createBusiness(token, fd);
        setSavedMsg(`Business "${site.name}" created and set as your active business.`);
      }
      // Mirror into the local business list used by the dashboard switcher.
      const list = await syncBackendBusinesses(token).catch(() => loadAllSellers());
      const local = list.find((s) => s.backendSiteId === site.id);
      if (local) {
        localStorage.setItem("smcrm_sellerId", local.id);
        if (!editingId) setJustCreatedLocalId(local.id);
      }
      await reload(token);
      resetForm();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError("Could not reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

  const sub = subInfo?.subscription;

  return (
    <DashboardShell
      title="My Businesses"
      subtitle="One account, many businesses. Create and manage each business here, then switch between them from the dashboard sidebar — no need to log out."
    >
      {loading ? (
        <p className="py-16 text-center text-slate-500">Loading your businesses...</p>
      ) : !token ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Building2 className="mx-auto h-10 w-10 text-brand-600" />
          <h2 className="mt-4 text-lg font-bold text-slate-900">Log in with a registered account</h2>
          <p className="mt-2 text-sm text-slate-600">
            Business management is tied to your SosalCRM account and subscription. Register, choose a plan, and
            verify your Send Money payment to unlock business creation.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/login" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Log in</Link>
            <Link href="/register" className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Create account</Link>
            <Link href="/plans" className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">View plans</Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Subscription / limit status */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm">
                <span className="font-semibold text-slate-900">
                  {sub ? `${sub.plan.name} plan` : "No subscription yet"}
                </span>
                <span className="text-slate-500">
                  {" "}· Status: <span className="font-medium capitalize">{sub?.status || "none"}</span>
                  {sub?.expires_at ? ` · Expires ${new Date(sub.expires_at).toLocaleDateString("en-GB")}` : ""}
                  {" "}· Businesses: {subInfo?.businesses_used ?? businesses.length}
                  {subInfo?.business_limit === null ? " / unlimited" : ` / ${subInfo?.business_limit ?? 1}`}
                </span>
              </div>
              <Link href="/plans" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                View / change plan <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {sub?.status === "pending" && (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Your payment is <span className="font-semibold">pending verification</span>. You can set up your first
                business now — additional businesses unlock as soon as an administrator verifies your payment.
              </p>
            )}
            {!sub && (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                You don&apos;t have a subscription yet. You can create your first business, but additional businesses
                require an active plan.{" "}
                <Link href="/plans" className="font-semibold underline underline-offset-2">Choose a plan</Link>
              </p>
            )}
          </div>

          {error && <p className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
          {savedMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <p className="font-medium">{savedMsg}</p>
              {justCreatedLocalId && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => router.push("/dashboard")} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700">
                    Open dashboard for this business <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => setJustCreatedLocalId(null)} className="rounded-lg border border-emerald-300 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">
                    Add another business
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-5">
            {/* Create / edit form */}
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-slate-900">{editingId ? "Edit business" : "Add a business"}</h2>
                {editingId && (
                  <button onClick={resetForm} className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800">
                    <X className="h-3.5 w-3.5" /> Cancel edit
                  </button>
                )}
              </div>
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Business name *</label>
                  <input name="name" value={form.name} onChange={onChange} placeholder="e.g. ABC Restaurant" className={inputCls} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Business type</label>
                    <select name="business_type" value={form.business_type} onChange={onChange} className={inputCls}>
                      {BUSINESS_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Store slug</label>
                    <input name="slug" value={form.slug} onChange={onChange} placeholder="Auto from name" className={inputCls} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Business email</label>
                  <input name="email" type="email" value={form.email} onChange={onChange} placeholder="hello@mybusiness.com" className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Business phone</label>
                  <input name="phone" value={form.phone} onChange={onChange} placeholder="01711-000000" className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Business address</label>
                  <textarea name="address" value={form.address} onChange={onChange} rows={2} placeholder="House, road, area, city" className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Description</label>
                  <textarea name="description" value={form.description} onChange={onChange} rows={2} placeholder="What does this business sell?" className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Business logo</label>
                  <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={onLogo} />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="mt-1.5 flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-left hover:border-brand-400 hover:bg-brand-50/30"
                  >
                    {logoPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logoPreview} alt="Logo preview" className="h-11 w-11 rounded-lg object-cover border border-slate-200" />
                    ) : (
                      <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-400"><Upload className="h-5 w-5" /></span>
                    )}
                    <span>
                      <span className="block text-sm font-semibold text-slate-800">{logoFile ? logoFile.name : "Click to upload logo"}</span>
                      <span className="block text-xs text-slate-500">PNG/JPG image</span>
                    </span>
                  </button>
                </div>
                <button type="submit" disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
                  <Plus className="h-4 w-4" /> {saving ? "Saving..." : editingId ? "Save changes" : "Create business"}
                </button>
              </form>
            </div>

            {/* Business list */}
            <div className="lg:col-span-3 space-y-4">
              {businesses.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-slate-500">
                  <Building2 className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm">No businesses yet. Use the form to add your first business.</p>
                </div>
              )}
              {businesses.map((b) => (
                <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {b.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={b.logo_url} alt={b.name} className="h-12 w-12 rounded-xl object-cover border border-slate-200" />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700 font-bold">{b.name.charAt(0)}</div>
                      )}
                      <div>
                        <p className="font-semibold text-slate-900">{b.name}</p>
                        <p className="text-xs text-slate-500">
                          {b.business_type || "Business"} · /store/{b.slug}
                        </p>
                        <p className="text-xs text-slate-400">
                          {[b.email, b.phone].filter(Boolean).join(" · ") || "No contact info yet"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(b)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button onClick={() => switchToBusiness(b)} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                        <RefreshCw className="h-3.5 w-3.5" /> Switch & open
                      </button>
                    </div>
                  </div>
                  {b.description && <p className="mt-3 text-sm text-slate-600">{b.description}</p>}
                  {b.address && <p className="mt-1 text-xs text-slate-400">{b.address}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
