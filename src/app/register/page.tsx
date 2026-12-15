"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Lock, Mail, Phone, User } from "lucide-react";
import { ApiError, backendLogin, backendRegister } from "@/lib/api";
import { setApiToken } from "@/lib/businessSync";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    if (!name) return setError("Full name is required.");
    if (!email || !email.includes("@") || !email.includes(".")) return setError("A valid email address is required.");
    if (!/^\+?[0-9][0-9\s\-]{8,19}$/.test(phone)) return setError("Enter a valid phone number (e.g. 01711-000000).");
    if (form.password.length < 6) return setError("Password must be at least 6 characters.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");

    setBusy(true);
    try {
      await backendRegister({ username: "", email, name, password: form.password } as any);
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError) return setError(`Registration failed: ${err.message}`);
      return setError("Could not reach the server. Is the backend running (Docker)?");
    }
    try {
      const { token } = await backendLogin(email, form.password);
      setApiToken(token);
    } catch {
      // Registered but auto-login failed — send them to login.
      router.push("/login");
      return;
    }
    setBusy(false);
    router.push("/plans");
  }

  const inputCls =
    "w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

  return (
    <div className="min-h-screen bg-[#f6f8fb] flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white font-bold">S</div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Sosal<span className="text-brand-600">CRM</span>
            </span>
          </Link>
          <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900">Log in</Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-14">
        <div className="w-full max-w-md">
          <div className="text-center">
            <p className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 border border-brand-100">
              Create your account
            </p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">Register on SosalCRM</h1>
            <p className="mt-2 text-slate-600">One account to manage all your businesses. You&apos;ll choose a plan next.</p>
          </div>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Full name</label>
                <div className="relative mt-1.5">
                  <User className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                  <input name="name" value={form.name} onChange={onChange} placeholder="Your full name" autoComplete="name" className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Email address</label>
                <div className="relative mt-1.5">
                  <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                  <input name="email" type="email" value={form.email} onChange={onChange} placeholder="you@example.com" autoComplete="email" className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Phone number</label>
                <div className="relative mt-1.5">
                  <Phone className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                  <input name="phone" value={form.phone} onChange={onChange} placeholder="01711-000000" autoComplete="tel" className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Password</label>
                <div className="relative mt-1.5">
                  <Lock className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                  <input name="password" type="password" value={form.password} onChange={onChange} placeholder="At least 6 characters" autoComplete="new-password" className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Confirm password</label>
                <div className="relative mt-1.5">
                  <Lock className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                  <input name="confirm" type="password" value={form.confirm} onChange={onChange} placeholder="Repeat password" autoComplete="new-password" className={inputCls} />
                </div>
              </div>

              {error && <p className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {busy ? "Creating account..." : "Create account"} <ArrowRight className="h-4 w-4" />
              </button>
            </form>
            <p className="mt-5 text-center text-sm text-slate-500">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">Log in</Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
